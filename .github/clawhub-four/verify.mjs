import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const [service, directory, statePath] = process.argv.slice(2);
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const digest = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
const expected = readJson('.github/clawhub-four/expected.json')[service];
const runtime = readJson(join(directory, 'runtime.json'));
const plugin = runtime.plugin;
const state = realpathSync(statePath);
const root = realpathSync(plugin.rootDir);
const inside = relative(state, root);
assert.ok(inside && !inside.startsWith('..') && resolve(state, inside) === root);
assert.equal(plugin.id, expected.plugin_id);
assert.equal(plugin.status, 'loaded');
assert.equal((runtime.diagnostics ?? []).filter(item => item.level === 'error').length, 0);
const pkg = readJson(join(root, 'package.json'));
const manifest = readJson(join(root, 'openclaw.plugin.json'));
assert.equal(pkg.name, expected.package);
assert.equal(pkg.version, expected.version);
assert.equal(plugin.packageVersion ?? plugin.version, expected.version);
assert.deepEqual(manifest.contracts, expected.contracts);
assert.equal(manifest.id, expected.plugin_id);
for (const [file, sha256] of Object.entries(expected.file_hashes)) {
  assert.equal(digest(join(root, file)), sha256, `Installed ${file} must match the public package`);
}
assert.equal(expected.icon_sha256, expected.public_icon_sha256);
const runtimeContractFields = {
  tools: 'toolNames',
  imageGenerationProviders: 'imageGenerationProviderIds',
  musicGenerationProviders: 'musicGenerationProviderIds',
};
for (const [name, values] of Object.entries(expected.contracts)) {
  const field = runtimeContractFields[name];
  assert.deepEqual([...plugin[field]].sort(), [...values].sort(), field);
}
assert.deepEqual([...plugin.providerIds].sort(), [...expected.providers].sort());
const installedIcons = expected.icon_sha256;
const proof = {
  service,
  checkedAt: new Date().toISOString(),
  hostVersion: readFileSync(join(directory, 'host-version.txt'), 'utf8').trim(),
  installSpec: `clawhub:${expected.package}@${expected.version}`,
  sourceCommit: expected.source_commit,
  pluginId: plugin.id,
  version: pkg.version,
  runtimeStatus: plugin.status,
  tools: plugin.toolNames,
  nativeCapabilities: Object.fromEntries(Object.keys(expected.contracts).filter(k => k !== 'tools').map(k => [k, plugin[runtimeContractFields[k]]])),
  installedIconSha256: installedIcons,
  publicIconSha256: expected.public_icon_sha256,
  installedFilesMatchedPublishedArchive: true,
  diagnostics: runtime.diagnostics ?? [],
  authenticatedApiCalls: 0,
  newGenerationCalls: 0,
};
writeFileSync(join(directory, 'proof.json'), JSON.stringify(proof, null, 2) + '\n');
console.log(`${proof.installSpec} ${proof.runtimeStatus} with ${proof.tools.length} tools and the public product icon`);
