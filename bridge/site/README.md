# EmptyEpsilon TV on GitHub Pages

The [public site](https://tmansmann0.github.io/EmptyEpsilon-TV/) runs the two scripted missions, the 3D projector test and the cast studio. It loads assets from the same site. No account or API key is needed.

The [installed host](../docs/linux.md) handles LAN crew sessions, QR invitations, persistent archives, microphone capture, optional AI, WLED and paired displays. The public site does not connect to that host or record players. To join a local crew, use the QR code on the TV.

## Play solo

- Open [Bridge Certification](https://tmansmann0.github.io/EmptyEpsilon-TV/play/) to learn all six roles. [The Borrowed Dawn](https://tmansmann0.github.io/EmptyEpsilon-TV/play/?mission=dawn) starts at Comms with an incoming hail.
- On a phone, tap the station name to change roles. Tap **View** to see the shared screen. Tap the screen to return. Turn your phone sideways for a larger view.
- On a wide display, the viewscreen and station appear side by side. Use **1–6** to switch stations, **V** to expand the viewscreen, **Esc** to return and **P** to pause or resume. The settings button opens sound, display and mission controls.
- Switching tabs pauses the simulation. Reloading the same tab restores a paused checkpoint when browser session storage is available. Ending or leaving a mission clears the checkpoint. This is temporary progress, separate from the host’s replay archive.

## Build and check

Run these commands from the repository root with Node.js 22.13 or newer. Choose an empty output directory for each build.

```sh
npm ci --prefix bridge
npm ci --prefix bridge/site --ignore-scripts
node --test bridge/site/*.test.js
preview=$(mktemp -d)
node bridge/site/build.mjs "$preview/EmptyEpsilon-TV"
python3 -m http.server 4173 --bind 127.0.0.1 --directory "$preview"
```

Open [the local preview](http://127.0.0.1:4173/EmptyEpsilon-TV/). Serving under a project path checks that links, audio, scripts, shaders and fonts resolve on GitHub Pages. A browser with WebGL 2 is needed for the 3D effects.

The build copies selected browser modules and game resources, the simulation engine, scripted scenarios and licensed vendor files. The station and the viewscreen share one in-tab simulation and audio graph. The website uses esbuild to combine scripts and substitute the local connection and solo menus for the LAN connection. The renderer and character models load on demand. The Linux distribution stays independent of the static build.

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
