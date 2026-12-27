# Flight deck · Blender rig library

Open `Flight-Deck.blend` in Blender 4.5 LTS. Space plays all fourteen assignments together. Camera **00** frames the twelve full figures. Camera **13** shows a floating Ghost. Cameras **02** and **14** show the male and female Osari in the Tide Guard. To focus on one character, select a numbered camera in the Outliner and make it active with **Ctrl Numpad 0**. Use **F12** for the lit view.

The **Wardrobe.blend** companion uses the same controls. Cameras **01–06** show the Human T-shirt, jacket, suits and dresses. Cameras **07–12** show the six Osari styles. Camera **13** shows the Human scarf outfit. Tavi is in **14** in this file and **06** in the duty library. Camera **15** shows USN Human 31 walking. Select **15 … Idle** to see the standing height and **15 … Walk** to check the dress in motion.

Two smaller libraries make comparisons easier.

| File | Cameras | Clips |
| --- | --- | --- |
| **Training.blend** | Twelve Human and Osari builds in athletic clothing | Eight movement studies per actor, 96 in total |
| **Looks.blend** | The same four people in Classic (01–04), Dawn (05–08) and Dusk (09–12) | Idle, Greet, Panic, Relief, Pose, Negotiate and Scan per actor, 84 in total |

Within each group of four in **Looks**, compare Human 31 and 65 followed by Osari 31 and 96. Move four cameras forward to keep the seed, sex, body and outfit fixed. These controls affect the deck figures. The comms portraits use their own assets.

Each numbered collection contains one armature and its meshes. The rig records the seed, species, faction, form, stature and original role. Human and Osari rigs also carry the outfit key and eleven `build.*` measurements. Kraylor record the waist setting. These values are creation settings. Regenerate the mesh to apply new measurements. Painted maps are packed into the project. Use Material Preview or Rendered shading to see the textures and vertex colors together. **File → Append → Collection** brings a crew member into another project with their actions. Clear the armature object's lineup position and rotation with **Alt G** and **Alt R** in Object Mode. The presentation set and cameras are separate.

## Actions and props

Select a numbered armature. In **Dope Sheet → Action Editor**, select another action starting with the same number. In the duty and wardrobe projects, each actor has 27 shared clips. Skandar also have **Juggle**. The duty, wardrobe and face samples last seven seconds at 24 fps. The training studies span frames 1 to 145 at 24 fps. They're samples of the live motion and their ends may need blending for a seamless loop. The plinth shows the original role on duty or the outfit and variant in the wardrobe.

| Action | Performance |
| --- | --- |
| Idle | Wait, scan the bay and shift weight |
| Stroll, Walk, Hurry | Move at a relaxed, ordinary or brisk pace, with gliding variants for hovering characters |
| Guide | Signal an approach and cross the batons for a stop |
| Repair | Reach out and engage the driver |
| Carry | Hold the transit case |
| Greet | Acknowledge the pilot |
| Inspect | Read and tap the work order |
| Haul | Move with the case |
| Salute | Hold a formal acknowledgment |
| Run | Sprint in place at 2.8 m/s |
| Negotiate | Alternate between offering and responding |
| Panic, Relief | Recoil and recover |
| Surrender, Help | Raise hands or beckon |
| Eat | Sit and take a drink, or hover in place for a projection |
| Scan | Read and tap the moving scan display |
| Spray | Aim the extinguisher. The **Foam nozzle** marker follows its outlet |
| Handoff, Receive | Run on the same clock. Shift the parcel between the two **Handoff** targets over 1.45–1.64 s, while both sets of palms are up |
| Applaud, Cheer | Clap or celebrate with raised arms |
| Dance, Pose | Step in place or hold for a picture |
| Pet | Reach down and pat a small animal |
| Juggle | Skandar only. Six independently rigged balls in two cascades |

Key the armature object’s travel along local −Y. Use 0.72 m/s for **Stroll**, 1.15 m/s for **Walk** and **Haul**, 1.65 m/s for **Hurry** or 2.8 m/s for **Run**. Show **Equipment** in the armature's bone collections to edit the tools. Scale keys stow unused props. Copy the current action before changing its keyframes. The standalone Ghost in collection **13** signals with its lens and housing. It has no hands or physical tools.

## Pose controls

