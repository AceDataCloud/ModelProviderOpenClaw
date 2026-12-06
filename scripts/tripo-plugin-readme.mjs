export function renderTripoDocs({ def, app, pricing, listing }) {
  const english = `# Tripo 3D by Ace Data Cloud for OpenClaw

Use Tripo 3D through Ace Data Cloud with nine optional OpenClaw tools for model generation, import, texturing, conversion, rigging, animation and task retrieval. This independently installed code plugin is maintained by Ace Data Cloud and is not an official Tripo plugin. It can coexist with the Ace collection; it does not register a chat or native 3D provider.

\`\`\`sh
openclaw plugins install clawhub:${def.packageName}@${def.version}
openclaw plugins inspect ${def.id} --runtime --json
\`\`\`

Copy an application API key with Tripo access from [Ace Data Cloud Applications](${app}). Set \`${def.envVar}\` for the OpenClaw process or use the supported SecretRef at \`plugins.entries.${def.id}.config.apiKey\`. The key is independent of the collection. Keep credentials out of prompts and tool arguments.

Enable the optional tools in your agent's tool policy. Use \`ace_service_tripo_generate\` with a prompt, one image URL or ordered image views. \`ace_service_tripo_import\`, \`ace_service_tripo_texture\`, \`ace_service_tripo_convert\`, \`ace_service_tripo_rig_check\`, \`ace_service_tripo_rig\` and \`ace_service_tripo_retarget\` operate on models. \`ace_service_tripo_retrieve\` and \`ace_service_tripo_retrieve_batch\` query tasks.

Prompts and reference URLs are sent to \`api.acedata.cloud\`. Confirm the user's intent, rights to reference assets and [current pricing](${pricing}) before billable operations. Save the returned task ID and use the same ID for lookup after timeouts or delivery failures; do not submit a replacement task blindly. A pending task is not a delivered model. On success, use the returned \`model_url\` to retrieve the model.

[ClawHub listing](${listing}) · [Tripo API](https://platform.acedata.cloud/api/v1/services/tripo/?lang=en) · [Source](https://github.com/AceDataCloud/ModelProviderOpenClaw)
`;
  const chinese = `# Tripo 3D by Ace Data Cloud · OpenClaw

通过 Ace Data Cloud 使用 Tripo 3D。独立代码插件提供九个可选工具，覆盖模型生成、导入、贴图、转换、绑定、动画和任务查询。该集成由 Ace Data Cloud 维护，不是 Tripo 官方插件；可与 Ace 合集共存，不注册聊天或原生 3D Provider。

\`\`\`sh
openclaw plugins install clawhub:${def.packageName}@${def.version}
openclaw plugins inspect ${def.id} --runtime --json
\`\`\`

在 [Ace Data Cloud 应用页](${app}) 复制具有 Tripo 权限的应用 API Key，设为 OpenClaw 进程的 \`${def.envVar}\` 环境变量，或使用 \`plugins.entries.${def.id}.config.apiKey\` 支持的 SecretRef。该密钥独立于合集；不要把密钥放进提示词或工具参数。

在 Agent 工具策略中启用所需可选工具。\`ace_service_tripo_generate\` 接受提示词、单张图片 URL 或有序多视图；\`ace_service_tripo_import\`、\`ace_service_tripo_texture\`、\`ace_service_tripo_convert\`、\`ace_service_tripo_rig_check\`、\`ace_service_tripo_rig\` 和 \`ace_service_tripo_retarget\` 用于模型处理。\`ace_service_tripo_retrieve\` 与 \`ace_service_tripo_retrieve_batch\` 查询任务。

提示词与参考素材 URL 会发送到 \`api.acedata.cloud\`。计费操作前请确认用户意图、参考素材使用权和[当前价格](${pricing})。保存返回的任务 ID；超时或交付失败时查询原任务，不要盲目重复提交。等待中不代表模型已交付；成功后通过返回的 \`model_url\` 获取模型。

[ClawHub 条目](${listing}) · [Tripo API](https://platform.acedata.cloud/api/v1/services/tripo/?lang=en) · [源码](https://github.com/AceDataCloud/ModelProviderOpenClaw)
`;
  const skill = `---
name: ${def.id}
description: Generate and process Tripo 3D models through Ace Data Cloud and retrieve the original task.
---

# Tripo 3D via Ace Data Cloud

Use the enabled \`ace_service_tripo_*\` tools. Confirm the user's intent, asset rights and budget before billable work. Prompts and reference URLs go to \`api.acedata.cloud\`. Use the separate Tripo application key via \`${def.envVar}\` or the supported plugin SecretRef; never put the key in tool arguments.

Generate from a prompt, one image or ordered image views. Import, texture, convert, rig and retarget models with the corresponding tools. Save each returned task ID and retrieve the same task after a timeout; do not blindly resubmit. Pending is not a delivered model. Return the completed model URL when available.
`;
  return { english, chinese, skill };
}
