import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, it } from "vitest";

it("skips held and transferred packages when recovering an old public release", () => {
  const root = mkdtempSync(join(tmpdir(), "webextrator-hold-"));
  try {
    const packages = join(root, "packages");
    const source = join(root, "source", "package");
    const services = join(root, "old-release-services");
    mkdirSync(packages);
    mkdirSync(source, { recursive: true });
    const pack = (name: string, version: string) => {
      writeFileSync(join(source, "package.json"), JSON.stringify({ name, version }));
      const archive = `${name.slice(1).replace("/", "-")}-${version}.tgz`;
      execFileSync("tar", ["-czf", join(packages, archive), "-C", join(root, "source"), "package"]);
      return archive;
    };
    const provider = pack("@acedatacloud/openclaw-provider", "2026.12.4");
    const fish = pack("@acedatacloud/fish-audio-openclaw", "0.1.1");
    pack("@acedatacloud/claude-openclaw", "0.1.0");
    pack("@acedatacloud/webextrator-openclaw", "0.1.0");
    pack("@acedatacloud/suno-openclaw", "0.1.6");
    for (const [dir, name] of [["fish-audio", "@acedatacloud/fish-audio-openclaw"], ["suno", "@acedatacloud/suno-openclaw"], ["claude", "@acedatacloud/claude-openclaw"], ["webextrator", "@acedatacloud/webextrator-openclaw"]]) {
      mkdirSync(join(services, dir), { recursive: true });
      // These rows predate the Suno handoff and the WebExtrator hold.
      writeFileSync(join(services, dir, "package.json"), JSON.stringify({ name, version: "0.1.0", publishConfig: { access: "public" } }));
    }
    const output = join(root, "selected");
    const env = { ...process.env, RELEASE_SERVICES_ROOT: services };
    execFileSync(process.execPath, ["scripts/publish-release-artifacts.mjs", packages, "--stage", output], {
      cwd: resolve("."), env: { ...env, NPM_RELEASE_SCOPE: "all" },
    });
    expect(readdirSync(output).sort()).toEqual([provider, fish].sort());
    const fishOutput = join(root, "fish-only");
    execFileSync(process.execPath, ["scripts/publish-release-artifacts.mjs", packages, "--stage", fishOutput], {
      cwd: resolve("."), env: { ...env, NPM_RELEASE_SCOPE: "fish-audio" },
    });
    expect(readdirSync(fishOutput)).toEqual([fish]);
    for (const [scope, message] of [
      ["suno", "Suno is released from AceDataCloud/Skills"],
      ["claude", "Use @acedatacloud/openclaw-provider"],
      ["webextrator", "WebExtrator release is on hold"],
    ]) {
      expect(() => execFileSync(process.execPath, ["scripts/publish-release-artifacts.mjs", packages, "--stage", join(root, "blocked")], {
        cwd: resolve("."), env: { ...env, NPM_RELEASE_SCOPE: scope }, stdio: "pipe",
      })).toThrow(message);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

it("marks fresh WebExtrator packages private and keeps the hold in the release workflows", () => {
  const pkg = JSON.parse(readFileSync("service-plugins/webextrator/package.json", "utf8"));
  expect(pkg.private).toBe(true);
  expect(pkg.openclaw.release).toEqual({ publishToClawHub: false, publishToNpm: false });
  for (const path of [".github/workflows/release.yml", ".github/workflows/publish-existing-release.yml"]) {
    const workflow = readFileSync(path, "utf8");
    const choices = workflow.match(/options: \[([^\]]+)\]/)?.[1].split(",").map(item => item.trim());
    expect(choices).not.toContain("webextrator");
    expect(choices).not.toContain("suno");
    expect(choices).not.toContain("claude");
    expect(choices).toContain("provider");
    expect(workflow).toContain('test "$GITHUB_REF" = refs/heads/main');
  }
  const workflow = readFileSync(".github/workflows/release.yml", "utf8");
  expect(workflow).toContain("inputs.packages == 'provider' || inputs.packages == 'acemusic' || inputs.packages == 'all'");
  expect(workflow).toContain(`test "$(git rev-parse 'FETCH_HEAD^{commit}')" = "$GITHUB_SHA"`);
});
