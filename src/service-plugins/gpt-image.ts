import type { OpenClawPluginApi } from "openclaw/plugin-sdk/plugin-entry";
import { serviceById } from "../services/catalog.js";
import { ServiceClient } from "../services/client.js";
import { downloadAsset, mapImageRequest } from "../services/media.js";
import { SERVICE_PLUGINS } from "./definitions.js";
import { createServicePlugin, resolveStandaloneKey } from "./entry.js";

type ImageProvider = Parameters<OpenClawPluginApi["registerImageGenerationProvider"]>[0];
const def = SERVICE_PLUGINS.find(definition => definition.service === "gpt-image")!;

// For Nano Banana, JSON image URLs are supported, but inline image bytes must
// be sent as multipart files. Keep the requested model and billing fields intact.
const nanoEditFetch: typeof fetch = async (input, init) => {
  const url = new URL(typeof input === "string" || input instanceof URL ? input : input.url);
  if (url.pathname !== "/openai/images/edits" || typeof init?.body !== "string") return fetch(input, init);
  const body = JSON.parse(init.body) as Record<string, unknown>;
  const images = Array.isArray(body.image) ? body.image : [body.image];
  if (!String(body.model).startsWith("nano-banana") || !images.some(image => typeof image === "string" && image.startsWith("data:"))) return fetch(input, init);
  const form = new FormData();
  for (const [name, value] of Object.entries(body)) {
    if (name !== "image") form.append(name, typeof value === "object" ? JSON.stringify(value) : String(value));
  }
  for (const [index, image] of images.entries()) {
    if (typeof image !== "string") throw new Error("An image reference must be a URL or image data URL.");
    if (!image.startsWith("data:")) { form.append("image", image); continue; }
    const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(image);
    if (!match) throw new Error("Input images must be PNG/JPEG/WebP data URLs.");
    const bytes = Uint8Array.from(Buffer.from(match[2], "base64"));
    if (!bytes.length) throw new Error("Input images must not be empty.");
    form.append("image", new Blob([bytes], { type: match[1] }), `image-${index}.${match[1].slice(6)}`);
  }
  const headers = new Headers(init.headers); headers.delete("content-type");
  return fetch(input, { ...init, headers, body: form });
};

function prepareImageProvider(provider: ImageProvider, api: OpenClawPluginApi): void {
  const models = provider.models ?? [];
  const noGptOutputControls = models.filter(model => !model.startsWith("gpt-image-"));
  provider.capabilities.edit = { ...provider.capabilities.edit, supportsSize: true, maxCount: 10, maxInputImages: 16 };
  provider.capabilities.output = {
    qualities: ["auto", "low", "medium", "high"],
    qualitiesByModel: Object.fromEntries([
      ...models.filter(model => /^gpt-image-2\.[56]-(flare|sunburst)(:(official|reverse))?$/.test(model))
        .map(model => [model, ["auto", "low", "medium", "high", "xhigh", "max"]]),
      ...noGptOutputControls.map(model => [model, []]),
    ]),
    formats: ["png", "jpeg", "webp"],
    formatsByModel: Object.fromEntries(noGptOutputControls.map(model => [model, []])),
    backgrounds: ["transparent", "opaque", "auto"],
    backgroundsByModel: Object.fromEntries(noGptOutputControls.map(model => [model, []])),
  };
  const original = provider.generateImage.bind(provider);
  provider.generateImage = async req => {
    if (!req.model.startsWith("nano-banana") || !req.inputImages?.length) return original(req);
    const mapped = mapImageRequest("gpt-image", req);
    const result = await new ServiceClient(await resolveStandaloneKey(def, api, req.cfg), nanoEditFetch)
      .complete(serviceById("gpt-image"), mapped.tool, mapped.params, req.timeoutMs ?? 600_000);
    if (!result.media_urls.length) throw new Error(`No image output in completed task ${result.task_id}.`);
    let images: Array<{ buffer: Buffer; mimeType: string }>;
    try { images = await Promise.all(result.media_urls.map(url => downloadAsset(url, "image"))); }
    catch { throw new Error(`Image task ${result.task_id || result.trace_id} completed but media delivery failed. Retrieve this task; do not regenerate.`); }
    return { images, model: req.model, metadata: { status: result.status, taskId: result.task_id, traceId: result.trace_id } };
  };
}

const plugin = createServicePlugin(def);
const register = plugin.register!;
plugin.register = api => register(new Proxy(api, {
  get(target, property, receiver) {
    if (property === "registerImageGenerationProvider") return (provider: ImageProvider) => {
      prepareImageProvider(provider, target);
      target.registerImageGenerationProvider(provider);
    };
    const value = Reflect.get(target, property, receiver);
    return typeof value === "function" ? value.bind(target) : value;
  },
}));
export default plugin;
