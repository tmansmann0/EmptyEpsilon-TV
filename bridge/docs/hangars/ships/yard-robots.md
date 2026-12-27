# Yard robots

Open [yard-robots.blend](yard-robots.blend) with Blender 4.5. Scrub frames 1–121 in **00 • Working studies** to watch the sensors turn, the shunter wind in, the fork open and the food bin unlock. The display objects share their geometry with **01 • Game parts**. Make geometry changes in Edit Mode. Keep the original object origins and the hidden game parts at rest.

The runtime loads [yard-robots.glb](../../../client/assets/hangar/yard-robots.glb). Every detailed robot has an identity root and named local joints. The direct children `A-far` through `D-far` are each a single mesh, with stationary wheels, tools and towbar where fitted. All parts use one set of baked colour, normal, metallic/roughness and light maps, except the two animated belts, which have their own repeating colour and normal maps.

| Root | Working parts | Near triangles | Far triangles |
| --- | --- | ---: | ---: |
| A | Open-engine tractor with a periscope and folding aerial | 1,746 | 192 |
| B | Crawler with independent belts, a capstan and an offset lift mast | 1,996 | 200 |
| C | Salvage tug with a movable survey bar, gripper and rotary socket | 1,994 | 220 |
| D | Six-wheel delivery rover with a hinged lid and safety flag | 1,890 | 204 |
| Cart | Single-case trailer, separate from its tractor | 170 | 88 |

## Orientation and joints

Game units are metres. Travel is along +X, up is +Y, and side 0 is −Z. The floor is Y = 0 at the robot root. All rotations below are local radians from the zero pose. Add the lift in Y to the mast's original position. Apply yaw about Y to its child scanner, then pitch about Z to the tilt assembly. For example, `A-Mast` carries `A-Scan`, which carries `A-Tilt`.

| Robot | Lift | Yaw | Pitch |
| --- | --- | --- | --- |
| A | 0 to 0.104 m | ±1.25 | −0.32 to 0.29 |
| B | 0 to 0.28 m | ±1.60 | −0.38 to 0.28 |
| C | 0 to 0.12 m | ±1.20 | ±0.25 |

A and C steer by rotating `PivotF0` and `PivotF1` about Y up to ±0.30. Use the robot prefix on each part. The front wheels are children of these pivots. Axles lie at X ±0.363. Rotate `WheelF0`, `WheelF1`, `WheelR0` and `WheelR1` about Z by negative signed distance divided by radius. A uses a radius of 0.222 and half-track of 0.449. C uses 0.168 and 0.435 at the front, 0.262 and 0.439 at the rear. Rotate `A-Aerial` about Z from 0 to 1.22 to fold it backward. Keep it below 0.95 on sharp turns toward the case.

B uses the speed of each track for steering. For each belt, scroll its colour and normal maps together with repeat wrapping in V. Set the V offset to −distance / (1.872 + 0.406 × π) for that side. The game offsets the UVs on each moving belt, so every crawler can share the same two textures. `B-Roll00` to `B-Roll03` and `B-Roll10` to `B-Roll13` turn about Z. Radii in order are 0.168, 0.115, 0.115 and 0.168. `B-Winch` turns about Z.

C has a separate shoulder, elbow and wrist on each side. Rotate around Z by −0.06 to 0.53 at the shoulder, −0.05 to 0.84 at the elbow, and −0.18 to 0.40 at the wrist. Spin `C-Rotor0` about X. To open the fork, rotate `C-Upper1` about Z up to +0.30 and `C-Lower1` down to −0.30.

## Attach the case

Parent `Cart` to `A-Hitch`, `B-Hitch` or `C-Hitch` with zero translation. The pivot sits at (−0.771, 0.206, 0) in tractor coordinates. For a distant tractor without joints, put `Cart-far` at the same pivot. Rotate about Y at the pin to follow a bend.

