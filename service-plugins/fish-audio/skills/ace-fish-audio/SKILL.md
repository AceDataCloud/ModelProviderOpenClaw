---
name: ace-fish-audio
description: Synthesize Fish Audio speech through Ace Data Cloud, discover voices, and retrieve the original task.
---

# Fish Audio via Ace Data Cloud

Use the native `ace-fish-audio` speech provider or an enabled `ace_service_fish_*` tool. Confirm the user's intent, voice/reference rights and budget before synthesis or voice creation. Text and reference URLs go to `api.acedata.cloud`.

Select a supported Fish model; use a saved `reference_id` or one authorized HTTPS reference recording with its exact transcript, not both. The plugin uses its own application key via the provider auth profile, SecretRef or `ACEDATA_FISH_AUDIO_API_KEY`.

Save every returned `task_id` and query it with `ace_service_fish_task_retrieve` after a timeout or delivery failure. Do not synthesize again until the original request is reconciled. A pending task is not a delivered audio result. OpenClaw's TTS fallback policy is configured by the host; inspect it before use.
