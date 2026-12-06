# DeepSeek by Ace Data Cloud · OpenClaw

通过 Ace Data Cloud 在 OpenClaw 中使用独立的 DeepSeek 聊天 provider。本集成由 Ace Data Cloud 维护，不表示 DeepSeek 官方背书；API 处于 Beta。

安装前在 [ClawHub](https://clawhub.ai/acedatacloud/plugins/deepseek-openclaw) 确认发布者为 **acedatacloud** 且已有公开版本：

```sh
openclaw plugins install clawhub:@acedatacloud/deepseek-openclaw@0.1.0
openclaw plugins inspect ace-deepseek --runtime --json
```

1. 注册或登录 [Ace Data Cloud 应用页](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)，打开具有 DeepSeek 权限的应用。
2. 复制 **API Key**，或选择 **Manage Keys → Create** 创建单独密钥。检查 **Allowed APIs**、有效期和使用限制；复制不带 `Bearer ` 前缀的原始密钥，平台管理令牌不能替代应用密钥。
3. 将 `ACEDATA_DEEPSEEK_API_KEY` 设置到 OpenClaw 进程环境，或使用该 provider 的 API Key 登录：

```sh
openclaw models auth login --provider ace-deepseek --method api-key
openclaw models list --provider ace-deepseek --all --json
```

独立 provider 可与 Ace 合集及其他 provider 共存。登录会保留已有默认模型；如需使用 DeepSeek，可在 OpenClaw 中选择 `ace-deepseek/deepseek-v4-flash`。目录包含当前 DeepSeek API 的六个公开 ID：`deepseek-flash`、`deepseek-v4-pro`、`deepseek-v3.2`、`deepseek-v4.1-flash`、`deepseek-v4.1-flash-1017`、`deepseek-v4-flash`。

插件配置为文本输入。函数工具仅对 `deepseek-v4-flash`、`deepseek-v4.1-flash` 和 `deepseek-v4.1-flash-1017` 启用；其他三个 ID 的工具支持仍待验证。图片输入和型号级思考控制暂不声明。插件使用保守的 32768 token 上下文和 4096 token 输出客户端上限，不代表 API 的最大限制。

提示词与工具消息会发送至 `api.acedata.cloud`。推理可能消耗 Ace Credits，使用前请核对[当前价格与余额](https://platform.acedata.cloud/models?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)。宿主展示的美元成本是按 40 Credits / 7 美元套餐估算；实际套餐和折扣可能不同。安装或模型列表不能证明真实推理与扣费成功。

不要在提示词或截图中放入密钥。请求失败时先检查原始响应及用量记录再决定是否重试；插件不另加自动重试或模型替代。

[ClawHub 条目](https://clawhub.ai/acedatacloud/plugins/deepseek-openclaw) · [DeepSeek API](https://platform.acedata.cloud/api/v1/services/deepseek/?lang=en) · [源码](https://github.com/AceDataCloud/ModelProviderOpenClaw)
