import { GENERATED_CHAT_MODELS } from "./generated-catalog.js";

const endpoint = "https://platform.acedata.cloud/api/v1/models/catalog/?modality=chat";
const protocols = {
  "anthropic-messages": "messages",
  "openai-completions": "chat_completions",
  "openai-responses": "responses",
} as const;

type CatalogItem = {
  id: string;
  endpoints?: { protocol: string; image_input_modes?: unknown }[];
};

/** Only override input for reviewed IDs, on their exact streaming protocol.
 * A missing field means an older directory. An empty list withdraws support.
 */
export async function readImageInputs(): Promise<Map<string, boolean>> {
  try {
    const response = await fetch(endpoint, {
      redirect: "error",
      credentials: "omit",
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) return new Map();
    const { items } = (await response.json()) as { items: CatalogItem[] };
    const byId = new Map(items.map((item) => [item.id, item]));
    const inputs = new Map<string, boolean>();
    for (const { id, api } of GENERATED_CHAT_MODELS) {
      const modes = byId.get(id)?.endpoints?.find(
        (entry) => entry.protocol === protocols[api],
      )?.image_input_modes;
      if (Array.isArray(modes) && modes.every((m) => m === "sync" || m === "stream")) {
        inputs.set(id, modes.includes("stream"));
      }
    }
    return inputs;
  } catch {
    // The package remains usable offline and during directory upgrades.
    return new Map();
  }
}

export function modelInput(
  model: { id: string; input: Array<"text" | "image"> },
  overrides?: ReadonlyMap<string, boolean>,
): Array<"text" | "image"> {
  const enabled = overrides?.get(model.id);
  if (enabled === undefined) return [...model.input];
  return enabled ? ["text", "image"] : ["text"];
}
