---
name: ace-localization
description: Translate a user's text or JSON locale content through the Ace Data Cloud Localization API.
---

# Localization via Ace Data Cloud

Use the enabled `ace_service_localization_translate` tool only for the user's request. Pass text or a native JSON object/array as `content`, choose `format` and a supported `locale`, and set `confirm: true`. Return `data.localized_content`. The API is Beta and translation can consume credits. Send content to `api.acedata.cloud` only when authorized; use `ACEDATA_LOCALIZATION_API_KEY` or the supported plugin SecretRef, never a tool argument for the key.

The tool checks supported brace and printf placeholders and preserves JSON structure and non-string values. Review meaning and other placeholder syntax. Each call sends at most one request; inspect request history before deciding whether to retry an uncertain result.
