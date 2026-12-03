export function renderMaestroDocs({ def, app, pricing, listing }) {
  const english = `# Maestro by Ace Data Cloud for OpenClaw

Produce narrated, captioned, avatar or other short videos from a brief through Ace Data Cloud's independently installable Maestro plugin. The Maestro video API is Beta. This plugin is maintained by Ace Data Cloud; it is not bundled with OpenClaw.

Before installing, verify that [ClawHub](${listing}) shows publisher **acedatacloud** and a published version:

\`\`\`sh
openclaw plugins install clawhub:${def.packageName}@${def.version}
openclaw plugins inspect ${def.id} --runtime --json
\`\`\`

1. Register or sign in at [Ace Data Cloud Applications](${app}) and open an application with Maestro access.
2. Copy its **API Key**, or choose **Manage Keys → Create**. Check **Allowed APIs**, expiration and usage limits. Use the raw key without a \`Bearer \` prefix; a platform-management token is not an application API key.
3. Set \`${def.envVar}\` for the OpenClaw process, or use the provider's API-key login:

\`\`\`sh
openclaw models auth login --provider ${def.id} --method api-key
\`\`\`

The plugin can coexist with the Ace collection and other providers. Login preserves an existing video selection. \`${def.id}/${def.model}\` is the OpenClaw selection ID for this service, not a model parameter sent to the Maestro API.

## Produce and recover a video

Check your [balance and current pricing](${pricing}) first. This example creates a **billable** task:

\`\`\`sh
openclaw infer video generate --model ${def.id}/${def.model} --prompt "A short introduction to vector databases" --duration 5 --aspect-ratio 16:9 --output maestro.mp4
\`\`\`

The API accepts 5–300 whole seconds and one output language; its defaults are 30 seconds, \`zh-cn\` and \`9:16\`. Successful jobs are charged by actual delivered duration, never above the requested duration. A submitted task is not a completed video. Native generation polls the original task and returns only a succeeded task with a successful response and a video URL. If it times out or cannot check the task, preserve the displayed task ID and use \`ace_service_maestro_task_retrieve\`; do not submit a replacement automatically.

The optional \`ace_service_maestro_video\` tool submits one task and returns its task ID. It supports \`generate\`, \`remix\`, \`edit\`, and \`extend\`; the last three require the existing \`ref_task_id\`. \`ace_service_maestro_task_retrieve\` reads one original task, and \`ace_service_maestro_task_list\` lists tasks visible to the current executor. A failed, pending, missing or inconsistent task is never presented as a completed video. The plugin does not expose callback URLs or task deletion; use the read-only retrieval tools.

References can include up to 20 public HTTPS image, video or audio URLs. Native OpenClaw references must include a URL; upload local buffers through your own authorized workflow first. \`captions\` requires a video file URL and \`avatar\` a portrait URL. Prompts and reference URLs are sent to \`api.acedata.cloud\`; API keys are not sent to returned media URLs. The plugin does not add a separate payment dialog or model fallback.

![Find the application API Key or open Manage Keys](https://raw.githubusercontent.com/AceDataCloud/SunoDify/8d3d03570e73324220f111f7fe343da0792a8071/_assets/tutorial/get-api-key-en.png)

[ClawHub listing](${listing}) · [Maestro API](https://platform.acedata.cloud/api/v1/services/maestro/?lang=en) · [Source](https://github.com/AceDataCloud/OpenClawProvider)
`;
  const chinese = `# Maestro by Ace Data Cloud · OpenClaw

通过 Ace Data Cloud 的独立 Maestro 插件，根据简报制作配音、字幕、数字人等视频。Maestro 视频 API 处于 Beta；插件由 Ace Data Cloud 维护，不随 OpenClaw 内置。

安装前在 [ClawHub](${listing}) 确认发布者为 **acedatacloud** 且已有公开版本：

\`\`\`sh
openclaw plugins install clawhub:${def.packageName}@${def.version}
openclaw plugins inspect ${def.id} --runtime --json
\`\`\`

1. 注册或登录 [Ace Data Cloud 应用页](${app})，打开具有 Maestro 权限的应用。
2. 复制 **API Key**，或选择 **Manage Keys → Create** 创建单独密钥。检查 **Allowed APIs**、有效期和使用限制；复制不带 \`Bearer \` 的原始密钥，平台管理令牌不能替代应用密钥。
3. 将 \`${def.envVar}\` 设置到 OpenClaw 进程环境，或使用该 provider 的 API Key 登录：

\`\`\`sh
openclaw models auth login --provider ${def.id} --method api-key
\`\`\`

独立插件可与 Ace 合集及其他 provider 共存，登录保留已有视频选择。\`${def.id}/${def.model}\` 是 OpenClaw 中选择该服务的 ID，不会作为型号参数发送给 Maestro API。

## 制作与恢复视频

先核对[余额和当前价格](${pricing})。以下示例会创建**计费任务**：

\`\`\`sh
openclaw infer video generate --model ${def.id}/${def.model} --prompt "用短视频介绍向量数据库" --duration 5 --aspect-ratio 16:9 --output maestro.mp4
\`\`\`

接口支持 5–300 秒整数时长和一种输出语言；默认 30 秒、\`zh-cn\`、\`9:16\`。成功任务按实际交付秒数计费，最高不超过请求时长。提交成功不代表视频完成。原生调用会回查同一任务，只在状态成功、响应成功且有视频 URL 时返回；超时或回查失败时保留显示的 task ID，通过 \`ace_service_maestro_task_retrieve\` 查原任务，不要自动重新创建。

可选工具 \`ace_service_maestro_video\` 只提交一次并返回 task ID，支持 \`generate\`、\`remix\`、\`edit\`、\`extend\`，后三者必须提供已有 \`ref_task_id\`。\`ace_service_maestro_task_retrieve\` 回查单个原任务，\`ace_service_maestro_task_list\` 查看当前执行者可见的任务。失败、进行中、缺失或状态不一致都不会被当成已交付。 插件不暴露回调 URL 或任务删除，使用只读回查工具即可。

参考材料最多 20 个公开 HTTPS 图片、视频或音频 URL。原生 OpenClaw 参考素材需要 URL；本地文件先通过自己已授权的流程上传。\`captions\` 需要视频 URL，\`avatar\` 需要人物图片 URL。提示词和参考 URL 发送至 \`api.acedata.cloud\`，API Key 不发送给返回的媒体地址；插件不另加支付确认或模型替代。

[ClawHub 条目](${listing}) · [Maestro API](https://platform.acedata.cloud/api/v1/services/maestro/?lang=en) · [源码](https://github.com/AceDataCloud/OpenClawProvider)
`;
  const skill = `---
name: ${def.id}
description: Produce and retrieve Maestro videos through the separately configured Ace Data Cloud provider.
---

# Maestro via Ace Data Cloud

Use this plugin only for a user-requested video task. Maestro video generation is Beta and may consume Credits based on delivered duration. Credentials belong in the host provider configuration or \`${def.envVar}\`, never in prompts. Submit once, preserve the task ID, and retrieve that same task after a timeout; do not silently resubmit or substitute a model. Only a succeeded task with a successful response and video URL is a completed result. Reference URLs are sent to Ace Data Cloud.
`;
  return { english, chinese, skill };
}
