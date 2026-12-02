export function renderGrokDocs({ def, app, pricing, listing }) {
  const english = `# Grok by Ace Data Cloud for OpenClaw

Generate Grok videos through Ace Data Cloud with the independent \`${def.id}\` video provider. Four optional tools cover video generation, Grok Chat Completions, original-task lookup and batch lookup. The package does not replace your selected chat provider. This integration is maintained by Ace Data Cloud and is not an official xAI integration.

\`\`\`sh
openclaw plugins install clawhub:${def.packageName}@${def.version}
openclaw models auth login --provider ${def.id} --method api-key
openclaw plugins inspect ${def.id} --runtime --json
\`\`\`

Copy an application API key with Grok access from [Ace Data Cloud Applications](${app}). Paste it into the provider prompt, or configure \`${def.envVar}\` or the supported SecretRef at \`plugins.entries.${def.id}.config.apiKey\`. Existing selected media models are not replaced.

The native video provider supports text and image references with the Grok models and settings in the [API reference](https://docs.acedata.cloud/openapi/grok.json). To use the optional chat tool, enable \`ace_service_grok_chat_completions\` and select a Grok chat model available to your application; this tool does not register a native chat model provider.

Prompts and reference media are sent to \`api.acedata.cloud\`. Generation and chat can spend Ace Credits; confirm the user's selected model and [current pricing](${pricing}) before submission. Preserve the original \`task_id\` and query it with \`ace_service_grok_task_retrieve\` after a timeout. A pending task is not a completed video. Use only media you are authorized to process.

[ClawHub listing](${listing}) · [Grok API reference](https://docs.acedata.cloud/openapi/grok.json)
`;
  const chinese = `# Grok by Ace Data Cloud · OpenClaw

通过 Ace Data Cloud 的独立 \`${def.id}\` 视频 Provider 生成 Grok 视频。四个可选工具分别支持视频生成、Grok Chat Completions、原任务查询和批量查询；插件不会替换当前聊天 Provider。此集成由 Ace Data Cloud 维护，不是 xAI 官方集成。

\`\`\`sh
openclaw plugins install clawhub:${def.packageName}@${def.version}
openclaw models auth login --provider ${def.id} --method api-key
openclaw plugins inspect ${def.id} --runtime --json
\`\`\`

在 [Ace Data Cloud 应用页](${app}) 复制有 Grok 权限的应用 Key，粘贴到 Provider 提示框。也可使用环境变量 \`${def.envVar}\` 或 \`plugins.entries.${def.id}.config.apiKey\` 的 SecretRef。现有已选择的媒体模型不会被替换。

原生视频入口支持文本和图片参考，模型与参数见 [API 文档](https://docs.acedata.cloud/openapi/grok.json)。如需聊天工具，启用 \`ace_service_grok_chat_completions\` 并选择当前应用可用的 Grok 聊天模型；该工具不会注册原生聊天模型 Provider。

提示词与参考素材会发往 \`api.acedata.cloud\`。生成和聊天可能消耗 Ace Credits，提交前确认用户选择的模型和[当前价格](${pricing})。保存原 \`task_id\`，超时后用 \`ace_service_grok_task_retrieve\` 查询同一任务，不重复提交；等待中的任务不代表视频已经完成。仅使用获授权处理的素材。

[ClawHub 条目](${listing}) · [Grok API 文档](https://docs.acedata.cloud/openapi/grok.json)
`;
  const skill = `---
name: ${def.id}
description: Generate Grok videos or use Grok Chat Completions through Ace Data Cloud and retrieve the original video task ID.
---

# Grok via Ace Data Cloud

Use the native video provider or an operator-enabled \`ace_service_grok_*\` tool. Confirm the user's model, authorized inputs and budget before submitting a billable request. Chat Completions is an optional tool, not a native chat provider.

Save the returned \`task_id\`. Query the same ID with \`ace_service_grok_task_retrieve\` or multiple existing IDs with \`ace_service_grok_tasks_retrieve_batch\`. Report success only for a terminal task with usable media.

Prompts and reference media go to \`api.acedata.cloud\`. Configure the application key through the provider auth profile, SecretRef or \`${def.envVar}\`.
`;
  return { english, chinese, skill };
}
