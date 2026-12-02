---
name: acedata-shorturl
description: Create one short link through the Ace Data Cloud provider for a user-supplied public web URL.
---

# Short URL via the Ace Data Cloud provider

Use the enabled `acedata_shorturl_create` tool only when the user requests a short link. Pass the supplied HTTP or HTTPS address as `content` and `confirm: true`; return the resulting `data.url`. Do not send private links, credentials or confidential query parameters. The destination goes to `api.acedata.cloud`. Use the provider's application key or its Short URL service credential; never put keys in tool arguments.

Creation is synchronous and each call writes once. If a call times out or its result is uncertain, inspect request history before deciding whether to submit again. Do not automatically retry.
