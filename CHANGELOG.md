# Changelog

## 2026.12.8

- Promote the unified LLM provider to the stable ClawHub install. Keep the existing package name, provider ID and model references.
- Upgrading from the combined release removes its 119 service tools. Media and search workflows can pin `2026.12.7` while moving to the standalone plugins. See the [upgrade guide](docs/cookbook.md#existing-media-or-search-workflows).

## 2026.12.6-llm.1

- Publish an opt-in chat-only provider from ModelProviderOpenClaw. Keep the existing package name, credential choice and `acedatacloud/<model>` references.
- Ship the 112-model text catalog, streaming and tool-call transport. Move the first Gemini, GLM and Kimi workflows using the migration guide. Existing standalone credentials and release tags remain usable.
- Keep the stable combined version available for existing media and search workflows.

## 2026.12.7

- Keep Suno and image task previews pending until completion is confirmed, and return image URLs or Base64 only for completed results.
- Preserve valid Suno lyrics, chat-format results and Seedream partial successes while rejecting completed image tasks with no image.

## 2026.12.6

- Add Gemini 4 Carbon, Hydrogen and Argon to the collection with Chat Completions pricing and route-specific reasoning controls.
- Add a separately installable Gemini chat provider with its own API-key identity and product icon.

## 2026.12.4

- Add the optional Short URL tool to the Ace Data Cloud collection, with a service-scoped key, confirmation, and at most one creation request per invocation.
- Preserve the separately published Short URL plugin and existing provider choices.

## 2026.11.30

- Use product icons for the independent Suno 0.1.4, ACE Music 0.2.1, and GPT Image, HappyHorse, Nano Banana and Seedance 0.1.3 packages.

## 2026.11.28

- Add nine Tripo tools for 3D generation, model processing, animation and task retrieval. Model downloads are included in completed tool results.

## 2026.11.27

- Add Gemini 4 Neon to the chat model picker with vision, streaming and function calling.

## 2026.11.22

- Add ACE Music prompt-to-song generation and nine tools for custom songs, references, lyrics and task retrieval. The independent source package is `@acedatacloud/acemusic-openclaw@0.1.0`.
- Select the `acemusic` package set in the release workflow to publish the new collection and ACE Music service together. Existing service releases retain their own versions.

## 2026.10.19

- Release the merged independent Suno, Seedance, HappyHorse, GPT Image and Nano Banana code-plugin sources and complete English/Chinese token onboarding.
- Point each native provider help/homepage to its real ClawHub listing, preserve scoped credentials and clarify self-installed versus managed-deployment scope.
- Service documentation patch versions: Suno 0.1.3; Seedance/HappyHorse/GPT Image/Nano Banana 0.1.2. Runtime routes, models, cost rules and fallback behavior are unchanged by this release preparation.
- Keep current stable OpenClaw 2026.10.4 and actual public installation checks; preserve provenance warnings.

## 2026.10.12

- Publish the illustrated API key onboarding and tagged setup/documentation links.
- Keep API operations and request behavior unchanged.

