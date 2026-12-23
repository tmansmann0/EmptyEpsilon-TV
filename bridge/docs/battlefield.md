# Huge Battlefield

[Open the stress scenario on the TV](https://tmansmann0.github.io/EmptyEpsilon-TV/tv/?mission=legacy-99_battlefield&Enemies=Huge&seed=19023) · [Pair a second display](https://tmansmann0.github.io/EmptyEpsilon-TV/screen/) · [Read the original Lua file](../../scripts/scenario_99_battlefield.lua)

![An Atlantis approaches the two fleets in chase view](../site/media/battlefield.jpg)

Battlefield is an open-ended stress scenario. The Human Navy and the Exuari fight near a neutral station. The original script leaves the bridge unoccupied and has no victory condition. The simulation handles targeting, movement, collisions, weapons and damage. No AI account is needed.

## Join the fight

1. Open the link above, or use **EmptyEpsilon missions → Battlefield** on the TV and select **Huge**. The link sets the opening seed to `19023`. The same setting is available under **Host rules → Mission seed**.
2. Scan the QR code with a phone. The first phone to join gets admin controls. Choose **Helm** for the first flight. Start the mission. The public site requires a connected crew member.
3. Tap **Launch Atlantis** on the admin phone. If a station offers a choice of ships, select the Atlantis. Head toward 180° and increase impulse. Watch the speed rise at Helm as the fleets close. Turn on shields at Weapons before entering the battle.
4. The Atlantis carries a jump drive. For warp, choose the Maverick under **Mission GM controls → Add a player ship** and board it, or choose **Host rules → Player ship drives → Warp and jump** before starting.
5. The TV starts on the forward bridge view. Choose **Admin → Main screen → Third person · Chase** on the phone to project the exterior camera over the window. To clear the projection in one step, select **Front window** or press **Home** on the TV. You can also use **Captain → Main screen** or press **Escape** on the TV and open **Main screen**. Tapping or scrolling the picture leaves the view unchanged.
6. For a live side wall, follow [display setup](screens.md). A paired display follows the primary player ship. Switching the main TV to a radar or conversation keeps the windows looking outside.

The admin can open **Mission GM controls → Sector map** to select contacts, move the map, zoom, issue orders and add ships. Drag a box in **Group** mode or choose a faction and tap **Select fleet**. You can order all 1,066 CPU ships at once. **Locate** centers the current selection. Use the player ship controls to launch a replacement, assign crews or choose what the TV follows. For an opposing team, add a player ship of another faction and have the second crew select that ship. The GM map reveals hidden contacts, so ordinary station play uses the station’s radar instead.

During flight, press **Escape** on the TV and open **Settings** for the TV performance readout. Turn on **Performance HUD** and choose **Detailed** in [Advanced graphics](host.md#tv-graphics-and-performance) to keep the ship and projectile counts, frame times, render and output resolutions, simulation speed and TV updates visible during battle. An update may include several physics steps. The FPS readout counts submitted frames over the last four seconds. Actual panel refresh can vary.

## What the presets create

The Lua file applies its scale to several separate formations. Fractional limits are rounded down separately by Lua’s numeric loops.

| Fleet size | Human Navy | Exuari | Neutral tugs | Total CPU ships |
| --- | ---: | ---: | ---: | ---: |
| Medium | 30 | 34 | 5 | 69 |
| Large | 99 | 111 | 5 | 215 |
| Huge | 498 | 563 | 5 | 1,066 |

Two stations and 30 mines bring Huge to 1,098 objects before player ships and missiles. All CPU ships participate in the simulation. The display draws what is visible from its camera. Distant vessels use simpler geometry. Stations show distant contacts as compact radar marks and request more information when you select one. Scan and range restrictions still apply.

![An independent projector view of the fleet](../site/media/battlefield-projector.jpg)

## Keep 1,000 ships fighting

[Launch Continuous Battlefield](https://tmansmann0.github.io/EmptyEpsilon-TV/tv/?mission=continuous&seed=19023) for a sustained test. On the TV or admin phone, select **EmptyEpsilon missions → Continuous Battlefield** to use an existing room. Version 0.3.0 hosts can load the [standalone Lua file](../examples/scenario_continuous_battlefield.lua) using **EmptyEpsilon missions → Import Lua** on the TV. The stock Battlefield script remains unchanged.

The two fleets each start with 500 ships in 50 lanes. A lost ship brings in a replacement of the same class from behind its own line. Player ships are extra. Start the mission, launch an Atlantis on the admin phone and set course for 180°. Watch for incoming missiles as you approach the line.

Use **Mission settings → Reserves** to choose two, five or ten minutes. Ten minutes is the default. Under **Mission GM controls**, use **Fleet report** to see losses and the number of replacements. **Recall reserves** stops both sides from replacing ships. Once the clock runs out or 16,500 replacements have launched, reserves withdraw automatically. Surviving ships keep fighting and the crew can continue playing.

## Reproduce the tests

Use Node.js 22.13 or newer. From the repository root, install the locked dependencies and run the headless checks.

```sh
npm ci --prefix bridge --ignore-scripts
node bridge/tools/fleet-playthrough.mjs
node bridge/tools/stress-fleet.mjs --mode simulation --seconds 120 --hz 10
node bridge/tools/stress-fleet.mjs --mode relay --seconds 120 --hz 10
node bridge/tools/stress-fleet.mjs --mode installed --seconds 120 --hz 8 --replay
node bridge/tools/stress-fleet.mjs --mode installed --sustained --seconds 600 --hz 8 --replay
```

- **Playthrough** uses two opposing crews. It checks allied orders through scripted comms, waypoint isolation, weapon hits, ship loss, boarding a replacement and continuing play.
- **Simulation** measures fixed-step combat without a renderer. Compare runs with the same seed, step and engine revision. A live game receives input and updates at varying times.
- **Relay** encodes and decodes six station feeds using the browser host’s traffic budget. It measures application data before encrypted transport. The installed test measures JSON before WebSocket compression.
- **Installed** runs the LAN room and SQLite recorder in memory. Replay checks compare the complete state, NPC runtimes, story and projectiles against live samples while seeking forward and backward. `realTime` measures how many simulation seconds the harness can process per second of elapsed time. This is separate from display fps.
- **Sustained** imports Continuous Battlefield and verifies both factions still have exactly 500 ships after every simulation step.

For a browser test, install [Bun](https://bun.sh/) for the local relay. The test starts a temporary site on loopback. It disables audio, microphone access and direct WebRTC to exercise the relay path. It never contacts the public game room service.

```sh
cd bridge/site
npm ci --ignore-scripts
npx playwright install webkit chromium
npm run stress -- --browser webkit --camera bridge --seconds 120
npm run stress -- --browser chromium --camera chase --seconds 150
npm run stress -- --sustained --browser webkit --camera bridge --seconds 300
```

Add `--import` to test the file picker and cross-device mission settings for either scenario. Without it, the test opens the same mission link as the website. Sustained runs report the minimum and maximum CPU ship counts observed on the TV during the ten-minute reserve window.

Set `BROWSER_PATH` to use an existing compatible browser executable. The chase test counts draws and changing camera offsets separately for the projected feed and the live forward window. The test drives six landscape touchscreen clients, a high-density TV and a 1920×1080 projector. It steers at full impulse, checks contact selection, relaunches if necessary and removes the paired display at the end. The console reports display refresh, actual WebGL draws, camera motion, frame intervals, simulated time and the longest update gap per station. A browser running on a real TV may have a different refresh rate, power budget or WebGL support.
