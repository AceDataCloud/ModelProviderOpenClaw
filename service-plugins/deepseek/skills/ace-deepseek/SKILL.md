---
name: ace-deepseek
description: Use DeepSeek chat models through the separately configured Ace Data Cloud provider.
---

# DeepSeek via Ace Data Cloud

Select a model under `ace-deepseek/` only when the user requests it. The DeepSeek API is Beta and requests may consume Credits. Credentials belong in the host provider configuration or `ACEDATA_DEEPSEEK_API_KEY`, never in prompts. Prompts and tool messages are sent to Ace Data Cloud. Preserve a failed request's response and usage evidence before considering a retry; do not silently substitute models.
