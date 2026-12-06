import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { OpenClawPluginApi } from "openclaw/plugin-sdk/plugin-entry";
import openai, { applyOpenAIConfig, buildOpenAIProvider, resolveOpenAIModel, resolveOpenAIThinkingProfile, wrapOpenAIStream } from "../src/service-plugins/openai.js";
import { OPENAI_MODEL_IDS } from "../src/chat/openai-catalog.js";

const free = ["gpt-5.5:free", "gpt-5:free", "gpt-4.1:free", "gpt-4o:free", "gpt-4o-mini:free", "gpt-oss:free"];
const imagePriced = ["gpt-4o-all", "gpt-4o-image", "gpt-5-all", "gpt-5.1-all"];

describe("independent OpenAI chat provider", () => {
  it("projects the reviewed IDs and preserves each model's protocol", () => {
    const provider = buildOpenAIProvider();
    const manifest = JSON.parse(readFileSync(new URL("./fixtures/legacy-chat/openai/openclaw.plugin.json", import.meta.url), "utf8"));
    expect(provider.models).toHaveLength(42);
    expect(provider.models.map((model) => model.id)).toEqual([...OPENAI_MODEL_IDS]);
    expect(manifest.modelCatalog.providers["ace-openai"].models).toEqual(provider.models);
    expect(provider).toMatchObject({ baseUrl: "https://api.acedata.cloud/openai", api: "openai-completions", authHeader: true });
    for (const id of ["gpt-6.2-astra", "gpt-6.2-sol", "gpt-6.1-terra", "gpt-5.4-pro", "o3-pro"]) {
      expect(resolveOpenAIModel({ modelId: `ace-openai/${id}` } as any)).toMatchObject({ id, provider: "ace-openai", api: "openai-responses" });
    }
    expect(resolveOpenAIModel({ modelId: "ace-openai/gpt-4.1-mini" } as any)?.api).toBe("openai-completions");
    for (const id of imagePriced) expect(provider.models.some((model) => model.id === id)).toBe(false);
    expect(resolveOpenAIModel({ modelId: "ace-openai/not-a-model" } as any)).toBeUndefined();
  });

  it("keeps documented free aliases conservative and prices the new context tiers", () => {
    const models = buildOpenAIProvider().models;
    for (const id of free) {
      const model = models.find((entry) => entry.id === id)!;
      expect(model).toMatchObject({ input: ["text"], reasoning: false, contextWindow: 32768, maxTokens: 4096,
        cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }, compat: { supportsTools: false } });
    }
    const cost = models.find((model) => model.id === "gpt-6.2-sol")!.cost;
    expect(cost.input).toBeCloseTo(0.735865725, 7);
    expect(cost.output).toBeCloseTo(3.679328625, 7);
    expect(cost.tieredPricing?.[1].input).toBeCloseTo(1.47173145, 7);
    expect(cost.tieredPricing?.[1].range).toEqual([272001]);
  });

  it("preserves existing defaults and limits Chat Completions to documented reasoning values", async () => {
    const config = { agents: { defaults: { model: { primary: "other/model" } } } };
    expect(applyOpenAIConfig(config).agents?.defaults?.model).toEqual({ primary: "other/model" });
    expect(applyOpenAIConfig({}).agents?.defaults?.model).toEqual({ primary: "ace-openai/gpt-4.1-mini" });
    expect(resolveOpenAIThinkingProfile({ modelId: "ace-openai/gpt-6-sol" } as any)?.levels.map((level) => level.id)).not.toContain("off");
    expect(resolveOpenAIThinkingProfile({ modelId: "ace-openai/gpt-6.1-terra" } as any)?.levels.map((level) => level.id)).toContain("off");
    expect(resolveOpenAIThinkingProfile({ modelId: "ace-openai/gpt-4o:free" } as any)).toBeNull();
    const stream = vi.fn().mockReturnValue({});
    const wrapped = wrapOpenAIStream({ provider: "ace-openai", modelId: "ace-openai/gpt-6-sol", streamFn: stream } as any)!;
    wrapped({ id: "ace-openai/gpt-6-sol", api: "openai-completions", baseUrl: "https://api.acedata.cloud/openai" } as any, { messages: [] } as any, {} as any);
    expect(stream.mock.calls[0][0].id).toBe("gpt-6-sol");
    await expect(stream.mock.calls[0][2].onPayload({ reasoning_effort: "none" }, {})).rejects.toThrow("does not list");
    expect(await stream.mock.calls[0][2].onPayload({ reasoning_effort: "high" }, {})).toEqual({ reasoning_effort: "high" });
  });

  it("registers only its own scoped provider and authentication", async () => {
    const providers: any[] = [];
    const catalogs: any[] = [];
    openai.register!({ registerProvider: (p: any) => providers.push(p), registerModelCatalogProvider: (p: any) => catalogs.push(p) } as unknown as OpenClawPluginApi);
    expect(providers.map((p) => p.id)).toEqual(["ace-openai"]);
    expect(providers[0].envVars).toEqual(["ACEDATA_OPENAI_API_KEY"]);
    expect(typeof providers[0].normalizeToolSchemas).toBe("function");
    expect(typeof providers[0].inspectToolSchemas).toBe("function");
    const resolveProviderApiKey = vi.fn().mockReturnValue({ apiKey: "fixture-key" });
    const result = await providers[0].catalog.run({ resolveProviderApiKey });
    expect(resolveProviderApiKey).toHaveBeenCalledWith("ace-openai");
    expect(result.provider.apiKey).toBe("fixture-key");
    expect(catalogs[0].staticCatalog()).toHaveLength(42);
  });

  it("uses the OpenAI product artwork shared with GPT Image, not the Ace collection icon", () => {
    const icon = readFileSync(new URL("./fixtures/legacy-chat/openai/assets/icon.png", import.meta.url));
    expect(icon).toEqual(readFileSync(new URL("./fixtures/legacy-services/gpt-image/assets/icon.png", import.meta.url)));
    expect(icon.equals(readFileSync(new URL("../assets/icon.png", import.meta.url)))).toBe(false);
  });
});
