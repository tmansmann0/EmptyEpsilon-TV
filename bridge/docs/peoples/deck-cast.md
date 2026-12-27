# Dock crews

Use [the deck actor factory](../../client/space/cast/deck/index.js) for full-body figures in a hangar. It builds synchronously from the shared NPC registry. The [Blender library guide](deck-blender.md) covers editable rigs, cameras, tools, and baking samples.

```js
import { createDeckActor } from './cast/deck/index.js'

const actor = createDeckActor({ species:'osari', faction:'tide', role:'guide', seed:96 })
bay.add(actor.root)
actor.root.position.set(2, 0, -4)
actor.update(elapsedSeconds, 'guide')
// On departure
actor.dispose()
```

## Race packs

Every [registered race](../../client/peoples/catalog.js) exposes two representations through [the data-only manifest](../../client/space/cast/deck/packs.js). Hailing uses `race.callPortrait.model` and `race.callPortrait.sheet`. Existing top-level `model` and `sheet` still refer to the same call portrait. Named call actors retain their own overrides. The manifest imports no geometry, textures, or Three.js.

The hangar loads `race.fullBody.entry` and calls its named factory with `race.fullBody.species`. Bundle this as a separate scene dependency. The model and source on the Skandar pack also point to Tavi’s original GLB and Blender project. Other deck bodies are assembled at spawn. Author new species by declaring a body plan and scale in the manifest, adding a matching rig and connecting it in the factory.

```js
const { createDeckActor } = await import('./cast/deck/index.js')
const tavi = createDeckActor({ species:'skandar', faction:'independent', seed:202602 })
const observer = createDeckActor({ species:'ghost', form:'floating', seed:15 })
const officer = createDeckActor({ species:'osari', sex:'male', seed:96, role:'inspect' })
```

With no explicit form, about three of every four Ghost seeds give a floating camera. Jobs that require hands (`guide`, `marshal`, `repair`, `engineer`, `mechanic`, `carry`, `haul`, `spray`, `eat`, `scan`, `handoff`, `surrender`, `help`, `pet`) select the full chassis at creation. Set `form:'full'` or `form:'floating'` to override either choice. Read the resolved form from `actor.root.userData.form`. A subsequent action change keeps the same rig. A floating camera looks at its work, glides and signals through the lens. A chassis holds its hands at its sides while gliding. Exuari always have bodies. Omit `sex` to follow the NPC generator or pass an ID from the species’ own list. Seed 202602 preserves the original S2 mesh and paint. Other Skandars use the same rig with seeded facial traits and dyes.

## Fitting the body and clothes

Human and Osari actors accept eleven measurements in `build`. Omitted measurements follow the seed. Finite numeric overrides are clamped to 0–1 and the resulting values appear in `actor.root.userData.build`. Kraylor accept `waist` alone, to preserve their plated hips and wide stance. The hangar still uses the same stature for a given actor.

| Control | What changes |
| --- | --- |
| `weight`, `shoulders`, `chest` | Overall fullness, shoulder span and rib cage. The head and neck follow the frame with a smaller change in scale. |
| `bust`, `bustHeight` | Projection of the front and the height of its fullest point. The side and back seams retain their positions. |
| `waist`, `belly` | Waist width and abdominal depth. |
| `hips`, `dip`, `seat`, `thigh` | Pelvis width, indent below the hip, rear projection and upper leg shape. |

The generator gives three quarters of its draws to the middle range. A further 56 of 256 draws use one of seven presets, usually with small variations. The remaining eight allow independent variation across the full range. In a sweep of 50,000 female Human seeds, about 0.28% had `bust >= .88`. Direct selection can still reach either limit.

```js
const engineer = createDeckActor({
  species:'human', faction:'usn', seed:938, role:'repair',
  build:{chest:.58, waist:.37, hips:.43, shoulders:.69}
})
```

### Faces

Human and Osari deck figures accept `portrait: 'classic'`, `'dawn'` or `'dusk'`. Humans default to Classic. Osari choose from a separate seed stream. For an explicitly mixed Human cast, pass `portrait: portraitFor(seed)` from the deck entry point. That selector allocates 28 of 32 slots to Classic and two each to Dawn and Dusk. Read the result from `actor.root.userData.portrait`. Changing the face preserves the seed, height, measurements and clothing. Hailing still uses the dedicated call models.

