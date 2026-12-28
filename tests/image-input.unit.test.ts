import { afterEach, expect, it, vi } from "vitest";
import type { OpenClawPluginApi, ProviderPlugin } from "openclaw/plugin-sdk/plugin-entry";
import plugin from "../index.js";
import { buildAcedataChatProvider } from "../src/chat/provider-catalog.js";
import { readImageInputs } from "../src/chat/image-input.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("refreshes only the exact streaming input and preserves the offline snapshot", async () => {
  let registered!: ProviderPlugin;
  plugin.register!({
    registerProvider: (p: ProviderPlugin) => { registered = p; },
    registerModelCatalogProvider: () => {},
  } as unknown as OpenClawPluginApi);
  const run = registered.catalog!.run;
  type Context = Parameters<typeof run>[0];
  const ctx = { resolveProviderApiKey: () => ({ apiKey: "fixture-key" }) } as unknown as Context;
  const id = "claude-opus-5-5";
  const modes = ["sync"];
  const items = [
    { id, baseUrl: "https://invalid.example", endpoints: [
      { protocol: "responses", image_input_modes: ["stream"] },
      { protocol: "messages", image_input_modes: modes },
    ] },
    { id: "deepseek-v4-flash", endpoints: [{ protocol: "chat_completions", image_input_modes: ["stream"] }] },
    { id: "unreviewed", endpoints: [{ protocol: "messages", image_input_modes: ["stream"] }] },
  ];
  const request = vi.fn(async () => Response.json({ items }));
  vi.stubGlobal("fetch", request);
  const resolve = () => registered.resolveDynamicModel!({
    modelId: "acedatacloud/" + id,
  } as Parameters<NonNullable<ProviderPlugin["resolveDynamicModel"]>>[0]);
  expect(resolve()?.input).toEqual(["text", "image"]);
  expect(request).not.toHaveBeenCalled();
  const result = await run(ctx);
  if (!result || !("provider" in result)) throw new Error("Missing unified provider");
  const models = result.provider.models;
  expect(request).toHaveBeenCalledWith(
    "https://platform.acedata.cloud/api/v1/models/catalog/?modality=chat",
    { credentials: "omit", redirect: "error", signal: expect.any(AbortSignal) },
  );
  expect(models.find((m) => m.id === id)).toMatchObject({ input: ["text"], baseUrl: "https://api.acedata.cloud" });
  expect(models.find((m) => m.id === "deepseek-v4-flash")?.input).toEqual(["text", "image"]);
  expect(models.some((m) => m.id === "unreviewed")).toBe(false);
  expect(resolve()?.input).toEqual(["text"]);
  modes.push("stream");
  await run(ctx);
  expect(resolve()?.input).toEqual(["text", "image"]);
  modes.length = 0;
  await run(ctx);
  expect(resolve()?.input).toEqual(["text"]);
  expect(buildAcedataChatProvider().models.find((m) => m.id === id)?.input).toEqual(["text", "image"]);
});

it("preserves package inputs for an offline or older directory", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce(Response.json({ items: [
      { id: "claude-sonnet-5-6", endpoints: [{ protocol: "messages" }] },
    ] })));
  expect((await readImageInputs()).size).toBe(0);
  expect((await readImageInputs()).size).toBe(0);
});
