import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("recovery accepts stable and preview provider tags only", () => {
  const workflow = readFileSync(".github/workflows/publish-existing-release.yml", "utf8");
  const choices = workflow.match(/options: \[([^\]]+)\]/)?.[1].split(",").map(item => item.trim());
  expect(choices).toEqual(["provider"]);
  const check = workflow.match(/node -e '([\s\S]*?)'/)?.[1];
  expect(check).toBeDefined();
  const run = (tag: string, scope = "provider") => execFileSync(process.execPath, ["-e", check!], {
    env: { ...process.env, NPM_RELEASE_SCOPE: scope, RELEASE_TAG: tag },
    stdio: "pipe",
  });
  expect(() => run("v2026.12.3")).not.toThrow();
  expect(() => run("v2026.12.6-llm.1")).not.toThrow();
  expect(() => run("v2026.12.3", "fish-audio")).toThrow();
  expect(() => run("tripo-v0.1.0")).toThrow();
});
