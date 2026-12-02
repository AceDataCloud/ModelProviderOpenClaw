---
name: ace-tripo
description: Generate and process Tripo 3D models through Ace Data Cloud and retrieve the original task.
---

# Tripo 3D via Ace Data Cloud

Use the enabled `ace_service_tripo_*` tools. Confirm the user's intent, asset rights and budget before billable work. Prompts and reference URLs go to `api.acedata.cloud`. Use the separate Tripo application key via `ACEDATA_TRIPO_API_KEY` or the supported plugin SecretRef; never put the key in tool arguments.

Generate from a prompt, one image or ordered image views. Import, texture, convert, rig and retarget models with the corresponding tools. Save each returned task ID and retrieve the same task after a timeout; do not blindly resubmit. Pending is not a delivered model. Return the completed model URL when available.
