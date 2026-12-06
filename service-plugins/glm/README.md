# GLM by Ace Data Cloud for OpenClaw

Use the GLM chat model family through Ace Data Cloud with an independently installable OpenClaw provider. This integration is maintained by Ace Data Cloud and is not an official Zhipu endorsement. GLM API access is Beta.

Before installing, verify that [ClawHub](https://clawhub.ai/acedatacloud/plugins/glm-openclaw) shows publisher **acedatacloud** and a published version:

```sh
openclaw plugins install clawhub:@acedatacloud/glm-openclaw@0.1.0
openclaw plugins inspect ace-glm --runtime --json
```

1. Register or sign in at [Ace Data Cloud Applications](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen) and open an application with GLM access.
2. Copy its **API Key**, or choose **Manage Keys → Create**. Check **Allowed APIs**, expiration and usage limits. Use the raw key without a `Bearer ` prefix; a platform-management token is not an application API key.
3. Configure `ACEDATA_GLM_API_KEY` for the OpenClaw process, or use the provider's API-key login:

```sh
openclaw models auth login --provider ace-glm --method api-key
openclaw models list --provider ace-glm --all --json
```

The provider can coexist with the Ace collection and other providers. Login preserves an existing default model; to choose GLM for your agent, select `ace-glm/glm-5.3` in OpenClaw. The catalog also lists the other public GLM model IDs, including the image-input `glm-4.5v` model.

![Find the application API Key or open Manage Keys](https://raw.githubusercontent.com/AceDataCloud/SunoDify/8d3d03570e73324220f111f7fe343da0792a8071/_assets/tutorial/get-api-key-en.png)

Prompts and any supported image inputs are sent to `api.acedata.cloud`. Inference may consume Ace Credits; check [current prices and balance](https://platform.acedata.cloud/models?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen) before use. The host's USD model-cost metadata is an estimate based on the 40 Credits / $7 package; your package and discounts can differ. The older GLM-3 model has a conservative 4096-token output cap in this plugin. A successful installation or model listing is not proof of a completed or billed inference.

Keep API keys out of prompts and screenshots. If a request fails, inspect the original response and usage history before retrying; the plugin does not add a separate retry or model fallback.

[ClawHub listing](https://clawhub.ai/acedatacloud/plugins/glm-openclaw) · [GLM API](https://platform.acedata.cloud/api/v1/services/glm/?lang=en) · [Source](https://github.com/AceDataCloud/ModelProviderOpenClaw)

## 中文指南

# GLM by Ace Data Cloud · OpenClaw

通过 Ace Data Cloud 在 OpenClaw 中使用独立的 GLM 聊天模型 provider。本集成由 Ace Data Cloud 维护，不表示智谱官方背书；GLM API 处于 Beta。

安装前在 [ClawHub](https://clawhub.ai/acedatacloud/plugins/glm-openclaw) 确认发布者为 **acedatacloud** 且已有公开版本：

```sh
openclaw plugins install clawhub:@acedatacloud/glm-openclaw@0.1.0
openclaw plugins inspect ace-glm --runtime --json
```

1. 注册或登录 [Ace Data Cloud 应用页](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)，打开具有 GLM 权限的应用。
2. 复制 **API Key**，或选择 **Manage Keys → Create** 创建单独密钥。检查 **Allowed APIs**、有效期和使用限制；复制不带 `Bearer ` 前缀的原始密钥，平台管理令牌不能替代应用密钥。
3. 将 `ACEDATA_GLM_API_KEY` 设置到 OpenClaw 进程环境，或使用该 provider 的 API Key 登录：

```sh
openclaw models auth login --provider ace-glm --method api-key
openclaw models list --provider ace-glm --all --json
```

独立 provider 可与 Ace 合集及其他 provider 共存。登录会保留已有默认模型；如需使用 GLM，可在 OpenClaw 中选择 `ace-glm/glm-5.3`。目录也列出其他公开 GLM 型号，包括支持图片输入的 `glm-4.5v`。

提示词和支持的图片输入会发送至 `api.acedata.cloud`。推理可能消耗 Ace Credits，使用前请核对[当前价格与余额](https://platform.acedata.cloud/models?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)。宿主展示的美元成本是按 40 Credits / 7 美元套餐估算；实际套餐和折扣可能不同。较旧的 GLM-3 在本插件中使用保守的 4096 token 输出上限。安装或模型列表不能证明真实推理与扣费成功。

不要在提示词或截图中放入密钥。请求失败时先检查原始响应及用量记录再决定是否重试；插件不另加自动重试或模型替代。

[ClawHub 条目](https://clawhub.ai/acedatacloud/plugins/glm-openclaw) · [GLM API](https://platform.acedata.cloud/api/v1/services/glm/?lang=en) · [源码](https://github.com/AceDataCloud/ModelProviderOpenClaw)
