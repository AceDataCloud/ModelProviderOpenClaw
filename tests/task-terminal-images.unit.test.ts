import { describe, expect, it, vi } from "vitest";
import { serviceById } from "../src/services/catalog.js";
import { ServiceClient } from "../src/services/client.js";

const taskId = "11111111-1111-4111-8111-111111111111";
const operations = [
  ["nano-banana", "nano_banana_task_retrieve", "nano_banana_tasks_retrieve_batch"],
  ["seedream", "seedream_task_retrieve", "seedream_tasks_retrieve_batch"],
  ["gpt-image", "gpt_image_task_retrieve", "gpt_image_tasks_retrieve_batch"],
] as const;
const task = (data: unknown[], extra: Record<string, unknown> = {}) => ({
  id: taskId, type: "images", created_at: 1700000000, finished_at: 1700000010,
  response: { success: true, task_id: taskId, data }, ...extra,
});

describe("image task terminal evidence", () => {
  it.each(operations)("%s rejects a finished image task with no output in single and batch lookups", async (service, single, batch) => {
    const fetch = vi.fn().mockResolvedValueOnce(Response.json(task([])))
      .mockResolvedValueOnce(Response.json({ items: [task([])] }));
    const client = new ServiceClient("fixture-key", fetch);
    await expect(client.invoke(serviceById(service), single, { task_id: taskId })).rejects.toThrow(/without an image/i);
    expect(await client.invoke(serviceById(service), batch, { ids: [taskId] })).toMatchObject({
      status: "failed", success: false, data: [{ task_id: taskId, status: "failed", success: false }],
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it.each(operations)("%s keeps an unfinished preview pending and hides it", async (service, single) => {
    const preview = task([{ image_url: "https://example.test/preview.png", b64_json: "aW1hZ2U=" }], { finished_at: undefined });
    const client = new ServiceClient("fixture-key", vi.fn().mockResolvedValue(Response.json(preview)));
    expect(await client.invoke(serviceById(service), single, { task_id: taskId })).toMatchObject({
      task_id: taskId, status: "pending", success: false, media_urls: [], data: {}, result: {},
    });
  });

  it.each(operations)("%s preserves a completed Base64-only image", async (service, single) => {
    const client = new ServiceClient("fixture-key", vi.fn().mockResolvedValue(Response.json(task([{ b64_json: "aW1hZ2U=" }]))));
    expect(await client.invoke(serviceById(service), single, { task_id: taskId })).toMatchObject({
      task_id: taskId, status: "succeeded", success: true, media_urls: [], data: [{ b64_json: "aW1hZ2U=" }],
    });
  });

  it.each([null, 0, "not-a-date"])("does not accept an invalid completion timestamp: %s", async finishedAt => {
    const client = new ServiceClient("fixture-key", vi.fn().mockResolvedValue(Response.json(task([{ url: "https://example.test/preview.png" }], { finished_at: finishedAt }))));
    expect(await client.invoke(serviceById("gpt-image"), "gpt_image_task_retrieve", { task_id: taskId })).toMatchObject({ status: "pending", success: false, media_urls: [] });
  });

  it("preserves a completed image returned as a data URL", async () => {
    const client = new ServiceClient("fixture-key", vi.fn().mockResolvedValue(Response.json(task([{ url: "data:image/png;base64,aW1hZ2U=" }]))));
    expect(await client.invoke(serviceById("gpt-image"), "gpt_image_task_retrieve", { task_id: taskId })).toMatchObject({
      status: "succeeded", data: [{ url: "data:image/png;base64,aW1hZ2U=" }],
    });
  });

  it("keeps successful Base64 results when a Seedream image set is partial", async () => {
    const response = task([{ b64_json: "aW1hZ2U=" }, { error: { code: "fixture_error" } }]);
    const client = new ServiceClient("fixture-key", vi.fn().mockResolvedValue(Response.json(response)));
    expect(await client.invoke(serviceById("seedream"), "seedream_task_retrieve", { task_id: taskId })).toMatchObject({
      task_id: taskId, status: "partial", success: false, media_urls: [], data: [{ b64_json: "aW1hZ2U=" }, { error: { code: "api_error" } }],
    });
  });

  it("does not count an errored image item as delivered", async () => {
    const response = task([{ image_url: "https://example.test/not-delivered.png", error: { code: "fixture_error" } }]);
    const client = new ServiceClient("fixture-key", vi.fn().mockResolvedValue(Response.json(response)));
    await expect(client.invoke(serviceById("seedream"), "seedream_task_retrieve", { task_id: taskId })).rejects.toThrow();
  });

  it("does not expose failed-item URLs as delivered images in a partial Seedream result", async () => {
    const response = task([{ image_url: "https://example.test/good.png" }, { image_url: "https://example.test/bad.png", error: { code: "fixture_error" } }]);
    const client = new ServiceClient("fixture-key", vi.fn().mockResolvedValue(Response.json(response)));
    expect(await client.invoke(serviceById("seedream"), "seedream_task_retrieve", { task_id: taskId })).toMatchObject({
      status: "partial", success: false, media_urls: ["https://example.test/good.png"],
    });
  });

  it("preserves a completed non-image task and a direct completed image response", async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json(task([{ text: "A finished lyric" }], { type: "lyrics" })))
      .mockResolvedValueOnce(Response.json({ task_id: taskId, success: true, data: [{ image_url: "https://example.test/final.png" }] }));
    const client = new ServiceClient("fixture-key", fetch);
    expect(await client.invoke(serviceById("suno"), "suno_task_retrieve", { task_id: taskId })).toMatchObject({ status: "succeeded", data: [{ text: "A finished lyric" }] });
    expect(await client.invoke(serviceById("seedream"), "seedream_task_retrieve", { task_id: taskId })).toMatchObject({ status: "succeeded", media_urls: ["https://example.test/final.png"] });
  });

  it("keeps Suno task previews pending even if a cover or lyric is present", async () => {
    const preview = task([{ image_url: "https://example.test/cover.png", text: "A preview lyric" }], { type: "lyrics", finished_at: undefined });
    const client = new ServiceClient("fixture-key", vi.fn().mockResolvedValue(Response.json(preview)));
    expect(await client.invoke(serviceById("suno"), "suno_task_retrieve", { task_id: taskId })).toMatchObject({ status: "pending", success: false, media_urls: [], data: {} });
  });

  it("does not apply image-only checks to an explicitly non-image OpenAI task", async () => {
    const response = task([{ text: "Finished text" }], { type: "chat_completions" });
    const client = new ServiceClient("fixture-key", vi.fn().mockResolvedValue(Response.json(response)));
    expect(await client.invoke(serviceById("gpt-image"), "gpt_image_task_retrieve", { task_id: taskId })).toMatchObject({ status: "succeeded", data: [{ text: "Finished text" }] });
  });

  it("preserves a chat completion image task whose result uses the chat format", async () => {
    const response = { id: taskId, type: "chat_completions_image", created_at: 1700000000, finished_at: 1700000010, response: { success: true, choices: [{ message: { content: "Completed chat result" } }] } };
    const client = new ServiceClient("fixture-key", vi.fn().mockResolvedValue(Response.json(response)));
    expect(await client.invoke(serviceById("gpt-image"), "gpt_image_task_retrieve", { task_id: taskId })).toMatchObject({ status: "succeeded", result: { choices: [{ message: { content: "Completed chat result" } }] } });
  });
});
