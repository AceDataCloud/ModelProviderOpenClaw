import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, it } from "vitest";

it.each([
  { scope: "gpt-image", name: "@acedatacloud/gpt-image-openclaw", version: "0.1.6" },
  { scope: "seedream", name: "@acedatacloud/seedream-openclaw", version: "0.1.2" },
  { scope: "nano-banana", name: "@acedatacloud/nano-banana-openclaw", version: "0.1.5" },
  { scope: "suno", name: "@acedatacloud/suno-openclaw", version: "0.1.6" },
  { scope: "happyhorse", name: "@acedatacloud/happyhorse-openclaw", version: "0.1.4" },
  { scope: "fish-audio", name: "@acedatacloud/fish-audio-openclaw", version: "0.1.1" },
  { scope: "google-search", name: "@acedatacloud/serp-openclaw", version: "0.1.1" },
  { scope: "minimax", name: "@acedatacloud/minimax-openclaw", version: "0.1.1" },
  { scope: "shorturl", name: "@acedatacloud/shorturl-openclaw", version: "0.1.0" },
  { scope: "localization", name: "@acedatacloud/localization-openclaw", version: "0.1.0" },
  { scope: "glm", name: "@acedatacloud/glm-openclaw", version: "0.1.0" },
  { scope: "kimi", name: "@acedatacloud/kimi-openclaw", version: "0.1.0" },
  { scope: "deepseek", name: "@acedatacloud/deepseek-openclaw", version: "0.1.0" },
  { scope: "claude", name: "@acedatacloud/claude-openclaw", version: "0.1.0" },
  { scope: "openai", name: "@acedatacloud/openai-openclaw", version: "0.1.0" },
  { scope: "gemini", name: "@acedatacloud/gemini-openclaw", version: "0.1.0" },
])("stages only the $scope archive for a scoped release", ({ scope, name, version }) => {
  const root = mkdtempSync(join(tmpdir(), "serp-release-scope-"));
  try {
    const packages = join(root, "packages");
    const source = join(root, "source", "package");
    const output = join(root, "selected");
    mkdirSync(packages);
    mkdirSync(source, { recursive: true });
    const pack = (name: string, version: string) => {
      writeFileSync(join(source, "package.json"), JSON.stringify({ name, version }));
      const archive = `${name.slice(1).replace("/", "-")}-${version}.tgz`;
      execFileSync("tar", ["-czf", join(packages, archive), "-C", join(root, "source"), "package"]);
      return archive;
    };
    const selected = pack(name, version);
    pack("@acedatacloud/openclaw-provider", "2026.11.30");
    if (scope !== "webextrator") pack("@acedatacloud/webextrator-openclaw", "0.1.0");
    execFileSync(process.execPath, ["scripts/publish-release-artifacts.mjs", packages, "--stage", output], {
      cwd: resolve("."),
      env: { ...process.env, NPM_RELEASE_SCOPE: scope },
    });
    expect(readdirSync(output)).toEqual([selected]);
    expect(readFileSync(join(output, selected))).toEqual(readFileSync(join(packages, selected)));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

it.each(["gpt-image", "seedream", "nano-banana", "suno", "happyhorse", "shorturl", "localization", "glm", "kimi", "deepseek", "claude", "openai", "gemini"])("accepts the exact %s tag in the existing-release recovery workflow", scope => {
  const workflow = readFileSync(".github/workflows/publish-existing-release.yml", "utf8");
  const choices = workflow.match(/options: \[([^\]]+)\]/)?.[1].split(",").map(item => item.trim());
  expect(choices).toContain(scope);
  const check = workflow.match(/node -e '([\s\S]*?)'/)?.[1];
  expect(check).toBeDefined();
  const run = (tag: string) => execFileSync(process.execPath, ["-e", check!], {
    env: { ...process.env, NPM_RELEASE_SCOPE: scope, RELEASE_TAG: tag },
    stdio: "pipe",
  });
  expect(() => run(`${scope}-v0.1.0`)).not.toThrow();
  expect(() => run("v2026.12.3")).toThrow();
  expect(() => run("tripo-v0.1.0")).toThrow();
});
