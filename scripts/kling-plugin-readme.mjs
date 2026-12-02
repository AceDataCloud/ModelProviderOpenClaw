export function renderKlingDocs({ def, app, pricing, listing }) {
  const english = `# Kling by Ace Data Cloud for OpenClaw

Generate Kling videos through Ace Data Cloud with the independent \`${def.id}\` video provider. The package also offers twelve optional tools for generation, motion, lip sync, talking photos, commercial workflows, voices, elements and original-task lookup. It does not change your chat provider.

\`\`\`sh
openclaw plugins install clawhub:${def.packageName}@${def.version}
openclaw models auth login --provider ${def.id} --method api-key
openclaw plugins inspect ${def.id} --runtime --json
\`\`\`

Copy an application API key with Kling generation and task-query access from [Ace Data Cloud Applications](${app}). Paste it into the provider prompt, or configure \`${def.envVar}\` or the supported SecretRef at \`plugins.entries.${def.id}.config.apiKey\`. Existing selected media models are not replaced.

The provider supports \`kling-v3-turbo\`, \`kling-v3\`, \`kling-v3-omni\`, \`kling-o1\` and the earlier Kling models listed in the [API reference](https://docs.acedata.cloud/openapi/kling.json). Native text-to-video and first/end-frame image-to-video use \`ace-kling\`. For motion control, lip sync or other specialized actions, enable the corresponding optional \`ace_service_kling_*\` tool.

Prompts and reference media are sent to \`api.acedata.cloud\`. Generation and editing can spend Ace Credits; confirm the user's selected model and [current pricing](${pricing}) before submission. Preserve the original \`task_id\` and query it with \`ace_service_kling_task_retrieve\` after a timeout. A pending task is not a completed video. Use only media you are authorized to process.

[ClawHub listing](${listing}) · [Kling API reference](https://docs.acedata.cloud/openapi/kling.json)
`;
  const chinese = `# Kling by Ace Data Cloud · OpenClaw

通过 Ace Data Cloud 的独立 \`${def.id}\` 视频 Provider 生成 Kling 视频。插件还提供 12 个可选工具，支持生成、动作控制、口型同步、照片说话、商业场景、音色、元素和原任务查询；不会改变聊天 Provider。

\`\`\`sh
openclaw plugins install clawhub:${def.packageName}@${def.version}
openclaw models auth login --provider ${def.id} --method api-key
openclaw plugins inspect ${def.id} --runtime --json
\`\`\`

在 [Ace Data Cloud 应用页](${app}) 复制有 Kling 生成和任务查询权限的应用 Key，粘贴到 Provider 提示框。也可使用环境变量 \`${def.envVar}\` 或 \`plugins.entries.${def.id}.config.apiKey\` 的 SecretRef。现有已选择的媒体模型不会被替换。

Provider 支持 \`kling-v3-turbo\`、\`kling-v3\`、\`kling-v3-omni\`、\`kling-o1\` 以及[接口文档](https://docs.acedata.cloud/openapi/kling.json)列出的旧模型。原生入口支持文生视频和首尾帧图生视频；动作控制、口型同步等专项能力使用相应的 \`ace_service_kling_*\` 可选工具。

提示词与参考素材会发往 \`api.acedata.cloud\`。生成和编辑可能消耗 Ace Credits，提交前确认用户选择的模型和[当前价格](${pricing})。保存原 \`task_id\`，超时后用 \`ace_service_kling_task_retrieve\` 查询同一任务，不重复提交；等待中的任务不代表视频已经完成。仅使用获授权处理的素材。

[ClawHub 条目](${listing}) · [Kling API 文档](https://docs.acedata.cloud/openapi/kling.json)
`;
  const skill = `---
name: ${def.id}
description: Generate Kling videos or use Kling media tools through Ace Data Cloud and retrieve the original task ID.
---

# Kling via Ace Data Cloud

Use the native video provider or an operator-enabled \`ace_service_kling_*\` tool. Confirm the user's model, authorized inputs and budget before submitting a billable request. Use the specialized tools for motion control, lip sync and other operations beyond native text/image-to-video.

Save the returned \`task_id\`. Query the same ID with \`ace_service_kling_task_retrieve\` or multiple existing IDs with \`ace_service_kling_tasks_retrieve_batch\`. Report success only for a terminal task with usable media.

Prompts and reference media go to \`api.acedata.cloud\`. Configure the application key through the provider auth profile, SecretRef or \`${def.envVar}\`.
`;
  return { english, chinese, skill };
}
