# FLUX by Ace Data Cloud for OpenClaw

Generate or edit FLUX images and create FLUX 3 videos through Ace Data Cloud. This independent plugin registers the `ace-flux` image and video providers plus five optional FLUX tools. It does not change your chat provider.

```sh
openclaw plugins install clawhub:@acedatacloud/flux-openclaw@0.1.0
openclaw models auth login --provider ace-flux --method api-key
openclaw plugins inspect ace-flux --runtime --json
```

Copy an application API key with FLUX image, video and task-query access from [Ace Data Cloud Applications](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen). Paste it into the provider's key prompt. Alternatively configure `ACEDATA_FLUX_API_KEY` or the supported SecretRef at `plugins.entries.ace-flux.config.apiKey`. Existing selected media models are not replaced.

The image provider supports `flux-dev`, `flux-pro`, `flux-kontext-pro`, `flux-kontext-max`, `flux-2-flex`, `flux-2-pro`, `flux-2-max` and `flux-2-klein`. Use `flux-3` with the video provider. Optional tools are `ace_service_flux_generate_image`, `ace_service_flux_edit_image`, `ace_service_flux_generate_video`, `ace_service_flux_task_retrieve` and `ace_service_flux_tasks_retrieve_batch`.

Prompts and reference media are sent to `api.acedata.cloud`. Generation and editing can spend Ace Credits; confirm the user's selected model and [current pricing](https://platform.acedata.cloud/models?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen) before submission. Keep the original `task_id` and query it after a timeout rather than submitting again. A pending task is not a completed output.

[ClawHub listing](https://clawhub.ai/acedatacloud/plugins/flux-openclaw) · [FLUX API reference](https://docs.acedata.cloud/openapi/flux.json)

## 中文指南

# FLUX by Ace Data Cloud · OpenClaw

通过 Ace Data Cloud 生成或编辑 FLUX 图片，并创建 FLUX 3 视频。此独立插件注册 `ace-flux` 图片与视频 Provider 以及五个可选 FLUX 工具，不改变聊天 Provider。

```sh
openclaw plugins install clawhub:@acedatacloud/flux-openclaw@0.1.0
openclaw models auth login --provider ace-flux --method api-key
openclaw plugins inspect ace-flux --runtime --json
```

在 [Ace Data Cloud 应用页](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen) 复制有 FLUX 图片、视频和任务查询权限的应用 Key，粘贴到 Provider 的提示框。也可使用环境变量 `ACEDATA_FLUX_API_KEY` 或 `plugins.entries.ace-flux.config.apiKey` 的 SecretRef。现有已选择的媒体模型不会被替换。

图片 Provider 支持 `flux-dev`、`flux-pro`、`flux-kontext-pro`、`flux-kontext-max`、`flux-2-flex`、`flux-2-pro`、`flux-2-max` 和 `flux-2-klein`；视频 Provider 使用 `flux-3`。五个可选工具分别为 `ace_service_flux_generate_image`、`ace_service_flux_edit_image`、`ace_service_flux_generate_video`、`ace_service_flux_task_retrieve` 和 `ace_service_flux_tasks_retrieve_batch`。

提示词与参考素材会发往 `api.acedata.cloud`。生成和编辑可能消耗 Ace Credits，提交前确认用户选择的模型及[当前价格](https://platform.acedata.cloud/models?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)。保存原 `task_id`，超时后查询同一任务，不重复提交；等待中的任务不代表作品已经完成。

[ClawHub 条目](https://clawhub.ai/acedatacloud/plugins/flux-openclaw) · [FLUX API 文档](https://docs.acedata.cloud/openapi/flux.json)
