import { describe, expect, it } from "vitest";
import { serviceById } from "../src/services/catalog.js";
import { prepare } from "../src/services/client.js";
import { mapImageRequest } from "../src/services/media.js";
import { toolSchema } from "../src/services/tools.js";
import plugin from "../src/service-plugins/nano-banana.js";

const service = serviceById("nano-banana");
const image = "https://example.org/reference.png";

describe("Nano Banana image geometry", () => {
  it.each(["nano_banana_generate_image", "nano_banana_edit_image"])("exposes explicit auto on %s", operation => {
    expect((toolSchema(service.endpoints[operation]).properties as any).aspect_ratio.enum).toContain("auto");
    const body = prepare(service, operation, { prompt: "fixture", aspect_ratio: "auto", ...(operation.includes("edit") ? { image_urls: [image] } : {}) }).body;
    expect(body.aspect_ratio).toBe("auto");
  });

  it("keeps square generation but leaves editing geometry unspecified by default", () => {
    expect(prepare(service, "nano_banana_generate_image", { prompt: "fixture" }).body.aspect_ratio).toBe("1:1");
    expect(prepare(service, "nano_banana_edit_image", { prompt: "fixture", image_urls: [image] }).body).not.toHaveProperty("aspect_ratio");
    expect(prepare(service, "nano_banana_edit_image", { prompt: "fixture", image_urls: [image], aspect_ratio: "1:1" }).body.aspect_ratio).toBe("1:1");
  });

  it.each(["nano-banana", "nano-banana:official", "nano-banana-2-lite", "nano-banana-2-lite:official"])("rejects resolutions above 1K for %s", model => {
    expect(() => prepare(service, "nano_banana_generate_image", { model, prompt: "fixture", resolution: "2K" })).toThrow("1K");
    expect(prepare(service, "nano_banana_generate_image", { model, prompt: "fixture", resolution: "1K" }).body).toMatchObject({ model, resolution: "1K" });
  });

  it("retains an explicit auto ratio in native edits without replacing the selected model", () => {
    const mapped = mapImageRequest("nano-banana", { provider: "ace-nano-banana", model: "nano-banana-2.1", cfg: {}, prompt: "fixture", aspectRatio: "auto", resolution: "4K", inputImages: [{ buffer: Buffer.from("image"), mimeType: "image/png" }] });
    expect(prepare(service, mapped.tool, mapped.params).body).toMatchObject({ action: "edit", model: "nano-banana-2.1", aspect_ratio: "auto", resolution: "4K" });
  });

  it("declares edit controls so the OpenClaw host forwards them", () => {
    const providers: any[] = [];
    const api = new Proxy({ registerImageGenerationProvider: (provider: any) => providers.push(provider) }, { get: (target, key) => (target as any)[key] ?? (() => {}) }) as any;
    plugin.register!(api);
    expect(providers[0].capabilities.edit).toMatchObject({ enabled: true, supportsAspectRatio: true, supportsResolution: true, maxCount: 4 });
    expect(providers[0].capabilities.geometry.aspectRatios).toContain("auto");
  });
});
