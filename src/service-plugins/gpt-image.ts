import { SERVICE_PLUGINS } from "./definitions.js";
import { createServicePlugin } from "./entry.js";

const def = SERVICE_PLUGINS.find(definition => definition.service === "gpt-image")!;
export default createServicePlugin(def);
