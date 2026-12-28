import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { OpenClawPluginApi } from "openclaw/plugin-sdk/plugin-entry";
import claude, { applyClaudeConfig, buildClaudeProvider, resolveClaudeModel, wrapClaudeStream } from "../src/service-plugins/claude.js";

const ids = [
  "claude-3-5-haiku-20241022", "claude-3-5-sonnet-20240620", "claude-3-5-sonnet-20241022",
  "claude-3-7-sonnet-20250219", "claude-3-haiku-20240307", "claude-3-sonnet-20240229",
  "claude-fable-5", "claude-fable-5-1", "claude-fable-5-2", "claude-haiku-4-5-20251001",
  "claude-opus-4-1-20250805", "claude-opus-4-20250514", "claude-opus-4-5-20251101",
  "claude-opus-4-6", "claude-opus-4-7", "claude-opus-4-8", "claude-opus-5", "claude-opus-5-5", "claude-opus-5-6",
  "claude-sonnet-4-20250514", "claude-sonnet-4-5-20250929", "claude-sonnet-4-6", "claude-sonnet-5", "claude-sonnet-5-5", "claude-sonnet-5-6",
].sort();
const native = new Set(["claude-fable-5-2", "claude-opus-5-5", "claude-opus-5-6", "claude-sonnet-5-5", "claude-sonnet-5-6"]);

function registeredProvider(): any {
  const rows: any[] = [];
  claude.register!({ registerProvider: (p: any) => rows.push(p), registerModelCatalogProvider: () => {} } as unknown as OpenClawPluginApi);
  expect(rows).toHaveLength(1);
  return rows[0];
}

describe("independent Claude provider", () => {
  it("keeps all public Claude IDs and the exact protocol for each model", () => {
    const provider = buildClaudeProvider();
    const manifest = JSON.parse(readFileSync(new URL("./fixtures/legacy-chat/claude/openclaw.plugin.json", import.meta.url), "utf8"));
    expect(provider.models.map((model) => model.id).sort()).toEqual(ids);
    expect(manifest.modelCatalog.providers["ace-claude"].models).toEqual(provider.models);
    expect(provider).toMatchObject({ baseUrl: "https://api.acedata.cloud/claude", api: "openai-completions", authHeader: true });
    for (const model of provider.models) {
      expect(model.api).toBe(native.has(model.id) ? "anthropic-messages" : "openai-completions");
      expect(model.baseUrl).toBe(native.has(model.id) ? "https://api.acedata.cloud" : "https://api.acedata.cloud/v1");
    }
    const cost = provider.models.find((m) => m.id === "claude-fable-5-2")!.cost;
    expect(cost.input).toBeCloseTo(5.8869258, 7);
    expect(cost.output).toBeCloseTo(29.434629, 7);
    expect(cost.cacheRead).toBeCloseTo(0.147173075, 7);
    expect(cost.cacheWrite).toBeCloseTo(7.35865725, 7);
    expect(resolveClaudeModel({ modelId: "ace-claude/claude-sonnet-5-5" } as any)).toMatchObject({ id: "claude-sonnet-5-5", provider: "ace-claude", api: "anthropic-messages" });
    expect(resolveClaudeModel({ modelId: "ace-claude/not-a-model" } as any)).toBeUndefined();
  });

  it("preserves an existing primary model and exposes only documented Chat Completions effort levels", () => {
    const config = { agents: { defaults: { model: { primary: "other/model" } } } };
    expect(applyClaudeConfig(config).agents?.defaults?.model).toEqual({ primary: "other/model" });
    expect(applyClaudeConfig({}).agents?.defaults?.model).toEqual({ primary: "ace-claude/claude-sonnet-4-6" });
    const provider = registeredProvider();
    const profile = provider.resolveThinkingProfile({ modelId: "ace-claude/claude-opus-5" });
    expect(profile.levels.map((level: any) => level.id)).toEqual(["low", "medium", "high"]);
    const nativeProfile = provider.resolveThinkingProfile({ modelId: "ace-claude/claude-opus-5-5" });
    expect(nativeProfile.levels.map((level: any) => level.id)).toContain("max");
    expect(() => wrapClaudeStream({ modelId: "ace-claude/claude-opus-5", thinkingLevel: "max", streamFn: vi.fn() } as any)).toThrow("up to high");
  });

  it("passes bare IDs and the bearer credential to native Messages only on the Ace origin", async () => {
    const stream = vi.fn().mockReturnValue({});
    const wrapped = wrapClaudeStream({ provider: "ace-claude", modelId: "ace-claude/claude-opus-5-5", streamFn: stream } as any)!;
    wrapped({ id: "ace-claude/claude-opus-5-5", api: "anthropic-messages", baseUrl: "https://api.acedata.cloud" } as any, { messages: [] } as any, { apiKey: "fixture-key" } as any);
    expect(stream.mock.calls[0][0].id).toBe("claude-opus-5-5");
    expect(stream.mock.calls[0][2].headers).toEqual({ Authorization: "Bearer fixture-key" });
    const provider = registeredProvider();
    expect(await provider.prepareRuntimeAuth({ apiKey: "fixture-key", model: { api: "anthropic-messages", baseUrl: "https://api.acedata.cloud" } })).toMatchObject({ request: { auth: { mode: "authorization-bearer", token: "fixture-key" } } });
    expect(await provider.prepareRuntimeAuth({ apiKey: "fixture-key", model: { api: "anthropic-messages", baseUrl: "https://example.com" } })).toBeUndefined();
  });
});
