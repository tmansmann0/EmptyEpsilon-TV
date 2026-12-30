# EmptyEpsilon TV

**[Host on TV](https://tmansmann0.github.io/EmptyEpsilon-TV/tv/)** · **[Join crew](https://tmansmann0.github.io/EmptyEpsilon-TV/join/)** · [Windows, macOS, Linux and Android downloads](https://tmansmann0.github.io/EmptyEpsilon-TV/#host) · [Try the projector](https://tmansmann0.github.io/EmptyEpsilon-TV/projector/) · [Cast studio](https://tmansmann0.github.io/EmptyEpsilon-TV/cast/)

Fly a starship together. One browser runs the mission and fills the TV with a view from the bridge. Everyone else takes a station on a phone or tablet.

## Play together in your browsers

1. Open [Host on TV](https://tmansmann0.github.io/EmptyEpsilon-TV/tv/) on the big screen and select **Enable sound**. Keep this tab open.
2. Scan the TV’s QR code on each phone, or open [Join crew](https://tmansmann0.github.io/EmptyEpsilon-TV/join/) and enter the eight-character code. Choose a name and station. Turn the phone sideways.
3. The first player has admin controls on their phone. Open **Play** to browse missions by difficulty, crew size and faction. **Cadet Patrol** is the starting selection. Open [Bridge Certification](https://tmansmann0.github.io/EmptyEpsilon-TV/tv/?mission=tutorial) directly to learn the six stations. Tap your station name to change roles.

Use an internet connection and a modern browser with WebGL 2 on the TV. The crew connects directly where possible, with an encrypted relay for networks that block direct connections. The TV can restore a paused checkpoint on a same-tab reload when browser storage is available. [Browser guide and relay setup](bridge/site/README.md).

Switch between calls, charts and camera feeds without closing the projector. To check how smoothly the TV is running, open **Settings → Performance HUD** on the TV or admin phone. [Advanced graphics](bridge/docs/host.md#tv-graphics-and-performance) lets you adjust resolution, frame rate and FSR 2 during play.

## Fly an EmptyEpsilon mission

Open **Play** in the lobby to browse the 40 original scenarios. On the TV or admin phone, use **Import Lua** to add a mission with its helpers. The TV saves the imported library. Tap **Enable sound** on the browser TV to hear adaptive music, engine sounds and mission transmissions. Set the scenario options before starting. If the script leaves ship creation to the GM, the first player can launch an Atlantis or use the GM controls to set up other ships. See [Lua support and known limitations](bridge/docs/lua-reference.md).

**[Huge Battlefield](https://tmansmann0.github.io/EmptyEpsilon-TV/tv/?mission=legacy-99_battlefield&Enemies=Huge&seed=19023)** starts with 1,066 CPU ships, two stations and 30 mines. Scan the QR code, start the mission and choose **Launch Atlantis** on the admin phone. Steer toward 180° to enter the battle. [Flight, GM controls and repeatable performance tests](bridge/docs/battlefield.md).

**[Continuous Battlefield](https://tmansmann0.github.io/EmptyEpsilon-TV/tv/?mission=continuous&seed=19023)** keeps 500 ships on each side by replacing losses for two, five or ten minutes. Search for **Continuous Battlefield** in Play on the TV. On version 0.3.0, download [the standalone Lua file](bridge/examples/scenario_continuous_battlefield.lua) and select **EmptyEpsilon missions → Import Lua** on your TV.

**[Starboard Light](https://tmansmann0.github.io/EmptyEpsilon-TV/tv/?mission=starboard-light)** runs a 20-second drill for the TV and paired projectors. Watch three shield patterns lose charge, then compare combustion and plasma explosions. Use **Mission GM controls** to send hits to another wall. See the [Lua example](bridge/examples/scenario_starboard_light.lua) and [shield and explosion settings](bridge/docs/combat-styles.md).

**[Docked at Lantern Quay](https://tmansmann0.github.io/EmptyEpsilon-TV/tv/?mission=docked)** starts inside a working orbital hangar. Choose **Ship** in the mission settings on the admin phone. The default MP52 Hornet gives a low view across the apron. From **Mission controls**, the GM can queue ship crashes, truck rollovers and [four other incidents](bridge/docs/hangars.md#queue-a-hangar-event). Select **Deck** on the main screen to follow the action. Use **Helm → Launch** to leave and return via waypoint 1.

**[Open Berth](https://tmansmann0.github.io/EmptyEpsilon-TV/tv/?mission=open-berth)** flies the approach to Lantern Quay or starts two fighters aboard the player carrier Halcyon. The [hangar guide](bridge/docs/hangars.md) shows how to choose a field, schedule visitors and cast the crew in your own mission.

![Chase view approaching the Human Navy and Exuari fleets](bridge/site/media/battlefield.jpg)

## Install a local host

[Download version 0.3.34 and its checksums](https://github.com/tmansmann0/EmptyEpsilon-TV/releases/tag/tv-v0.3.34) to play offline on your LAN, save and replay sessions, pair projectors or enable optional AI and room lighting.

- **macOS** · Choose Apple silicon or Intel, extract the archive and open **EmptyEpsilon TV.app**. [Mac guide](bridge/docs/desktop.md#macos)
- **Windows** · Choose x64 or ARM64, extract the whole folder and launch **EmptyEpsilon TV.exe**. [Windows guide](bridge/docs/desktop.md#windows)
- **Linux** · The offline archive includes Node and the game dependencies for x86-64 and ARM64. Install Chromium on the TV box and follow the [offline installation guide](bridge/docs/linux.md#install-from-the-offline-archive). To build the archive yourself, use `./bridge/linux/build.sh --offline`.
- **Android / AYN Thor** · Install the [test APK](https://github.com/tmansmann0/EmptyEpsilon-TV/releases/download/tv-v0.3.34/EmptyEpsilon-TV-0.3.34-android-thor-test.apk) for offline or online play on Android 11 or newer. The Thor uses its top panel for the viewscreen and its lower touchscreen for bridge stations. [Android build and testing guide](bridge/android/README.md)

On the installed host, open **Settings → Live Comms Lab** to rehearse calls with the cast, preview voices or simulate damage. [Lab setup and requirements](bridge/docs/host.md#live-comms-lab) cover the optional online services.

![Installed host showing the USS Epsilon, mission selection and crew stations](bridge/docs/lobby.webp)

For a source install, use Node.js 22.13 or newer, npm and Chromium. From a checkout on the TV box, run the installer as your regular desktop user.

```sh
./bridge/linux/install.sh --autostart
```

Open **EmptyEpsilon TV** from the desktop menu. To try it directly from source on a computer, run the following commands and open [the TV display](http://localhost:8080/tv).

```sh
cd bridge
npm ci
npm start
```

Crew devices join on the same LAN via the QR code or [epsilon.local](http://epsilon.local:8080/). Use the displayed IP address if local name resolution is unavailable. The QR code in this screenshot is an example. Use the one from your running host.

- **Bridge Certification** takes about 8–12 minutes and teaches all six stations. Players can switch stations during training.
- **Cadet Patrol** starts with station clearance and docking. The crew returns for assignments and upgrades as the patrol escalates.
- The bundled missions run offline after installation. Optional OpenAI and OpenRouter routes can add live two-way hails, free-form messages, ship decisions and a game master for supported missions. WLED lights can follow alerts, warp and damage.
- **Sessions save automatically on the host.** Active microphone audio and both sides of a voice link are kept with the replay without automatic deletion. Recording the whole room requires a separate opt-in on the TV. See [microphones and recording](bridge/docs/host.md#microphones-and-recording).

![Marshal Voss on the bridge during red alert](bridge/docs/main-screen.webp)

## Main screen

The forward window stays live. Left, right, rear, target, third person, radar and calls project over it. Choose **Window** on Captain, **Front window** in the admin’s Main screen menu, or press **Home** on the TV. If sensors or power fail, the crew can still see ahead. [Camera controls and sound](bridge/docs/host.md#screens-and-projectors)

The default **Dome lift** opens from a recessed lens below the window. In Comms, switch **Screen** off to keep a caller live as the projection lowers, or choose **End hail** to hold the final frame through the same 450 ms return. Choose another animation under **Settings → Main screen → Projection animation**.

## Add windows to the room

Open **Settings → Screens & projectors** on the TV or **Admin → Screens & projectors** on the first crew device. Use [Pair a display](https://tmansmann0.github.io/EmptyEpsilon-TV/screen/) for a browser room or [epsilon.local:8080/screen](http://epsilon.local:8080/screen) for a local host. Project three portholes or one long window on a side wall, mount two aft TVs or give each porthole its own screen. [Set up the room and test the lights, glass and repairs](bridge/docs/screens.md).

![Three right-side portholes and an alarm projected on black](bridge/docs/projector.webp)

## Take a station

| Station | Your job |
| --- | --- |
| Captain | Choose the mission response, direct the crew, set alerts and select the main view. |
| Helm | Plot courses, match speed, use warp and keep the ship in position. |
| Weapons | Manage shields, beams, targeting and torpedoes. |
| Engineering | Balance power and cooling, repair damaged systems and keep the ship running. |
| Science | Identify contacts, deploy probes and investigate the evidence. |
| Comms | Hail ships, bring speakers on screen and negotiate with the people behind the blockade. |

![Landscape Comms station](bridge/docs/comms.webp)

## Meet the cast

From Comms, answer a hail and put it on screen to see the caller. The three leads have 3D facial performances and a switchable GIF version. To see them without starting a mission, visit the [character studio](http://localhost:8080/cast.html) on the running host. Use **Impact**, then watch how the speaker recovers.

![Lead actor comparison in the working studio](bridge/docs/character-studio.webp)

The [faction archive](https://tmansmann0.github.io/EmptyEpsilon-TV/peoples/) covers eight species and eleven factions. Hear the cast, rotate the ships and export an officer to the in-game editor. It also runs on [an installed host](http://localhost:8080/peoples.html) or from the [offline 2D and 3D cast kit](https://github.com/tmansmann0/EmptyEpsilon-TV/releases/download/tv-v0.3.34/EmptyEpsilon-Cast-Kit-2D-3D.zip). See [race, faction and character packages](bridge/docs/peoples/README.md) for the file format and voice tools.

[Meet Tavi Kel](https://tmansmann0.github.io/EmptyEpsilon-TV/npc/#skandar), a four-armed Skandar. Try the four outfits and the Tavi and Loren voices. Hails use a close-up 3D portrait. The cast kit also includes a [full-body rig for Blender and a GLB model](bridge/docs/peoples/README.md#posing-the-four-armed-skandar).

Use **Admin → NPC editor** during a mission to design a supporting officer, audition a voice or load a character file. On an installed host, open **Saved sessions** to review the log, replay a call or continue from an earlier decision without changing the original.

## Guides and development

- [Windows and macOS installation, configuration and builds](bridge/docs/desktop.md)
- [Linux installation, updates, autostart and HTTPS](bridge/docs/linux.md)
- [Host settings, AI, GM chat, microphones and WLED](bridge/docs/host.md)
- [Scenario design and research](bridge/docs/design.md) contains story spoilers.
- [Character style, rigging and performance guide](bridge/docs/style-guide.md)
- [Original art and voice production](bridge/docs/art.md) and [red alert sound](bridge/docs/red-alert.mp3)
- [FSR 2 WebGPU port and smoke tests](bridge/tools/fsr2/README.md)

Run `npm test` in `bridge` for the simulation, server, LAN, provider adapters and mission checks. Run `./bridge/linux/build.sh` at the repository root to build a Linux installation archive.

This fork retains [daid/EmptyEpsilon](https://github.com/daid/EmptyEpsilon) and its native C++ program. The [TV edition](bridge/) runs its own JavaScript simulation and a Lua 5.4 interpreter with templates, models, helpers and scenario files from this checkout. It uses a separate network protocol. Native C++ clients and binary mods require the original program. Script compatibility depends on the engine features each mission uses.

---

<details>
<summary>Original EmptyEpsilon README and native build instructions</summary>

![EmptyEpsilon logo](https://raw.githubusercontent.com/daid/EmptyEpsilon/master/resources/logo_full.png)

Started as a cross-platform, open-source "clone" of [Artemis Spaceship Bridge Simulator](https://www.artemisspaceshipbridge.com/), **EmptyEpsilon** has already deviated from Artemis with new features and gameplay, including a Game Master mode and multiple AI factions. We strive to get EmptyEpsilon working on several platforms, and Windows, Linux, and Android are fully supported.

The game is written in C++ with the [SeriousProton](https://github.com/daid/SeriousProton) engine and uses [SDL2](http://www.libsdl.org/) for most of the heavy lifting.

## Download and install

Official releases for Windows, Linux (as a .deb package), and Android (beta quality) are available from the [EmptyEpsilon website](https://daid.github.io/EmptyEpsilon/#tabs=5) or [GitHub releases](https://github.com/daid/EmptyEpsilon/releases). Make sure the host and all players run the same version number of EmptyEpsilon; otherwise, players won't be able to connect.

-   Windows releases are distributed as self-contained ZIP archives that don't need installation. You can expand the ZIP archive and launch EmptyEpsilon directly from the expanded folder.
-   The .deb package requires freetype and SDL2 packages to be installed on your Linux distribution.
-   The Android APK is built for the `armeabi-v7a` ABI and should launch on most Android phones and tablets with ARM processors. (For ARM v8, see [the wiki](https://github.com/daid/EmptyEpsilon/wiki/Build%5CAndroid#build-for-64-bit-arm-v8).) The official ARM APK won't install on Intel x86 or x86_64 devices running Android, but is compatible with [Android Emulator system images that support ARM ABIs](https://android-developers.googleblog.com/2020/03/run-arm-apps-on-android-emulator.html). To build a 32- or 64-bit x86 APK, see [the wiki](https://github.com/daid/EmptyEpsilon/wiki/Build%5CAndroid#build-for-x86).

### Configuration files

EmptyEpsilon settings are stored in an `options.ini` file located in either the `.emptyepsilon` directory of your user home or the same directory as the EmptyEpsilon launcher. For details, see [this repository's wiki](https://github.com/daid/EmptyEpsilon/wiki/Preferences-file).

### Build from source

See this repository's wiki for guidance on [building EmptyEpsilon from source](https://github.com/daid/EmptyEpsilon/wiki/Build). Several Build subpages on the wiki provide steps for building on specific operating systems, distributions, or hardware.

## Community

For information on EmptyEpsilon's Discord and forums communities, and regularly planned hosted game sessions, see the [EmptyEpsilon website](https://daid.github.io/EmptyEpsilon/#tabs=6). If you run public EmptyEpsilon games or use it in your gaming projects, [file an issue](https://github.com/daid/EmptyEpsilon/issues) to request to be added to that page.

## Contribute

If you want to contribute, we're mostly looking for awesome models, sound effects, and music. The game is tested regulary by some of our trusty colleagues.

Some general contribution rules:

1.  This project is a dictatorship. Yes, it's open source, but we'd much rather spend time on building what we like than arguing with people.

2.  Be precise when filing issues. Explain why you posted the issue, what you expect, what is happening, why is your feature worth the time to develop it, what operating system is affected, etc. Unclear issues are subject to rule 1 with extreme prejudice.

3.  Despite the above two, we very much value input, feedback, and suggestions from people playing EmptyEpsilon. If you have ideas or want to donate beer, drop us a line.

### Donate

If you don't have the skills to help code or create models but want to give something back, you can always donate a bit. All donations go directly toward buying better assets for the game (in this case, more and better 3D models). You can find the instructions on the [EmptyEpsilon website](http://daid.github.io/EmptyEpsilon/).

### Write code

If you are a coder and want to contribute, there are a few things to take into account.

1.  The code is a undocumented mess at this point. We're working on fixing that.

2.  We use the following conventions:

    -   Member values use underscores to separate words (`zoom_level`).
    -   Classes use HighCamelCase (`GuiSlider`).
    -   Functions use lowCamelCase (`getZoomLevel`).

3.  Use a single pull request to change a single thing. Want to change multiple things? File multiple requests.

### Provide art

There is no clear goal where this game is going. This means that there is no formal game, art, or asset design. If you have something that you would like to see in this game (or want to make something), drop us a line. We'd love to see what you can do and how you can help improve the game.

For details on how EmptyEpsilon uses 3D models, see [this repository's wiki](https://github.com/daid/EmptyEpsilon/wiki/Adding-3D-models).

### Translate and localize

For a guide to translating EmptyEpsilon and its scenarios, see [this repository's wiki](https://github.com/daid/EmptyEpsilon/wiki/Translation-and-Localization).

## Documentation

Basic documentation for setting up and running games is available on the [EmptyEpsilon website](https://daid.github.io/EmptyEpsilon/#tabs=2).

To learn EmptyEpsilon gameplay fundamentals, read the [website's stations profiles](https://daid.github.io/EmptyEpsilon/#tabs=3) and play through the game's built-in tutorial mode available from the main menu, which covers each crew member's interface and responsibilities.

For guidance in scripting scenarios, see the [website's mission scripting guide](https://daid.github.io/EmptyEpsilon/#tabs=4). For a scripting API reference, open the `script_reference.html` file included in your version's downloaded archive, which is specific to that version of EmptyEpsilon.

For documentation on the game's preferences file and command-line options, hardware and DMX support, more complex internet play configurations like headless and proxy servers, enabling and using EmptyEpsilon's HTTP API server, or adding ship templates and models, see [this repository's wiki](https://github.com/daid/EmptyEpsilon/wiki).

</details>
