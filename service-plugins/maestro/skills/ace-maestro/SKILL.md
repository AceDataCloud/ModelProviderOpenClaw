---
name: ace-maestro
description: Produce and retrieve Maestro videos through the separately configured Ace Data Cloud provider.
---

# Maestro via Ace Data Cloud

Use this plugin only for a user-requested video task. Maestro video generation is Beta and may consume Credits based on delivered duration. Credentials belong in the host provider configuration or `ACEDATA_MAESTRO_API_KEY`, never in prompts. Submit once, preserve the task ID, and retrieve that same task after a timeout; do not silently resubmit or substitute a model. Only a succeeded task with a successful response and video URL is a completed result. Reference URLs are sent to Ace Data Cloud.
