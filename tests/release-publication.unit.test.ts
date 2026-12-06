import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, it } from "vitest";

const script = resolve("scripts/publish-release-artifacts.mjs");

function fixture(providerVersion = "2026.12.3") {
  const root = mkdtempSync(join(tmpdir(), "openclaw-release-"));
  const packages = join(root, "packages");
  const source = join(root, "source", "package");
  const services = join(root, "services");
  const run = join(root, "run");
  const bin = join(root, "bin");
  for (const dir of [packages, source, services, run, bin])
    mkdirSync(dir, { recursive: true });
  const pack = (name: string, version: string) => {
    writeFileSync(
      join(source, "package.json"),
      JSON.stringify({ name, version }),
    );
    const file = `${name.slice(1).replace("/", "-")}-${version}.tgz`;
    execFileSync("tar", [
      "-czf",
      join(packages, file),
      "-C",
      join(root, "source"),
      "package",
    ]);
    return file;
  };
  const provider = pack("@acedatacloud/openclaw-provider", providerVersion);
  const service = pack("@acedatacloud/acemusic-openclaw", "0.2.1");
  mkdirSync(join(services, "acemusic"));
  writeFileSync(
    join(services, "acemusic", "package.json"),
    JSON.stringify({ name: "@acedatacloud/acemusic-openclaw" }),
  );
  const integrity = `sha512-${createHash("sha512")
    .update(readFileSync(join(packages, provider)))
    .digest("base64")}`;
  const marker = join(root, "published");
  const npm = join(bin, "npm");
  writeFileSync(
    npm,
    `#!/bin/sh
if [ "$1" = view ]; then
  if [ "$FAKE_MODE" = mismatch ]; then echo '{"integrity":"sha512-other"}'; exit 0; fi
  if [ "$FAKE_MODE" = previously-accepted ]; then
    if [ ! -f "$FAKE_MARKER.viewed" ]; then touch "$FAKE_MARKER.viewed"; echo '{"error":{"code":"E404"}}'; exit 1; fi
    printf '{"integrity":"%s"}' "$FAKE_INTEGRITY"; exit 0
  fi
  if [ "$FAKE_MODE" = already ] || [ -f "$FAKE_MARKER" ]; then printf '{"integrity":"%s"}' "$FAKE_INTEGRITY"; exit 0; fi
  echo '{"error":{"code":"E404"}}'; exit 1
fi
if [ "$1" = publish ]; then echo "$*" > "$FAKE_MARKER.args"; echo publish >> "$FAKE_MARKER"; exit 0; fi
exit 2
`,
  );
  chmodSync(npm, 0o755);
  const env = {
    ...process.env,
    PATH: `${bin}:${process.env.PATH}`,
    NODE_AUTH_TOKEN: "fixture",
    NPM_RELEASE_SCOPE: "provider",
    RELEASE_SERVICES_ROOT: services,
    FAKE_INTEGRITY: integrity,
    FAKE_MARKER: marker,
  };
  return { root, packages, services, run, provider, service, marker, env };
}

it("stages only the provider for a provider release while retaining explicit all scope", () => {
  const f = fixture();
  try {
    const selected = join(f.root, "provider-selected");
    execFileSync(process.execPath, [script, f.packages, "--stage", selected], {
      cwd: f.run,
      env: f.env,
    });
    expect(readdirSync(selected)).toEqual([f.provider]);
    const all = join(f.root, "all-selected");
    execFileSync(process.execPath, [script, f.packages, "--stage", all], {
      cwd: f.run,
      env: { ...f.env, NPM_RELEASE_SCOPE: "all" },
    });
    expect(readdirSync(all).sort()).toEqual([f.provider, f.service].sort());
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

it("publishes an LLM preview on its own npm tag", () => {
  const f = fixture("2026.12.6-llm.1");
  try {
    execFileSync(process.execPath, [script, f.packages], { cwd: f.run, env: f.env });
    expect(readFileSync(f.marker + ".args", "utf8")).toContain("--tag llm-preview");
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

it("can publish through OIDC without a registry token and backfill without moving latest", () => {
  const f = fixture();
  try {
    execFileSync(process.execPath, [script, f.packages], {
      cwd: f.run,
      env: { ...f.env, NODE_AUTH_TOKEN: "", GITHUB_ACTIONS: "true", ACTIONS_ID_TOKEN_REQUEST_URL: "https://example.test", ACTIONS_ID_TOKEN_REQUEST_TOKEN: "fixture", NPM_PROVIDER_CURRENT: "false" },
    });
    expect(readFileSync(f.marker + ".args", "utf8")).toContain("--tag backfill");
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

it("records the conflicting identity and never republishes different existing bytes", () => {
  const f = fixture();
  try {
    const result = spawnSync(process.execPath, [script, f.packages], {
      cwd: f.run,
      env: { ...f.env, FAKE_MODE: "mismatch" },
      encoding: "utf8",
    });
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain(
      "@acedatacloud/openclaw-provider@2026.12.3: existing npm version has different artifact bytes",
    );
    const [receipt] = JSON.parse(
      readFileSync(join(f.run, "npm-publication-receipt.json"), "utf8"),
    );
    expect(receipt.state).toBe("preflight-failed");
    expect(receipt.error).toContain(receipt.spec);
    expect(existsSync(f.marker)).toBe(false);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

it.each(["already", "absent"])(
  "publishes at most once and verifies the %s version",
  (mode) => {
    const f = fixture();
    try {
      execFileSync(process.execPath, [script, f.packages], {
        cwd: f.run,
        env: { ...f.env, FAKE_MODE: mode },
      });
      const [receipt] = JSON.parse(
        readFileSync(join(f.run, "npm-publication-receipt.json"), "utf8"),
      );
      expect(receipt.state).toBe("verified");
      if (mode === "already") expect(existsSync(f.marker)).toBe(false);
      else expect(readFileSync(f.marker, "utf8")).toBe("publish\n");
    } finally {
      rmSync(f.root, { recursive: true, force: true });
    }
  },
);

it("does not re-upload a previously accepted version while npm indexing catches up", () => {
  const f = fixture();
  try {
    execFileSync(process.execPath, [script, f.packages], {
      cwd: f.run,
      env: { ...f.env, FAKE_MODE: "previously-accepted", NPM_ALREADY_SUBMITTED: "@acedatacloud/openclaw-provider@2026.12.3" },
    });
    const [receipt] = JSON.parse(readFileSync(join(f.run, "npm-publication-receipt.json"), "utf8"));
    expect(receipt.state).toBe("verified");
    expect(existsSync(f.marker)).toBe(false);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});
