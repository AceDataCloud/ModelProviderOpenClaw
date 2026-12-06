// One canonical implementation, independently installable service packages.
import { existsSync, readFileSync, writeFileSync, mkdirSync, cpSync, readdirSync, unlinkSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, resolve } from "node:path";
import { PACKAGE_SERVICE_PLUGINS, servicePluginContracts } from "./package-definitions.mjs";
import { renderChineseReadme } from "./service-plugin-readme-zh.mjs";
import { renderSerpReadmes, renderSerpSkill } from "./serp-plugin-readme.mjs";
import { renderQwenImageDocs } from "./qwen-image-plugin-readme.mjs";
import { renderFluxDocs } from "./flux-plugin-readme.mjs";
import { renderKlingDocs } from "./kling-plugin-readme.mjs";
import { renderGrokDocs } from "./grok-plugin-readme.mjs";
import { renderFishAudioDocs } from "./fish-audio-plugin-readme.mjs";
import { renderTripoDocs } from "./tripo-plugin-readme.mjs";
import { renderMiniMaxDocs } from "./minimax-plugin-readme.mjs";
import { renderShortUrlDocs } from "./shorturl-plugin-readme.mjs";
import { renderLocalizationDocs } from "./localization-plugin-readme.mjs";
import { renderWebExtratorDocs } from "./webextrator-plugin-readme.mjs";
import { renderGlmDocs } from "./glm-plugin-readme.mjs";
import { renderKimiDocs } from "./kimi-plugin-readme.mjs";
import { renderDeepseekDocs } from "./deepseek-plugin-readme.mjs";
import { renderClaudeDocs } from "./claude-plugin-readme.mjs";
import { renderOpenAIDocs } from "./openai-plugin-readme.mjs";
import { renderGeminiDocs } from "./gemini-plugin-readme.mjs";
import { projectClaudeModel } from "../src/chat/claude-catalog.ts";
import { projectOpenAIModel } from "../src/chat/openai-catalog.ts";
const root = fileURLToPath(new URL("../", import.meta.url));
const sourceRoot = join(root, "service-plugins");
const outputRoot = resolve(process.env.SERVICE_PLUGIN_OUTPUT ?? sourceRoot);
const base = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const versions = {
  acemusic: "0.2.1",
  "gpt-image": "0.1.6",
  happyhorse: "0.1.4",
  "nano-banana": "0.1.5",
  seedance: "0.1.3",
  suno: "0.1.6",
};
const publicStatus = "Independent service release. Before installing, check that the linked ClawHub listing shows this package and an approved published version; source code or CI alone does not prove publication. The package may be available on ClawHub before npm.";
function write(path, value) { mkdirSync(join(path, ".."), { recursive: true }); writeFileSync(path, typeof value === "string" ? value : JSON.stringify(value, null, 2) + "\n"); }
for (const def of PACKAGE_SERVICE_PLUGINS) {
  const version = "version" in def ? def.version : versions[def.service];
  if (!version) throw new Error(`Missing package version for ${def.service}`);
  const isSearch = def.kind === "search";
  const isTools = def.kind === "tools";
  const isText = def.kind === "text";
  const hasAuthProvider = !isSearch && !isTools;
  const isPrivate = def.private === true;
  const requiresMidjourneyAccess = def.service === "midjourney";
  const accessRequirement = "Requires an Ace Data Cloud application with existing Midjourney API access.";
  const out = join(outputRoot, def.service);
  const contract = isText ? { endpoints: {} } : JSON.parse(readFileSync(join(root, `src/services/contracts/${def.service}.json`), "utf8"));
  const endpointNames = Object.keys(contract.endpoints).filter(name => !name.includes(":"));
  const toolNames = endpointNames.map(name => `ace_service_${name}`);
  const operation = contract.endpoints[def.action];
  const modelOptions = operation?.properties?.model?.enum ?? operation?.parameters?.find(p => p.in === "header" && p.name === "model")?.schema?.enum;
  if (!isText && !isSearch && (!isTools || def.model !== undefined) && def.service !== "midjourney" && !modelOptions?.includes(def.model)) throw new Error(`Invalid default model ${def.model}`);
  const textModels = isText ? JSON.parse(readFileSync(join(root, "src/chat/model-catalog.json"), "utf8")).models.filter(model => def.modelIds ? def.modelIds.includes(model.id) : model.id.startsWith(`${def.service}-`)).map(({ source, ...model }) => {
    if (def.service === "claude") return projectClaudeModel(model);
    if (def.service === "openai") return projectOpenAIModel(model);
    if (!def.modelOverrides) return model;
    const { thinkingLevelMap, ...base } = model;
    return { ...base, ...def.modelOverrides, compat: { ...def.modelOverrides.compat, supportsTools: def.toolModelIds.includes(model.id) } };
  }) : [];
  if (isText && def.modelIds && (new Set(def.modelIds).size !== def.modelIds.length || textModels.length !== def.modelIds.length || new Set(textModels.map(model => model.id)).size !== def.modelIds.length)) throw new Error(`Missing or duplicate ${def.service} text models`);
  if (isText && !textModels.some(model => model.id === def.model)) throw new Error(`Invalid default text model ${def.model}`);
  const nativeContracts = servicePluginContracts(def);
  const capability = isSearch ? "web search" : isTools ? "3D model operations" : isText ? "text inference" : ["midjourney", "flux"].includes(def.service) ? "image and video generation" : `${def.kind} generation`;
  const listing = `https://clawhub.ai/acedatacloud/plugins/${def.packageName.split("/")[1]}`;
  const optionKey = `${def.service.replace(/-([a-z])/g, (_, c) => c.toUpperCase())}AceApiKey`;
  const auth = { provider: def.id, method: "api-key", choiceId: `${def.id}-api-key`, choiceLabel: `${def.label} by Ace Data Cloud`, groupId: def.id, groupLabel: `${def.label} by Ace Data Cloud`, groupHint: `${def.label} ${isText ? "text inference" : def.kind}`, onboardingScopes: isText ? ["text-inference"] : def.kind === "video" || def.kind === "speech" ? [] : [`${def.kind}-generation`], optionKey, cliFlag: `--${def.service}-ace-api-key`, cliOption: `--${def.service}-ace-api-key <key>`, cliDescription: `${def.label} Ace Data Cloud API key` };
  const metadata = { ...(hasAuthProvider && { authProviders: [def.id] }), configSignals: [{ rootPath: `plugins.entries.${def.id}.config`, required: ["apiKey"] }] };
  const toolDescription = def.service === "shorturl" ? "one optional short-link tool" : def.service === "localization" ? "one optional localization tool" : def.service === "webextrator" ? `${endpointNames.length} optional webpage tools` : `${endpointNames.length} optional 3D model tools`;
  const pkg = { name: def.packageName, version, description: isTools ? `${def.label} by Ace Data Cloud: ${toolDescription} for OpenClaw.` : isText ? `${def.label} by Ace Data Cloud: native text inference provider for OpenClaw.` : `${def.label} by Ace Data Cloud: native ${capability} and ${endpointNames.length} optional service tools for OpenClaw.${requiresMidjourneyAccess ? ` ${accessRequirement}` : ""}`, keywords: [...new Set(["openclaw-plugin", def.service, ...def.searchTerms, "acedatacloud"])], license: "MIT", author: "Ace Data Cloud <dev@acedata.cloud>", type: "module", files: ["dist", "index.js", "assets", "skills", "openclaw.plugin.json", "README.md", "README_zh-CN.md", "LICENSE"], homepage: listing, repository: { type: "git", url: "https://github.com/AceDataCloud/ModelProviderOpenClaw.git", directory: `service-plugins/${def.service}` }, bugs: base.bugs, engines: { node: ">=24.16.0 <25 || >=26.1.0" }, dependencies: isText ? {} : { ajv: base.devDependencies.ajv }, peerDependencies: isText ? { openclaw: ">=2026.9.8" } : base.peerDependencies, ...(isPrivate ? { private: true } : { publishConfig: { access: "public" } }), openclaw: { extensions: ["./index.js"], install: { clawhubSpec: def.packageName, npmSpec: def.packageName, defaultChoice: "clawhub", minHostVersion: isText ? ">=2026.9.8" : ">=2026.6.8" }, compat: isText ? { pluginApi: ">=2026.9.8" } : base.openclaw.compat, build: base.openclaw.build, release: { publishToClawHub: !isPrivate, publishToNpm: !isPrivate } } };
  const fields = {
    id: def.id,
    name: `${def.label} by Ace Data Cloud`,
    description: pkg.description,
    categories: [isText ? "models" : isSearch || ["shorturl", "webextrator"].includes(def.service) ? "web" : def.service === "localization" ? "documents-files" : def.kind === "speech" ? "voice" : "media"],
    activation: { onStartup: false },
    enabledByDefault: true,
    ...(hasAuthProvider && {
      providers: [def.id],
      setup: { providers: [{ id: def.id, envVars: [def.envVar] }] },
      providerAuthChoices: [auth],
    }),
    ...(isText && { modelIdNormalization: { providers: { [def.id]: { stripPrefixes: [`${def.id}/`] } } }, providerRequest: { providers: { [def.id]: { family: "openai-compatible" } } } }),
    contracts: { ...Object.fromEntries(nativeContracts.map(contract => [contract, [def.id]])), tools: toolNames },
    ...(isText && { modelCatalog: { providers: { [def.id]: { baseUrl: `https://api.acedata.cloud/${def.service}`, api: "openai-completions", models: textModels.map(({ reasoningEfforts, thinkingToggle, ...model }) => model) } } } }),
    ...(hasAuthProvider && def.kind !== "speech" && Object.fromEntries(nativeContracts.map(contract => [
      `${contract.slice(0, -1)}Metadata`,
      { [def.id]: { ...metadata, ...(def.service === "seedance" ? { referenceAudioInputs: true } : {}) } },
    ]))),
    configSchema: { type: "object", additionalProperties: false, properties: isText ? {} : { apiKey: { type: ["string", "object"] } } },
    ...(!isText && { configContracts: { secretInputs: { paths: [{ path: "apiKey", expected: "string", ownerKind: "capability" }] } },
    uiHints: { apiKey: {
      label: `Ace Data Cloud API Token for ${def.label}`,
      sensitive: true,
      help: !hasAuthProvider ? `Optional service-specific credential; otherwise uses ${def.envVar}.` : `Optional service-specific credential; otherwise uses ${def.envVar} or the ${def.id} auth profile.`,
    } } }),
    toolMetadata: {},
    skills: ["./skills"],
  };
  for (const name of endpointNames) {
    const e = contract.endpoints[name]; const readOnly = e.method === "GET" || e.read_only === true || ["task", "batch"].includes(e.operation);
    // Search and tool-only plugins resolve their own env/config key at execution.
    // A config-only discovery gate would hide tools when the env key is used.
    fields.toolMetadata[`ace_service_${name}`] = { ...(isTools || isSearch ? {} : metadata), optional: true, replaySafe: readOnly, sideEffecting: !readOnly };
  }
  if (!process.argv.includes("--docs-only")) {
  if (isText) {
    cpSync(join(root, "dist/src/chat"), join(out, "dist/src/chat"), { recursive: true });
    // Keep service-only projections out of immutable sibling packages.
    for (const [owner, module] of [["claude", "claude-catalog"], ["openai", "openai-catalog"]]) {
      if (def.service !== owner) for (const suffix of [".js", ".d.ts"]) {
        const path = join(out, "dist/src/chat", module + suffix);
        if (existsSync(path)) unlinkSync(path);
      }
    }
    cpSync(join(root, "dist/src/constants.js"), join(out, "dist/src/constants.js"));
    mkdirSync(join(out, "dist/src/service-plugins"), { recursive: true });
    cpSync(join(root, `dist/src/service-plugins/${def.service}.js`), join(out, `dist/src/service-plugins/${def.service}.js`));
    if (def.modelIds) write(join(out, "dist/src/service-plugins/definitions.js"), `export const SERVICE_PLUGINS = ${JSON.stringify([def], null, 2)};\n`);
    write(join(out, "dist/src/chat/generated-catalog.js"), `export const GENERATED_CHAT_MODELS = ${JSON.stringify(textModels, null, 2)};\n`);
  } else {
    // Copy shared compiled modules, then include only this service's request contract.
    for (const dir of ["services", "service-plugins", ...(isSearch ? ["search"] : [])]) cpSync(join(root, "dist/src", dir), join(out, "dist/src", dir), { recursive: true });
    const contracts = join(out, "dist/src/services/contracts");
    for (const name of readdirSync(contracts)) if (name !== `${def.service}.json`) unlinkSync(join(contracts, name));
    write(join(out, "dist/src/services/catalog.js"), `import c0 from "./contracts/${def.service}.json" with { type: "json" };\nexport const SERVICES = [c0];\nexport function serviceById(id) { const s = SERVICES.find(s => s.id === id); if (!s) throw new Error("Unknown service: " + id); return s; }\n`);
    for (const name of readdirSync(join(out, "dist/src/service-plugins"))) if (!['entry.js', 'entry.d.ts', 'definitions.js', 'definitions.d.ts', `${def.service}.js`, `${def.service}.d.ts`].includes(name)) unlinkSync(join(out, "dist/src/service-plugins", name));
  }
  }
  const source = join(sourceRoot, def.service);
  if (out !== source) cpSync(join(source, "assets"), join(out, "assets"), { recursive: true });
  cpSync(join(root, "LICENSE"), join(out, "LICENSE"));
  write(join(out, "index.js"), `export { default } from "./dist/src/service-plugins/${def.service}.js";\n`);
  write(join(out, "package.json"), pkg); write(join(out, "openclaw.plugin.json"), fields);
  const utm = "utm_source=opensource&utm_medium=referral&utm_campaign=evergreen";
  const app = `https://platform.acedata.cloud/console/applications?${utm}`;
  const pricing = `https://platform.acedata.cloud/models?${utm}`;
  if (isSearch) {
    const { english, chinese } = renderSerpReadmes({ def, app, pricing, listing });
    write(join(out, "README.md"), english);
    write(join(out, "README_zh-CN.md"), chinese);
    write(join(out, `skills/${def.id}/SKILL.md`), renderSerpSkill(def));
    console.log(`${pkg.name}@${version}: ${def.id}, ${toolNames.length} tools`);
    continue;
  }
  if (def.service === "qwen-image") {
    const { english, chinese, skill } = renderQwenImageDocs({ def, app, pricing, listing });
    write(join(out, "README.md"), english + "\n## 中文指南\n\n" + chinese);
    write(join(out, "README_zh-CN.md"), chinese);
    write(join(out, `skills/${def.id}/SKILL.md`), skill);
    console.log(`${pkg.name}@${version}: ${def.id}, ${toolNames.length} tools`);
    continue;
  }
  if (def.service === "flux") {
    const { english, chinese, skill } = renderFluxDocs({ def, app, pricing, listing });
    write(join(out, "README.md"), english + "\n## 中文指南\n\n" + chinese);
    write(join(out, "README_zh-CN.md"), chinese);
    write(join(out, `skills/${def.id}/SKILL.md`), skill);
    console.log(`${pkg.name}@${version}: ${def.id}, ${toolNames.length} tools`);
    continue;
  }
  if (def.service === "kling") {
    const { english, chinese, skill } = renderKlingDocs({ def, app, pricing, listing });
    write(join(out, "README.md"), english + "\n## 中文指南\n\n" + chinese);
    write(join(out, "README_zh-CN.md"), chinese);
    write(join(out, `skills/${def.id}/SKILL.md`), skill);
    console.log(`${pkg.name}@${version}: ${def.id}, ${toolNames.length} tools`);
    continue;
  }
  if (def.service === "grok") {
    const { english, chinese, skill } = renderGrokDocs({ def, app, pricing, listing });
    write(join(out, "README.md"), english + "\n## 中文指南\n\n" + chinese);
    write(join(out, "README_zh-CN.md"), chinese);
    write(join(out, `skills/${def.id}/SKILL.md`), skill);
    console.log(`${pkg.name}@${version}: ${def.id}, ${toolNames.length} tools`);
    continue;
  }
  if (def.service === "fish-audio") {
    const { english, chinese, skill } = renderFishAudioDocs({ def, app, pricing, listing });
    write(join(out, "README.md"), english + "\n## 中文指南\n\n" + chinese);
    write(join(out, "README_zh-CN.md"), chinese);
    write(join(out, `skills/${def.id}/SKILL.md`), skill);
    console.log(`${pkg.name}@${version}: ${def.id}, ${toolNames.length} tools`);
    continue;
  }
  if (def.service === "tripo") {
    const { english, chinese, skill } = renderTripoDocs({ def, app, pricing, listing });
    write(join(out, "README.md"), english + "\n## 中文指南\n\n" + chinese);
    write(join(out, "README_zh-CN.md"), chinese);
    write(join(out, `skills/${def.id}/SKILL.md`), skill);
    console.log(`${pkg.name}@${version}: ${def.id}, ${toolNames.length} tools`);
    continue;
  }
  if (def.service === "minimax") {
    const { english, chinese, skill } = renderMiniMaxDocs({ def, app, pricing, listing });
    write(join(out, "README.md"), english + "\n## 中文指南\n\n" + chinese);
    write(join(out, "README_zh-CN.md"), chinese);
    write(join(out, `skills/${def.id}/SKILL.md`), skill);
    console.log(`${pkg.name}@${version}: ${def.id}, ${toolNames.length} tools`);
    continue;
  }
  if (def.service === "shorturl") {
    const { english, chinese, skill } = renderShortUrlDocs({ def, app, pricing, listing });
    write(join(out, "README.md"), english + "\n## 中文指南\n\n" + chinese);
    write(join(out, "README_zh-CN.md"), chinese);
    write(join(out, `skills/${def.id}/SKILL.md`), skill);
    console.log(`${pkg.name}@${version}: ${def.id}, ${toolNames.length} tools`);
    continue;
  }
  if (def.service === "localization") {
    const { english, chinese, skill } = renderLocalizationDocs({ def, app, pricing, listing });
    write(join(out, "README.md"), english + "\n## 中文指南\n\n" + chinese);
    write(join(out, "README_zh-CN.md"), chinese);
    write(join(out, `skills/${def.id}/SKILL.md`), skill);
    console.log(`${pkg.name}@${version}: ${def.id}, ${toolNames.length} tools`);
    continue;
  }
  if (def.service === "webextrator") {
    const { english, chinese, skill } = renderWebExtratorDocs({ def, app, pricing, listing });
    write(join(out, "README.md"), english + "\n## 中文指南\n\n" + chinese);
    write(join(out, "README_zh-CN.md"), chinese);
    write(join(out, `skills/${def.id}/SKILL.md`), skill);
    console.log(`${pkg.name}@${version}: ${def.id}, ${toolNames.length} tools`);
    continue;
  }
  if (isText) {
    const renderDocs = def.service === "kimi" ? renderKimiDocs : def.service === "deepseek" ? renderDeepseekDocs : def.service === "claude" ? renderClaudeDocs : def.service === "openai" ? renderOpenAIDocs : def.service === "gemini" ? renderGeminiDocs : renderGlmDocs;
    const { english, chinese, skill } = renderDocs({ def, app, pricing, listing, models: textModels });
    write(join(out, "README.md"), english + "\n## 中文指南\n\n" + chinese);
    write(join(out, "README_zh-CN.md"), chinese);
    write(join(out, `skills/${def.id}/SKILL.md`), skill);
    console.log(`${pkg.name}@${version}: ${def.id}, ${textModels.length} text models`);
    continue;
  }
  const preview = "https://raw.githubusercontent.com/openclaw/openclaw/b461dc69d67d58b98f0f9fe9fb03cd42a67cda0f/.github/pr-proof/working-claw-centering/after-full.png";
  const tool = `ace_service_${def.action}`; const retrieve = toolNames.find(x => x.endsWith("task_retrieve"));
  const usage = def.service === "acemusic" ? `openclaw infer music generate --model ${def.id}/${def.model} --prompt "A gentle folk song about the changing seasons"` : def.kind === 'music' ? `openclaw infer music generate --model ${def.id}/${def.model} --prompt "A short gentle instrumental piano melody"` : `openclaw infer ${def.kind} generate --model ${def.id}/${def.model} --prompt "A blue circle on a white background"${def.kind === 'image' ? ' --count 1 --output image.jpg' : ''}`;
  const archive = `${pkg.name.slice(1).replace("/", "-")}-${version}.tgz`;
  const access = requiresMidjourneyAccess ? `**Service access.** ${accessRequirement} Ace Data Cloud authorizes each API request. This client connects to the Ace Data Cloud API and uses an Ace application key. See the [API definitions](https://platform.acedata.cloud/api/v1/services/midjourney/?lang=en).\n\n` : "";
  const keySetup = requiresMidjourneyAccess ? `Sign in at [Ace Data Cloud → Applications](${app}) and open an existing application authorized for Midjourney.` : `Register or sign in at [Ace Data Cloud → Applications](${app}). Open **General application**. A general key can access the services available to your account; a service-specific application is limited to its service.`;
  const accessDenial = requiresMidjourneyAccess ? "- If the API returns 403, confirm that the application already has Midjourney API access and that the operation is allowed. Resolve the access issue before attempting another generation.\n" : "";
  const install = isPrivate ? `**Private preview.** Access to ${def.label} requires an eligible Ace Data Cloud account.

## 1. Install the reviewed archive

\`\`\`sh
openclaw plugins install npm-pack:./${archive}
\`\`\`

` : `${access}**${publicStatus}**\n\n## 1. Find and install the dedicated plugin\n\nSearch **${def.label}** in [ClawHub Plugins](https://clawhub.ai/plugins) and verify **by Ace Data Cloud**, owner **acedatacloud**, package **${def.packageName}**. Official distribution URL: [${def.label} listing](${listing}).\n\n\x60\x60\x60sh\nopenclaw plugins install clawhub:${def.packageName}\n\x60\x60\x60\n\nUse the public command only when the listing shows a published version. Maintainers separately verify exact packed archives before upload. This plugin has its own runtime ID, native provider and tool names, so it can coexist with the Ace collection and other service plugins without duplicate registrations. A Skill-only ClawHub entry is a separate product: it does not install this code plugin.\n\n`;
  let readme = `# ${def.label} by Ace Data Cloud for OpenClaw\n\nUse ${def.label} through Ace Data Cloud without installing the all-services provider. This vendor-maintained integration is not an official ${def.label} endorsement. It registers only this service's native ${def.service === "midjourney" ? "image and video providers" : `${def.kind} provider`}, ${toolNames.length} optional tools, and a service usage skill. Your chat provider stays unchanged.\n\n${install}## 2. ${requiresMidjourneyAccess ? "Copy an already-authorized application key" : "Register, sign in and copy a scoped API token"}\n\n1. ${keySetup}\n2. Copy its API Key, or choose **Manage Keys → Create** for a separately named OpenClaw key. Check expiration, usage limitation and **Allowed APIs**. Allow this service's generation/edit operations and task retrieval; task-query permission alone does not permit generation.\n3. Confirm ${def.label} service/model access, current [pricing and balance](${pricing}). No free generation or fixed trial allowance is promised.\n4. Copy only the token, with no quotes or Bearer prefix. A platform-management token cannot replace an application generation API token. Never put secrets in prompts, workflow exports, screenshots or commits.\n\n![Application API Key controls; real platform screenshot, reference 2026-10-18](https://raw.githubusercontent.com/AceDataCloud/SunoDify/8d3d03570e73324220f111f7fe343da0792a8071/_assets/tutorial/get-api-key-en.png)\n\n![Optional separate restricted key; real platform screenshot, reference 2026-10-18](https://raw.githubusercontent.com/AceDataCloud/SunoDify/8d3d03570e73324220f111f7fe343da0792a8071/_assets/tutorial/create-api-key-en.png)\n\n## 3. Paste the key in OpenClaw\n\nAfter this plugin is installed, run its provider-specific interactive key login and paste the token into the **${def.label} by Ace Data Cloud** prompt:\n\n\x60\x60\x60sh\nopenclaw models auth login --provider ${def.id} --method api-key\n\x60\x60\x60\n\nThe dedicated environment variable is \x60${def.envVar}\x60. Its optional native configuration field is \x60plugins.entries.${def.id}.config.apiKey\x60 (also accepts the host's supported SecretRef). Keys never belong in tool arguments. Existing explicit media selections are preserved. Only the selected service is authorized; no collection/chat key is silently reused.\n\n![OpenClaw native layout reference; official original screenshot 2026-08-31, not this service's running proof](${preview})\n\nThis is an unmodified official screenshot of the native chat UI, not this dedicated auth prompt; it is not proof of this service's UI, successful generation or official status. Follow the exact CLI auth choice above.\n\n## 4. First use and the same task after a timeout\n\nLocal plugin/credential inventory inspection does not generate media. Native media discovery is separate from the text-model list:\n\n\x60\x60\x60sh\nopenclaw plugins inspect ${def.id} --runtime --json\nopenclaw models auth list --provider ${def.id} --json\n\x60\x60\x60\n\nWhen balance, model access and the user's budget are confirmed, use the native ${def.kind} capability or allow the optional \x60${tool}\x60 tool. Example (paid; not executed by this guide):\n\n\x60\x60\x60sh\n${usage}\n\x60\x60\x60\n\nFor an async response, save \x60task_id\x60. Allow \x60${retrieve}\x60 with that exact ID and \x60wait_seconds=0\x60 for one read, or a bounded wait when needed. Pending, an accepted submission or a preview URL is not terminal success. After timeout/delivery failure, retrieve the same ID; do not generate again. Only completed output and downloaded/usable media prove delivery. Check the trace/task in [usage history](https://platform.acedata.cloud/console/usages?${utm}) for the final charge; install/search counts are not revenue.\n\n## 5. Permissions, costs and troubleshooting\n\nPrompts/reference URLs go to https://api.acedata.cloud; billable operations consume Credits. Model/count/resolution/duration affect price. No extra plugin payment dialog is added; installation is not unlimited spending approval. Destructive tools need explicit confirm=true. API requests reject credential redirects; returned media downloads use the host SSRF guard without your token. No shell/filesystem/background-service tools are registered.\n\n- 401: check raw copied token, expiry, application/API access, usage cap and balance.\n${accessDenial}- No provider: inspect the exact plugin ID and a compatible OpenClaw version (tested stable is recorded in CI; minimum declaration is not universal old-version proof).\n- Source/provenance warning: inspect it and review the publisher; an allowlist permits loading but does not grant official trust. Do not disable protections to remove the warning.\n- Media pending/failed: keep the task/trace and inspect its state; do not retry creation blindly or substitute another model.\n- Managed instance: its platform wizard seeds one chat model/key, not this plugin. Separately install and authorize the service if permitted; deployment duration and API usage are billed separately.\n\n[Source](https://github.com/AceDataCloud/ModelProviderOpenClaw) · [Pricing](${pricing}) · [Issues](https://github.com/AceDataCloud/ModelProviderOpenClaw/issues)\n`;
  let chinese = renderChineseReadme({ def, toolCount: toolNames.length, app, pricing,
    usageUrl: `https://platform.acedata.cloud/console/usages?${utm}`, listing,
    referenceImage: preview, usage, retrieve });
  readme = readme.replace(`Use ${def.label} through Ace Data Cloud`, `[完整中文图文指南](#中文完整指南)\n\nUse ${def.label} through Ace Data Cloud`);
  if (def.service === "acemusic") {
    const build = "pnpm install --frozen-lockfile && pnpm build:services";
    const pack = "npm pack ./service-plugins/acemusic --ignore-scripts";
    const install = `openclaw plugins install npm-pack:./acedatacloud-acemusic-openclaw-${version}.tgz`;
    const local = `
## Install the reviewed source package

From an OpenClawProvider checkout containing ACE Music:

\`\`\`sh
${build}
${pack}
${install}
\`\`\`

The local archive works before registry publication. Set \`ACEDATA_ACEMUSIC_API_KEY\` for the OpenClaw process. The native song command accepts an ordinary idea prompt. OpenClaw can ignore unsupported lyrics or instrumental overrides before calling a provider. For custom lyrics use the optional custom music tool and supply title, lyric and style.
`;
    readme = readme.replace("## 1. Find and install", local + "\n## 1. Find and install");
  }
  if (def.service === "gpt-image") {
    const ids = modelOptions.map(model => `\`${model}\``).join(", ");
    readme += `\n## Model coverage and billing\n\nThe generation and edit tool schemas list ${modelOptions.length} current API model IDs: ${ids}. Availability depends on the selected model and account; native editing does not enable DALL-E models. OpenClaw's native image controls support \`xhigh\` and \`max\` for the GPT Image 2.5/2.6 families. The optional generation and edit tools also expose GPT Image 2.6 composition complexity, GIF frame controls, and static-edit markup. OpenClaw's native image output choices are PNG, JPEG and WebP; use the optional tool for GIF.\n\nThe API determines the charge. Some official variants settle against actual input/output token usage, while other variants use per-image rules. Check current prices and your usage record rather than treating an estimate as a fixed final charge.\n`;
    chinese += `\n## 型号覆盖与计费\n\n生成和编辑工具合同各列出 ${modelOptions.length} 个当前 API 型号：${ids}。实际可用性取决于型号和账户；原生编辑不启用 DALL-E 型号。OpenClaw 原生图片控件支持 GPT Image 2.5/2.6 的 \`xhigh\`、\`max\` 画质。可选生成和编辑工具还支持 GPT Image 2.6 的构图复杂度、GIF 帧数和时长，以及静态编辑的标注层。OpenClaw 原生图片输出选项为 PNG、JPEG 和 WebP；生成 GIF 请使用可选工具。\n\n具体费用由 API 决定。部分 official 型号按实际输入/输出 token 结算，其他型号按张计费；请以当前价格和用量记录为准，不把预估当作最终固定费用。\n`;
  }
  if (def.service === "seedream") {
    const ids = modelOptions.map(model => `\`${model}\``).join(", ");
    readme += `\n## Models and image options\n\nThese options require version 0.1.1 or later after that version appears on the listing. The generation and edit tools list ${modelOptions.length} public API model IDs: ${ids}. Availability and pricing depend on the selected model and account. The decomposition tool keeps 5.0 Pro as its default and also accepts 5.5 or 5.0 Flash. Give it exactly one reference image; 5.5 alone accepts \`layer_decomposition_options\` with \`max_images\` (2–100) and \`text_recognition\`.\n\n5.5 supports transparent text-to-image. Transparent output with Pro or Flash requires a transparent reference image. Output is PNG. Image groups are available on Lite and 4.x; the combined reference and requested output count must not exceed 15. Search is available on Lite. Unsupported combinations fail without switching the requested model.\n`;
    chinese += `\n## 型号和图像选项\n\n以下能力需要商店已发布的 0.1.1 或更高版本。生成及编辑工具列出 ${modelOptions.length} 个公开 API 型号：${ids}。实际可用性和价格取决于所选型号与账户。图层拆分默认仍使用 5.0 Pro，也可以选择 5.5 或 5.0 Flash，并且必须提供一张参考图。只有 5.5 支持 \`layer_decomposition_options\` 的 \`max_images\`（2–100）和 \`text_recognition\`。\n\n5.5 支持文字生成透明图；Pro 和 Flash 的透明输出需要透明参考图，输出格式为 PNG。Lite 和 4.x 支持组图，参考图与请求生成图的总数不能超过 15。联网搜索由 Lite 支持。参数组合不支持时会报错，不会替换所选型号。\n`;
  }
  if (["suno", "gpt-image", "nano-banana", "seedream"].includes(def.service)) {
    const hasTraceIds = Object.values(contract.endpoints).some(endpoint => endpoint.operation === "batch" && endpoint.properties.trace_ids);
    const refs = hasTraceIds ? "task IDs or trace IDs" : "task IDs";
    const refsZh = hasTraceIds ? "任务 ID 或 Trace ID" : "任务 ID";
    const batchVersion = { suno: "0.1.5", "gpt-image": "0.1.5", "nano-banana": "0.1.4", seedream: "0.1.1" }[def.service];
    readme += `\n## Task batch completeness\n\nVersion ${batchVersion} or later verifies returned single-task IDs when present and checks unfiltered batches of explicit ${refs}. Missing or unexpected task records are errors; retrieve the same task individually rather than creating it again. Install that version only after it appears in the listing.\n`;
    chinese += `\n## 任务批量查询完整性\n\n${batchVersion} 或更高版本会核对单任务响应中存在的 ID，并检查未附加筛选条件的${refsZh}批量查询；若响应遗漏任务或出现不相关任务会报错，请单独查询同一任务，不要重新提交生成。请在商店实际发布该版本后安装。\n`;
    readme += `\nIn version ${version} or later, a task record without a completion timestamp remains pending, even if it contains a preview. ${def.service === "suno" ? "Completed lyrics remain available as text." : "Completed image tasks require an image URL or Base64 output; Base64 results remain in the returned data."}\n`;
    chinese += `\n从 ${version} 起，任务记录没有完成时间时，即使包含预览也保持 pending。${def.service === "suno" ? "已完成的歌词仍以文本返回。" : "已完成的图片任务需要图片 URL 或 Base64 输出；Base64 结果保留在返回数据中。"}\n`;
  }
  if (def.service === "nano-banana") {
    readme += `\n## Editing geometry\n\nIn version 0.1.4 or later, omitting the edit aspect ratio preserves the reference-image behavior of the API; choose \`1:1\` explicitly for a square canvas or \`auto\` for prompt-based selection. The original Nano Banana and Nano Banana 2 Lite variants accept 1K only.\n`;
    chinese += `\n## 编辑比例\n\n0.1.4 或更高版本在编辑时留空比例会沿用 API 的参考图比例行为；需要方形画布请明确选择 \`1:1\`，需要按提示选择比例可用 \`auto\`。Nano Banana 和 Nano Banana 2 Lite 系列仅支持 1K。\n`;
  }
  // One public listing contains both languages; no relative link to an absent main file.
  write(join(out, "README.md"), readme + `\n## 中文完整指南\n\n` + chinese);
  write(join(out, "README_zh-CN.md"), chinese);
  let skill = readFileSync(join(root, `skills/acedata-${def.service}/SKILL.md`), "utf8").replace(/acedata_([a-z_]+)/g, "ace_service_$1").replace(`name: acedata-${def.service}`, `name: ${def.id}`).replace("Use the provider's optional tools", "Use this independently installed service plugin's optional tools");
  if (requiresMidjourneyAccess) skill = skill.replace("# Midjourney via Ace Data Cloud\n\n", `# Midjourney via Ace Data Cloud\n\n${accessRequirement} Stop on an access denial and confirm the application scope.\n\n`);
  if (def.service === "suno") skill = skill.replace(/^description:.*$/m, "description: Use Suno through Ace Data Cloud for music and lyrics generation, reference uploads, MP3/WAV/MP4/MIDI/timing retrieval, voice and persona creation/deletion, projects/custom models, mashup/style enhancement, and same-task status retrieval; paid and destructive operations need user authorization.");
  write(join(out, `skills/${def.id}/SKILL.md`), skill);
  console.log(`${pkg.name}@${version}: ${def.id}, ${toolNames.length} tools`);
}
