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
    mkdirSync(packages);
    mkdirSync(source, { recursive: true });
    const pack = (name: string, version: string) => {
      writeFileSync(join(source, "package.json"), JSON.stringify({ name, version }));
      const archive = `${name.slice(1).replace("/", "-")}-${version}.tgz`;
      execFileSync("tar", ["-czf", join(packages, archive), "-C", join(root, "source"), "package"]);
      return archive;
    };
    const provider = pack("@acedatacloud/openclaw-provider", "2026.12.4");
    pack("@acedatacloud/fish-audio-openclaw", "0.1.1");
    pack("@acedatacloud/claude-openclaw", "0.1.0");
    pack("@acedatacloud/webextrator-openclaw", "0.1.0");
    pack("@acedatacloud/suno-openclaw", "0.1.6");
    const output = join(root, "selected");
    const env = process.env;
    execFileSync(process.execPath, ["scripts/publish-release-artifacts.mjs", packages, "--stage", output], {
      cwd: resolve("."), env: { ...env, NPM_RELEASE_SCOPE: "all" },
    });
    expect(readdirSync(output)).toEqual([provider]);
    for (const scope of ["suno", "fish-audio", "claude", "webextrator", "localization"]) {
      expect(() => execFileSync(process.execPath, ["scripts/publish-release-artifacts.mjs", packages, "--stage", join(root, "blocked")], {
        cwd: resolve("."), env: { ...env, NPM_RELEASE_SCOPE: scope }, stdio: "pipe",
      })).toThrow("This repository releases only @acedatacloud/openclaw-provider");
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
    expect(choices).toEqual(["provider"]);
    expect(workflow).toContain('test "$GITHUB_REF" = refs/heads/main');
  }
  const workflow = readFileSync(".github/workflows/release.yml", "utf8");
  expect(workflow).toContain("inputs.packages == 'provider'");
  expect(workflow).toContain(`test "$(git rev-parse 'FETCH_HEAD^{commit}')" = "$GITHUB_SHA"`);
});
