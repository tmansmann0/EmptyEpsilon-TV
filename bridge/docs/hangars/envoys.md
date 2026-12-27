# Faction ships in dry dock

[envoys.blend](ships/envoys.blend) contains the editable ships and service poses. Each design preserves the working proportions of its own [fleet builder](../../client/space/models/factions.js). All six have independent landing gear and a second, single-mesh profile for distant berths. The four packed texture maps share an atlas, with different glazing, machinery, livery and markings for each family.

| Design | Family | Largest original dimension | Ground activity |
| --- | --- | ---: | --- |
| votive | Kraylor | 98 m | A bronze hinge opens the first red scale above a row of purge vents. |
| meridian | Arlenian | 93 m | An illuminated alignment ring turns inside the inclined gold hoop. |
| needle | Exuari | 27 m | Two outboard engine sleeves extend along their diffuser bearings. |
| carapace | Ktlitan | 42 m | The scout lifts the rear pair of hooked, serrated limbs. |
| queen | Ktlitan | 200 m | Two shell panels open onto an incubation tray behind the inhabited nursery towers. |
| relay | Ghosts | 72 m | Two processor cassettes move out from their diagnostics banks. |

## Where the hardware goes

All dimensions below are in metres in the landed ship frame. The ships use four packed maps. The 2560 × 3840 colour atlas carries faction-specific marks, pressure seams, vent shutters and edge wear. Relief comes from the 2048 × 3072 normal map. The 1024 × 1536 surface map differentiates polished trim, lacquer and recessed metal. The 1280 × 1920 emission map holds navigation lamps and lit apertures.

- **Votive** carries its weight on six broad, swept runners with central shock absorbers. At the starboard cheek a 29-rung ladder at X 20.1, Z 5.3 leads to the bronze running board at Y 9.716. The shoulder passage connects the landing to the command citadel. Two cooled intakes sit ahead of the first pressure valve. Its moving receiver positions are in `work.userData.ports`.
- **Meridian** seats four inclined supports under the petals and aft cradle. The luminous inner hoop rotates inside three stationary magnetic shoes. Back stays pass behind the swept volume. A high iris at (5.197, 27.165, −9.726) mates with a gangway from the starboard side of the observatory.
- **Needle** is a one-pilot craft, 25.55 wide, 27 long and 10.37 high. The pilot boards from +X at Z −1.727. The 1.874 × 2.138 step has a 0.214 sill and two telescopic guides to a recessed compartment. The shutters separate as the pilot rises. At full extension the platform stands at Y 4.563 beneath the compartment ceiling at Y 6.429. Its nose leg swings forward. The rear shocks nest along the swept starboard and port spars. The two engine sleeves translate 1.448 aft for servicing.
- **Carapace** carries four articulated walking legs under its arm roots. Its climbing spurs fold into the split ventral hatch at Z 0.923 before the legs tuck up beside the thorax. The rear pair of blades swivel about separate outboard knuckles so their backs can be inspected.
- **Queen** has six load-bearing limbs with triangular webs supporting the heavy abdomen. Two decks of windows overlook the brooding tray. The two outer covers part above the eight sockets between the towers. Tenders approach the upper cells from aft. Their centres are in `hull.userData.nursery`.
- **Relay** is a sealed machine. The four wide grounding shoes connect to the low cassette bank. On a live test the two exchange units advance on silver rails until the data sockets on their outboard faces clear the static racks.

## Mounting

[envoys.glb](../../client/assets/hangar/envoys.glb) has 28 independent meshes. Each starts at the identity transform in landed coordinates. Units are metres, Y is up, the floor is at Y zero and the bow points along negative Z. Use the lowercase design ID as a prefix.

- `-hull` contains fixed flight hardware.
- `-work` and optional `-work2` carry the moving mechanism. Their positions are already baked into the shared frame.
- `-gear` holds landing supports and any separate boarding equipment. Needle and Carapace can retract their gear in a single draw.
- `-far` replaces the entire landed assembly at rest, including its gear.

