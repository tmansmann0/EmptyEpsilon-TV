# EmptyEpsilon TV on GitHub Pages

## Host a game on your TV

1. Open [Host on TV](https://tmansmann0.github.io/EmptyEpsilon-TV/tv/) in a current browser with WebGL 2. Select **Enable sound** on the TV if you want to hear the ship and on-screen calls. Keep the tab open and visible.
2. Each player scans the TV’s QR code, or opens [Join crew](https://tmansmann0.github.io/EmptyEpsilon-TV/join/) and enters the eight-character code. Choose a name and station. Phones work best in landscape. Tap your station name to change roles.
3. The first phone gets **Admin**. Open **Play** to choose a mission. **Cadet Patrol** is selected by default. Start the mission from the admin phone or the TV. During play, press **Escape** on the TV or open **Admin** on the phone for the QR code, room code, and crew roster. Either admin can remove a crew member.

Use **Connect to lobby** on the TV home screen to enter another host’s room code. Choose **Join as crew** for a station or **Connect display** to request pairing for this screen.

For Lua missions with fleet support, open **Multiplayer** in Mission Settings to see the multiplayer code and inspect each ship in 3D. Another desktop can use that code to join with its own main screen and add a ship when the mission permits it. A ship’s crew room code or invite takes crew directly to that ship after they choose a station. To switch teams, select the other ship in the phone lobby or open the station menu during play.

The TV runs the simulation for up to 12 players across six stations. Several people can share one station. Use the same Wi-Fi when possible. Everyone needs internet access to load the game and join the room.

In the lobby, select **Lua missions** on the admin phone or open [EmptyEpsilon missions](https://tmansmann0.github.io/EmptyEpsilon-TV/tv/?library=1) on the TV. Choose a title, [import a Lua mission](../docs/lua-reference.md) with its helpers, or try [Huge Battlefield](../docs/battlefield.md). Phone uploads go to the TV over the room connection. The host browser runs scripts in a worker and stores imported files locally when browser storage is available.

Select **Enable sound** on the TV. In **Settings → Sound mix** on the admin phone or TV you can adjust music, ship effects and Lua transmissions independently. Starting a mission from your phone may still require a click on the TV to enable sound.

On the admin phone or TV, turn on **Settings → Performance HUD** to track the main TV’s FPS and frame times during a mission. **Advanced graphics** includes output and flight limits, WebGL render scale and anti-aliasing, FSR 2 presets and sharpening, and the HUD’s layout and position. See [TV graphics and performance](../docs/host.md#tv-graphics-and-performance) for setup and WebGL fallback behavior.

The forward window stays live behind camera views, tactical charts and calls. Use **Captain → Window**, **Admin → Main screen → Front window** or **Home** on the TV to return to the view ahead. Losing sensor power drops the projection until power returns. For each paired display, **Effects → Sound on main TV** controls test and damage sounds through the TV’s stereo mix.

Open the [NPC editor](https://tmansmann0.github.io/EmptyEpsilon-TV/npc/) from the home page to create a 3D officer. Choose **Cycle expressions**, adjust **Intensity** and try **Voice** to audition the performance. Use **Export JSON** to save your officer or **Use in preview** to see their posting in the [faction archive](https://tmansmann0.github.io/EmptyEpsilon-TV/peoples/). During a mission choose **Admin → NPC editor → Load JSON** to bring them aboard. Web rooms keep the current mission roster. The installed host supports a continuing campaign.

To review your ship’s log, tap the log icon beside **Orders** on any phone, or choose **Ship’s log** while paused or after the mission. Search by message, speaker or channel. Filter by **Ship events** or **Comms**, scroll down for **Earlier entries**, and tap **Latest** or the new entry count to catch up.

To add a projector, tap **Screens & projectors** on the admin phone and send the display link to the receiving device, or open [Pair a display](https://tmansmann0.github.io/EmptyEpsilon-TV/screen/) on the secondary device and enter the eight-character room code. In **Screens & projectors**, match the four letters and select a layout. See [display setup](../docs/screens.md).

If a phone sleeps or loses its connection, return within 15 minutes to reclaim the same seat, call sign, ship and station automatically. Reloading or reopening the room QR code in the same browser also works when the saved seat is unambiguous and offline. If the admin stays disconnected for 30 seconds, control passes to the next connected player without releasing the admin's seat. An explicit departure releases the seat immediately. If the last phone disconnects or the TV tab is hidden, the mission pauses. Reconnect, then resume the game.

With browser storage enabled, reloading the same TV tab restores the room paused. This checkpoint is temporary. For campaign saves, recorded sessions, microphones, AI hails, the AI game master, WLED or offline LAN games, install the [Windows or Mac host](../docs/desktop.md) or [Linux host](../docs/linux.md). Use the installed host’s own QR code for those sessions. The public site also includes a [projector test](https://tmansmann0.github.io/EmptyEpsilon-TV/projector/) and a [cast studio](https://tmansmann0.github.io/EmptyEpsilon-TV/cast/).

## How connections work

GitHub Pages serves the game files. The TV generates the QR code locally. Its invitation code is in the URL fragment. Anyone with the link or code can join while the room is available, so share it only with the crew.

The TV and phones use a [small room service](relay/server.ts) on Railway to find one another. They verify the invitation and encrypt communications between browsers. WebRTC attempts a direct data channel using STUN for address discovery. When a direct route is unavailable, encrypted packets travel over the WebSocket relay. Game content and prerecorded voice assets load from the site.

Player-ship hails open **Ship chat** in Comms. **Voice call** asks the other Comms station to answer before connecting audio directly between the two microphones. If a network blocks direct audio, text chat stays available over the room relay. Ship chats and calls stay off the main screens.

The room service keeps routing information in memory. It has no game database or replay archive. Network providers can see connection metadata such as IP addresses. Running the relay incurs hosting and bandwidth usage, especially with relayed players. An existing direct connection can keep playing through a directory interruption. New players need the directory to be reachable.

## Build and check

Use Node.js 22.13 or newer, npm, Bun for the room service, and Python 3 for the development web server. From the repository root, install dependencies and run the tests.

```sh
npm ci --prefix bridge
npm ci --prefix bridge/site --ignore-scripts
npm test --prefix bridge/site
node --test bridge/site/relay/server.test.mjs
```

### Test Huge Battlefield from a file

Run the same 1,066-ship battle through the TV’s file picker and the first phone’s admin controls. This starts its own loopback relay and mutes all eight clients. From the repository root, run

```sh
cd bridge/site
npx playwright install webkit chromium
npm run stress -- --import --browser webkit --camera bridge --seconds 120
npm run stress -- --import --browser chromium --camera chase --seconds 150
```

The test opens a fresh TV, loads the unmodified `scripts/scenario_99_battlefield.lua`, selects Huge, and checks the settings again on the phone before launch. It verifies the initial ship and object counts, motion, missiles, radar selection, six station connections and a paired 1080p display. The JSON output includes draw rate, frame gaps and the number of intervals above 200 ms. With `--camera chase`, the test checks the physical bow and the offscreen chase camera separately. Compare `projectedDraw` and `projectedMotion` with `draw` and `motion`. Leave out `--import` to exercise the [built-in mission link](../docs/battlefield.md) instead.

Use `npm run stress -- --sustained --seconds 300` for [Continuous Battlefield](https://tmansmann0.github.io/EmptyEpsilon-TV/tv/?mission=continuous&seed=19023). This standalone Lua example replaces casualties to keep 1,000 CPU ships in play. Add `--import` to select its file on the TV manually through the test browser.

### Preview the site manually

Run a local copy of the room service in one terminal.

```sh
EPSILON_BIND=127.0.0.1 EPSILON_ORIGIN=http://127.0.0.1:4173 PORT=39087 bun bridge/site/relay/server.ts
```

In another terminal, build into an empty directory and serve the project path.

```sh
preview=$(mktemp -d)
EPSILON_RELAY=ws://127.0.0.1:39087/v1 node bridge/site/build.mjs "$preview/EmptyEpsilon-TV"
python3 -m http.server 4173 --bind 127.0.0.1 --directory "$preview"
```

Open the [local preview](http://127.0.0.1:4173/EmptyEpsilon-TV/) and join from another browser profile on the same computer. For testing on real phones, use HTTPS and a matching secure WebSocket endpoint. The development loopback address only works on the computer running the servers.

The static build contains selected game modules and resources. It omits local recordings, credentials and the installed host’s server code. Only the TV downloads the simulation and the main viewscreen renderer.

## Run your own relay

Deploy [server.ts](relay/server.ts) as a single Bun process with WebSocket support. It listens on `PORT`, exposes `GET /health` and accepts upgrades at `/v1`. Set `EPSILON_ORIGIN` to the exact origin of the site, without a path or trailing slash. Use one replica because room registrations are in memory. The default origin is `https://tmansmann0.github.io`. A fork needs its own service and origin.

Before building a fork, export `EPSILON_RELAY=wss://your-service.example/v1`. This sets the WebSocket endpoint and the content security policy. The default build uses the project’s production Railway service. Deploy relay source changes separately from the static site and check that the health endpoint and phone joins work. Room, connection and traffic limits in the service bound load. Monitor usage and billing with your hosting provider.

## Publish an update

GitHub Pages serves the root of the `gh-pages` branch. The editable sources are on `master`. After testing the source and pushing it to your fork, publish a fresh build from a separate temporary checkout. Verify `origin` points at your fork first.

```sh
git remote get-url origin
publish=$(mktemp -d)
node bridge/site/build.mjs "$publish/site"
git clone --branch gh-pages --single-branch "$(git remote get-url origin)" "$publish/pages"
git -C "$publish/pages" --work-tree="$publish/site" add -A
git -C "$publish/pages" diff --cached --stat
git -C "$publish/pages" --work-tree="$publish/site" commit -m "Publish EmptyEpsilon TV from $(git rev-parse --short HEAD)"
git -C "$publish/pages" push origin HEAD:gh-pages
```

Review the staged file list before committing. Keep the generated `.nojekyll` file. Check the [public page](https://tmansmann0.github.io/EmptyEpsilon-TV/) after deployment, including an on-screen hail and the projector test.
