import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { OpenClawPluginApi } from "openclaw/plugin-sdk/plugin-entry";
import aggregate from "../index.js";
import webextrator from "../src/service-plugins/webextrator.js";
import { serviceById } from "../src/services/catalog.js";
import { ServiceClient } from "../src/services/client.js";
import { publicWebUrl } from "../src/services/webextrator.js";

const service = serviceById("webextrator");
const start = { url: "https://example.com/article", content_type: "article", confirm: true };
const page = { kind: "extract", url: start.url, finalUrl: "https://example.com/article", title: "Title", markdown: "# Page", structured: { title: "Value" } };
const complete = { success: true, task_id: "task-1", trace_id: "trace-1", data: page };

describe("public URL policy", () => {
  it.each(["https://example.com/article", "http://example.org:8080/a", "https://例子.com/path"]) ("accepts public DNS syntax", value => {
    expect(publicWebUrl(`  ${value}  `)).toBe(value);
  });
  it.each([
    "http://127.0.0.1", "http://2130706433", "http://0x7f000001", "http://[::1]", "http://localhost", "http://host.local", "http://host.localdomain", "http://host.lan", "http://host.internal", "http://example.test", "http://host.invalid", "http://host.example", "http://hidden.onion", "http://foo.home.arpa", "http://host.123", "https://user:pass@example.com", "https://@example.com", "https://example.com:0", "https://example.com\\@other.com", "https://example.com/bad path", "file:///etc/passwd", "javascript:alert(1)",
  ])("rejects IPs, local names, credentials and malformed URLs", value => {
    expect(() => publicWebUrl(value)).toThrow(/public HTTP or HTTPS/);
  });
});