### Wardrobe

Use `outfitsFor(species)` from the deck entry point for supported civilian keys. Human and Osari outfits are available with either body variant. These are designs for the web fork. A shared key describes the occasion, with separate patterns for each species.

| `outfit` | Human | Osari |
| --- | --- | --- |
| `tee` | T-shirt | — |
| `casual` | Scarf and shirt | Shore tunic |
| `jacket` | Bomber jacket | Harbor wrap |
| `suit` | Lounge suit | Current suit |
| `formal` | Dinner suit | Tide regalia |
| `dress` | Day wrap with a fitted sash | Shoal dress with a fin-shaped train |
| `evening` | Asymmetric gown and gloves | Night tide dress with a sea glass pendant |
| `cocktail` | Short satin dress with folded sleeves, asymmetric hem and ankle straps | — |

```js
const guest = createDeckActor({
  species:'human', faction:'navy', seed:45, sex:'female', role:'idle',
  outfit:'evening', build:{bust:.88}
})
guest.update(1.42, 'idle')
```

Use `outfit:'study'` for the Human and Osari sports sets. Select it explicitly for movement checks. It stays out of random civilian casting. To inspect the same person's fit in workwear, keep the seed, sex and build unchanged and switch to the uniform.

Use `outfit:'uniform'` to request the faction uniform or `outfit:'off-duty'` for a seeded civilian choice. With no override, the roles `guest`, `civilian`, `off-duty`, `dance`, `pose`, `cheer`, `applaud`, `eat`, `negotiate` and `pet` select civilian clothes on supported species. Other roles and unsupported outfits use the uniform. Read the resolved key from `root.userData.outfit` on Human and Osari actors. Changing actions keeps the original clothes.

The `cocktail` option requires explicit selection. The seeded off-duty distribution is unchanged. Human `cocktail` and `evening` models have continuous skin or glove geometry from the forearm through the palm and fingers. The grip turns independently of the pointing finger. The cocktail hem lifts with each thigh and keeps a fitted lining. Its folded knee and instep have separate controls. On blended actions the leg solver checks heel and toe clearance before fitting the garment.

The fitted clothing shares a torso pattern with the underlying skin. The shoulder socket connects to the arm through weighted deltoid loops. The bare arm and T-shirt use separate shoulder and wrist poses, with hand clearance measured from the hip. Dress bindings follow the cut of the fitted surface. Necklaces follow the skin and the rear edge of the neckline. Rank patches, clasps and straps move with the jacket. The four-arm Skandar wrap uses the original Blender rig. Its fitted front binding inherits the joint weights of the garment beneath it.

The Human and Osari tunics continue into the collar stand, rolled piping and inside facing as one mesh. Shoulder stripes travel with the sleeve. The rank tabs sit on the collar surface, and the shoulder and waist fittings follow the same body shape and skin weights as the uniform. The head and throat meet at a shared contour under the jaw. The temple and forehead joins preserve both UVs and light direction. The call actor keeps its own facial animation, pose and texture sheet.