The glTF extras on each moving member are available in Three as `member.userData`. The `job` values are `purge`, `align`, `nozzle`, `molt`, `brood` and `boot`. `contact` is a local point on that part. To sample a service pose at progress `u` between zero and one, apply the following operation to each moving member. Read the parameters once during construction.

```js
const {axis,pivot,travel,radians,contact}=member.userData
const a=new THREE.Vector3(...axis), p=new THREE.Vector3(...pivot)
const delta=new THREE.Vector3(...travel), rotated=new THREE.Vector3()
const point=new THREE.Vector3(...contact)
function pose(u,out){
  member.quaternion.setFromAxisAngle(a,radians*u)
  member.position.copy(p).sub(rotated.copy(p).applyQuaternion(member.quaternion)).addScaledVector(delta,u)
  return member.localToWorld(out.copy(point))
}
```

Needle and Carapace use the same pivot rule for every rigid component of their landing gear. `gear.geometry.attributes._hinge` is a scalar integer label stored as a float. Zero marks a fixed socket or bracket. The other values refer to `gear.userData.parts[].id`. Apply each part's axis, pivot, radians and travel with zero deployed and one retracted. Cycle the `lift-*` and `mandible-*` parts while grounded, before retracting legs during departure. For each leaf of the Needle shutter, remap its progress to the interval `[part.start, part.end]` and clamp the result to [0, 1]. Reverse the sequence on arrival. The distant mesh is always parked.

## Service stories

[envoy-life.js](../../client/space/hangar/envoy-life.js) samples the same station clock as the ship mechanisms. The work includes five variants of each shift. Two scheduled crew slots belong to each watch. On a roster with Exuari, Needle has a third slot for a pilot. The episode begins with an inspection and ends with the tools clear of the vessel. For the mobile ships, an outbound or inbound flight suspends service at the beginning of the shift.

| Vessel | What to watch | Best phase of the shift |
| --- | --- | --- |
| Votive | A pair of pressure monitors arcs coolant into the raised heat exchanger. A clogged port can require a second cooling cycle. | 22–30% |
| Meridian | A survey team uses a tripod to compare a bronze sky sighting with a projected blue chart. The rotating hoop brings the two into register. | 40–55% |
| Needle | Two bore probes rise to examine the engine sleeves. A stuck sleeve interrupts the second pass before the test burn. The pilot boards before departure and returns to the crew after landing. | 19–28% or 43–55% |
| Carapace | Hitchhikers leave a raised claw. The pair at the acoustic collector try to attract the last straggler. | 52–70% |
| Queen | Two keepers ride a tender to the nursery. Heat lamps focus on a slow larva until it lights up. | 36–54% |
| Relay | A projected Ghost answers the technicians, loses lock or makes contact, then answers their second call. | 20–39% or 69–79% |

## Authoring

The Blender master shows the parked fleet at frame 1, the full service pose at frames 73–119 and the secured fleet at frame 191. Frames 191–307 preview the retractable gear, fully stowed at frames 239–259. The distant models are in the hidden **Distant silhouettes** collection. The game poses the same moving members directly.

Run from the bridge directory. The first command captures the actual indexed vertex buffers and linear colors returned by `createModel`. The second paints relief, weathering, roughness, material and light maps using NumPy and Pillow. The third runs in Python with Blender 4.5's bpy installed. The two Python environments can be separate.

```sh
node tools/hangars/envoys-source.mjs /tmp/ee-envoys-native
python3 -B tools/hangars/envoys_texture.py /tmp/ee-envoys-native
python3 -B tools/hangars/envoys.py /tmp/ee-envoys-native
node --test test/envoys.test.js test/envoy-life.test.js
```

Both generated files are in the working directory. Check the editable scene and the exported models together before replacing the local master and runtime asset. The tests read the runtime asset in the project.
