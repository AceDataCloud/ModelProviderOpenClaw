// Package-only definitions stay out of the runtime registry shipped in older
// standalone archives, whose released version bytes must remain reproducible.
import { SERVICE_PLUGINS, servicePluginContracts } from "../src/service-plugins/definitions.ts";

export { servicePluginContracts };
// Localization remains available as compatibility source during its publication hold.
// All actively maintained standalone services are packaged and published by Skills.
export const PACKAGE_SERVICE_PLUGINS = [
  // Publication stays disabled until WebExtrator's task-safety prerequisites
  // are complete. Runtime behavior remains available for isolated testing.
  ...SERVICE_PLUGINS
    .filter(def => def.service === "localization" || def.service === "webextrator")
    .map(def => def.service === "webextrator" ? { ...def, private: true } : def),
];
