# Open Berth model library

Open a `.blend` file in Blender 4.5 to inspect the craft at full scale. The 15 files here are the editable masters. The game loads the smaller [runtime models and sheets](../../../client/assets/hangar/) on demand. The [authoring tools](../../../tools/hangars/) build the masters and export the moving parts and distance models.

## Pick a model

| Blender master | In the hangar |
| --- | --- |
| `shop-craft` | Small courier and interceptor, opening workshop panel and removable engine |
| `cargo-launch` | Cargo compartment, shutter and working loading ramp |
| `salvager` | Gannet recovery vessel |
| `liner` | Meridian passenger liner |
| `overhaul` | Large tender and repair station |
| `racers` | Single and twin sprint craft, each with an independent canopy, fans and landing shoes in service |
| `taxi`, `ferry` | Taxi and passenger ferry with boarding gear |
| `transfer-port`, `transfer-bridge` | Loading table, conveyor, passenger and fuel connections |
| `freight-tug` | Battery shunter with an articulated handling arm |
| `forecourt` | Tanker and service fittings |
| `road-fleet` | Buses, shuttles, tractors, trailers and the single-case courier |
| `tram` | Elevated railway cars |
| `landing-shoe` | Support foot, telescoping piston and hull seat |

Use the outer shape, glass and moving assemblies to establish the silhouette. Inset panels, vents, seals, fasteners and edge wear belong on the texture sheet. Painted lighting and roughness distinguish ceramic, steel and glass. Normal and height maps carry small relief without adding vertices to the hull. Keep livery changes in the paint masks and preserve the exported part names, origins, animation joints and attachment sockets.

## Build and export

Run these examples from `bridge` in a project checkout. Texture tools use Python, Pillow and NumPy. The Blender scripts use either the Blender CLI or a Python environment containing the Blender 4.5 `bpy` module, as indicated by the script header. Regenerating a master can overwrite manual changes. Save separate copies of hand-edited masters first.

### Battery shunter

```sh
python3 tools/hangars/freight_tug_paint.py /tmp/shunter
python3 tools/hangars/freight_tug.py /tmp/shunter
```

After editing the existing master, use `python3 tools/hangars/freight_tug.py --export`. The landing shoe, taxi and ferry use the same paint and export workflow with their respective filenames.

### Road courier

Open `road-fleet.blend` and select **Studio • courier** in the service lineup. That instance shares its mesh with the export part. Edit the shell, recessed lens, wheel guards and split towing fork in Edit Mode to preserve the origin. The trailer and cargo share the draw call. The four rolling axles are separate instances. Keep the distant `courier-low` silhouette in sync, including its stationary tyres and radio fin.

In game space the courier travels along +X with +Y up. The drive axles sit at X 1.218 and 0.492 m with radius 0.173 m and half-track 0.519 m. The trailer axles sit at X −0.398 and −1.201 m with radius 0.151 m and half-track 0.588 m. The kingpin axis runs through X 0.084 m and Z 0.

Run `python3 tools/hangars/road_fleet.py --export` with Blender's Python module after editing the packed file. To rebuild the master from its source instead, run the two build commands below before the tests.

```sh
python3 tools/hangars/road_fleet_paint.py /tmp/road-paint
python3 tools/hangars/road_fleet.py /tmp/road-paint
node --test test/road-fleet.test.js
```

### Workshop

```sh
python3 tools/hangars/overhaul_sheets.py shop-craft /tmp/workshop
python3 tools/hangars/shop-craft.py /tmp/workshop
```

Use `overhaul` or `racers` in both commands for the other service stands. The forecourt uses `forecourt_sheets.py`. Both the detailed meshes and their distant silhouettes share a deck origin.

The working pads fly the same meshes as the workshop sources. After changing `racers.glb` or `cargo-launch.glb`, rebuild the three closed flight models and their paint layers from the bridge directory. This uses Node and Python 3 with Pillow. The Kite uses its own `taxi-far.glb`.

```sh
node tools/hangars/transfer-lod.mjs
node --test test/transfer-pier.test.js test/turnovers.test.js
```

### Transport family

