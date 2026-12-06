import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, it } from "vitest";

const helper = resolve("scripts/provider-release.py");
function python(code: string, ...argv: string[]) {
  return execFileSync("python3", ["-c", "import runpy,sys; from pathlib import Path; from datetime import date; m=runpy.run_path(sys.argv[1]); " + code, helper, ...argv], { encoding: "utf8" }).trim();
}

it("assigns monotonic calendar versions including multiple builds and month rollover", () => {
  const code = "print(m['release_version'](sys.argv[2],sys.argv[3],date.fromisoformat(sys.argv[4])))";
  expect(python(code, "2026.12.8", "2026.12.8", "2026-12-06")).toBe("2026.12.9");
  expect(python(code, "2026.12.31", "2026.12.8", "2026-12-06")).toBe("2027.1.1");
  expect(python(code, "2026.12.8", "2026.12.10", "2026-12-06")).toBe("2026.12.10");
  expect(python(code, "2026.12.8", "2026.12.8", "2027-01-02")).toBe("2027.1.2");
});

it("compares package contents independently of archive layout and assigned version", () => {
  const dir = mkdtempSync(join(tmpdir(), "provider-fingerprint-"));
  function archive(version: string, entry: string) {
    const out = mkdtempSync(join(dir, "build-"));
    const pkg = join(out, "package");
    mkdirSync(pkg);
    writeFileSync(join(pkg, "package.json"), JSON.stringify({ name: "@acedatacloud/openclaw-provider", version }));
    writeFileSync(join(pkg, "openclaw.plugin.json"), JSON.stringify({ id: "acedatacloud", version }));
    writeFileSync(join(pkg, "index.js"), entry);
    const file = join(out, `acedatacloud-openclaw-provider-${version}.tgz`);
    execFileSync("tar", ["-czf", file, "-C", out, "package"], { env: { ...process.env, COPYFILE_DISABLE: "1" } });
    return file;
  }
  const compare = "print(m['fingerprint'](sys.argv[2])==m['fingerprint'](sys.argv[3]))";
  try {
    const a = archive("2026.12.8", "old");
    expect(python(compare, a, archive("2026.12.9", "old"))).toBe("True");
    expect(python(compare, a, archive("2026.12.8", "new"))).toBe("False");
    expect(() => python("m['verify_archive'](Path(sys.argv[2]),'2026.12.8','sha256:wrong')", a)).toThrow();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it("submits a missing ClawHub version only with a matching workflow commit", () => {
  const code =
    "m['claw'].__globals__.update(claw_read=lambda url: None, outputs=lambda **v: print(v['publish'])); " +
    "m['claw']('2026.12.9','sha256:archive','old-commit',True,workflow_sha=sys.argv[2])";
  expect(python(code, "old-commit").split("\n").at(-1)).toBe("true");
  expect(() => python(code, "new-commit")).toThrow(/needs a package maintainer to backfill/);
});

it("verifies an already accepted release without matching the newer workflow commit", () => {
  const code = [
    "g=m['claw'].__globals__",
    "g.update(claw_read=lambda url: {'state':'pending'} if url.endswith('/publication') else None, outputs=lambda **v: print(v['publish']))",
    "m['claw']('2026.12.9','sha256:archive','old-commit',True,workflow_sha='new-commit')",
    "responses=iter([None,{'state':'pending'},{'version':{'artifact':{'sha256':'archive'},'verification':{'sourceCommit':'old-commit'}}},{'package':{'latestVersion':'2026.12.9'}}])",
    "g.update(claw_read=lambda url: next(responses))",
    "g['time'].sleep=lambda delay: None",
    "m['claw']('2026.12.9','sha256:archive','old-commit',True,wait=True)",
  ].join("; ");
  expect(python(code).split("\n").filter(line => line === "false")).toHaveLength(2);
});
