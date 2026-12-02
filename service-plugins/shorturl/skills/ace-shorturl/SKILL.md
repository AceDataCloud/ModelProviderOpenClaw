---
name: ace-shorturl
description: Create one Short URL through Ace Data Cloud for a user-supplied public web address.
---

# Short URL via Ace Data Cloud

Use the enabled `ace_service_shorturl_create` tool only when the user requests a short link. Pass the supplied HTTP or HTTPS address as `content` and `confirm: true`; return the resulting `data.url`. Do not send private links, credentials or confidential query parameters. The destination goes to `api.acedata.cloud`. Use the separate service key in `ACEDATA_SHORTURL_API_KEY` or the supported plugin SecretRef; never put the key in tool arguments.

Creation is synchronous and each call writes once. If a call times out or its result is uncertain, inspect request history before deciding whether to submit again. Do not automatically retry.
