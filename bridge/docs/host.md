# Hosting EmptyEpsilon TV

## Getting a crew aboard

1. Start the installed TV app or run `npm start` from the repository's `bridge` directory after `npm ci`. For development, open [the local TV display](http://localhost:8080/tv) on the host. Click once to enable browser sound if needed.
2. Use the same trusted Wi-Fi or wired LAN on all devices. Scan the join code with a phone camera, or open [epsilon.local](http://epsilon.local:8080/) and enter the four letters. If local names fail, use the numeric URL in Settings. Only the host can open the TV page.
3. Pick any of the six stations. The first person to join gets **Admin** and can pick a scenario, start, pause, resume and return to the lobby from the phone. Join order determines succession. A dropped connection reserves its place for 15 seconds. Use the station selector to change roles during play. A single person can work through the training mission this way.
4. Begin with **Bridge Certification**. It runs locally with scripted guidance. **The Borrowed Dawn** is a 45-minute story. The clock runs while the crew deliberates. Pause the mission for breaks.

For Linux installation, startup, network changes, HTTPS and troubleshooting see [the TV box guide](linux.md). The room code is for local play. Do not expose the server to the internet. Anyone with the code on this network can join. Start a fresh host session for a new code.

## Settings and sound

The window, graphics quality, volume, alarm, reduced motion, optional providers and lighting controller are in Settings. The initial view looks forward from the ship. Use the Captain's screen controls or have Comms put a hail on screen. The TV stays clear of crew controls while flying. The window surround is optional.

- **Auto** caps the scene at 1920 pixels wide. **Low** cuts it to 960 and lowers the update rate. **High** can reach 3840. **FSR 2** reconstructs up to 1920 pixels wide from a smaller image, using depth, motion vectors and history on WebGPU. It falls back to WebGL if unavailable. This uses the unofficial [sp-fidelity port](https://crates.io/crates/sp-fidelity/0.3.5) of AMD FSR 2.3.3. Software GPU adapters can be slow.
- The CRT affects radio and tactical transmissions. Power diverted from Sensors, low reserves and hull damage degrade the image and console lights. Hits can briefly knock the feed out of sync. **Reduce motion and flicker** suppresses shaking, flashing and moving interference. It also selects steady WLED scenes.
- Spoken characters are synthetic. Three locally generated Qwen3-TTS greetings ship with the game. The **Voice playback** switch controls recorded greetings and generated line readings. **Live two-way voice** is separate. The playing device drives both portrait monitors from the received speech. The red alert alarm and your microphone cannot animate a character.
- On a regular HTTP LAN connection, arm the **TV microphone** at the TV itself for a live link. The TV only begins capture when Comms starts the link and the provider is ready. Disconnecting disarms the TV. To use phone microphones for dictation or duplex hails, serve trusted HTTPS as described in [the TV box guide](linux.md). Choose the input under **This device** and grant microphone permission on that device. Headphones help prevent feedback.

## Provider routes

All internet services are opt-in. Set a key for each provider you intend to use in `~/.config/emptyepsilon-tv/.env` on Linux or `bridge/.env` in a checkout. Start from the included `config.env` template. Restart the host and select **The Borrowed Dawn** before enabling AI in Settings. Choose the routes separately. With only one key, the host uses that provider where supported.

| Function | Direct OpenAI | OpenRouter |
| --- | --- | --- |
| Key | `OPENAI_API_KEY` | `OPENROUTER_API_KEY` |
| Text, structured decisions, game master and ship agents | `OPENAI_MODEL=gpt-6.2-sol` | `GM_MODEL=openai/gpt-6.2-sol` |
| Live hails | `LIVE_MODEL=gpt-live-1.2` | Same setting, routed as `openai/gpt-live-1.2` |
| Reading radio lines | `OPENAI_SPEECH_MODEL=gpt-realtime-2.1-mini` | `SPEECH_MODEL=google/gemini-2.5-flash-tts` |
| Microphone dictation | `OPENAI_TRANSCRIPTION_MODEL=gpt-transcribe` | `TRANSCRIPTION_MODEL=openai/whisper-1` |

Set `AI_PROVIDER`, `AUDIO_PROVIDER` or `LIVE_PROVIDER` to `openai` or `openrouter` to choose initial routes. With both keys the defaults are OpenRouter for decisions and generated speech and direct OpenAI for live calls. Model availability depends on account access. Switching routes interrupts an active call. Scripted dialogue choices remain available if a service fails.

[OpenAI Live delegation](https://developers.openai.com/api/docs/guides/live-delegation) lets a speaking character ask the host's ship agent to act. The host checks orders and returns the result. The [OpenRouter Live route](https://openrouter.ai/openai/gpt-live-1.2) is an alpha integration. It also supports a transcript-driven path to the local decision agent when delegation is unavailable. Direct OpenAI is preferred for live interaction. An NPC can decline the first hail when ship decisions are enabled. A retry stays available for mission-critical contacts.

Keep keys on the host. When enabled, online services receive relevant game state, radio dialogue, the private GM conversation for GM requests, or microphone audio for voice requests. Discuss this with the crew before enabling recording or online AI. Providers may bill for usage. `GM_INTERVAL` is measured in game seconds and defaults to 90 with a minimum of 30. `AGENT_TURNS` defaults to 80 shared requests per mission, with a separate allowance of the same size for generated lines. A tool turn can involve multiple model calls. Dictation and live audio are billed separately. Each live link closes after ten minutes and may be reopened. These limits are not a dollar budget.

## Co-directing a mission

On the first player's device, enable **AI game master** and **Admin GM chat**. During a supporting mission, open **Admin → GM chat** to privately discuss the next scene. Try “If we've earned a break, have a neutral rescue ship offer cover while the ferry crosses.” Only the admin receives the transcript. A successful tool action can affect the whole crew. The chat is discarded when admin ownership changes or the mission ends.

The story controls the acts, admissible player choices, evidence, clocks and endings. The GM can add encounters, give a new ship a faction and orders, make a broadcast or adjust NPC aggression and shields within limits. It cannot change a crew decision or award victory. Both shipped scenarios use `assist: false`. A scenario author can opt into a plausible opening for a crew in trouble with `assist: true`. It still requires the crew to act.

## Scenario authors

Register an exported scenario in the host's `server/room.js` mission list. Define the mission clock and consequences in `setup`, `tick` and the scenario action hooks. Use the tutorial as a small example and Dawn for the full story arc.

- In `ai`, set `text`, `gm`, `ships`, `voice`, `duplex` and `assist` independently. The host checks capabilities alongside runtime switches. Use `prompt` and per-act direction for artistic intent. Protect story objects with `protected` and restrict ship movement with `anchored`.
- In `server/agents.js`, `Director.text` generates prose and `Director.decide` requests a validated structured answer. [AI SDK ToolLoopAgent](https://ai-sdk.dev/docs/reference/ai-sdk-core/tool-loop-agent) runs bounded turns. `contextFor` builds GM and ship-specific observations from decisions, positions, health, objectives, recent crew activity, events and relevant dialogue. `toolsFor` keeps scene creation with the GM and restricts each captain to its own ship and current offers.
- Put an image or GIF under `client/assets` and set `portrait` on a ship or hail to its local URL. Compose in 16∶9. Give GIFs a neutral first frame for silence. Use at most 20 million pixels across all decoded frames. The supplied characters use four registered mouth poses, and other GIFs advance at their encoded cadence only during speech.
- Private GM messages are kept apart from public dialogue and ship observations. The simulation validates tool calls and rejects stale results after a pause or channel change.

## WLED

Set `WLED_URL` to the controller base address, such as `http://192.168.1.50`, restart, and enable **WLED bridge lights**. The host reads the [WLED JSON API](https://kno.wled.ge/interfaces/json-api/) before writing. It drives the first segment and device power and brightness for alerts, warp and impacts. It attempts to restore the original affected values on pause, disable, mission end and orderly shutdown. Power loss or a disconnected controller can prevent restoration. Avoid concurrent lighting automations on the same device during play.
