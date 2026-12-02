---
name: ace-glm
description: Use GLM chat models through the separately configured Ace Data Cloud provider.
---

# GLM via Ace Data Cloud

Select a model under `ace-glm/` only when the user requests it. The GLM API is Beta and requests may consume Credits. Credentials belong in the host provider configuration or `ACEDATA_GLM_API_KEY`, never in prompts. Prompts and supported image inputs are sent to Ace Data Cloud. Preserve a failed request's response and usage evidence before considering a retry; do not silently substitute models.
