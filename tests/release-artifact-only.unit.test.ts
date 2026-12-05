import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

const workflow = readFileSync(".github/workflows/release.yml", "utf8");
const block = workflow.match(/- name: Check npm publishing availability[\s\S]*?        run: \|\n([\s\S]*?)(?=\n      - name: Publish to npm)/)?.[1];
if (!block) throw new Error("Missing npm availability step");
const script = block.replace(/^ {10}/gm, "");

function run(scope: string, event: string, skip: string, token: string) {
  const dir = mkdtempSync(join(tmpdir(), "provider-release-mode-"));
  try {
    const output = join(dir, "output");
    const summary = join(dir, "summary");
    execFileSync("bash", ["-c", script], {
      env: { ...process.env, RELEASE_SCOPE: scope, GITHUB_EVENT_NAME: event, SKIP_NPM: skip,
        NODE_AUTH_TOKEN: token, GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: summary },
      stdio: "pipe",
    });
    return readFileSync(output, "utf8");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

it("skips npm only for an explicitly dispatched provider release", () => {
  expect(run("provider", "workflow_dispatch", "true", "fixture-token")).toContain("available=false");
  expect(() => run("all", "workflow_dispatch", "true", "fixture-token")).toThrow();
  expect(() => run("suno", "workflow_dispatch", "true", "fixture-token")).toThrow();
  expect(() => run("provider", "push", "true", "fixture-token")).toThrow();
});

it("preserves the default token and missing-token behavior", () => {
  expect(run("provider", "workflow_dispatch", "false", "fixture-token")).toContain("available=true");
  expect(run("", "push", "", "fixture-token")).toContain("available=true");
  expect(run("provider", "workflow_dispatch", "false", "")).toContain("available=false");
});
