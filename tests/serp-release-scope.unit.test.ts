import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, it } from "vitest";

it("stages only the Google Search archive for a scoped release", () => {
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
    const serp = pack("@acedatacloud/serp-openclaw", "0.1.1");
    pack("@acedatacloud/openclaw-provider", "2026.11.30");
    execFileSync(process.execPath, ["scripts/publish-release-artifacts.mjs", packages, "--stage", output], {
      cwd: resolve("."),
      env: { ...process.env, NPM_RELEASE_SCOPE: "google-search" },
    });
    expect(readdirSync(output)).toEqual([serp]);
    expect(readFileSync(join(output, serp))).toEqual(readFileSync(join(packages, serp)));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
