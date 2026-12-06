import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { serviceById } from "../src/services/catalog.js";
import { prepare } from "../src/services/client.js";
import { mapImageRequest, operationModels } from "../src/services/media.js";
import { toolSchema } from "../src/services/tools.js";
import plugin from "../src/service-plugins/seedream.js";
import { registerMediaProviders } from "../src/services/media.js";

const observed = JSON.parse(readFileSync(new URL("./fixtures/seedream-public-models.json", import.meta.url), "utf8"));
const service = serviceById("seedream");
const pro = "doubao-seedream-5-0-pro-260628";
const lite = "doubao-seedream-5-0-lite-260128";
const next = "doubao-seedream-5-5-261028";
const flash = "doubao-seedream-5-0-flash-260915";
const url = "https://example.org/reference.png";

describe("Seedream public model coverage", () => {
  it.each(["seedream_generate_image", "seedream_edit_image"])("exposes the six public models through %s", operation => {
    const endpoint = service.endpoints[operation];
    expect(operationModels(endpoint)).toEqual(observed.models);
    expect((toolSchema(endpoint).properties as any).model.enum).toEqual(observed.models);
  });

  it("keeps the existing Pro default while exposing the three decomposition models", () => {
    const endpoint = service.endpoints.seedream_decompose_image;
    expect((toolSchema(endpoint).properties as any).model.enum).toEqual(observed.decomposition_models);
    expect(prepare(service, "seedream_decompose_image", { image: url }).body).toMatchObject({ model: pro, image: url, layer_decomposition: true });
  });

  it.each([next, flash])("preserves %s for native generation and editing", model => {
    for (const edit of [false, true]) {
      const input = { buffer: Buffer.from("fixture image"), mimeType: "image/png" };
      const mapped = mapImageRequest("seedream", {
        provider: "ace-seedream", model, cfg: {}, prompt: "fixture", size: "1K", count: 1,
        ...(edit ? { inputImages: [input] } : {}),
      });
      const body = prepare(service, mapped.tool, mapped.params).body;
      expect(body).toMatchObject({ model, prompt: "fixture", size: "1K", async: true });
      expect(body).not.toHaveProperty("stream");
      if (edit) expect(body.image).toEqual([`data:image/png;base64,${input.buffer.toString("base64")}`]);
    }
  });

  it("passes 5.5 layer options and Flash selection without changing models", () => {
    const nextBody = prepare(service, "seedream_decompose_image", { model: next, image: url, layer_decomposition_options: { max_images: 4, text_recognition: true } }).body;
    expect(nextBody).toMatchObject({ model: next, image: url, size: "auto", layer_decomposition: true, layer_decomposition_options: { max_images: 4, text_recognition: true } });
    expect(nextBody).not.toHaveProperty("stream");
    expect(prepare(service, "seedream_decompose_image", { model: flash, image: url, size: "1K" }).body).toMatchObject({ model: flash, image: url, layer_decomposition: true });
  });

  it("rejects unsupported image sets, sizes and decomposition combinations", () => {
    const generate = (input: Record<string, unknown>) => prepare(service, "seedream_generate_image", { prompt: "fixture", ...input });
    const decompose = (input: Record<string, unknown>) => prepare(service, "seedream_decompose_image", { image: url, ...input });
    expect(() => generate({ model: next, size: "4K" })).toThrow();
    expect(() => generate({ model: flash, sequential_image_generation: "auto" })).toThrow();
    expect(() => generate({ model: next, image: Array(11).fill(url) })).toThrow();
    expect(() => decompose({ model: next, image: [url, url] })).toThrow();
    expect(() => decompose({ model: flash, layer_decomposition_options: { max_images: 4 } })).toThrow();
    expect(() => decompose({ model: lite })).toThrow();
  });

  it("preserves transparent-mode requirements and PNG output", () => {
    expect(prepare(service, "seedream_generate_image", { model: next, prompt: "fixture", background: "transparent" }).body).toMatchObject({ model: next, background: "transparent", output_format: "png" });
    for (const model of [pro, flash]) {
      expect(() => prepare(service, "seedream_generate_image", { model, prompt: "fixture", background: "transparent" })).toThrow();
      expect(prepare(service, "seedream_edit_image", { model, prompt: "fixture", image: url, background: "transparent" }).body).toMatchObject({ model, image: url, output_format: "png" });
    }
    expect(() => prepare(service, "seedream_generate_image", { model: flash, prompt: "fixture", background: "auto" })).toThrow();
  });

  it("keeps supported Lite image groups within the API's combined limit", () => {
    const mapped = mapImageRequest("seedream", { provider: "ace-seedream", model: lite, cfg: {}, prompt: "fixture", count: 3 });
    expect(prepare(service, mapped.tool, mapped.params).body).toMatchObject({ model: lite, sequential_image_generation: "auto", sequential_image_generation_options: { max_images: 3 } });
    expect(() => prepare(service, "seedream_edit_image", { model: lite, prompt: "fixture", image: Array(14).fill(url), sequential_image_generation: "auto", sequential_image_generation_options: { max_images: 2 } })).toThrow();
    const unsupported = mapImageRequest("seedream", { provider: "ace-seedream", model: next, cfg: {}, prompt: "fixture", count: 2 });
    expect(() => prepare(service, unsupported.tool, unsupported.params)).toThrow();
  });

  it.each([[plugin.register!, "ace-seedream"], [registerMediaProviders, "acedatacloud-seedream"]] as const)("registers the same public models and native capabilities for %s", (register, id) => {
    const providers: any[] = [];
    const catalogs: any[] = [];
    const api = new Proxy({ registerImageGenerationProvider: (p: any) => providers.push(p), registerModelCatalogProvider: (c: any) => catalogs.push(c) }, { get: (target, key) => (target as any)[key] ?? (() => {}) }) as any;
    register(api);
    const provider = providers.find(p => p.id === id);
    expect(provider.models).toEqual(observed.models);
    expect(provider.capabilities.generate.maxCount).toBe(15);
    expect(provider.capabilities.edit).toMatchObject({ enabled: true, supportsSize: true, supportsResolution: true, maxCount: 15, maxInputImages: 14 });
    expect(provider.capabilities.edit.maxInputImagesByModel[next]).toBe(10);
    expect(provider.capabilities.edit.maxInputImagesByModel[flash]).toBe(10);
    expect(provider.capabilities.output.backgroundsByModel[flash]).toEqual(["transparent", "opaque"]);
    expect(catalogs.find(c => c.provider === id).staticCatalog().map((entry: any) => entry.model)).toEqual(observed.models);
  });

  it("submits the selected new model in a standalone provider request", async () => {
    const providers: any[] = [];
    const api = new Proxy({ registerImageGenerationProvider: (p: any) => providers.push(p) }, { get: (target, key) => (target as any)[key] ?? (() => {}) }) as any;
    plugin.register!(api);
    const fetchFn = vi.fn().mockResolvedValue(Response.json({ error: "fixture" }, { status: 400 }));
    vi.stubGlobal("fetch", fetchFn);
    try {
      await expect(providers[0].generateImage({ provider: "ace-seedream", model: next, prompt: "fixture", size: "1K", count: 1, cfg: { plugins: { entries: { "ace-seedream": { config: { apiKey: "fixture-key" } } } } } })).rejects.toThrow("HTTP 400");
      expect(fetchFn).toHaveBeenCalledTimes(1);
      const [, init] = fetchFn.mock.calls[0];
      expect(init.redirect).toBe("error");
      expect(JSON.parse(init.body)).toMatchObject({ model: next, prompt: "fixture", size: "1K", async: true });
    } finally { vi.unstubAllGlobals(); }
  });
});
