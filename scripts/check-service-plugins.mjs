// Check exact independently packed service artifacts. No credentials or paid calls.
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { PACKAGE_SERVICE_PLUGINS, servicePluginContracts } from "./package-definitions.mjs";
const host = process.env.SERVICE_PLUGIN_HOST;
const channel = process.env.SERVICE_PLUGIN_CHANNEL ?? "local";
const releaseRoot = process.env.SERVICE_PLUGIN_RELEASE_ROOT;
if (releaseRoot && (!host || channel === "local")) throw new Error("Historical release verification requires a public install channel and host");
if (!["local", "clawhub", "npm"].includes(channel)) throw new Error("Unsupported service install channel");
const evidence = "service-plugin-proof"; mkdirSync(evidence, { recursive: true });
const iconPath = "assets/icon.png";
const iconHash = bytes => createHash("sha256").update(bytes).digest("hex");
const iconOwners = new Map([[iconHash(readFileSync(iconPath)), "acedatacloud"]]);
for (const def of PACKAGE_SERVICE_PLUGINS) {
  const root = join(releaseRoot ?? process.cwd(), "service-plugins", def.service);
  if (releaseRoot && !existsSync(root)) continue;
  const manifest = JSON.parse(readFileSync(join(root, "openclaw.plugin.json"), "utf8"));
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  if (pkg.name !== def.packageName || manifest.id !== def.id) throw new Error("Service package identity drift");
  if (pkg.private === true && channel !== "local") continue;
  const tar = join(process.cwd(), `${pkg.name.slice(1).replace("/", "-")}-${pkg.version}.tgz`);
  let iconSha256;
  if (!releaseRoot) {
    if (def.kind === "text") {
      if (existsSync(join(root, "dist/src/services/contracts"))) throw new Error("Text provider ships unrelated service contracts");
      const source = JSON.parse(readFileSync("src/chat/model-catalog.json", "utf8"));
      const expected = source.models.filter(model => def.modelIds ? def.modelIds.includes(model.id) : model.id.startsWith(`${def.service}-`)).map(model => model.id).sort();
      const declared = manifest.modelCatalog.providers[def.id].models.map(model => model.id).sort();
      if (JSON.stringify(declared) !== JSON.stringify(expected)) throw new Error("Text provider model catalog drift");
    } else if (JSON.stringify(readdirSync(join(root, "dist/src/services/contracts"))) !== JSON.stringify([`${def.service}.json`])) throw new Error("Unrelated API contracts shipped");
    const entry = (await import(pathToFileURL(join(root, "index.js")).href)).default;
    if (entry.id !== def.id) throw new Error("Wrong service runtime entry");
    const icon = readFileSync(join(root, iconPath));
    iconSha256 = iconHash(icon);
    const previous = iconOwners.get(iconSha256);
    // Both products use the OpenAI service's canonical platform artwork.
    const sharedOpenAIBrand = previous && [previous, def.id].sort().join("|") === "ace-gpt-image|ace-openai";
    if (previous && !sharedOpenAIBrand) throw new Error(`${def.id} reuses another plugin's icon`);
    if (!previous) iconOwners.set(iconSha256, def.id);
    execFileSync("npm", ["pack", "--ignore-scripts", "--pack-destination", process.cwd()], { cwd: root, stdio: "inherit" });
    const packedIcon = execFileSync("tar", ["-xOf", tar, `package/${iconPath}`]);
    if (!packedIcon.equals(icon)) throw new Error(`${def.id} packed icon differs from its source`);
  }
  if (host) {
    const env = { ...process.env, OPENCLAW_HOME: join(process.env.RUNNER_TEMP, `home-${channel}-${def.service}`), OPENCLAW_STATE_DIR: join(process.env.RUNNER_TEMP, `state-${channel}-${def.service}`), OPENCLAW_CONFIG_PATH: join(process.env.RUNNER_TEMP, `state-${channel}-${def.service}/openclaw.json`) };
    const run = args => execFileSync(process.execPath, [host, ...args], { env, encoding: "utf8", maxBuffer: 10 * 1024 * 1024 });
    const spec = channel === "clawhub" ? `clawhub:${pkg.name}` : channel === "npm" ? `npm:${pkg.name}@${pkg.version}` : `npm-pack:${tar}`;
    console.log(run(["plugins", "install", spec, ...(channel !== "clawhub" ? ["--force"] : []), "--accept-capabilities"]));
    if (channel === "clawhub") {
      const search = JSON.parse(run(["plugins", "search", def.label, "--json"]));
      if (!search.results.some(x => x.package.name === pkg.name)) throw new Error("Brand search did not find the published service plugin");
    }
    const result = JSON.parse(run(["plugins", "inspect", def.id, "--runtime", "--json"]));
    const actual = result.plugin;
    const installedPackage = JSON.parse(readFileSync(join(actual.rootDir, "package.json"), "utf8"));
    if (installedPackage.name !== pkg.name || (channel !== "clawhub" && installedPackage.version !== pkg.version)) throw new Error("Installed package identity/version mismatch");
    const installedIconPath = join(actual.rootDir, iconPath);
    const installedIconSha256 = existsSync(installedIconPath) ? iconHash(readFileSync(installedIconPath)) : undefined;
    if (iconSha256 && installedPackage.version === pkg.version && installedIconSha256 !== iconSha256) throw new Error(`${def.id} installed icon differs from its source`);
    if (actual.status !== "loaded" || result.diagnostics.some(x => x.level === "error")) throw new Error(`${def.id} did not load`);
    const nativeContracts = servicePluginContracts(def);
    for (const [field, contract] of [["toolNames", "tools"], ...nativeContracts.map(contract => [`${contract.slice(0, -1)}Ids`, contract])]) {
      if (JSON.stringify([...actual[field]].sort()) !== JSON.stringify([...manifest.contracts[contract]].sort())) throw new Error(`${def.id} runtime contract mismatch ${field}`);
    }
    const expectedProviders = def.kind === "search" || def.kind === "tools" ? [] : [def.id];
    if (JSON.stringify(actual.providerIds) !== JSON.stringify(expectedProviders)) throw new Error("Unexpected auth provider registered");
    const models = def.kind === "search" || def.kind === "tools" ? { models: [] } : JSON.parse(run(["models", "list", "--provider", def.id, "--all", "--json"]));
    // models list is the text-inference inventory; media discovery belongs to
    // the host native capability registration/manifest, not invented chat rows.
    if (models.models.some(x => !x.key.startsWith(def.id + "/"))) throw new Error("Unrelated chat models exposed by media-only package");
    if (def.kind === "text") {
      const expected = manifest.modelCatalog.providers[def.id].models.map(model => `${def.id}/${model.id}`).sort();
      if (JSON.stringify(models.models.map(model => model.key).sort()) !== JSON.stringify(expected)) throw new Error("Installed text model inventory differs from manifest");
    }
    writeFileSync(join(evidence, `${channel}-${def.service}.json`), JSON.stringify({ channel, package: pkg.name, version: installedPackage.version, candidateVersion: pkg.version, pluginId: def.id, status: actual.status, installedIconSha256, tools: actual.toolNames, textModels: models.models, nativeCapabilities: Object.fromEntries(nativeContracts.map(contract => [contract, manifest.contracts[contract]])), diagnostics: result.diagnostics, authenticatedApiCalls: 0, newGenerationCalls: 0 }, null, 2) + "\n");
  }
}
