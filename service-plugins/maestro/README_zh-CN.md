# Maestro by Ace Data Cloud · OpenClaw

通过 Ace Data Cloud 的独立 Maestro 插件，根据简报制作配音、字幕、数字人等视频。Maestro 视频 API 处于 Beta；插件由 Ace Data Cloud 维护，不随 OpenClaw 内置。

安装前在 [ClawHub](https://clawhub.ai/acedatacloud/plugins/maestro-openclaw) 确认发布者为 **acedatacloud** 且已有公开版本：

```sh
openclaw plugins install clawhub:@acedatacloud/maestro-openclaw@0.1.0
openclaw plugins inspect ace-maestro --runtime --json
```

1. 注册或登录 [Ace Data Cloud 应用页](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)，打开具有 Maestro 权限的应用。
2. 复制 **API Key**，或选择 **Manage Keys → Create** 创建单独密钥。检查 **Allowed APIs**、有效期和使用限制；复制不带 `Bearer ` 的原始密钥，平台管理令牌不能替代应用密钥。
3. 将 `ACEDATA_MAESTRO_API_KEY` 设置到 OpenClaw 进程环境，或使用该 provider 的 API Key 登录：

```sh
openclaw models auth login --provider ace-maestro --method api-key
```

独立插件可与 Ace 合集及其他 provider 共存，登录保留已有视频选择。`ace-maestro/maestro` 是 OpenClaw 中选择该服务的 ID，不会作为型号参数发送给 Maestro API。

## 制作与恢复视频

先核对[余额和当前价格](https://platform.acedata.cloud/models?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)。以下示例会创建**计费任务**：

```sh
openclaw infer video generate --model ace-maestro/maestro --prompt "用短视频介绍向量数据库" --duration 5 --aspect-ratio 16:9 --output maestro.mp4
```

接口支持 5–300 秒整数时长和一种输出语言；默认 30 秒、`zh-cn`、`9:16`。成功任务按实际交付秒数计费，最高不超过请求时长。提交成功不代表视频完成。原生调用会回查同一任务，只在状态成功、响应成功且有视频 URL 时返回；超时或回查失败时保留显示的 task ID，通过 `ace_service_maestro_task_retrieve` 查原任务，不要自动重新创建。

可选工具 `ace_service_maestro_video` 只提交一次并返回 task ID，支持 `generate`、`remix`、`edit`、`extend`，后三者必须提供已有 `ref_task_id`。`ace_service_maestro_task_retrieve` 回查单个原任务，`ace_service_maestro_task_list` 查看当前执行者可见的任务。失败、进行中、缺失或状态不一致都不会被当成已交付。 插件不暴露回调 URL 或任务删除，使用只读回查工具即可。

参考材料最多 20 个公开 HTTPS 图片、视频或音频 URL。原生 OpenClaw 参考素材需要 URL；本地文件先通过自己已授权的流程上传。`captions` 需要视频 URL，`avatar` 需要人物图片 URL。提示词和参考 URL 发送至 `api.acedata.cloud`，API Key 不发送给返回的媒体地址；插件不另加支付确认或模型替代。

[ClawHub 条目](https://clawhub.ai/acedatacloud/plugins/maestro-openclaw) · [Maestro API](https://platform.acedata.cloud/api/v1/services/maestro/?lang=en) · [源码](https://github.com/AceDataCloud/OpenClawProvider)