Turn on viewport overlays and enter Pose Mode. The ankle and wrist controls are wire spheres. A larger ring marks the deck origin. To switch an endpoint to inverse kinematics, show **Reach targets**, place the matching `Reach.` target at the active wrist or ankle and raise **Optional reach** on the corresponding forearm, shin or tibia. Key the influence and target together. The Ktlitan has eight leg targets in addition to its two manipulators. The Kraylor’s **Drape and tail** collection contains its articulated caudal chain.

Turn **Head** to pose a neck. The **Cervical** helper blends the fixed collar with the moving skull. For a neck grown from the jaw, the helper stays with **Thorax** and shares **Head** coordinates. The plated Ktlitan and Arlenian necks are built from the chest up, so their helpers follow **Head**. Leave the helper’s local offset intact when editing the head motion.

Use **Hand** to turn the whole hand, **Grip** for the fingers and **Index** for the right index finger. The Human evening and cocktail outfits have additional **ForearmRoll**, **Wrist**, **Palm**, **Digits** and **Pointer** helpers. These hold the common skin coordinates across the joins. The cocktail outfit has a **Knee** helper for the folded leg and **Instep** for the pump opening. Pose **Foot** to aim the shoe. Keep the helper offsets intact.

**Blink** on an armature with linked eyelids drives the corresponding shape key.

## Tavi · collection 06

The build appends Tavi’s twelve original meshes, six texture maps, native weights, shape keys and 94 controls from [skandar.blend](skandar.blend). The additional **Equipment** bones carry the deck props. The deck copy uses smooth cloth shading and refitted trousers, clasps, belt and lapel. The lapel follows the underlying wrap with transferred skin weights. The **Seat fold** shape key tucks the robe over her bent legs. The deck copy uses linear skinning for the coat. During **Eat** a separate studio stool marks the 0.54 m seat. The appended upper arms, forearms, hands, shins and feet keep their original parents with **Connected** disabled so the live rig’s extended reaches can be keyed. The source file stays unchanged.

- Show **Optional IK targets** and adjust **Reach • blend from FK** on the appropriate forearm or shin. Both arm pairs have independent targets.
- Select the armature’s **Face** curves in the Graph Editor to edit the four eyelids, gaze, mouth and ear motion. Shared keys drive matching shapes on the face and ear meshes.
- To play the original clips, unlink the numbered action in the Action Editor. Clear pose transforms with **Alt G**, **Alt R** and **Alt S** in Pose Mode, then hide the two added deck equipment meshes. Unmute either **S2 • At ease** or **S2 • Four-hand greeting** in the NLA Editor. Both strips are muted by default. Mute them again before switching back to deck actions.

## Rebuild

Run these commands from `bridge` with the game's installed Three.js dependency and Blender 4.5 LTS. Keep `docs/peoples/skandar.blend` available at build time. Choose a fresh output file to keep hand edits.

```sh
node tools/peoples/deck-scene.mjs /tmp/deck.json.gz
blender -b -P tools/peoples/deck-blender.py -- /tmp/deck.json.gz Flight-Deck.blend --verify --render

node tools/peoples/deck-scene.mjs /tmp/civilian.json.gz --wardrobe
blender -b -P tools/peoples/deck-blender.py -- /tmp/civilian.json.gz Wardrobe.blend --verify --render

node tools/peoples/deck-scene.mjs /tmp/training.json.gz --anatomy
blender -b -P tools/peoples/deck-blender.py -- /tmp/training.json.gz Training.blend --verify --render

node tools/peoples/deck-scene.mjs /tmp/looks.json.gz --looks
blender -b -P tools/peoples/deck-blender.py -- /tmp/looks.json.gz Looks.blend --verify --render
```

The Python script also accepts the same arguments under the standalone Blender 4.5 `bpy` environment, omitting `blender -b -P` and the separator. `--verify` reopens the project and compares each rig's actions with the sampled joint transforms. For each sampled frame, it compares vertices with multiple bone weights, the neck and Tavi’s seated clothing in Blender with the corresponding Three.js skin positions. It also checks packed images, source mesh counts, facial animation and the endpoint of a short reach with every IK target. `--render` writes a PNG next to the project.

The game generates the actors from [the deck module](../../client/space/cast/deck/index.js). Each project is an editable snapshot. Changes in Blender stay in the project until applied to the runtime separately.