```sh
python3 tools/hangars/salvager_texture.py /tmp/trim
for name in salvager liner cargo-launch transfer-port
do
  blender -b -P "tools/hangars/$name.py" -- /tmp/trim --publish
done
for name in salvager-far liner-far cargo-launch-far transfer-port-lod
do
  blender -b -P "tools/hangars/$name.py" -- --publish
done
```

The tram and transfer bridge have separate paint scripts. See `tram.py` and `transfer_bridge.py` for the matching commands.

### Share sheets and bake shadows

```sh
node tools/hangars/share-maps.mjs
node tools/hangar-shadows.mjs
```

The first command checks for identical JPEGs before moving them out of six GLBs. Keep the four `dockyard-*.jpg` files beside the transport family, and `shop-craft-far.jpg` beside both distant workshop models. Each sheet is decoded once while its models are in use. The editable masters keep their images packed.

The second command samples each hull against a broad overhead light and writes the coverage map `grounding.png` and its pivot data `client/space/hangar/shadow-data.js`. Rebuild both after changing a hull silhouette or moving its origin. The bake needs the project’s classic model data and test fixtures. If the original hull geometry changes, run `node tools/hangar-dimensions.mjs` first to refresh clearance and landing points.

## What the renderer does

Each camera measures projected size using its own lens and the real deck scale. Nearby craft use the articulated meshes. Distant craft use shared batches with simpler shapes and baked surface detail. For example, the distant cargo launch uses 1,032 triangles, the taxi 968 and the tanker 284. The camera can change detail without restarting the current job. A projector can see a close-up while the main window still uses a distant model.

Moving hulls carry their footprints through turns and lift travel. Shadows darken as the hull descends and fade again on launch. Jacks, tyres and ramps add narrow contact patches. A single patch under each boot shifts from heel to toe as the foot rolls, then spreads and fades as the foot lifts. The nearest crew cast soft shadows from their current pose, including changes of direction near a fire or the food counter. These are local floor effects. They do not calculate self-shadowing from every light.

## Check a change

Run `node --test test/hangar-render.test.js test/flight-line.test.js test/port-stories.test.js` and the model's own tests. Run `npm test` in `site` after changing any file type or asset path. Use [Open Berth](../../hangars.md) with the Fighter in bay 4 and the Hornet in bay 7. Check touchdown, both side windows, Deck, Concourse, Workshop and launch. Watch for moving feet, rails meeting the hull, gaps around the lifts and a clean transition between the detailed and distant meshes.

The WebGL renderer stages large sRGB paint sheets on first use. Three r187 uses a fast full-image upload for the staging frame, then the regular material keeps the same GPU allocation. Texture dimensions, colour space and mipmaps stay the same. WebGPU uses its native upload. After a Three upgrade, the regular loader takes over until the sharing and colour checks pass on that revision. See [the renderer tests](../../../test/paint-upload.test.js). To compare the actual GPU pixels, run the following from `bridge` with the site development dependencies and Playwright browsers installed. Set `BROWSER_PATH` to use another local executable.

```sh
node site/check-paint.mjs --browser=chromium
node site/check-paint.mjs --browser=webkit
```

[The browser check](../../../site/check-paint.mjs) compares every mip level of the 2K paint sheet in two separate contexts, checks that they share the same image source without redundant GPU copies and verifies texture disposal. It serves the local files directly through Playwright.

### Inspect the flight hall from a moving ship

Run [the wall check](../../../site/check-vault.mjs) from `bridge` after editing the gallery, doors, pipes or grilles.

```sh
node site/check-vault.mjs --browser=chromium
node site/check-vault.mjs --browser=webkit
```

The test moves a camera past both walls for 384 frames. It renders each position twice, first with a close inspection or deck lens and again with a farther near plane for finer depth precision. Traffic stays out of the shot. A bright window that briefly turns dark, or a pillar end showing through a pipe, creates a difference between those images. The report counts affected pixels in the worst frame and across the pass, allowing small differences at antialiased edges.

Keep adjoining surfaces flush. Stop pipe sections at their collars and omit internal faces where the pillars meet door jambs. [The geometry tests](../../../test/hangar-render.test.js) check those clearances and the wall triangle budget without a GPU.
