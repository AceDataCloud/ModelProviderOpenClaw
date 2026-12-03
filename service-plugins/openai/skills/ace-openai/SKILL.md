---
name: ace-openai
description: Use OpenAI chat and Responses models through the separately configured Ace Data Cloud provider.
---

# OpenAI via Ace Data Cloud

Select a model under `ace-openai/` only when the user requests it. Requests may consume Credits, while documented free aliases have account-dependent quotas. Credentials belong in the host provider configuration or `ACEDATA_OPENAI_API_KEY`, never in prompts. Prompts, images and tool messages are sent to Ace Data Cloud. Preserve a failed request's response and usage evidence before considering a retry; do not silently substitute models.
