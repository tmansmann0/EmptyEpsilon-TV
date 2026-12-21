# Huge Battlefield

[Open the stress scenario on the TV](https://tmansmann0.github.io/EmptyEpsilon-TV/tv/?mission=legacy-99_battlefield&Enemies=Huge&seed=19023) · [Pair a second display](https://tmansmann0.github.io/EmptyEpsilon-TV/screen/) · [Read the original Lua file](../../scripts/scenario_99_battlefield.lua)

![An Atlantis approaches the two fleets in chase view](../site/media/battlefield.jpg)

Battlefield is an open-ended stress scenario. The Human Navy and the Exuari fight near a neutral station. The original script leaves the bridge unoccupied and has no victory condition. The simulation handles targeting, movement, collisions, weapons and damage. No AI account is needed.

## Join the fight

1. Open the link above, or use **EmptyEpsilon missions → Battlefield** on the TV and select **Huge**. The link sets the opening seed to `19023`. The same setting is available under **Host rules → Mission seed**.
2. Scan the QR code with a phone. The first phone to join gets admin controls. Choose **Helm** for the first flight. Start the mission. The public site requires a connected crew member.
3. Tap **Launch Atlantis** on the admin phone. If a station offers a choice of ships, select the Atlantis. Head toward 180° and increase impulse. Watch the speed rise at Helm as the fleets close. Turn on shields at Weapons before entering the battle.
4. For a view from behind the ship, choose **Settings → Flight camera → Third person · Chase**. The default view is through the forward window.
5. For a live side wall, follow [display setup](screens.md). A paired display follows the primary player ship. Switching the main TV to a radar or conversation keeps the windows looking outside.

The admin can open **Mission GM controls → Sector map** to select contacts, move the map, zoom, issue orders and add ships. Drag a box in **Group** mode or choose a faction and tap **Select fleet**. You can order all 1,066 CPU ships at once. **Locate** centers the current selection. Use the player ship controls to launch a replacement, assign crews or choose what the TV follows. For an opposing team, add a player ship of another faction and have the second crew select that ship. The GM map reveals hidden contacts, so ordinary station play uses the station’s radar instead.

During flight, press **Escape** on the TV and open **Settings → TV performance**. The last four seconds of rendering, frame intervals, resolution, simulation speed and TV updates appear here. An update may include several physics steps. The FPS readout counts frames submitted by the exterior renderer. Actual panel refresh can vary.

## What the presets create

The Lua file applies its scale to several separate formations. Fractional limits are rounded down separately by Lua’s numeric loops.

| Fleet size | Human Navy | Exuari | Neutral tugs | Total CPU ships |
| --- | ---: | ---: | ---: | ---: |
| Medium | 30 | 34 | 5 | 69 |
| Large | 99 | 111 | 5 | 215 |
| Huge | 498 | 563 | 5 | 1,066 |

Two stations and 30 mines bring Huge to 1,098 objects before player ships and missiles. All CPU ships participate in the simulation. The display draws what is visible from its camera. Distant vessels use simpler geometry. Stations show distant contacts as compact radar marks and request more information when you select one. Scan and range restrictions still apply.

![An independent projector view of the fleet](../site/media/battlefield-projector.jpg)

## Reproduce the tests

Use Node.js 22.13 or newer. From the repository root, install the locked dependencies and run the headless checks.

```sh
npm ci --prefix bridge --ignore-scripts
node bridge/tools/fleet-playthrough.mjs
node bridge/tools/stress-fleet.mjs --mode simulation --seconds 120 --hz 10
node bridge/tools/stress-fleet.mjs --mode relay --seconds 120 --hz 10
node bridge/tools/stress-fleet.mjs --mode installed --seconds 120 --hz 8 --replay
```

- **Playthrough** uses two opposing crews. It checks allied orders through scripted comms, waypoint isolation, weapon hits, ship loss, boarding a replacement and continuing play.
- **Simulation** measures fixed-step combat without a renderer. Compare runs with the same seed, step and engine revision. A live game receives input and updates at varying times.
- **Relay** encodes and decodes six station feeds using the browser host’s traffic budget. It measures application data before encrypted transport. The installed test measures JSON before WebSocket compression.
- **Installed** runs the LAN room and SQLite recorder in memory. Replay checks compare the complete state, NPC runtimes, story and projectiles against live samples while seeking forward and backward. `realTime` measures how many simulation seconds the harness can process per second of elapsed time. This is separate from display fps.

For a browser test, install [Bun](https://bun.sh/) for the local relay. The test starts a temporary site on loopback. It disables audio, microphone access and direct WebRTC to exercise the relay path. It never contacts the public game room service.

```sh
cd bridge/site
npm ci --ignore-scripts
npx playwright install webkit chromium
npm run stress -- --browser webkit --camera bridge --seconds 120
npm run stress -- --browser chromium --camera chase --seconds 150
```

Set `BROWSER_PATH` to use an existing compatible browser executable. The test drives six landscape touchscreen clients, a high-density TV and a 1920×1080 projector. It steers at full impulse, checks contact selection, relaunches if necessary and removes the paired display at the end. The console reports display refresh, actual WebGL draws, camera motion, frame intervals, simulated time and the longest update gap per station. A browser running on a real TV may have a different refresh rate, power budget or WebGL support.
