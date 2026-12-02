import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, it } from "vitest";

it.each([
  { scope: "google-search", name: "@acedatacloud/serp-openclaw", version: "0.1.1" },
  { scope: "minimax", name: "@acedatacloud/minimax-openclaw", version: "0.1.1" },
  { scope: "shorturl", name: "@acedatacloud/shorturl-openclaw", version: "0.1.0" },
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