The near cart uses two instances of the `axle` mesh from [road-fleet.glb](../../../client/assets/hangar/road-fleet.glb). Place them in pin coordinates at (−0.482, −0.055, 0) and (−1.285, −0.055, 0). Scale by (0.151, 0.151, 0.588). The 0.151 m tyres clear the bed by 3 mm. The Blender lineup uses linked rover wheels as visual stand-ins. The distant cart already includes all four tyres.

## Road service

The [motor pool](../../../client/space/hangar/motor-pool.js) uses A, B and C for the three-metre courier slots on both the apron and express roads. Each seeded lane rotates through the three designs. The original courier stays available if the yard pack fails to load. A lane without a robot roster dispatches no couriers.

The dispatch centre is 0.855 m behind the tractor origin. In dispatch coordinates the pin is at (0.084, 0.206, 0). The [tow rigs](../../../client/space/hangar/yard-haulers.js) aim the tractor and case along their respective road tangents while keeping that pin fixed through turns. Local couriers inspect the tower at stops. Wheel spin and track travel use the signed route distance and the change in heading since dispatch, so seeking or switching cameras reproduces the same pose.

At 105 physical output pixels across the full three-metre slot, the detailed rigs take over. All visible close mechanisms and cases share one draw, plus one for the crawler belts when needed. Trailer tyres use the existing axle batch. The three distant tractor shapes and their cases use four instanced batches across the hall. Both levels share the same shadow placement.

## Load a delivery

D has six `Roll` meshes numbered like the crawler, ending in 0, 1 or 2 on each side. Wheel centres lie at X −0.254, 0 and +0.254, with Y 0.092 and Z ±0.244. Use 0.092 m as wheel radius. The body is about 0.77 m long by 0.57 m wide. The flexible pennant extends behind the body to X −0.503. `D-Flag` can flex a few degrees about Z at (−0.327, 0.465, −0.207).

`D-Lid` pivots around Z at (−0.325, 0.571, 0). An angle of +1.79 opens the lid behind the insulated well. Serve from the front or +Z side. Place the order on Y 0.277, within X −0.265 to +0.247 and Z ±0.189. Keep its top below Y 0.568 with the lid closed. Lift the package vertically clear of the rim before moving it toward the recipient.

Create one [delivery pool](../../../client/space/hangar/meal-cart.js) per hall. The caller controls the route, the lid timing and the package. Give each active rover its own slot from zero through capacity minus one. Begin and finish every view, including an empty one.

~~~js
const meals = mealCarts(parent, 6, wake)
await meals.ready

function drawOrders(eye, orders) {
  meals.begin(eye)
  for (const [i, order] of orders.entries()) {
    const { x, y, z, yaw, pitch, distance, open, flex } = order
    meals.place(i, { x, y, z, yaw, pitch, distance, open, flex })
  }
  meals.finish()
}

// When the hall closes
meals.dispose()
~~~

Use metres relative to the parent, with Y at road level. Apply Y yaw and local Z pitch in radians to the order too. Signed `distance` rolls all six wheels. `open` goes from zero to one and changes the three pickup lights from amber to mint. `flex` bends the flag back in positive radians, limited to −0.25 through +0.32. A projected view below 38 pixels per metre uses the closed distant model. An open bin stays articulated down to five pixels per metre.

## Build and verify

Run the following from `bridge`. The paint tool needs Pillow and NumPy. The model builder needs the Blender 4.5 Python module. Save copies of manual Blender edits before regenerating the master.

```sh
python3 tools/hangars/yard_robots_paint.py /tmp/yard-paint
python3 tools/hangars/yard_robots.py /tmp/yard-paint
node --test test/yard-robots.test.js test/yard-robot-traffic.test.js test/meal-cart.test.js
```

After hand editing, run `python3 tools/hangars/yard_robots.py --export` to export just the hidden game parts. The [loader tests](../../../test/yard-robots.test.js) check mesh budgets, UVs, grounded wheels, joints, track travel, the opening of the order well and the case on each tow pin. The [traffic tests](../../../test/yard-robot-traffic.test.js) check fallback, dispatch, steering, belt travel, stop poses, contact shadows and an Orbital view at 2160 lines.
