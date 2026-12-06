// Service contracts belong to the standalone packages during their move to Skills.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PACKAGE_SERVICE_PLUGINS } from "./package-definitions.mjs";

const read = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));
for (const { service, kind } of PACKAGE_SERVICE_PLUGINS) {
  const manifest = read(`service-plugins/${service}/openclaw.plugin.json`);
  const endpoints = kind === "text" ? {} : read(`src/services/contracts/${service}.json`).endpoints;
  const tools = Object.keys(endpoints).filter(name => !name.includes(":")).map(name => `ace_service_${name}`);
  assert.deepEqual(manifest.contracts.tools, tools, `Standalone tool contract drift for ${service}`);
}
console.log(`Verified ${PACKAGE_SERVICE_PLUGINS.length} standalone package contracts.`);
