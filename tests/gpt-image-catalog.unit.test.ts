import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { serviceById } from "../src/services/catalog.js";
import { mapImageRequest, operationModels } from "../src/services/media.js";
import { prepare } from "../src/services/client.js";
import { toolSchema } from "../src/services/tools.js";
import plugin from "../src/service-plugins/gpt-image.js";
import { registerMediaProviders } from "../src/services/media.js";

const observed = JSON.parse(readFileSync(new URL("./fixtures/gpt-image-public-models.json", import.meta.url), "utf8"));
const added = [
  "gpt-image-2.5-flare:reverse", "gpt-image-2.5-sunburst:reverse",
  "gpt-image-2.6-flare", "gpt-image-2.6-flare:official", "gpt-image-2.6-flare:reverse",
  "gpt-image-2.6-sunburst", "gpt-image-2.6-sunburst:official", "gpt-image-2.6-sunburst:reverse",
  "nano-banana-2.1",
];

describe("GPT Image public model coverage", () => {
  it.each([["gpt_image_generate_image", "generate"], ["gpt_image_edit_image", "edit"]] as const)(
    "%s exposes the complete independently checked API inventory at every input surface", (operation, reference) => {
      const endpoint = serviceById("gpt-image").endpoints[operation];
      const expected = observed[reference];
      expect(expected).toHaveLength(24);
      expect((endpoint.schema.properties as { model: { enum: string[] } }).model.enum).toEqual(expected);
      expect(endpoint.properties.model.enum).toEqual(expected);
      expect(endpoint.tool?.input?.find((input: any) => input.name === "model")?.schema?.enum).toEqual(expected);
      expect(operationModels(endpoint)).toEqual(expected);
    },
  );

  it.each(added)("preserves %s, count, quality and size for both generation and edit", (model) => {
    const image = { buffer: Buffer.from("fixture image"), mimeType: "image/png" };
    for (const edit of [false, true]) {
      const mapped = mapImageRequest("gpt-image", {
        provider: "ace-gpt-image", model, cfg: {}, prompt: "fixture", count: 2, size: "1024x1024",
        quality: "high", ...(edit ? { inputImages: [image] } : {}),
      });
      const request = prepare(serviceById("gpt-image"), mapped.tool, mapped.params);
      expect(request.path).toBe(edit ? "/openai/images/edits" : "/openai/images/generations");
      expect(request.body).toMatchObject({ model, n: 2, size: "1024x1024", quality: "high" });
      if (edit) expect(request.body.image).toEqual([`data:image/png;base64,${image.buffer.toString("base64")}`]);
    }
  });

  it("declares the host capabilities needed to retain quality and edit size", () => {
    const providers: any[] = [];
    const api = new Proxy({
      registerImageGenerationProvider: (provider: any) => providers.push(provider),
    }, { get: (target, key) => (target as any)[key] ?? (() => {}) }) as any;
    plugin.register!(api);
    expect(providers).toHaveLength(1);
    const capabilities = providers[0].capabilities;
    expect(capabilities.edit).toMatchObject({ enabled: true, supportsSize: true, maxCount: 10, maxInputImages: 16 });
    expect(capabilities.output.qualities).toEqual(["auto", "low", "medium", "high"]);
    expect(capabilities.output.qualitiesByModel["gpt-image-2.6-flare:reverse"]).toContain("xhigh");
    expect(capabilities.output.qualitiesByModel["gpt-image-2.5-sunburst:official"]).toContain("max");
    expect(capabilities.output.qualitiesByModel["nano-banana-2.1"]).toEqual([]);
  });

  it("declares the same GPT Image capabilities for the all-services provider", () => {
    const providers: any[] = [];
    const catalogs: any[] = [];
    const api = new Proxy({
      registerImageGenerationProvider: (provider: any) => providers.push(provider),
      registerModelCatalogProvider: (catalog: any) => catalogs.push(catalog),
    }, { get: (target, key) => (target as any)[key] ?? (() => {}) }) as any;
    registerMediaProviders(api);
    const provider = providers.find(p => p.id === "acedatacloud-gpt-image");
    expect(provider.models).toEqual(observed.generate);
    expect(provider.capabilities.edit).toMatchObject({ enabled: true, supportsSize: true, maxCount: 10, maxInputImages: 16 });
    expect(provider.capabilities.output.qualitiesByModel["gpt-image-2.6-flare:reverse"]).toContain("xhigh");
    expect(provider.capabilities.output.formatsByModel["nano-banana-2.1"]).toEqual([]);
    expect(provider.capabilities.output.backgroundsByModel["nano-banana-2.1"]).toEqual([]);
    const nativeCatalog = catalogs.find(c => c.provider === provider.id).staticCatalog();
    expect(nativeCatalog.find((item: any) => item.model === "gpt-image-2.6-flare").capabilities).toEqual(provider.capabilities);
  });

  it.each(["gpt_image_generate_image", "gpt_image_edit_image"])("keeps current 2.6 controls on %s and rejects invalid combinations", operation => {
    const service = serviceById("gpt-image");
    const edit = operation === "gpt_image_edit_image";
    const base = { model: "gpt-image-2.6-flare:official", prompt: "fixture", ...(edit ? { image: ["https://example.test/a.png"] } : {}) };
    const tool = toolSchema(service.endpoints[operation]);
    expect(tool.properties).toHaveProperty("complexity");
    expect(tool.properties).toHaveProperty("frame_count");
    expect(tool.properties).toHaveProperty("frame_duration_ms");
    const gif = prepare(service, operation, { ...base, quality: "max", output_format: "gif", complexity: "high", frame_count: 9, frame_duration_ms: 200 });
    expect(gif.body).toMatchObject({ ...base, quality: "max", output_format: "gif", complexity: "high", frame_count: 9, frame_duration_ms: 200 });
    expect(gif.body).not.toHaveProperty("size");
    expect(() => prepare(service, operation, { ...base, model: "gpt-image-2", quality: "max" })).toThrow();
    expect(() => prepare(service, operation, { ...base, model: "gpt-image-2.5-flare", output_format: "gif" })).toThrow();
    expect(() => prepare(service, operation, { ...base, frame_count: 9 })).toThrow();
    expect(() => prepare(service, operation, { ...base, output_format: "gif", frame_count: 17 })).toThrow();
    if (edit) {
      expect(tool.properties).toHaveProperty("markup");
      expect(prepare(service, operation, { ...base, markup: { image_url: "https://example.test/markup.png" } }).body.markup).toEqual({ image_url: "https://example.test/markup.png" });
      expect(() => prepare(service, operation, { ...base, output_format: "gif", markup: "https://example.test/markup.png" })).toThrow();
    }
  });

  it("uploads native Nano Banana edit bytes as files while preserving billing fields", async () => {
    const image = { buffer: Buffer.from("fixture image"), mimeType: "image/png" };
    const providers: any[] = [];
    const api = new Proxy({ registerImageGenerationProvider: (provider: any) => providers.push(provider) },
      { get: (target, key) => (target as any)[key] ?? (() => {}) }) as any;
    plugin.register!(api);
    const fetchFn = vi.fn().mockResolvedValue(Response.json({ error: "fixture" }, { status: 400 }));
    vi.stubGlobal("fetch", fetchFn);
    try {
      await expect(providers[0].generateImage({ provider: "ace-gpt-image", model: "nano-banana-2.1", prompt: "fixture", count: 2, size: "1536x1024", inputImages: [image], cfg: { plugins: { entries: { "ace-gpt-image": { config: { apiKey: "fixture-key" } } } } } })).rejects.toThrow("HTTP 400");
      expect(fetchFn).toHaveBeenCalledTimes(1);
      const [, init] = fetchFn.mock.calls[0];
      expect(init.redirect).toBe("error");
      expect(init.headers.get("content-type")).toBeNull();
      expect(init.body).toBeInstanceOf(FormData);
      expect(Object.fromEntries([...init.body.entries()].filter(([name]) => name !== "image"))).toMatchObject({ model: "nano-banana-2.1", prompt: "fixture", n: "2", size: "1536x1024", async: "true" });
      const uploaded = init.body.get("image") as File;
      expect(uploaded.type).toBe("image/png");
      expect(Buffer.from(await uploaded.arrayBuffer())).toEqual(image.buffer);
    } finally { vi.unstubAllGlobals(); }
  });

  it("uploads collection Nano Banana edit bytes as files without dropping request options", async () => {
    const image = { buffer: Buffer.from("fixture image"), mimeType: "image/png" };
    const providers: any[] = [];
    const api = new Proxy({ registerImageGenerationProvider: (provider: any) => providers.push(provider) },
      { get: (target, key) => (target as any)[key] ?? (() => {}) }) as any;
    registerMediaProviders(api);
    const provider = providers.find(p => p.id === "acedatacloud-gpt-image");
    const fetchFn = vi.fn().mockResolvedValue(Response.json({ error: "fixture" }, { status: 400 }));
    vi.stubGlobal("fetch", fetchFn);
    try {
      await expect(provider.generateImage({ provider: "acedatacloud-gpt-image", model: "nano-banana-2.1", prompt: "fixture", count: 2, size: "1536x1024", inputImages: [image], cfg: { plugins: { entries: { acedatacloud: { config: { serviceCredentials: { "gpt-image": { apiKey: "fixture-key" } } } } } } } })).rejects.toThrow("HTTP 400");
      expect(fetchFn).toHaveBeenCalledTimes(1);
      const [, init] = fetchFn.mock.calls[0];
      expect(init.redirect).toBe("error");
      expect(init.headers.get("content-type")).toBeNull();
      expect(init.headers.get("authorization")).toBe("Bearer fixture-key");
      expect(init.body).toBeInstanceOf(FormData);
      expect(Object.fromEntries([...init.body.entries()].filter(([name]) => name !== "image"))).toMatchObject({ model: "nano-banana-2.1", prompt: "fixture", n: "2", size: "1536x1024", async: "true" });
      expect(Buffer.from(await (init.body.get("image") as File).arrayBuffer())).toEqual(image.buffer);
    } finally { vi.unstubAllGlobals(); }
  });

  it("keeps explicit collection credentials ahead of environment keys", async () => {
    const providers: any[] = [];
    const api = new Proxy({ registerImageGenerationProvider: (provider: any) => providers.push(provider) },
      { get: (target, key) => (target as any)[key] ?? (() => {}) }) as any;
    registerMediaProviders(api);
    const provider = providers.find(p => p.id === "acedatacloud-gpt-image");
    const fetchFn = vi.fn().mockResolvedValue(Response.json({ error: "fixture" }, { status: 400 }));
    vi.stubGlobal("fetch", fetchFn);
    vi.stubEnv("ACEDATA_API_KEY", "different-environment-key");
    try {
      await expect(provider.generateImage({ provider: "acedatacloud-gpt-image", model: "nano-banana-2.1", prompt: "fixture", inputImages: [{ buffer: Buffer.from("image"), mimeType: "image/png" }], cfg: { plugins: { entries: { acedatacloud: { config: { serviceCredentials: { "gpt-image": { apiKey: "fixture-key" } } } } } } } })).rejects.toThrow("HTTP 400");
      expect(fetchFn.mock.calls[0][1].headers.get("authorization")).toBe("Bearer fixture-key");
    } finally { vi.unstubAllEnvs(); vi.unstubAllGlobals(); }
  });
});
