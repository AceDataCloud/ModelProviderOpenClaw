# Tripo 3D by Ace Data Cloud · OpenClaw

通过 Ace Data Cloud 使用 Tripo 3D。独立代码插件提供九个可选工具，覆盖模型生成、导入、贴图、转换、绑定、动画和任务查询。该集成由 Ace Data Cloud 维护，不是 Tripo 官方插件；可与 Ace 合集共存，不注册聊天或原生 3D Provider。

```sh
openclaw plugins install clawhub:@acedatacloud/tripo-openclaw@0.1.1
openclaw plugins inspect ace-tripo --runtime --json
```

在 [Ace Data Cloud 应用页](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen) 复制具有 Tripo 权限的应用 API Key，设为 OpenClaw 进程的 `ACEDATA_TRIPO_API_KEY` 环境变量，或使用 `plugins.entries.ace-tripo.config.apiKey` 支持的 SecretRef。该密钥独立于合集；不要把密钥放进提示词或工具参数。

在 Agent 工具策略中启用所需可选工具。`ace_service_tripo_generate` 接受提示词、单张图片 URL 或有序多视图；`ace_service_tripo_import`、`ace_service_tripo_texture`、`ace_service_tripo_convert`、`ace_service_tripo_rig_check`、`ace_service_tripo_rig` 和 `ace_service_tripo_retarget` 用于模型处理。`ace_service_tripo_retrieve` 与 `ace_service_tripo_retrieve_batch` 查询任务。

提示词与参考素材 URL 会发送到 `api.acedata.cloud`。计费操作前请确认用户意图、参考素材使用权和[当前价格](https://platform.acedata.cloud/models?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)。保存返回的任务 ID；超时或交付失败时查询原任务，不要盲目重复提交。等待中不代表模型已交付；成功后通过返回的 `model_url` 获取模型。

[ClawHub 条目](https://clawhub.ai/acedatacloud/plugins/tripo-openclaw) · [Tripo API](https://platform.acedata.cloud/api/v1/services/tripo/?lang=en) · [源码](https://github.com/AceDataCloud/ModelProviderOpenClaw)
