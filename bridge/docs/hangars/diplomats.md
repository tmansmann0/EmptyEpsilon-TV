# Eight original ships in the yard

Open [the packed Blender master](ships/diplomats.blend) in Blender 4.5. Every ship has a collection at its physical scale and a control named for the work in progress. The inspection camera shows the whole fleet. Isolate a collection to inspect its rig. The master runs at 24 fps. Frames 1–168 show the service cycle, with the mechanisms held at full stroke from 68–100. Frames 168–339 show departure and arrival. The Frontier technician car retracts first, the three sets of landing gear fold from frames 195–248 and the ship holds the flight pose through frame 259. The feet are back down by frame 312. The car opens last. Hide the individual collections and enable **Distance models** to inspect the flight silhouettes.

The measurements below are in metres, with gear down and mechanisms at rest. Triangle counts include the working assembly and landing gear. Crown stays outside and has no gear.

| Hull | Width × height × length | Dock activity | Detailed | Distant |
| --- | --- | --- | ---: | ---: |
| `epsilon` | 193.92 × 64.85 × 270 | A passenger lift descends between the Navy ship’s split bogies. | 10,280 | 1,828 |
| `bastion` | 42.52 × 54.42 × 108 | The mast folds aft over the stepped TSN command towers. The split ram leaves the twin guns clear. | 3,594 | 580 |
| `frontier` | 57.96 × 28.72 × 86 | The USN starboard drive slides out on four rails, exposing its locking lugs. | 2,888 | 580 |
| `sounder` | 52.16 × 43.36 × 92 | A CUF reflector turns between the instrument hulls. One bow carries a lens and the other carries three spectrometers. | 3,396 | 644 |
| `hearthline` | 103.50 × 82.93 × 150 | Four hydraulic posts raise the aft load out of the Independent freighter’s hold. | 5,600 | 1,484 |
| `crown` | 640 × 274.80 × 479.13 | The upper collector opens during a flyby. Inhabited decks trace the inner sweep of all three collectors. | 5,996 | 1,472 |
| `lantern` | 57.13 × 34.62 × 114 | The lead jade vane trims above the dorsal fan. Copper supports cradle the two fork tips. | 5,436 | 1,292 |
| `patrol` | 34.86 × 23.67 × 38 | The illuminated iris telescopes out of its bronze collar between four claws. | 3,370 | 984 |

The eight detailed assemblies total 40,560 triangles. Their distance models total 8,864. Select crew independently of the ship’s posting. A Skandar can travel on Hearthline without changing its Independent paint or service rig.

## Physical layout

All positions below are local metres, in the order X, Y, Z. The apron is Y = 0. Forward is negative Z. Each ship keeps its own posting, paint bands, scale and service pivot. Deck heights describe visible routes and fittings. The inner pressure doors are closed. The models have no playable rooms beyond them.

* **Epsilon** carries passengers between a busy apron and a low embarkation deck. The forward approach passes between split, braced bogies. A rectangular opening in the keel takes the car, its guides and the hinged lip. A pressure door at the rear of the opening meets the car at Y = 5.20. The outer pair of window galleries at Y ≈ 36 m sits above the life-raft racks. Four exhausts discharge aft, clear of the boarding route.
* **Bastion** is a heavily armoured command ship. Four broad shoes sit below longitudinal load beams. Fourteen treads on the centreline lead from Z = −24.716 to a protected landing at Y = 2.66 near Z = −20. The armoured trunk rises into the keel. Recessed windows mark command levels around Y = 29, 33, 37 and 41 m. The aft watch can stand at Y = 43.827, |X| = 2.4–4.0 and Z = 31.5–40, clear of the mast axis.
* **Frontier** carries a crew under the swept central canopy, with the highest glazing around Y = 20 m. Its three ski feet leave room for a narrow technician basket at X = 0, Z = −7. The lip begins at Z = −8.99, Y = 0.013. The car floor is at Y = 0.108 with a clear width of 2 m. The violet starboard drive cassette slides out separately on guide rails. Its outer service lug starts at (25.83128, 11.656445, 40). The annular outlet passes around the extractor plug.
* **Sounder** surveys from two instrument hulls. Walk up the fixed starboard gangway along X = 17.82 from (Y, Z) = (0.021, −11.128) to (1.178, −3.801). A sealed trunk connects the landing to the pontoon. The control deck bridges the pontoons around Y = 17–20 m. The reflector turns on a lower bearing, with the feed supported in front of its concave surface. Keep |X| ≤ 6, Z = −26 to −17 clear for the probe.
* **Hearthline** carries modules between a stern freight lock and an upper hoist. The lower loading sill is near Y = 26.6 between the engines. Its paired bumpers leave room for a 19.34 m case. The upper deck has its own crew doors, railings and hoist sockets. See the transfer measurements below. Tank cradles sit above four long, twin-cylinder freight skids.
* **Crown** remains in orbit. A recessed tender collar on the central stem sits between the hot ends of the drives, centred near (23.1, 81.4, 223.8). Glazed promenades follow the inner curves of the three collectors. Amber window rows below the bronze brows indicate occupied deck bands. The upper collector carries its own gallery through the opening arc.
* **Lantern** keeps its paired fork runners clear of the tall stern struts. Its sealed keel port at (0, 7.006, 4) accepts a station tender. The bridge sits under the curved glazing between Z = −25 and +8, reaching Y ≈ 25.6. The green strips on the outer forks follow segmented field channels. The dorsal vane trims above the occupied shell.
* **Patrol** is an autonomous calibration craft. The short landing cuffs fit the two low claws. A broad pressure foot supports the high stern. A fixed hood shields twelve fluted iris leaves. The optical face starts at (0, 12.41159, −12.20548) and advances 1.3 m. A clear circle 1 m across runs from the pupil to Z = −22 at every position. The amber pin lights are instrument indicators.

