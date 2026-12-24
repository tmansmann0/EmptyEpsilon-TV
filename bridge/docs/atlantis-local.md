# Birth of the Atlantis ++

**Six stations, one ship.** Put Gamma on the TV and let her hear from the crew before Engineering powers everything up. Later, ask the carrier skipper why he keeps an amber light burning.

| Choose in the mission list | What happens |
| --- | --- |
| Birth of the Atlantis | The [unchanged original Lua mission](../../scripts/scenario_08_atlantis.lua). Selecting it releases the ++ radio and microphone. |
| Birth of the Atlantis ++ | The [same flight with two local officers](../examples/scenario_atlantis_plus.lua). Selecting it on an installed host starts the radio and opens microphone setup on the TV. All original reply buttons, trials, sensor checks and victory conditions still work. |

The browser draws the game in WebGL. The installed host runs inference. Each player only needs a browser. The public browser edition can play the written scenario. It cannot start native services on your computer.

## Set up once before game night

Use the same desktop account that runs the TV. Allow space for about 4.0 GB of model files **plus** source, compiler output and caches. Setup needs an internet connection to fetch the pinned sources, Rust dependencies and weights. It makes no inference requests. Keep the game closed while changing the runtime.

On an Ubuntu 26.04 desktop with a working Vulkan driver, install the build dependencies if needed. The Vulkan build uses [glslc](https://packages.ubuntu.com/resolute/glslc), [Vulkan development files](https://packages.ubuntu.com/resolute/libvulkan-dev) and [SPIR-V headers](https://packages.ubuntu.com/source/resolute/spirv-headers).

```sh
sudo apt install build-essential git curl ca-certificates cmake cargo rustc libvulkan-dev glslc spirv-headers
```

For Apple silicon, use the Xcode command line tools, CMake, and a current Rust toolchain. The default Mac build uses Metal. Both platforms need Rust 1.88 or newer. On hosts with no graphics compute support, append `--cpu` to the setup script. On Linux this skips the Vulkan build dependencies. Set `ATLANTIS_JOBS=2` before the command to use fewer compiler workers.

**From a checkout** with Node 22.13 or newer, run these in `bridge/`.

```sh
npm ci
npm run setup:atlantis
npm run setup:atlantis -- --check
npm run play:atlantis -- --qwen --voice --radio-check
npm start
```

**From an installed Linux TV app**, close the app, then run the following. Reopen the TV app after the check.

```sh
cd "${XDG_DATA_HOME:-$HOME/.local/share}/emptyepsilon-tv/app"
bash tools/setup-atlantis.sh
bash tools/setup-atlantis.sh --check
runner=node
if test -x runtime/node; then runner=runtime/node; fi
"$runner" tools/play-atlantis.mjs --qwen --voice --radio-check
```

Run `--radio-check` **before** starting the TV mission to avoid loading two copies of the models. It uses a synthetic question and never opens a microphone. The rehearsal checks a real power report, clearance, the brass tag, docking advice, refused shortcuts and a waypoint the crew must accept. The summary includes an improvised toast from JC-88, transcription time, time to first audio and seconds of speech generated per second. Values below 1.0 can produce gaps during playback. Add `--cpu` to test the CPU profile or `--save=/path/to/empty-folder` to keep the report and WAVs.

The [installer](../tools/setup-atlantis.sh) writes into `${XDG_DATA_HOME:-$HOME/.local/share}/emptyepsilon-tv/atlantis`, separate from game updates. To use another location set `ATLANTIS_HOME` to the same dedicated absolute path for setup, the rehearsal and the host. It reuses matching files on a rerun. `--check` alone verifies the model checksums and presence of the executables and voice assets without a download.

## Take the bridge

1. Open [the TV on the host](http://localhost:8080/tv) or use the Linux launcher. Join six devices using the room code. The first seat is admin. Name the crew, then check that all six stations have a tick.
2. Choose **Birth of the Atlantis ++** from the scenario picker or **Lua missions**. Give the first launch time to compile GPU kernels, load the officers and prepare the two opening transmissions. Wait for **Officers ready**.
3. For a shared microphone, allow the browser prompt on the TV, select the desired input and click **Share with Comms**. The permission probe releases the stream. If an admin selected ++ from a phone, use **Find microphones** on the TV. Nobody on the LAN can grant the TV's browser permission for you.
4. For a headset, phone or laptop at Comms, leave sharing off or use the arrow beside **Host mic**. Direct microphone access requires a secure context such as trusted HTTPS or localhost. An ordinary HTTP phone link offers **Audio note** where supported. Record or choose a short audio file under 4 MB and at most ten seconds. If the browser lacks recording or decoding support, type instead.
5. Start the mission. Wait until you see the shipyard through the TV window before Comms answers **On screen**. The first 3D frame can take a few seconds on a cold browser. Listen for “Hold for clearance” at the end of Gamma's first call. The TV shows the officer and captions.
6. For dictation tap the mic, wait for **Listening**, speak one short sentence, then pause. The input closes after a pause or 6.5 seconds. **Check the draft and tap Send.** Nothing sends the text automatically. This is turn-based, with no open two-way stream.

If someone misses an officer's line, tap **Repeat** at Comms. This reads it back without repeating the request or any mission action. A TV disconnect ends microphone sharing. To restore it during the mission, go to TV settings and select **Share selected microphone**. Comms can keep using its own input meanwhile.

**Tell the crew before recording.** The host saves active microphone clips, including dictated audio even if you later discard the text, with the mission until the recording is removed. Sharing an input and enabling continuous room recording are separate controls. Leave room recording off unless everyone agrees. Use a trusted LAN. ++ does not send crew audio to a provider.

## A first scene for six people

| Station | First cue |
| --- | --- |
| Captain | Ask everyone for a one-line readiness report. Hold departure until Gamma gives clearance. |
| Comms | Answer **On screen**. Ask “What’s the brass tag for?” Then “Run a remote power check and log the low systems.” Open **Replies** whenever you want the original choices. |
| Engineering | Leave at least one system low for the check. Compare the log with your live panel. Bring all seven systems to 100%. |
| Helm | Wait for clearance. Ask Comms to request a mark for F-1's drop. Confirm it on your plot after Comms accepts. Fly the course yourself. |
| Science | Identify the test targets before Weapons fires. Later, the readings must come from your own instruments. |
| Weapons | Listen for Science's identifications and Gamma's orders. Assign the right weapon to each target. |

Let the six players pick a nickname before the first jump. Ask JC-88 for a toast using that name. The rehearsal uses “Skipper, give us a toast for the Tin Ducks, please.” Try a different name at the table. Give him a few seconds to improvise.

For a quieter exchange, ask Gamma “What if we don't come back?” Ask JC-88 what happens if the clamps slip. After the trials “We need another minute” earns a readback. Let the crew decide whether to confirm. On the way home, remember the light and ask Gamma about the tag.

## Keep the TV smooth

Start with **Shared GPU**, **Conversational** and **Balanced**. Under **Graphics**, choose adaptive quality, set **Flight limit** to **30 fps**, and check the **Performance HUD** during flight, a free-form hail, a spoken reply and combat. Check the exterior with the portrait closed too. A cap sets a target. Repeated frame times over 33.3 ms, especially when a prompt arrives, are a reason to reduce load.

| Tune the radio | Effect |
| --- | --- |
| AI load | CPU only keeps Qwen off the GPU. Shared GPU uses a small prompt batch. Larger batches give Qwen more GPU work per step. Changing this restarts the officers in the lobby. A CPU-only build hides this slider. |
| Pace | Quick, Conversational and Immersive change the length of improvised responses and delivery speed. Critical scripted orders retain their wording. |
| Focus | Dialogue gives Qwen more conversation history. Voice favors stronger acting with less history. The weights stay the same. The first two calls are rehearsed during startup. |

On a 12 GiB Pascal card the starting profile puts one 4-bit language model on the GPU, with voice and recognition on the CPU. Performance depends on driver, display load and CPU throughput. For a sagging frame rate try **CPU only** or reduce the output limit. If speech falls behind, use **Quick** or turn **Officer voices** off. Turning off **GM assistance** leaves conversation and original buttons available.

## What runs and what can fail

- Gamma can answer explicit questions about the tag or power requirements straight from the current mission script. Requests to **do** something still need the local GM and a separate check of what the crew asked for. Qwen has 20 seconds for a complete reply on a shared GPU. In **CPU only** it has up to 40 seconds per model call and 60 seconds total. If that is too slow for the room, use the written replies. Ending a hail cancels a pending reply.
- The host launches [llama.cpp](https://github.com/ggml-org/llama.cpp) with [Qwen3.5-4B Q4_K_M](https://huggingface.co/unsloth/Qwen3.5-4B-GGUF), one slot, 4,096 tokens and thinking off. Separate constrained requests choose a topic, check a private GM proposal and verify crew intent. The mission grants only a diagnostic and two phase-specific waypoint offers. An offer waits for acceptance. The language model never gets a Lua interpreter.
- [ZONOS3-Mini](https://github.com/Zyphra/ZONOS3-Mini/tree/main/servers/ggml) uses two supplied English voices and native `controls` and `control_spans` for delivery. The model never receives literal acting tags. [whisper.cpp](https://github.com/ggml-org/whisper.cpp) uses the English base model on the CPU. Neither component infers a real player's emotions.
- The two servers bind to loopback with ephemeral ports and tokens. They start on mission selection, stop on switching missions, returning to the lobby or closing the host, and ignore cloud keys. After returning to the lobby use **Start local officers** to rehearse again. `AGENT_TURNS` overrides the default limit of 320 local requests. One exchange may require several requests. Replaying a recording runs no model. Continuing a saved ++ flight restores the radio preferences, with microphone sharing off.
- **Local models missing** means setup is incomplete or the host uses a different account or path. If Qwen fails to start on the GPU, try **Retry on CPU only**. **Text officers ready** means speech is unavailable. Check the installation, then use **Retry voices**. With no model, choose **Use written replies only** or fly the original. If a call is interrupted, the Lua buttons and log remain authoritative.
- For a complete automated comparison, use `npm run play:atlantis -- --qwen --voice --full` from `bridge/`. This flies both missions with the same seed and verifies the trial orders, readbacks, waypoint grants, sensor puzzle and ending. The simulation waits during model turns. It does not measure TV frame time or test physical microphones.
- To compare the GM on a different machine, run `node tools/check-atlantis-gm.mjs` in the same folder with the game closed. It sends 22 crew requests to the local referee and tries 19 waypoint requests against the independent check alone. It needs only the text model. Add `--cpu` to try the CPU profile. A mismatch prints the crew line and returns a failing exit code.
