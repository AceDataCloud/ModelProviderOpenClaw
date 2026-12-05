# Qwen Image by Ace Data Cloud · OpenClaw

通过 Ace Data Cloud 的 `qwen-image-3.0` 和 `qwen-image-3.0-pro` 生成或编辑图像。原生图片 Provider 为 `ace-qwen-image`，每次最多输出六张图片，最多接收三张参考图。

```sh
openclaw plugins install clawhub:@acedatacloud/qwen-image-openclaw@0.1.0
openclaw models auth login --provider ace-qwen-image --method api-key
openclaw plugins inspect ace-qwen-image --runtime --json
```

在 [Ace Data Cloud 应用页](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen) 复制有 Qwen Image 生成和任务查询权限的应用 Key，粘贴到本 Provider 提示框。环境变量为 `ACEDATA_QWEN_IMAGE_API_KEY`，SecretRef 配置字段为 `plugins.entries.ace-qwen-image.config.apiKey`。

使用原生图片 Provider，或启用 `ace_service_qwen_image` 执行生成和编辑。保存原 `task_id`，用 `ace_service_qwen_image_task_retrieve` 查询单条任务，用 `ace_service_qwen_image_tasks_retrieve_batch` 查询已有的多个任务 ID。

提示词和参考图会发往 `api.acedata.cloud`。生成和编辑可能消耗 Ace Credits，提交前按用户授权选定模型、输出数量和参考图，并核对 [当前价格](https://platform.acedata.cloud/models?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)。超时后查询同一个任务 ID。

[ClawHub 条目](https://clawhub.ai/acedatacloud/plugins/qwen-image-openclaw) · [Qwen Image API 文档](https://docs.acedata.cloud/openapi/qwen-image.json)