The material follows the hull stations and the measured perimeter of each section. Mirror-symmetric sections share paint across the centreline. The gallery floor uses approximately 94 texels per metre on separate 2.4–2.55 m plates. The four atlas channels carry colour, normal relief, packed surface response and emission. Drain ribs, service hatches and controls share that finish with the main plating.

## Mounting and motion

The [runtime GLB](../../client/assets/hangar/diplomats.glb) contains 31 meshes, one opaque material and four packed 2,560 × 2,560 maps. All mesh transforms are identity. Coordinates are Y up, bow towards negative Z, centred on X and Z, with the lowest point at Y = 0. Parent each mesh to a common ship root and move that root in the scene. Keep the supplied scale.

* Combine `<id>-hull` and `<id>-work` for the detailed version. These meshes include no loose apron equipment. Add `<id>-gear` on the seven ground-capable ships. Three ships carry their own hinged doors on this mesh, so keep it attached in flight there.
* `<id>-far` replaces the hull and moving part in the rest pose. It has no landing supports. Keep the separate gear if the ship is parked.
* Read `job`, `axis`, `radians`, `pivot`, `travel` and `contact` from the working mesh’s `userData`. The contact starts on the actual moving surface in ship coordinates. Recompute the following pose from the current service fraction on every seek.

```js
function sampleWork(work, u, contactWorld) {
  const { axis, radians, pivot, travel, contact } = work.userData
  const p = new THREE.Vector3().fromArray(pivot)
  work.quaternion.setFromAxisAngle(new THREE.Vector3().fromArray(axis), radians * u)
  work.position.copy(p).sub(p.applyQuaternion(work.quaternion))
  work.position.addScaledVector(new THREE.Vector3().fromArray(travel), u)
  return work.localToWorld(contactWorld.fromArray(contact))
}
```

`u` runs from 0 at rest to 1 in service. Frontier needs 6.2 m of extra stern clearance. Hearthline’s load rises 10.6 m. Keep Crown clear of the bay during its collector sweep.

### Epsilon boarding path

Approach from the bow and walk along positive Z with the lift fully lowered. The threshold is 5.18 m wide. Its floor rises from Y = 0.017 at Z = 6.920 to Y = 0.370 at Z = 8.646. Keep feet inside X = ±2.4 m. The platform is 6.25 m wide and 6.37 m deep, centred at Z = 11.831. Stop short of Z = 15.016. Once aboard, follow the platform to Y = 5.20 as the lift returns to rest. The shaft clears a 4.8 m wide passenger path with at least 2.82 m of headroom at the top.

### Retracting gear

Only Frontier, Lantern and Patrol have articulated undercarriages. Epsilon, Bastion, Sounder and Hearthline use fixed supports. Crown has no landing gear. The rigid assemblies share the main material. Each of the three articulated models still exports just one gear mesh.

| Rig | Links | Contact centres in X, Z | Stowed gear minimum Y | Bare keel minimum Y |
| --- | ---: | --- | ---: | ---: |
| Frontier | 18 | (0, −19), (±14.21, 13) | 4.080 | 2.600 |
| Lantern | 16 | (±17.54, −19), (±6.13, 21) | 1.982 | 1.6605 |
| Patrol | 12 | (±15, −6), (0, 9) | 1.184 | 1.150 |

The stowed doors sit above the lowest point of each keel. The origin remains on the deployed contact plane in every pose. Lower the feet while the root is still above the apron. The pads reach local Y = 0 when the landing fraction drops to 0.214. Finish locking before the root settles at world deck level.

