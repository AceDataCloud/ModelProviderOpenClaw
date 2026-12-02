# Kling by Ace Data Cloud · OpenClaw

通过 Ace Data Cloud 的独立 `ace-kling` 视频 Provider 生成 Kling 视频。插件还提供 12 个可选工具，支持生成、动作控制、口型同步、照片说话、商业场景、音色、元素和原任务查询；不会改变聊天 Provider。

```sh
openclaw plugins install clawhub:@acedatacloud/kling-openclaw@0.1.0
openclaw models auth login --provider ace-kling --method api-key
openclaw plugins inspect ace-kling --runtime --json
```

在 [Ace Data Cloud 应用页](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen) 复制有 Kling 生成和任务查询权限的应用 Key，粘贴到 Provider 提示框。也可使用环境变量 `ACEDATA_KLING_API_KEY` 或 `plugins.entries.ace-kling.config.apiKey` 的 SecretRef。现有已选择的媒体模型不会被替换。

Provider 支持 `kling-v3-turbo`、`kling-v3`、`kling-v3-omni`、`kling-o1` 以及[接口文档](https://docs.acedata.cloud/openapi/kling.json)列出的旧模型。原生入口支持文生视频和首尾帧图生视频；动作控制、口型同步等专项能力使用相应的 `ace_service_kling_*` 可选工具。

提示词与参考素材会发往 `api.acedata.cloud`。生成和编辑可能消耗 Ace Credits，提交前确认用户选择的模型和[当前价格](https://platform.acedata.cloud/models?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)。保存原 `task_id`，超时后用 `ace_service_kling_task_retrieve` 查询同一任务，不重复提交；等待中的任务不代表视频已经完成。仅使用获授权处理的素材。

[ClawHub 条目](https://clawhub.ai/acedatacloud/plugins/kling-openclaw) · [Kling API 文档](https://docs.acedata.cloud/openapi/kling.json)