describe("WebExtrator submission and original-task recovery", () => {
  it("submits once with fixed public-page settings and returns bounded content", async () => {
    const fetchFn = vi.fn().mockResolvedValue(Response.json(complete));
    const result = await new ServiceClient("key", fetchFn).invoke(service, "webextrator_extract", start);
    expect(result).toMatchObject({ status: "succeeded", task_id: "task-1", trace_id: "trace-1", data: { markdown: "# Page", structured: { title: "Value" } } });
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [url, options] = fetchFn.mock.calls[0];
    expect(String(url)).toBe("https://api.acedata.cloud/webextrator/extract");
    expect(options.method).toBe("POST"); expect(options.redirect).toBe("error");
    expect(new Headers(options.headers).get("authorization")).toBe("Bearer key");
    expect(JSON.parse(options.body)).toEqual({ url: start.url, async: false, wait_until: "domcontentloaded", timeout: 15, expected_type: "article", enable_llm: false });
  });
  it("renders one public page without sending extraction-only options", async () => {
    const fetchFn = vi.fn().mockResolvedValue(Response.json({ success: true, task_id: "task-2", trace_id: "trace-2", data: { kind: "render", url: "https://example.com/", status: 200, text: "Visible text", html: "<p>Visible text</p>" } }));
    const result = await new ServiceClient("key", fetchFn).invoke(service, "webextrator_render", { url: "https://example.com/", confirm: true });
    expect(result).toMatchObject({ status: "succeeded", data: { rendered_text: "Visible text", rendered_html: "<p>Visible text</p>", page_http_status: 200 } });
    expect(String(fetchFn.mock.calls[0][0])).toBe("https://api.acedata.cloud/webextrator/render");
    expect(JSON.parse(fetchFn.mock.calls[0][1].body)).toEqual({ url: "https://example.com/", async: false, wait_until: "domcontentloaded", timeout: 15 });
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
  it("keeps usable content when the service resolved a challenge that retained HTTP 403", async () => {
    const render = { kind: "render", url: "https://example.com/", status: 403, challengeResolved: true, text: "Visible text" };
    const extract = { ...page, challengeResolved: true, rawSignals: { pageStatus: 403, quality: "low" } };
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(Response.json({ success: true, task_id: "task-2", trace_id: "trace-2", data: render }))
      .mockResolvedValueOnce(Response.json({ ...complete, data: extract }));
    const client = new ServiceClient("key", fetchFn);
    expect(await client.invoke(service, "webextrator_render", { url: "https://example.com/", confirm: true })).toMatchObject({
      status: "succeeded", task_id: "task-2", data: { page_http_status: 403, challenge_resolved: true, rendered_text: "Visible text" },
    });
    expect(await client.invoke(service, "webextrator_extract", start)).toMatchObject({
      status: "succeeded", task_id: "task-1", data: { page_http_status: 403, challenge_resolved: true, extraction_quality: "low", markdown: "# Page" },
    });
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });
  it("reports an extracted page's HTTP error from rawSignals without claiming success", async () => {
    const fetchFn = vi.fn().mockResolvedValue(Response.json({ ...complete, data: { ...page, rawSignals: { pageStatus: 404 } } }));
    const result = await new ServiceClient("key", fetchFn).invoke(service, "webextrator_extract", start);
    expect(result).toMatchObject({ status: "failed", success: false, task_id: "task-1", trace_id: "trace-1", data: { page_http_status: 404, error_code: "page_http_error" } });
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
  it("marks a partially loaded render as partial while retaining its useful content", async () => {
    const data = { kind: "render", url: "https://example.com/", status: 200, partial: true, text: "Partial text" };
    const fetchFn = vi.fn().mockResolvedValue(Response.json({ success: true, task_id: "task-2", trace_id: "trace-2", data }));
    expect(await new ServiceClient("key", fetchFn).invoke(service, "webextrator_render", { url: "https://example.com/", confirm: true })).toMatchObject({
      status: "partial", success: false, task_id: "task-2", data: { rendered_text: "Partial text", page_http_status: 200 },
    });
  });
  it("returns useful extracted text when markdown and structured data are empty", async () => {
    const data = { ...page, markdown: "", structured: {}, text: "Readable page content", rawSignals: { quality: "low" } };
    const fetchFn = vi.fn().mockResolvedValue(Response.json({ ...complete, data }));
    expect(await new ServiceClient("key", fetchFn).invoke(service, "webextrator_extract", start)).toMatchObject({
      status: "succeeded", data: { extracted_text: "Readable page content", extraction_quality: "low" },
    });
  });
  it.each(["empty", "unsupported"])("does not label %s extraction quality as successful content", async quality => {
    const data = { ...page, markdown: "", structured: { extraction: { quality } }, rawSignals: { quality } };
    const fetchFn = vi.fn().mockResolvedValue(Response.json({ ...complete, data }));
    expect(await new ServiceClient("key", fetchFn).invoke(service, "webextrator_extract", start)).toMatchObject({
      status: "failed", success: false, task_id: "task-1", data: { extraction_quality: quality, error_code: quality === "empty" ? "empty_page" : "unsupported_content" },
    });
  });
  it("keeps pending and retrieves the same original task without a second submission", async () => {
    const fetchFn = vi.fn().mockResolvedValueOnce(Response.json({ success: true, task_id: "task-1", trace_id: "trace-1" }))
      .mockResolvedValueOnce(Response.json({ id: "task-1", trace_id: "trace-1", type: "extract", finished_at: 1, response: complete }));
    const client = new ServiceClient("key", fetchFn);
    const pending = await client.invoke(service, "webextrator_extract", start);
    expect(pending).toMatchObject({ status: "pending", success: false, task_id: "task-1", trace_id: "trace-1" });
    const result = await client.invoke(service, "webextrator_retrieve", { lookup: "id", reference: pending.task_id });
    expect(result).toMatchObject({ status: "succeeded", task_id: "task-1", data: { markdown: "# Page" } });
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(String(fetchFn.mock.calls[1][0])).toBe("https://api.acedata.cloud/webextrator/tasks");
    expect(JSON.parse(fetchFn.mock.calls[1][1].body)).toEqual({ action: "retrieve", id: "task-1" });
  });
  it("supports trace lookup, unresolved tasks and rejects mismatched task identities", async () => {
    const fetchFn = vi.fn().mockResolvedValueOnce(Response.json({}))
      .mockResolvedValueOnce(Response.json({ id: "task-1", trace_id: "other", type: "extract", response: complete }))
      .mockResolvedValueOnce(Response.json({ id: "task-1", trace_id: "trace-1", type: "extract", response: { ...complete, task_id: "wrong" } }));
    const client = new ServiceClient("key", fetchFn);
    expect(await client.invoke(service, "webextrator_retrieve", { lookup: "trace_id", reference: "trace-1" })).toMatchObject({ status: "unresolved", success: false });
    await expect(client.invoke(service, "webextrator_retrieve", { lookup: "trace_id", reference: "trace-1" })).rejects.toThrow(/original task/);
    await expect(client.invoke(service, "webextrator_retrieve", { lookup: "id", reference: "task-1" })).rejects.toThrow(/original task/);
    expect(fetchFn).toHaveBeenCalledTimes(3);
    expect(JSON.parse(fetchFn.mock.calls[0][1].body)).toEqual({ action: "retrieve", trace_id: "trace-1" });
  });
  it("applies the same page status and challenge handling to the stored task result", async () => {
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(Response.json({ id: "task-1", trace_id: "trace-1", type: "extract", finished_at: 1, response: { ...page, challengeResolved: true, rawSignals: { pageStatus: 403, quality: "ok" } } }))
      .mockResolvedValueOnce(Response.json({ id: "task-2", trace_id: "trace-2", type: "extract", finished_at: 1, response: { ...page, rawSignals: { pageStatus: 404 } } }));
    const client = new ServiceClient("key", fetchFn);
    expect(await client.invoke(service, "webextrator_retrieve", { lookup: "trace_id", reference: "trace-1" })).toMatchObject({
      status: "succeeded", task_id: "task-1", data: { page_http_status: 403, challenge_resolved: true, extraction_quality: "ok" },
    });
    expect(await client.invoke(service, "webextrator_retrieve", { lookup: "id", reference: "task-2" })).toMatchObject({
      status: "failed", task_id: "task-2", data: { page_http_status: 404, error_code: "page_http_error" },
    });
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });
  it.each([
    { ...start, confirm: false }, { ...start, url: "http://127.0.0.1" }, { ...start, content_type: "unsupported" },
    { ...start, cookies: [{ name: "secret" }] }, { ...start, headers: { Authorization: "secret" } }, { ...start, callback_url: "https://example.com" },
  ])("rejects unsafe or unconfirmed input before a request", async args => {
    const fetchFn = vi.fn();
    await expect(new ServiceClient("key", fetchFn).invoke(service, "webextrator_extract", args)).rejects.toThrow();
    expect(fetchFn).not.toHaveBeenCalled();
  });
  it("reports blocked and HTTP-error pages as failures and bounds page content", async () => {
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(Response.json({ ...complete, data: { ...page, blocked: true } }))
      .mockResolvedValueOnce(Response.json({ ...complete, data: { ...page, status: 403 } }))
      .mockResolvedValueOnce(Response.json({ ...complete, data: { ...page, markdown: "x".repeat(20001), structured: { long: "y".repeat(20001) } } }));
    const client = new ServiceClient("key", fetchFn);
    expect(await client.invoke(service, "webextrator_extract", start)).toMatchObject({ status: "failed", data: { error_code: "antibot_blocked" } });
    expect(await client.invoke(service, "webextrator_extract", start)).toMatchObject({ status: "failed", data: { error_code: "page_http_error" } });
    const bounded = await client.invoke(service, "webextrator_extract", start);
    expect(bounded.data).toMatchObject({ status: "succeeded", truncated: true, structured: {} });
    expect((bounded.data as { markdown: string }).markdown).toHaveLength(20000);
    expect(fetchFn).toHaveBeenCalledTimes(3);
  });
  it("sanitizes upstream errors and never retries a submission", async () => {
    const fetchFn = vi.fn().mockResolvedValueOnce(Response.json({ error: { code: "rate_limited", message: "secret detail" }, trace_id: "trace-1" }, { status: 429 }))
      .mockResolvedValueOnce(Response.json({ error: { code: "sensitive-code", message: "secret detail" }, trace_id: "invalid trace" }, { status: 500 }))
      .mockRejectedValueOnce(new Error("secret network detail"));
    const client = new ServiceClient("key", fetchFn);
    await expect(client.invoke(service, "webextrator_extract", start)).rejects.toThrow("WebExtrator HTTP 429 (rate_limited). Original trace ID: trace-1.");
    await expect(client.invoke(service, "webextrator_extract", start)).rejects.toThrow("WebExtrator HTTP 500 (http_500).");
    await expect(client.invoke(service, "webextrator_extract", start)).rejects.toThrow("Inspect task/request history");
    expect(fetchFn).toHaveBeenCalledTimes(3);
  });
  it.each(["upstream_blocked", "upstream_error", "no_content"])("keeps the documented safe %s error code", async code => {
    const fetchFn = vi.fn().mockResolvedValue(Response.json({ error: { code, message: "secret detail" }, trace_id: "trace-1" }, { status: 422 }));
    const error = await new ServiceClient("key", fetchFn).invoke(service, "webextrator_extract", start).then(() => { throw new Error("Expected failure"); }, value => value as Error);
    expect(error.message).toContain(`(${code})`);
    expect(error.message).toContain("Original trace ID: trace-1");
    expect(error.message).not.toContain("secret detail");
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
  it("preserves only a safe trace and code from an unsuccessful 200 response", async () => {
    const fetchFn = vi.fn().mockResolvedValue(Response.json({ success: false, trace_id: "trace-1", error: { code: "timeout", message: "secret detail" } }));
    const error = await new ServiceClient("key", fetchFn).invoke(service, "webextrator_extract", start).then(() => { throw new Error("Expected failure"); }, value => value as Error);
    expect(error.message).toContain("timeout");
    expect(error.message).toContain("Original trace ID: trace-1");
    expect(error.message).not.toContain("secret detail");
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});

it("keeps the independent tools separate, optional and scoped to their own key", async () => {
  const rows: Array<{ name: string; factory: (ctx: any) => any; optional: boolean }> = [];
  const api = new Proxy({ registerTool: (factory: any, options: any) => rows.push({ factory, ...options }) }, { get: (target, key) => (target as any)[key] ?? (() => {}) }) as unknown as OpenClawPluginApi;
  aggregate.register!(api);
  expect(rows.some(row => row.name.startsWith("acedata_webextrator_"))).toBe(false);
  webextrator.register!(api);
  const own = rows.filter(row => row.name.startsWith("ace_service_webextrator_"));
  const manifest = JSON.parse(readFileSync(new URL("../service-plugins/webextrator/openclaw.plugin.json", import.meta.url), "utf8"));
  expect(own.map(row => row.name)).toEqual(manifest.contracts.tools);
  expect(own.every(row => row.optional)).toBe(true);
  expect(manifest.toolMetadata.ace_service_webextrator_extract).toEqual({ optional: true, replaySafe: false, sideEffecting: true });
  expect(manifest.toolMetadata.ace_service_webextrator_retrieve).toEqual({ optional: true, replaySafe: true, sideEffecting: false });
  const fetchFn = vi.fn().mockImplementation(async () => Response.json(complete));
  vi.stubGlobal("fetch", fetchFn); vi.stubEnv("ACEDATA_WEBEXTRATOR_API_KEY", "scoped-env-key");
  try {
    const tool = own.find(row => row.name.endsWith("_extract"))!;
    await tool.factory({ config: {} }).execute("fixture", start);
    expect(new Headers(fetchFn.mock.calls[0][1].headers).get("authorization")).toBe("Bearer scoped-env-key");
    const config = { plugins: { entries: { "ace-webextrator": { config: { apiKey: "scoped-config-key" } } } } };
    await tool.factory({ config }).execute("configured", start);
    expect(new Headers(fetchFn.mock.calls[1][1].headers).get("authorization")).toBe("Bearer scoped-config-key");
    vi.stubEnv("ACEDATA_WEBEXTRATOR_API_KEY", ""); vi.stubEnv("ACEDATA_API_KEY", "collection-key");
    await expect(tool.factory({ config: {} }).execute("missing", start)).rejects.toThrow("ACEDATA_WEBEXTRATOR_API_KEY");
    expect(fetchFn).toHaveBeenCalledTimes(2);
  } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); }
});
