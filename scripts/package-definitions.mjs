// Package-only definitions stay out of the runtime registry shipped in older
// standalone archives, whose released version bytes must remain reproducible.
import { SERVICE_PLUGINS, servicePluginContracts } from "../src/service-plugins/definitions.ts";

export { servicePluginContracts };
// Suno is maintained in Skills. The shared runtime registry remains embedded in
// existing sibling archives, so filter at the packaging boundary.
export const PACKAGE_SERVICE_PLUGINS = [
  // Publication stays disabled until WebExtrator's task-safety prerequisites
  // are complete. Runtime behavior remains available for isolated testing.
  ...SERVICE_PLUGINS
    .filter(def => def.service !== "suno" && def.kind !== "text")
    .map(def => def.service === "webextrator" ? { ...def, private: true } : def),
];
