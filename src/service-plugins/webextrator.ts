import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";
import { registerServiceTools } from "../services/tools.js";
import { SERVICE_PLUGINS } from "./definitions.js";
import { configuredServiceKey } from "./entry.js";

const def = SERVICE_PLUGINS.find(plugin => plugin.service === "webextrator")!;

export default definePluginEntry({
  id: def.id,
  name: `${def.label} by Ace Data Cloud`,
  description: "Render or extract a public webpage and retrieve the original task through Ace Data Cloud.",
  register(api) {
    registerServiceTools(api, {
      services: [def.service], prefix: "ace_service_",
      resolveKey: async (_service, cfg) => {
        const key = configuredServiceKey(def, cfg);
        if (!key) throw new Error(`Configure ${def.envVar} or plugins.entries.${def.id}.config.apiKey.`);
        return key;
      },
    });
  },
});