For visual reference, the modeling pass used [Blender Studio’s stylized head workflow](https://studio.blender.org/training/stylized-character-workflow/5d3a1fe14980f083715e410f/), [neck anatomy illustrations](https://www.ncbi.nlm.nih.gov/sites/books/NBK532881/figure/article-32320.image.f1/), the [ANSUR II anthropometric survey](https://dacowits.defense.gov/LinkClick.aspx?fileticket=EbsKcm6A10U%3D&portalid=48) and [Victor Glover’s flight suit portrait](https://www.supercluster.com/astronauts/victor-j-glover/). The slider values are artistic controls. No reference images are embedded in the game.

## Placement and animation

Each actor faces local +Z. A metre is one unit. Up is +Y and the origin is on the deck. The caller owns the root, route, station scale and clock. Pass absolute nonnegative seconds. The same time and action reproduce the pose even after a backward seek. A hidden actor can be skipped and resumed. Keep the same seed to retain a worker's build and appearance. The landing platform and any equipment under repair belong to the calling scene. Multiply the baseline distances below by `actor.root.userData.stature` for equipment contact and clearance. This scale includes both species and seeded variation. Walking speed stays constant. Shorter crew take quicker steps. The seat height, pet contact and travel speeds below already account for stature.

The species and faction IDs come from [the catalog](../../client/peoples/catalog.js). Supplying just a faction casts its primary species. Supplying just a species uses its home posting. The role selects workwear where available and also serves as the default action when it matches an action name. Passing a different action to `update` immediately changes pose and equipment without changing the uniform. Use the optional third argument to blend poses on a cut. Both clocks are explicit so different displays can seek to the same result. A blend of 0 selects the source, 1 selects the destination, and fractional values interpolate the joints and shape keys. The source clock defaults to the destination clock. The caller controls the duration and easing.

```js
// Twelve hundredths of a second into a 0.32 s transition after diagnostics.
const t = 0.12
const u = Math.min(1, t / 0.32)
actor.update(t, 'panic', {
  from: 'scan', fromTime: 2.4 + t, blend: u * u * (3 - 2 * u)
})
```

| Action | Blocking |
| --- | --- |
| `idle` | Wait and scan the deck. |
| `stroll`, `walk`, `hurry` | Move the root at 0.72, 1.15 or 1.65 m/s. The module exports these as `walkSpeeds`. |
| `guide` | Signal two approaches and cross lit batons overhead. Reserve 2.4 m clear width and 2.45 m height. |
| `repair` | Stand facing a work surface. The driver reaches about 0.9 m forward at waist height. |
| `inspect` | Read and tap the illuminated tablet. |
| `carry` | Hold a transit case at rest. Skandar support the base with their lower pair. |
| `haul` | Carry the case along a walking route at 1.15 m/s. |
| `greet` | Raise a hand to arriving passengers. |
| `salute` | Maintain a formal salute. |
| `run` | Move the root at 2.8 m/s. Feet and hips supply the stride in place. |
| `negotiate` | Face the other party. Indicate an offer and answer with the other hand. |
| `panic` | Recoil from an incident in front of the worker. |
| `relief` | Exhale and let the shoulders and hands drop. |
| `surrender` | Raise and hold both palms. |
| `eat` | Set a stool with a 0.54 m seat at the origin. Sip at 1.92–3.02 s of a 5.2 s cycle. Ktlitan, Ghost and Arlenian actors use their own support. |
| `scan` | Scan the tablet and tap every 0.8 s starting at 0.4 s. The display faces the actor. |
| `spray` | Aim the extinguisher forward. Emit foam along local +Z of **Foam nozzle**. |
| `handoff`, `receive` | Play the giver and receiver on one clock. Both support the object during the transfer at 1.45–1.64 s. The recipient then draws the object in. |
| `help` | Beckon an approaching visitor. |
| `applaud` | Clap at 0.6 s and every 0.4 s thereafter. Floating Ghosts pulse the receiver. |
| `dance` | Step to the beat or sweep the floating camera through a figure eight. |
| `pose` | Hold a group photo stance facing +Z. |
| `pet` | Bend down to a point about 0.50–0.54 m above the deck and 0.60 m forward. |
| `cheer` | Signal a win or encourage a contestant. |
| `juggle` | Skandar only. Two independent three-ball cascades. Leave 2.6 m overhead. |

`deckActions` contains the 27 common actions. Skandar also support `juggle`. Ktlitans need about 1.6 m side-to-side and 2.4 m along their path. Their eight feet walk in alternating groups while the two palps work. Ghosts use hovering camera proxies, Arlenians use suspended projections, and the other five species have planted biped gaits. The dock bodies, tools and job choices are original designs for this adaptation.

The host owns parcels, furniture, animals and foam. Get attachment bones with `actor.root.getObjectByName('Handoff')` and `actor.root.getObjectByName('Foam nozzle')`. Floating cameras have neither. For a two-person exchange, see [the paired preview](../../tools/peoples/deck-viewer/props.js). It assigns both actors the same `root.userData.handoffHeight` in metres and a separate `handoffPalm` vector each. The pose writes a support offset into each vector. Position the pair once with both hands extended, then interpolate between the two support points. Rotate each offset with its actor when placing the exchange in world space. The nozzle lies 0.225 m along the extinguisher's forward axis. Read its world pose after updating the actor.

Two indexed skins share one control skeleton per worker. The Skandar add a third draw for the original 88-joint S2 mesh, driven by the same hand and foot targets. Its six maps share a single atlas with one roughness value on deck. Glow uses a basic material and the body uses a lit standard material. The number of draws excludes shadow and depth passes. No network requests or custom shaders are required. `dispose()` detaches the actor and releases the actor’s geometry and skeletons. The last actor of each species releases its GPU map. Call it once for each discarded actor.

### Varying walking speed

Create the plan with the actor and retain it for the route. Both the root and the gait use the same absolute clock. This example assumes a straight path starting at Z = 0, facing +Z and with no parent scaling.

```js
const route = actor.walkPlan([
  { at: 0, action: 'stroll' },
  { at: 2, action: 'walk' },
  { at: 5, action: 'hurry' }
])
function advance(t) {
  const step = route.at(t)
  actor.root.position.z = step.distance
  actor.update(t, 'walk', step)
}
```

`at(t)` reuses a single object. Copy numeric values before keeping a sample for later. Use strictly increasing times. Travel continues at the end speeds outside the keyed interval. For running, use `run` with the usual action transition.

## Reviewing the crew

With the site dependencies installed, run `node tools/peoples/deck-viewer.mjs /tmp/Flight-Deck.html` from `bridge`. Open the resulting HTML file directly in a WebGL browser. It includes all eight species and eleven postings. The initial view shows Human 938. Choose **Face** for a front view, **Side** for the side view or drag to orbit. Switch between key directions, soft fill and deck light to check face seams. Action changes blend over 0.33 s during playback. The viewer stages the animal from `client/space/hangar/pet.js`, a pair of workers for handoffs, a stool and a foam stream locally. Open **Build** to change the variant, outfit, preset or individual measurements for a Human or Osari. For Kraylor the panel offers waist adjustment. The timestamp beside **Flight deck** and below **Restore seed** identifies the file by its local build time. Ghost 08 uses seeded forms and Ghost 16 starts with a full chassis. Use the form selector to compare either body using the same seed. **Walk** keeps the hands empty. **Haul** walks with a case. **Reset view** keeps the current build, while **Restore seed** restores the generated measurements, default variant and uniform.

To check joints in motion, select the athletic set in **Build** and choose an exercise such as **Elbow flexion**, **Overhead reach** or **One-leg balance**. Switch to **Walk** or **Scan** to inspect the same build during a shift. The eight [exercises](../../tools/peoples/deck-viewer/anatomy.js) stay local to the authoring tools.

For synchronized comparisons, build `node tools/peoples/deck-lineup.mjs /tmp/Lineup.html` and open the resulting file. Use `#looks` for the matched portrait sets, `#humans` and `#osari` for clothed samples, and `#knees` or `#elbows` to check the bent joints. Use the same seed and phase while changing the camera.

## Rebuilding

Run `node tools/peoples/deck-heads.mjs` from `bridge` after editing the painted sheets. FFmpeg crops the portrait tiles, masks baked pupils and softens temple seams. The [surface generator](../../tools/peoples/deck-surfaces.mjs) adds separate skin and garment swatches including flight-suit ripstop, Osari embroidery, Exuari scales and jacquard, Kraylor metal, Ktlitan shell, Ghost paint and Arlenian mineral veins. Jacket, sleeve and trouser panels have continuous UVs with a single rear seam. The deck samples the head builders in their resting and blinking poses before fitting the new profiles, scalp, gills, shells and optics. Keep vertex order in sync with those fitting functions if you revise a portrait sculpt.

Run `node tools/peoples/deck-skandar.mjs` after changing the original S2 GLB. This requires FFmpeg and cwebp. The packer keeps Tavi's source topology and sparse shape keys. The deck copy has smoothed clothing normals, adjusted clearances and refitted lapel weights. See [the Blender guide](deck-blender.md) to rebuild the four Blender libraries with 14 duty rigs, 15 wardrobe rigs, 12 training rigs and 12 matched portrait rigs.

Run `node --test test/deck-cast.test.js test/peoples.test.js test/skandar.test.js` to check the dual representations, named casts, registered postings, hands, feet, seeds, seam lighting, pose blending, equipment contact and texture lifetime.
