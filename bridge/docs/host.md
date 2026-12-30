# Hosting EmptyEpsilon TV

## Getting a crew aboard

1. Start the installed TV app or run `npm start` from the repository's `bridge` directory after `npm ci`. For development, open [the local TV display](http://localhost:8080/tv) on the host. Click once to enable browser sound if needed.
2. Use the same trusted Wi-Fi or wired LAN on all devices. Scan the join code with a phone camera, or open [epsilon.local](http://epsilon.local:8080/) and enter the four letters. If local names fail, use the numeric URL under **Crew & invites → Invite crew**. Only the host can open the TV page.
3. Pick any of the six stations. The first person to join gets **Admin** and can pick a scenario, start, pause, resume and return to the lobby from the phone. A sleeping phone or dropped connection reserves its seat and assigned ship for 15 minutes, and automatically reconnects when its tab returns. Reloading or reopening the room QR code in the same browser also reclaims an unambiguous offline seat. Admin passes to the next connected player after 30 seconds away, or immediately on an explicit departure. Use the station selector to change roles during play. A single person can work through the training mission this way.
4. Open **Play** and start **Cadet Patrol** for a guided first mission. Pause the mission for breaks.

Players can change roles during play by default. To keep everyone at their assigned stations, turn on **Lock crew roles during missions** in **Mission settings** before launch or **Menu → Crew & invites** during play. Players can still switch between consoles for their role.

For Linux installation, startup, network changes, HTTPS and troubleshooting see [the TV box guide](linux.md). The room code is for local play. Do not expose the server to the internet. Anyone with the code on this network can join. Start a fresh host session for a new code.

## Flying the ship

### Flying a fighter from a phone

During a mission, tap your station name, then **Fly a fighter** and **Fly as Helm** beside an available fighter. You can also join the fighter's crew room code directly and choose **Helm**. Only missions with pilotable fighters offer this option. Even with crew roles locked, you can fly and return. Tap your station name, then **Return to** with your original station and ship. In a fleet with exclusive stations, your regular seat stays reserved while you fly.

On a phone, **Single Pilot** opens a cockpit with its own forward camera. Drag the stick sideways to steer and up or down to adjust throttle. Release to hold course and throttle. When braking to zero, recenter before reversing. Tap **All stop** to brake or **Sliders** for precise control. Tap **Radar** to expand the chart, then tap a contact to lock or open space to steer. Tap **Camera** to return. If you only see flight controls, open the station picker and choose **Single Pilot** if the mission allows it.

The forward view uses the fighter’s own contacts. The carrier keeps its main screen. For slower phones, the cockpit lowers its rendering resolution first and can fall back to full radar. Radar, launch and weapon controls work while the scene loads.

Tap the station name to see the current ship and its drive type in a Lua mission. The ship list and **Mission GM controls → Add a player ship** also show the installed drives. Helm hides controls for absent drives. An installed drive stays visible if it needs power, repairs or a clear route.

| Helm readout | How to travel |
| --- | --- |
| **Jump drive** | Set a heading, let the ship turn, choose **Distance** and tap **Jump**. Watch the countdown. **Abort** cancels the jump and uses some charge. After jumping, the button shows the recharge percentage until the drive is ready. |
| **Warp** | Tap a factor. The ship slows to zero impulse before charging. The large number is the actual factor and the arrow points to the requested one. Tap **Off** to return to your throttle setting. |
| **Impulse only** | Use the throttle and steer with the course slider or by tapping the radar. |

Spread two fingers over a station radar to zoom in. Pinch to zoom out. With a mouse, point at the radar and scroll up or down. The **+** and **−** buttons still double or halve the scale. One finger still steers at Helm or pans the Comms chart. Science zooms from long range to short range, and a linked probe has a fixed range.

The Captain controls the TV zoom while **Tactical**, **Long range** or **Strategic** is on the main screen. Each chart remembers its own magnification, up to 8×. Zooming changes how much of the chart fits on screen. Sensor coverage stays the same. Other stations zoom independently.

In a Lua mission, select a contact at Science and choose **Signal**, **Tactical**, **Systems** or **Frequencies**. On an upright phone the report spans the width below the radar. Tap **Expand** to give it the radar's space, then **Radar** to return. A colored bar and arrows show where you can scroll. Use **More** to page through a long report and **Top** to jump back.

**All stop** clears automatic navigation, throttle and warp. Cancel a running jump using **Abort**. During automatic navigation the ship can hold warp while it turns, avoids an obstruction or arrives near its destination. Set the course or throttle manually to take over.

In *Ghost from the Past*, the Atlantis has jump only. The Maverick carries warp. For a different loadout in a Lua mission, open **Host rules → Player ship drives** before launch. **Ship default** respects each template. An override applies to player templates, including later spawns, and can change the timing or difficulty of a mission. A subsequent scripted refit still applies.

## Losing a ship

**Ship destroyed** identifies the ship and the mission time of the loss. The TV keeps its last viewpoint and the damage to the windows and panels. If the scenario continues, use the same ship selection or launch controls as before. A scripted transfer can also put you aboard another ship immediately. **Now aboard** confirms the change. From that moment the displays show the new ship's condition.

## Screens and projectors

The bridge has a physical forward window. The pilot's view continues behind every projection. **Front window** (or **Window** on the compact Captain panel) returns to plain glass with a single tap. An on-screen call takes precedence until Comms takes it down.

Other directions, third person, charts and calls open inside a light border spanning 80% of the window's width and height. The surround still shows the view ahead. The projection goes dark if Sensors lose all power, the system is destroyed or the ship runs out of energy. The selected feed returns automatically when the ship can power it again.

On the TV or an admin phone, open **Settings → Display → Projection animation**. The default, **Dome lift**, lights the lens in the lower window lip and raises the image from its base. The blue beam stays active while the image is on screen. Opening and returning to the forward window each take a third of a second. The closing edge follows the opening path in reverse.

When you switch directly between calls, charts or camera views, the projector stays lit. The next picture appears as soon as it’s ready. A green afterimage fades over 100 ms, and you can switch again immediately. The metal frame reflects the picture and its afterimage as they change. **Front window** closes the projection with the selected animation.

In **Comms**, switch **Screen** off to keep the call connected. The caller and waveform continue moving as the image lowers. **End hail** disconnects immediately and holds the last picture until the image closes. If a chart or another camera was selected, the TV switches back to it automatically.

The three other styles use projectors in the sloping sides. **Light curtain** opens from a horizontal line, **Twin sweep** brings the two sides together and **Raster scan** draws the picture from the top down. Turn on **Ship window frame** to see the hardware and beams. The two spinning lamps in the upper corners indicate red alert independently.

During flight, use **Captain → Main screen**, open **Menu → Main screen** on the same ship, or press **Escape** on the TV and choose **Main screen**. Clicking, tapping or scrolling the picture leaves the camera alone.

- Choose **First person** for the view from the bridge or **Third person** to see the ship from outside. Select **Front**, **Left**, **Right** or **Rear** in either camera. **Target** follows the contact selected at Weapons.
- Choose **Tactical**, **Long range** or **Strategic** for a radar view if the mission allows it. Select a camera or a direction to return to space. Comms can temporarily cover the selected view with a call.
- Each ship keeps its own selection. The TV follows the ship chosen by the host. **Settings → Display → Flight camera** sets the default and applies it to the ship on TV. Enable **Reduce motion and flicker** for immediate camera changes.

With the TV menus closed, press **Home** for the forward window. Use the arrow keys for direction, **F** to switch camera, **T** for target, **Tab** for tactical radar, **Q** for long range and **W** for the strategic map.

Tap **Screens & projectors** in the admin phone lobby, or open **Menu → Settings → Screens & projectors** on the admin phone or TV while flying. Copy or share the display link, open it on the projector and tap the matching four letters on your phone. A pending request changes the lobby button to **Pair display**. You can choose a preset, change the camera position, adjust alignment and run the display checks from your phone. Follow the [projection and alignment guide](screens.md) to choose a wall, set up a 1080p projector or try the isolated damage and repair tests.

## TV graphics and performance

On the TV or admin phone, open **Settings → Graphics → Performance HUD**. The overlay is off by default. It appears on the main TV during a mission. In **Advanced graphics**, choose a corner and **Compact** or **Detailed**. On a phone, open the **Performance HUD** tab inside that panel.

Compact shows frames per second and a rolling four-second graph. Each bar is the longest frame in that slice of time. Tall bars indicate stutters. The dashed line marks 33 ms, roughly the time available for one frame at 30 fps. The HUD measures frames the game submits. Your display may refresh at a different rate.

Detailed adds the frame limit, 95th-percentile frame time, simulation speed, state updates per second, render size, output size and renderer. Lua missions with a world object list also show CPU ships and projectiles. A simulation near 1.00× is running in real time. A single state update can carry several simulation steps. After switching views or resolution, give the HUD a second to collect new frames.

**Settings → Graphics → Graphics quality** keeps the four quick choices. Auto adapts up to 1920 pixels wide. Low uses up to 960 pixels and targets 30 fps. High allows 3840 pixels. FSR 2 reconstructs up to 1920 pixels wide by default. The presets target 60 fps in flight unless Low or the lower Auto tiers are active.

Use **Advanced graphics → Rendering** to adjust the main TV during play.

- **Output limit** fits the picture within 540p, 720p, 900p, 1080p, 1440p or 2160p while preserving its shape. Native uses the screen’s physical pixels up to a 4K pixel budget. Smaller windows stay at their actual size. Choosing a fixed limit overrides Auto’s adaptive resolution.
- **Flight limit** caps the forward view and camera feeds at 30, 60 or 120 fps. Settled calls and charts allow up to 60 fps on High and 30 fps on the other presets. The device and browser determine the rate you can reach.
- **3D render scale** adjusts the WebGL exterior from 50% to 100% on each axis. The bridge and menus stay sharp. At 1080p, try 75% to render space at 1440×810. **Anti-aliasing** controls multisampling on the forward WebGL camera.
- **FSR 2** replaces the WebGL controls with a preset and sharpening slider. At 1080p, Quality reconstructs from 1280×720, Balanced from 1129×635, Performance from 960×540 and Ultra performance from 640×360. These follow [AMD’s FSR 2 ratios](https://gpuopen.com/manuals/fidelityfx_sdk/techniques/super-resolution-temporal/). Sharpening defaults to 35%. The forward camera uses depth, motion and previous frames through the unofficial [sp-fidelity port](https://crates.io/crates/sp-fidelity/0.3.5) of FSR 2.3.3. If WebGPU or FSR setup fails, the TV reports the fallback and uses WebGL 2 with the saved render scale.
- **Reset tuning** restores preset limits, scale, anti-aliasing and FSR tuning. Your selected quality and HUD preferences stay in place. Advanced overrides otherwise persist across quality changes.

The HUD and advanced limits apply only to the main TV. Paired displays set to Auto still follow the host’s quick quality choice. You can change each display’s quality in **Screens & projectors**.

## Settings and sound

The optional window surround, graphics quality, volume, alarm, reduced motion, providers and lighting controller are in Settings. The TV stays clear of crew controls while flying.

- The CRT affects projected images only. The physical view stays clear even when the signal breaks up. Power diverted from Sensors, low reserves and hull damage degrade the image and console lights. Hits can briefly knock the feed out of sync. **Reduce motion and flicker** suppresses shaking, flashing and moving interference. It also selects steady WLED scenes.
- In a browser room, select **Enable sound** on the TV before launching. If you launched from the phone first, click the TV view once. This enables audio and leaves the camera unchanged. Music, ship effects and Lua cues play on the main screen. The auxiliary displays stay silent. For glass and panel effects on the TV speakers, open the paired display’s **Effects** tab and turn on **Sound on main TV**. Adjust **Ship effects** in the TV mix.
- **Settings → Audio → Sound mix** controls master volume, music, ship effects and Lua mission audio. Set any channel to zero to mute it. The soundtrack switches between five ambient and five combat tracks using the mission’s threat estimate. It softens during calls, radio messages and red alert. Lua’s `playSoundFile` uses the mission channel, so quieting the score leaves instructions audible. Engine pitch follows actual impulse, and weapons and explosions are positioned relative to the ship.
- The TV edition includes 116 recorded voice files in addition to the original game's 208 scenario clips. **Voice playback** plays recorded or generated speech. **Live two-way voice** opens a separate duplex conversation. The playing device measures the character's speech for the other monitor. Room sound and crew audio never drive the actor's lips.
- **3D characters** enables animated faces, gestures and lighting. Switch it off for 2D portraits with speech-driven poses. Generated officers use representative portraits in 2D. The 3D version reflects individual features. Check [the character studio](http://localhost:8080/cast.html) or [the faction archive](http://localhost:8080/peoples.html) before play.

## Answering a hail

Comms shows the ship's faction reputation and elapsed mission clock, including during a call. An unattended incoming hail offers a shortcut to Comms on eligible stations. Switching stations leaves the decision to answer with the player. Open **Relay** during a call to manage alerts, place or move waypoints and launch or link probes. Science can switch back to the ship's own scanner without dropping the linked probe.

With a ship or station selected, **Add waypoint** keeps **Hail** available. Tap the radar to plot, tap the waypoint control again to cancel, or tap **Hail** to call the selected contact.

Hail another player ship and have its Comms station select **Answer** to open **Ship chat**. Use **Voice call** and **Answer voice** to talk from those two Comms devices. **End voice** leaves the text chat open. Voice uses a direct audio connection and requires microphone permission and HTTPS, or localhost. The main screens stay on gameplay.

Text channels without a caller keep the transcript and reply buttons. **On screen** appears when the mission supplies a portrait, an officer is assigned, or the installed host can create a caller. Player and human GM chats stay text-only. A character appears on Comms and the TV only while the call is on screen. Turn off **Screen** to clear both pictures or **End hail** to close the channel.

For Lua missions on an installed host, configure a provider and turn on **Settings → Scenario features → Enable AI**. Putting a crewed ship or station on screen creates a consistent officer if the mission has no caller. Lua still controls the conversation and the result of each reply. **Read on-screen dialogue aloud** sends the officer's current line to your selected speech provider, which may incur charges. Taking the call off screen stops that narration. Returning to the same line does not read it twice. The GitHub Pages host supports assigned characters and scripted text without provider keys.

During a live voice call, you can switch the picture off and keep talking at Comms. A hit on the other vessel can interrupt the signal and the speaker. The ship receives the weapon, damage and firing-time affiliation, including friendly fire.

You can switch screens during a recorded line or a Live response. The receiving device picks up at the current position, including speech that was still waiting to play. Moving the speaker between Comms and the TV keeps a single copy of the line in the replay. The microphone stays on the input chosen by Comms.

**Scripted · Offline** uses the recorded branching conversations. **AI-assisted** adds free-form messages. Comms can type during a Live call. A typed exchange is passed to the speaking captain as context. Scripted choices continue to trigger the authored mission actions. Select **Live** for two-way speech or use dictation to send one spoken line. If a ship declines an optional hail, try again. Time-critical witness calls skip the decision step.

### Microphones and recording

- On the TV, open **Settings → Microphones**, choose **Find microphones**, select the preferred device and enable **Share host microphones**. A local browser permission prompt may appear. Only the TV can share its microphones. Sharing ends on reload or disconnect.
- At Comms, choose **Comms microphone → Host** or a named host input. This works with a phone connected over ordinary LAN HTTP. To use **This device**, open the phone page with [trusted HTTPS](linux.md#enable-phone-microphones-with-https), then select a local input. End a call or finish dictation before switching. Headphones can reduce echo.
- Sharing permits Comms to use a host input for an active call or dictation. Recording the whole room is a separate choice. Enable **Record bridge conversation** on the TV to capture the selected host microphone during play. Let everyone in the room know before turning this on. The room track stays on the host. A microphone used for a call or dictation also goes to its selected voice provider.
- **Active microphone audio is saved.** This includes both halves of a Live call, player dictation and any enabled room track. Guests can hear the recordings during a bridge replay. Leave capture off and use the text controls when the crew wants to avoid recording their voices.

## Reading the ship’s log

On any crew phone, tap the log icon beside **Orders**, or choose **Ship’s log** on the pause or mission results screen. Newest entries appear first. Scroll down and choose **Earlier entries** for older pages. While you read, a count of new entries appears at the top. Tap it or **Latest** to return to the newest entry.

Search by message, speaker or channel, including entries on earlier pages. **Ship events** shows mission updates. **Comms** includes broadcasts and both sides of conversations. **AI & Live** narrows those to AI exchanges and available Live transcripts. Each ship has its own log. In a replay, crew phones show the main ship’s log up to the playback position.

The mission clock stops while paused. **Orders** keeps the latest bulletin after it leaves the screen. The live log keeps up to 80 recent entries and a searchable backlog on the host, bounded to 512 pages of 64 entries or about 8 million characters per ship. Private GM chat, agent instructions and unspoken decisions stay out of the crew log. AI call transcripts depend on the provider supplying text.

## Saved sessions and returning characters

The TV host saves each mission as it runs, including offline missions. There is no automatic expiry. Sessions live in `$XDG_DATA_HOME/emptyepsilon-tv/recordings/campaign.sqlite`, normally `~/.local/share/emptyepsilon-tv/recordings/campaign.sqlite`. Set `SAVE_DIR` to a different absolute directory before starting the host to use another disk. Protect that directory and check free space. Each continuous 24 kHz, 16-bit mono track uses about 173 MB per hour, plus the simulation, events and clips. To make a backup, stop the host and copy the entire recordings directory. The app saves no provider credentials, access tokens or private GM chat in a session.

1. From the lobby, the admin or TV opens **Saved sessions**. Choose **Replay** or **Event log**. Click an event to jump just before it, or scrub and use the 15-second controls. The host replays the recorded state and original speech without running the models again. TV controls are hidden during flight. Press Escape on the TV or use the admin phone.
2. Pause before an ending and choose **Continue as new session** to start a branch. The earlier recording stays intact. The new crew can take stations, change course and open new calls. Live microphone capture must be started again.
3. During a mission open **Menu → Mission → NPC editor**. Customize an officer or load an exported JSON file, audition their voice and assign them to a new ship or an available posting. In a crowded sector choose **Find vessel** and search by ship, faction or officer. An assignment preserves the receiving vessel’s faction, orders and hull. Named leads, uncrewed objects and active calls are reserved. Export JSON to share a design. **Roster** searches all saved officers by name, species or voice. An operator can deliberately reuse a character from another branch.
4. An AI game master can search by name or key with `findCaptain` and appoint a returning captain with `cast`. The automated history follows the selected branch. It includes earlier encounters, surviving ships, attacks, negotiations and mission outcomes. Current scenario rules still determine what can happen.

This is a simulation replay with recorded audio. It tracks the playback order of streamed speech, so a seek can resume partway through a word. If a speaker was cut off, the replay respects the interruption. Rendering, frame cadence and speaker latency can vary by device. A host interruption leaves the last committed checkpoint available. If storage fails, a warning appears and the game can continue without recording further changes.

## Live Comms Lab

Start the host and open the [Live Comms Lab](http://localhost:8080/live-lab.html) on the host computer. The link is also in **Settings** on the TV display. Choose a cast member or roll an NPC, edit the prompt, and paste an OpenAI project key with GPT-Live access. Leave the field blank to try the host’s configured `OPENAI_API_KEY`. Each call uses your microphone. With GPT-Live 1.2, you can start with video or share it during the call. GPT-Live 1.1 supports voice calls.

Each call starts with Epsilon, the character’s ship and the other enemy at 100 hull HP. **Fire torpedo from Epsilon** and **Fire torpedo from other enemy** each hit the character’s ship for up to 24 HP. The character sees who fired and can hold fire or return one shot at that ship for up to 25 HP. The viewscreen names the ship hit and shakes when Epsilon takes damage. A ship at zero HP is disabled and the conversation can continue. Select **Reset hulls** to restore all three ships to 100 HP and clear pending return fire in the same call. **Simulate impact** rehearses the visual effect without changing HP.

**Allow first strike** is off by default. Turn it on before or during a call to let the character initiate an attack and choose either active target. The character can fire one torpedo per decision, with no fixed cooldown between decisions. Turn it off to restore return-fire rules. GPT-Live and its GPT-6 Luna combat delegate both receive the fictional simulation brief and current game state. The project key needs access to both models.

The character lip-syncs to Live audio and reacts to its dialogue and hull damage. **Voice prompt** starts with the cast’s voice brief and species direction. Edit it separately from the **Roleplay prompt**. Choose **Preview AI voice** to hear a short greeting from the selected GPT-Live model and voice before calling. The preview uses your OpenAI key and creates a short audio-only session with silent input. **Play sample** plays the local recording. **Voice filter** changes playback for both previews and calls.

The host uses a character’s configured custom voice ID when available. Open **Custom voice** to paste a saved voice ID from the same OpenAI project or create one from recordings. Set the consent language. The lab shows the exact English wording and links to OpenAI’s wording for the other languages. Use **Record consent** and **Record voice sample** to capture both takes from the same speaker, or choose files you already recorded. You can listen to each take in the lab. **Create voice & preview on 1.1** sends the files to OpenAI, fills in the saved voice ID and previews it on GPT-Live 1.1. The project needs custom voice creation access. For a specific English accent, name it in **Voice prompt**. [OpenAI custom voices](https://developers.openai.com/api/docs/guides/custom-voices#use-a-voice-from-a-recording-with-gpt-live)

## Provider routes

All internet services are opt-in. Set a key for each provider you intend to use in `~/.config/emptyepsilon-tv/.env` on Linux or `bridge/.env` in a checkout. Start from the included `config.env` template. Restart the host, choose a Lua mission that supports AI, then enable AI in Settings. Choose the routes separately. With only one key, the host uses that provider where supported.

| Function | Direct OpenAI | OpenRouter |
| --- | --- | --- |
| Key | `OPENAI_API_KEY` | `OPENROUTER_API_KEY` |
| Text, structured decisions, game master and ship agents | `OPENAI_MODEL=gpt-6.2-sol` | `GM_MODEL=openai/gpt-6.2-sol` |
| Optional hail decisions | `OPENAI_DECISION_MODEL=gpt-6-luna` | `DECISION_MODEL=liquid/d1.2` |
| Live hails | `LIVE_MODEL=gpt-live-1.2` | Same setting, routed as `openai/gpt-live-1.2` |
| Reading radio lines | `OPENAI_SPEECH_MODEL=gpt-realtime-2.1-mini` | `SPEECH_MODEL=google/gemini-2.5-flash-tts` |
| Microphone dictation | `OPENAI_TRANSCRIPTION_MODEL=gpt-transcribe` | `TRANSCRIPTION_MODEL=openai/whisper-1` |

Set `AI_PROVIDER`, `AUDIO_PROVIDER` or `LIVE_PROVIDER` to `openai` or `openrouter` to choose initial routes. With both keys the defaults are OpenRouter for decisions and generated speech and direct OpenAI for live calls. Model availability depends on account access. Switching routes interrupts an active call. Scripted dialogue choices remain available if a service fails.

[OpenAI Live delegation](https://developers.openai.com/api/docs/guides/live-delegation) lets a speaking character ask the host's ship agent to act. The host checks orders and returns the result. The [OpenRouter Live route](https://openrouter.ai/openai/gpt-live-1.2) is an alpha integration. It also supports a transcript-driven path to the local decision agent when delegation is unavailable. Direct OpenAI is preferred for live interaction. An NPC can decline the first hail when ship decisions are enabled. A retry stays available for mission-critical contacts.

Keep keys on the host. When enabled, online services receive relevant game state, radio dialogue, the private GM conversation for GM requests, or microphone audio for voice requests. Discuss this with the crew before enabling recording or online AI. Providers may bill for usage. `GM_INTERVAL` is measured in game seconds and defaults to 90 with a minimum of 30. `AGENT_TURNS` defaults to 80 shared requests per mission, with a separate allowance of the same size for generated lines. A tool turn can involve multiple model calls. Dictation and live audio are billed separately. Each live link closes after ten minutes and may be reopened. These limits are not a dollar budget.

For a scenario with `ai.decisions`, optional hails use the selected text provider’s [OpenAI Decisions](https://developers.openai.com/api/docs/guides/decisions) or [OpenRouter Decisions](https://openrouter.ai/blog/announcements/decisions-api-v1/) route. Each receives only the contacted ship’s view. A refusal, weak result or timeout lets the call proceed. Set the relevant decision model to `structured` to use a structured response from the configured text model instead.

### Live voice design

By default, Voss uses `vesper`, Nera uses `willow` and Sela uses `gleam`. With direct OpenAI the host can use a saved project voice. To preview the written briefs from the local Qwen auditions, run `npm run voices:design` in `bridge` or the installed app directory. The preview is local. To create one project voice, use the command below with a configured `OPENAI_API_KEY`. This sends the written description and opening line to OpenAI, creates a resource and may incur charges.

```sh
npm run voices:design -- --create voss
```

On a TV installed from the offline archive, you can preview the voice briefs using the included runtime. This command works without npm or an API key. For a paid voice creation request, append `--create voss` after the script name.

```sh
cd "${XDG_DATA_HOME:-$HOME/.local/share}/emptyepsilon-tv/app"
./runtime/node --env-file="${XDG_CONFIG_HOME:-$HOME/.config}/emptyepsilon-tv/.env" server/voice-design.js
```

Choose `voss`, `nera` or `sela`. With no names, `--create` requests all three. Copy the printed `LIVE_*` lines to the host configuration file and restart. On an installed box the file is separate from the application directory. You can also run `node --env-file="$HOME/.config/emptyepsilon-tv/.env" server/voice-design.js --create nera` there. A configured project voice is skipped. Each project ID stays on its direct route. OpenRouter Live uses built-in alternatives.

These are new interpretations of the same characters. The setup never sends an audition recording. OpenAI's [custom voices](https://developers.openai.com/api/docs/guides/custom-voices) created from a prompt are for Live. Creating a voice from an audio sample requires the corresponding consent recording and account access. For direct generated line readings, `SPEECH_VOSS`, `SPEECH_NERA` and `SPEECH_SELA` may reference authorized voice IDs compatible with Realtime speech. Recorded dialogue remains available regardless of these settings.

## Co-directing a mission

On the first player's device, enable **AI game master** and **Admin GM chat**. During a supporting mission, open **Menu → Mission → GM chat** to privately discuss the next scene. Try “If we've earned a break, have a neutral rescue ship offer cover while the ferry crosses.” Only the admin receives the transcript. A successful tool action can affect the whole crew. The chat is discarded when admin ownership changes or the mission ends.

The story controls the acts, admissible player choices, evidence, clocks and endings. The GM can add encounters, give a new ship a faction and orders, make a broadcast or adjust NPC aggression and shields within limits. It cannot change a crew decision or award victory. Both shipped scenarios use `assist: false`. A scenario author can opt into a plausible opening for a crew in trouble with `assist: true`. It still requires the crew to act.

## Scenario authors

Register an exported scenario in the host's `server/room.js` mission list. Define the mission clock and consequences in `setup`, `tick` and the scenario action hooks. Use the tutorial as a small example and Dawn for the full story arc.

- In `ai`, set `text`, `gm`, `ships`, `decisions`, `voice`, `duplex` and `assist` independently. The host checks capabilities alongside runtime switches. Use `prompt` and per-act direction for artistic intent. Protect story objects with `protected` and restrict ship movement with `anchored`.
- In `server/agents.js`, `Director.text` generates prose and `Director.decide` requests a validated structured answer. [AI SDK ToolLoopAgent](https://ai-sdk.dev/docs/reference/ai-sdk-core/tool-loop-agent) runs bounded turns. `contextFor` builds GM and ship-specific observations from decisions, positions, health, objectives, recent crew activity, events and relevant dialogue. `toolsFor` keeps scene creation with the GM and restricts each captain to its own ship and current offers.
- Put an image or GIF under `client/assets` and set `portrait` on a ship or hail to its local URL. Compose in 16∶9. Give GIFs a neutral first frame for silence. Use at most 20 million pixels across all decoded frames. The supplied characters use four registered mouth poses, and other GIFs advance at their encoded cadence only during speech.
- Private GM messages are kept apart from public dialogue and ship observations. The simulation validates tool calls and rejects stale results after a pause or channel change.

## WLED

Set `WLED_URL` to the controller base address, such as `http://192.168.1.50`, restart, and enable **WLED bridge lights**. The host reads the [WLED JSON API](https://kno.wled.ge/interfaces/json-api/) before writing. It drives the first segment and device power and brightness for alerts, warp and impacts. It attempts to restore the original affected values on pause, disable, mission end and orderly shutdown. Power loss or a disconnected controller can prevent restoration. Avoid concurrent lighting automations on the same device during play.
