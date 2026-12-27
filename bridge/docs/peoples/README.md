# Race, faction and character packages

![The six default peoples in the 3D hailing viewer](roster.webp)

Open the [NPC editor](https://tmansmann0.github.io/EmptyEpsilon-TV/npc/) in a WebGL 2 browser. On the [local host](http://localhost:8080/peoples.html) or in the kit’s **Archive.html**, choose a faction and select **Edit NPC**. The **Style** tab offers outfit presets for the selected species and faction. You can replace each piece, recolor it and save the result with **Export JSON**. Load that file in **Admin → NPC editor** to give the character a new vessel or assign an existing contact.

### Directing a 3D performance

Choose **Expression** or press **Cycle expressions** to compare all nine poses. Drag **Intensity** while playing **Voice** to see how an officer delivers the same line. **Use in preview** returns to the archive with the current expression. The JSON records the officer's identity and appearance. The mission controls the emotional performance.

| Officer | What to watch |
| --- | --- |
| [Ktlitan](https://tmansmann0.github.io/EmptyEpsilon-TV/npc/#ktlitans) | A wary guard narrows one eye. Fear raises the forelegs and pulls in the palps. During grief the head lowers, the forelegs shelter the eyes and the sensory palps withdraw. |
| [Exuari](https://tmansmann0.github.io/EmptyEpsilon-TV/npc/#exuari) | A wary officer glances sideways and dims one bank of cheek lights. Anger fans the cheeks, turns the lights orange and bares the green hooks. Fear dilates the pupils and dims both cheeks. |
| [Ghost](https://tmansmann0.github.io/EmptyEpsilon-TV/npc/#ghosts) | Resolve narrows the lens to a blue slit. Anger closes the shutters in a red V. Relief softens the green shutters around the lens. Fear draws the gimbal inward around a pink diamond. Returning to neutral restores the custom lens color. |

Each rig receives the same continuous emotion weights from `Performance.step`. Neutral sets all eight weights to zero. When adding a species, use the weights for posture, light or facial shape and keep speech articulation independent. Check silent poses, a spoken line, a blink and both ends of the turn slider.

### Editing the Blender heads

Open [kraylor.blend](kraylor.blend) or [exuari.blend](exuari.blend) in Blender 4.5 or later. Select the head and use **Object Data Properties → Shape Keys** to audition the jaw, tongue, lips, eyes and brows. Each Kraylor horn has three more controls. Both files include their portrait sheet. The editor supplies the uniform, iris colors and lighting.

The Kraylor’s upper teeth stay fixed as the lips move. The Exuari’s green hooks flex slightly at the roots. On both heads **Open** carries the lower teeth with the jaw. **Tongue** raises the tip behind the teeth. Check an open vowel from an angle, then lower **Open** to see the lip cover the tongue. The game also uses **Open** to shade the interior as the mouth closes. For the Exuari warning display, **Fan** spreads the cheek plates, **Glare** lowers the upper lids, **Brace** brings the chin forward and **Bare L** and **Bare R** raise the lip on either side.

Keep the vertex order, named keys, pigment and gain attributes intact. Save your edits, then run `blender -b --python tools/kraylor.py -- --export-only` from the package root to update [the game mesh](../../client/space/cast/aliens/kraylor-model.js). Use `tools/exuari.py` for [the Exuari mesh](../../client/space/cast/aliens/exuari-model.js). Running either script without `--export-only` rebuilds and overwrites the Blender file from its original control points. The game reads the exported mesh directly and requires no Blender installation.

### Posing the four-armed Skandar

![S2 from the front and back with each pair of bound armholes](skandar-wrap.png)

Open [Tavi Kel in the editor](https://tmansmann0.github.io/EmptyEpsilon-TV/npc/#skandar) for the S2 preset. In **Style**, choose Juggler, Workshop, Troupe lead or Courier. The small eyes track movement while the main pair watches the caller. Try **Wary** to see them split their attention. Tavi and Loren are two synthetic Qwen voice designs in one unisex casting group. Independent is the default posting. The editor also supports an Arlenian posting. The four arms and the travelling jugglers come from the scenarios. The eyes, ears, costume, personal names and casting choices belong to this adaptation.

Open [skandar.blend](skandar.blend) in Blender 4.5 or later. Press Space to play **Four-hand greeting**. Frame 61 shows all four arms. In the NLA editor, enable one track at a time to switch to **At ease**, or mute both to pose the character. Select **S2**, enable viewport overlays and enter Pose Mode. Bone collections separate the high and low pairs of arms and hands. Each of the four digits per hand has three joints. A solid strip of fabric joins the two separately bound armholes on each side.

Use **Waist and drape** to pose the costume. The knot follows `Belt`, which moves with the pelvis. Rotate `Panel.L` and `Panel.R` to lift the cloth over each raised knee. Key the three joints on each of `Tie.Short` and `Tie.Long` separately so the ends trail the hips. These controls are manual in Blender.

For optional inverse kinematics, show **Optional IK targets**. Place a `Reach` bone at the wrist or ankle. Raise the corresponding Forearm or Shin constraint influence to 1. Key the influence and the target to blend between reaching and free rotation. Rotate Hand or Foot to set orientation. Select **Skandar • Face** to edit speech, lids and the two pairs of gaze controls, and **Skandar • Ear folds and crest** for the other facial controls.

Hails use the cropped upper body and 32 shape keys. The game uses a separate rig on the hangar deck. The kit lists all eight species under `index.fullBodies`. Each record identifies a runtime entry point and a species. For procedural bodies, `model` is the species ID. Skandar also has a packaged Blender source, [animated GLB](skandar.glb) and character preset.

From the package root, the first command checks the four openings, skin weights and reach controls. The second updates the hailing mesh and exports a complete GLB with both animation clips. **Omitting `--export-only` rebuilds and overwrites the Blender source.** Save a copy before rebuilding.

```sh
blender -b --python-exit-code 1 -P tools/skandar_check.py
blender -b --python-exit-code 1 -P tools/skandar.py -- --export-only --glb docs/peoples/skandar.glb
```

### Catalog

The [catalog](../../client/peoples/catalog.js) joins three independent things. A species supplies a body and voice pool. A faction supplies a posting, insignia, colors and ship choices. A character can override those defaults. For example, [Vekkar](../../client/peoples/characters/envoy.js) is a Kraylor in USN plum. [Swarm Command](../../client/peoples/characters/swarm.js) is a Ghost on a Ktlitan Queen.

## What came from the game

Use the repository’s `scripts/factionInfo.lua` for default diplomacy, GM colors and the core lore. The ten stock factions have 45 distinct pairs. Three are friendly, 21 hostile and 21 neutral. Scenarios can change them. New ships placed by a GM start neutral. Assigning an existing contact leaves its ship and local standing intact.

The Osari and Tide Guard come from *The Borrowed Dawn*. The archive also interprets people and scenes from *Ghost from the Past*, *Rescue*, *Liberation Day*, *Allies and Enemies* and *Clash in Shangri-La*. A file’s `source` describes the role. The named fleet officers, their uniforms, voices, sex groups, physiognomy, colors and assigned TV hulls are casting choices. A title like *Zin sentry* represents a crew member imagined for a named ship. Existing mission scripts keep their original casting and orders.

| Species | Visual direction for the TV edition | Voice IDs |
| --- | --- | --- |
| Human | Angular cheek and brow planes, painted hair masses, service coats, harnesses and civilian scarves | Flint, Reed, Kite, Lake, Vale, Lark |
| Kraylor | Reptilian muzzle, hinged jaw, horn sheaths and an oxblood gorget with a bronze shoulder | Basalt, Cinder |
| Arlenian | A projected amber face, luminous mantle and independently moving orbital facets | Corona, Halo |
| Exuari | Broad amphibian cheeks, pointed nose and a persistent grin above asymmetric racing stripes | Caper, Vespa |
| Ktlitan | Four pairs of limbs, hinged mandibles and eight eyes. Duty changes mineral bands and thorax plates | Flintwing, Chitin |
| Ghost | The intelligence inhabits a system. A gimballed receiver, aperture and speech meter give it a visible interface | Parity, Cache |
| Skandar | Four independently articulated arms, a bound wrap tunic, two pairs of eyes and long folded ears | Tavi, Loren |
| Osari | Cheek fins, swept dorsal crest, copper flight webbing and indigo dress uniforms | Shoal, Brine |

## File contract · version 1

Edit the small ES modules under [client/peoples](../../client/peoples). They are the shared source for the host, NPC editor, web viewer and export tools. Keep IDs stable. A character save stores its resolved appearance alongside the seed. Old saves can retain specific colors, features and voice choices as defaults evolve.

| Record | Fields and behavior |
| --- | --- |
| [Race](../../client/peoples/races/kraylor.js) | `id`, `name`, `home`, `lore`, `design`, optional `form`, name pools, base colors, feature labels and voices. The catalog adds the model, sheet, home banner, icon, palette, standings, sets, ships and character IDs. |
| [Faction](../../client/peoples/factions/usn.js) | `primary` selects an initial species. `colors` holds two base colors followed by two accents. `gmColor` preserves the game’s map color. `looks` selects a role, attachment and palette indices. `sets` and `ships` list allowed starting choices. Declare each friendly or enemy pair once. Unlisted pairs are neutral. |
| [Character](../../client/peoples/characters/queen.js) | Import the race and store `race.id`. Set `id`, `name`, `faction`, `seed` and `source`. Override `sex`, `appearance`, `persona`, `goal`, `ship`, `background`, `banner` or `voice` independently. [Voss](../../client/peoples/characters/voss.js) shows a dedicated `model` and an embedded voice record. |
| [Voice](../../client/peoples/voices.js) | Pick a stable ID. Store the sample URL, exact transcript in `greeting`, label and design direction. The fourteen new profiles also store their generation seeds. A character can supply a unique private voice ID, sample, label and greeting. |
| [Officer save](tio-uppoxo.json) | An editor-ready, fully resolved NPC. The example is an Exuari pilot with the USN insignia, a Frontier ship, a CUF survey backdrop and the Vespa voice. |

A race can define any number of groups with arbitrary string IDs in `sexes`. Each group may supply a display label, a nonempty list of voice IDs, names, a width multiplier and starting offsets in `shape`. Keep a race-level list of voices for groups that share it. For a species with no sex field in its source, omit `sexes` and provide `voices`, `names` and `families`. Saves then use `sex: null`. A single `unisex` group is a casting convention. It makes no claim about reproduction. The editor allows deliberate voice overrides.

The four role slots are `command`, `flight`, `civilian` and `engineering`. The four attachment slots are `none`, `pin`, `sash` and `guard`. Each rig interprets them according to its anatomy. On a Ghost these slots affect the optical frame and signal display. A Ktlitan wears no jacket. When a posting has an incompatible body form, the editor offers the species’ home presets. Hand-edited fields remain independent.

```js
import { raceBy, factionBy } from './client/peoples/catalog.js'
import { generateNPC, characterNPC, normalizeNPC, voiceBy } from './client/npc.js'

const officer = generateNPC({species:'kraylor', faction:'usn', sex:'female', seed:171})
const casting = raceBy(officer.species)
const orders = factionBy(officer.faction).relations
const reference = voiceBy(officer.voice)
const guest = characterNPC('swarm')
const saved = normalizeNPC({...guest, background:'navy'})
```

## 2D and 3D hailing

Each race record exposes a 3D `model`, its source `sheet` and a `sprites` list. Each sprite selects a faction, species and optional sex group. Each character file resolves its own `sprite`. The 41 transparent WebP sheets under [callers](../../client/assets/callers/) include 25 general crew portraits and all 16 individual roles. Use the room from `background` as the layer underneath. In a 1664 × 932 sheet, read the four 832 × 466 cells in row order. The poses are rest, rounded vowel, open jaw and narrow consonant.

**Show 2D** in the archive and the game's **3D characters** switch use these images with a Canvas 2D speech player. A named actor retains their individual likeness. Randomized callers use a representative portrait for their species, posting and group, with a home portrait when a posting has no local design. The selected background, officer name and voice still apply. Custom face, anatomy and outfit edits appear in 3D. The three leads also retain their original 2D GIFs.

Run `node site/bake-peoples.mjs` after changing the casts or models. This regenerates the transparent sheets from the actual 3D actors using Playwright Chromium. Choose the default race with `primary` and list additional supported species in a faction's `members` field. Use [examples.js](../../client/peoples/examples.js) to direct any representative portrait. All other crew remain assignable through the editor.

## Add an actor or a species

1. Start with the repository’s `bridge/docs/style-guide.md` and the [actual ImageGen prompts](prompts.md). Match Voss, Nera and Sela at the same camera distance. Paint broad facets, readable eyelids and large material changes. Use a 1664 × 932 four-pose sheet and an empty 832 × 466 room. Keep the actor off the background.
2. Put the sheet and room in `client/assets/portraits/<id>.webp` and `<set>-set.webp`. Add a transparent SVG and wide WebP in `client/assets/flags/<faction>.*`. Register the new IDs and modules in the catalog. Keep the race and flag separate even if their names currently match.
3. Build an actual mesh. The [alien builders](../../client/space/cast/aliens/index.js) bind the neutral painting to geometry in sheet coordinates. Set landmarks on the central face and give moving parts their own joints or vertex weights. Register the builder by ID. The stage handles camera movement, plate lighting and impacts. A dedicated actor can use the existing lead path in [stage.js](../../client/space/cast/stage.js) with a registered model loader and a four-frame GIF.
4. Add a hull builder to [models](../../client/space/models/factions.js) and a matching catalog label. Choose its faction defaults and optional actor overrides. Test the silhouette at a distance.
5. Register voices, generate takes, listen to each and verify its transcript. Check close-ups from both sides, a blink, a full jaw opening, a spoken line, a hard turn and a damage hit. Export, randomize and reload the officer.

## Render a new line with Qwen

Use the local Apple silicon environment described in the repository’s `bridge/docs/art.md`. It uses Node, MLX Audio, NumPy, SoundFile and FFmpeg. VoiceDesign generates the initial synthetic takes. Base uses the actual selected MP3 and transcript to speak new dialogue. Run from `bridge` or the extracted kit root. Choose a fresh WAV filename.

```sh
python3 tools/voice_line.py docs/peoples/tio-uppoxo.json "Captain, you missed the best part. The fireworks are already on their way." /tmp/tio.wav
python3 tools/voice_line.py parity "I remember every ship that passed this way." /tmp/parity.wav
```

Compare the [original greeting](../../client/assets/voice/vespa-hail.mp3) with the [new line](vespa.wav). To redesign a voice, run `python3 tools/voices.py /tmp/epsilon-auditions --peoples --only vespa`. This writes the new MP3 into the game assets. Leave out `--only vespa` to rebuild the fourteen new voices. The live conversation provider still uses the host’s own voice configuration. This local tool makes no change to that setting.

## Build or exchange a kit

Run `npm install` in the package root and `site` if the respective dependencies are missing. The complete bridge repository also supports `npm test` and `npm --prefix site test`. From the package root, run either command below. The second uses Playwright Chromium. Set `CHROME_EXECUTABLE` to the local Chrome executable to use an installed copy.

```sh
node site/pack-peoples.mjs Archive.html
node site/export-peoples.mjs /tmp/epsilon-cast-kit
```

Open `Archive.html` for the portraits and editor, or `Flight-Deck.html` for the [full-body crew](deck-cast.md). Both work offline. To build the editable deck scenes, follow the [Blender instructions](deck-blender.md) from the kit root.

The export command also creates `index.json` with ID-to-file maps. Read the race, faction, character and voice JSON records through those maps. Resolve URLs beginning with `/assets/` under `client/`. The `officers/` directory contains editor-ready saves. The `ships/` directory has standalone glTF binary files with materials and vertex colors. Their procedural surface relief remains in the game renderer. Facial performances are supplied as editable Three.js rigs and textures. The viewer renders those rigs at runtime, or reads the transparent 2D frames directly.

To change the kit, edit the source modules and export to a fresh directory. The JSON files are snapshots for other tools. In-game imports accept officer saves, with model, voice and ship IDs resolved against the installed registry.