The attribute `_HINGE` becomes `geometry.attributes._hinge` in Three.js. Every vertex has one positive integer ID and every triangle belongs to one rigid link. Match each ID to `gear.userData.parts[].id`. At full extension the transform is identity. Each link's pivot, axis and travel are already in ship space. In the code below both clocks run from 0 deployed to 1 folded.

```js
function sampleLink(link, gearFold, liftFold, matrix) {
  const u = link.name.startsWith('lift') ? liftFold : gearFold
  const t = THREE.MathUtils.clamp((u - link.start) / (link.end - link.start), 0, 1)
  const p = new THREE.Vector3().fromArray(link.pivot)
  const q = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3().fromArray(link.axis), link.radians * t)
  const offset = p.clone().sub(p.applyQuaternion(q))
  offset.addScaledVector(new THREE.Vector3().fromArray(link.travel), t)
  return matrix.makeRotationFromQuaternion(q).setPosition(offset)
}
```

For takeoff, retract the Frontier basket 4.641 m and close its independent doors first. On the main gear clock the downlocks swing off the cross pins over 0–0.20. The sliding shoes and nested pressure barrels move during 0.214–0.726. Paired doors rotate 90° during 0.745–1. Reverse the clocks for landing, then open the basket. One chamber, piston, landing shoe and door set travel with each ship. All contacts clear the closed doors. In Blender the animated pieces use linked mesh data and vertex group masks. **Landing gear masters** holds the unposed geometry used for export.

### Hearthline transfer

The two walks flank the load at Y = 57.005575. Each aft-facing pressure door is centred at X = ±12.68, Z = 49.769. The keypad is on the outboard jamb. Walk aft in the clear lane |X| = 10.18–14.84 and Z = 49.94–60.62. A rail at |X| = 10.04 reaches Y = 58.052575. Keep the worker's body on the outboard side of this rail.

The moving case spans |X| ≤ 9.67. Follow the four `work.userData.hooks` in local metres with the same matrix used for the case. The boss centres start at X = ±8.125825, Y = 65.363114 and Z = 51.882097 or 58.552284. At full rise the hoist can rock ±0.022 rad about its local X pivot. The four shafts remain within the collars at X = ±7.859 and Z = 50.8 or 59.52. Return the load to level before lowering it.

## Build and inspect

Run the following commands from `bridge` with the project’s Node dependencies, Python with NumPy and Pillow, and Blender 4.5. The work directory receives the model buffers, texture maps, rig measurements, packed master, GLB and optional renders.

```sh
node tools/hangars/diplomats.mjs /tmp/diplomats
python3 tools/hangars/diplomats_paint.py /tmp/diplomats
blender -b -P tools/hangars/diplomats.py -- /tmp/diplomats --proof --inspect
```

[The capture script](../../tools/hangars/diplomats.mjs) invokes the game’s `createModel` builders. It records original indices, positions, normals, UVs, colours and the cross sections used to lay out the paint bands. Its instrumentation stays in that Node process. [Mesh reduction](../../tools/hangars/diplomats_mesh.py) retains the bend stations that shape each silhouette, reuses the source normals and separates the mechanical parts. [Individual refits](../../tools/hangars/diplomats_refit.py) add the yard fittings, lift opening and other hull-specific features.

[The atlas painter](../../tools/hangars/diplomats_paint.py) and [detail brushes](../../tools/hangars/diplomats_trim.py) bake the original bands, glazing, wear, etched panels, relief, metallic response, roughness and lit surfaces. [The Blender build](../../tools/hangars/diplomats.py) packs the maps, keys the rig and exports the meshes. [Proof cameras](../../tools/hangars/diplomats_proof.py) render matched original and refitted pairs in three views with `--proof`. Each pair fills the same frame for shape comparison. The [working hardware](../../tools/hangars/diplomats_systems.py) and [landing mechanisms](../../tools/hangars/diplomats_gear.py) use the same metres and axes as the game. Use `--inspect` for deck, hoist, shaft and flyby close-ups.

Add `--publish` to the Blender build to replace both project files from their procedural sources. This overwrites manual edits in the Blender master. To preserve saved edits and regenerate just the GLB from the packed project master, run the following commands instead. Edit vertices in mesh space, since export removes the inspection layout and object transforms.

```sh
blender -b -P tools/hangars/diplomats.py -- --export --publish
node --test test/diplomats.test.js test/envoys.test.js
```

The asset tests compare silhouettes from seven directions, check moving contacts and trace each boarding route through the actual Three.js triangles. They check landing clearances, beam and probe paths, the tilt and hoist limits, triangle budgets, texture packing and independent instances sharing the same buffers.
