# Fish Audio by Ace Data Cloud for OpenClaw

Use the independent `ace-fish-audio` speech provider for Fish Audio text-to-speech through Ace Data Cloud. Seven optional tools cover speech synthesis, voice discovery, voice creation, and original-task lookup. This integration is maintained by Ace Data Cloud; it is not the Fish Audio official plugin. It can coexist with OpenClaw's `fish-audio` provider and the Ace collection.

```sh
openclaw plugins install clawhub:@acedatacloud/fish-audio-openclaw@0.1.1
openclaw models auth login --provider ace-fish-audio --method api-key
openclaw plugins inspect ace-fish-audio --runtime --json
```

Copy an application API key with Fish Audio access from [Ace Data Cloud Applications](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen). Paste it into the provider prompt, or set `ACEDATA_FISH_AUDIO_API_KEY` or the supported SecretRef at `plugins.entries.ace-fish-audio.config.apiKey`. This key is independent of the collection and Fish Audio's direct API key. Authentication does not change your existing speech provider.

To select this provider, set `tts.provider` to `ace-fish-audio`. Optional settings belong under `tts.providers.ace-fish-audio`: `model` may be `s1`, `s2-pro` (default), or `s2.1-pro`; `speakerVoiceId` is a saved or public Fish voice ID. Use the optional `ace_service_fish_search_voices` tool to discover voices. In chat, `/tts status` checks the selection; `/tts audio <text>` requests speech and may incur charges.

OpenClaw may try other configured speech providers after an error. To restrict an active TTS persona to this provider, give it `fallbackPolicy: "fail"` and only an `ace-fish-audio` binding; see [OpenClaw TTS personas](https://docs.openclaw.ai/tools/tts/personas#fallback-policy). Review your host's effective settings before generating. This plugin adds no fallback provider.

Text and reference URLs are sent to `api.acedata.cloud`; synthesis and voice creation may consume Credits. Confirm the user's intent, rights to the voice or recording, and [current pricing](https://platform.acedata.cloud/models?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen) first. The Fish engine is transmitted as a request header. The one-shot `references` input needs a public HTTPS recording and its exact transcript; do not combine it with `reference_id`. The native provider returns an audio file; it does not claim streaming or telephony support.

For an asynchronous request preserve its `task_id`. After a timeout, polling error, or delivery failure, use `ace_service_fish_task_retrieve` with that same ID; do not submit another synthesis. Pending is not a delivered audio result. If no ID was returned, inspect request history before deciding what to do.

[ClawHub listing](https://clawhub.ai/acedatacloud/plugins/fish-audio-openclaw) · [Fish Audio API](https://platform.acedata.cloud/api/v1/services/fish/?lang=en) · [OpenClaw TTS](https://docs.openclaw.ai/tools/tts)

## 中文指南

# Fish Audio by Ace Data Cloud · OpenClaw

通过独立的 `ace-fish-audio` 语音 Provider 使用 Ace Data Cloud 的 Fish Audio 文字转语音。七个可选工具支持语音合成、音色查询、音色创建和原任务查询。此插件由 Ace Data Cloud 维护，不是 Fish Audio 官方插件，可与 OpenClaw 的 `fish-audio` Provider 和 Ace 合集共存。

```sh
openclaw plugins install clawhub:@acedatacloud/fish-audio-openclaw@0.1.1
openclaw models auth login --provider ace-fish-audio --method api-key
openclaw plugins inspect ace-fish-audio --runtime --json
```

在 [Ace Data Cloud 应用页](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen) 复制有 Fish Audio 权限的应用 Key，粘贴到 Provider 提示框；也可使用环境变量 `ACEDATA_FISH_AUDIO_API_KEY` 或 `plugins.entries.ace-fish-audio.config.apiKey` 的 SecretRef。该密钥独立于 Ace 合集和 Fish Audio 直连密钥，登录不会更改已有语音 Provider。

需要使用时，将 `tts.provider` 设为 `ace-fish-audio`。可在 `tts.providers.ace-fish-audio` 设置 `model`（`s1`、默认 `s2-pro` 或 `s2.1-pro`）和已保存或公开的 `speakerVoiceId`；可选工具 `ace_service_fish_search_voices` 用于查询音色。聊天中的 `/tts status` 查看选择，`/tts audio <text>` 会请求语音并可能产生费用。

OpenClaw 在出错后可能尝试其他已配置语音 Provider。如需严格限定单一 Provider，可为当前 TTS persona 设置 `fallbackPolicy: "fail"`，且只绑定 `ace-fish-audio`；参见 [OpenClaw TTS persona](https://docs.openclaw.ai/tools/tts/personas#fallback-policy)。生成前检查宿主实际配置；本插件不添加备选 Provider。

文本和参考素材 URL 会发送到 `api.acedata.cloud`；语音合成及音色创建可能消耗 Credits。先确认用户意图、声音或录音的使用授权及[当前价格](https://platform.acedata.cloud/models?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)。Fish 模型通过请求头传输。一次性 `references` 需要公开 HTTPS 录音及对应逐字文本，不可与 `reference_id` 同时使用。原生 Provider 返回音频文件，不宣称支持流式或电话语音。

异步请求须保存 `task_id`；超时、轮询出错或交付失败时，用 `ace_service_fish_task_retrieve` 查询同一任务，不重复合成。等待中不代表音频已交付；没有返回 ID 时先查请求记录。

[ClawHub 条目](https://clawhub.ai/acedatacloud/plugins/fish-audio-openclaw) · [Fish Audio API](https://platform.acedata.cloud/api/v1/services/fish/?lang=en) · [OpenClaw TTS](https://docs.openclaw.ai/tools/tts)
