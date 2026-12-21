# EmptyEpsilon TV character guide

The camera is a ship-to-ship link. Frame an officer who has a job to do on the other side. The visual reference is a dialogue close-up from a 2002 console RPG. Keep the planes of the sculpt, the painted textures and the places where colored light catches a hard edge. A pause after a difficult question should still look like a person deciding how to answer.

Open the [character studio](http://localhost:8080/cast.html) on a running host. Select **Compare** and drag the divider across an eye, the jaw, the collar and the back wall. The left side shows the source pose and the right side shows the working rig. Use **Empty set** to inspect the space behind the actor. The three lead performances and sets are local and need no API key.

![The source portrait and animated 3D model of Voss in the comparison viewer](character-studio.webp)

For a recurring species, use the [race and faction package guide](peoples/README.md). It covers the dialogue sheets, procedural bodies, named cast, hailing rooms, Qwen references and ship exports. The [faction archive](http://localhost:8080/peoples.html) runs on the same host as the studio.

## Design a guest

Write down what the officer wants, the fact they will volunteer, the fact they would rather conceal and what might change their mind. Pick a physical habit that can give them away, such as checking the escape route before refusing aid. Use one distinctive silhouette, one recognizable material and one asymmetry. Leave the center of the face open.

| Lead | Silhouette and surfacing | Main colors | Performance |
| --- | --- | --- | --- |
| [Marshal Ilyr Voss](http://localhost:8080/cast.html#voss) | Narrow indigo wedge, split brow, three amber fins per cheek, pale scar through one eye, large gold pauldron | `#292954` `#535492` `#111114` `#744818` `#E1802E` | Measured, holds eye contact. The gills and jaw tense before the voice rises. |
| [Navigator Nera Tal](http://localhost:8080/cast.html#nera) | Forked crest, tapered mint fins, pale temple markings, copper harness, small headset | `#2C4F5B` `#5F7F8A` `#96B7A6` `#6A331E` `#BACDDD` | Faster breaths and alert eye movements. Checks an instrument before looking back. |
| [Warden Sela Orr](http://localhost:8080/cast.html#sela) | Angular cheekbones, age lines, heavy braid and silver forelock against storm glass, worn rescue jacket | `#724739` `#806D6A` `#5F2724` `#243656` `#2A436C` | Controlled fatigue. A raised inner brow and a small forward lean carry the plea. |

**Osari** have a planar brow that runs into the bridge of the nose, deep-set luminous irises with slit pupils, lateral gills, swept cheek fins and a crest. Vary the spacing of fins, cheek volume and jaw taper, then introduce one cultural detail such as a tied chin quill or an old repair across a uniform. Keep the eyes and mouth legible against the skin.

**Humans** have a clear brow ridge, lids wrapping a globe, a distinct lower orbital plane, cheek-to-jaw taper and lips that meet. Use coarse locks and painted strand groups. Give the ear, nose and chin their own silhouette on turns. Change jaw, cheek, eye, nose and chin geometry before testing hair, palette and clothes. Heritage presets provide names and starting colors. Body, voice, expression, scarring and job are independent.

![Face variations with the same seed, hair, clothing and lighting in each row](custom-cast.webp)

## Image generation recipe

Supply a lead sheet as a reference for scale, texture resolution, lighting and registration. Use the [exact production prompts](art.md) when making a matching addition. Replace the bracketed parts of this reusable brief.

> Create a single landscape 16 by 9 dialogue sprite sheet from an original science-fiction console RPG circa 2002. Exactly two columns and two rows of equal, borderless, full-bleed 16 by 9 frames. Show the same adult [name, species, profession] in each frame. Center a chest-up, eye-level ship-to-ship camera, almost straight on. Include the tops of the shoulders, crown and lateral silhouette. [Three anatomical landmarks, one asymmetry, one personal detail, costume and wear.] Use a hand-painted, low-resolution diffuse texture on a deliberately faceted 3D mesh. Broad angular planes catch a cool key, a restrained warm practical and a faint rim. [Specific distant view, structural ribs, lamp placement and color.] Keep the set quieter than the face. No typography, gutters, HUD, bloom, film grain, scan lines, modern glossy plastic, photographic pores or depth-of-field blur.
>
> Lock lens, position, pose, lighting, wardrobe, eyes, hair and background across all four frames. Only the mouth and lower jaw articulate. Top left is closed at rest. Top right is a small rounded O. Bottom left is a projected Ah with a lowered jaw. Bottom right is a narrow Ee with a glimpse of teeth. Preserve the same jaw width and head size. Keep the dark mouth cavity contained behind the lip line.

Also commission an **empty background** from the approved rest pose. Preserve the architecture all the way behind the occupant. Remove the character, their accessories, shadows and reflections. Check for a second head shape, a cutout at the shoulders and fragments of fins or hair. Keep CRT treatment and temporary damage in the renderer so the same image works on a clean link and a failing one.

## Build the performance

1. Register the four exposures on the pupil line and the visible seams of the set. The lead GIFs have four **832 × 466** frames in rest, O, Ah, Ee order. A custom GIF holds frame zero in silence and otherwise advances at its encoded cadence. Keep the decoded frame area below 20 million pixels in total. The named sheet path maps syllables to its four poses.
2. Use a separate scene graph for the actor and set. [The stage](../client/space/cast/stage.js) uses an orthographic camera with horizontal bounds ±416 and vertical bounds ±233. The lens is at Z 1400. The chest pivots around world Y −215. The root must contain groups named `Set` and `Actor`. Bind the face in neutral pose, map source landmarks to its mesh and add genuine side planes for modest turns. Keep the painted set completely behind the moving silhouette.
3. Keep the eyeball, iris and eyelids independent. Let the lids follow vertical gaze and meet on one curve. Close the lips over the cavity and teeth at rest. Open the jaw from a hinge near the ear. Test the corners of the mouth with a narrow pursed vowel, a wide grin and a downward look. Let brows move independently. Carry breathing into the shoulders, the neck, the nostrils or gill fans and the head.
4. Implement `update(pose)` against [the performance channels](../client/performance.js). The radio measures the playing character's output and estimates jaw, rounding, width and teeth from level and frequency bands. It does not receive measured facial motion from the model. A ship can call `showEmotion` for a specific tell. Keep the words intelligible when several cues overlap. Eyes should lead a turn and a shift of weight should settle after the head.
5. [Silent acting](../client/acting.js) uses simulation time, session and character seed. Keep each character's timing recognizable. After a hit, interrupt the breath, duck, orient to the impact, check instruments and return to the crew over several seconds. After speech, close the jaw, preserve some feeling in the eyes, then continue breathing. Pause and seek must hold a consistent pose. Respect reduced motion.
6. Attach [damage emitters](../client/space/cast/damage.js) to solid deck geometry on both sides. Lights, smoke, sparks and a circuit fault share this point. Put ambient light changes in [the set shader](../client/space/cast/practicals.js) so damage can knock them out. Give a new set its own attachment coordinates and a quiet listening state.

### Direct a recorded line

Listen to the finished take, then key the changes of thought in [delivery.js](../scenarios/delivery.js) under the audio filename without its extension. Each mark has the form `[seconds, emotion, intensity, gesture]`. Use seconds from the start of the recording and an intensity between 0 and 1. Omit the gesture for a change in expression alone. `console` looks down, `check` turns to the side, `appeal` leans in, `nod` dips the chin and `no` shakes the head. Leave room for the actor to listen.

For example, Sela looks at the storm instruments before asking for help. Voss breaks eye contact when a negotiation becomes personal. Watch through the silence after the last word, then scrub a replay into the middle of that line. Both should show the same change of intent. A new hit interrupts the delivery. A Live actor can give explicit direction through `showEmotion`.

Let the impact play out for at least 20 seconds. Look for a startled inhale, a glance toward the damage, a return to the caller and a quieter check for a report. Nera checks her flank, Sela looks down at the evacuation readout and Voss makes the caller wait. The source of the hit matters. A shot from Epsilon holds their attention longer. A glancing hit should barely disturb the conversation.

These are close-up rigs for a front-facing hail. The working ranges are about ±18° yaw, ±14° pitch and ±9° roll. They have no back-of-head or walk-cycle requirement. Reference costs in the studio are 4,510 triangles and 23 draws for Voss, 5,319 and 19 for Nera, 8,274 and 14 for Sela. These figures exclude impact effects and the surrounding TV. Reuse the stage renderer and dispose of outgoing geometry and textures. Check measurements again after changing a rig.

![Eight example performances in a neutral pose, looking aside, speaking and blinking](performances.webp)

## Review before casting

- **Silhouette** — compare the character with the reference at rest and during both turns. Test cheek fins, headset, ear, eyelids, teeth, collar, braids and the seam under the chin. Look at the empty set with the lights running.
- **Movement** — try all four mouth shapes, then **Play voice**, **Impact** and **Listening pose**. Watch at least 15 seconds past the last word. A closed mouth should stay closed. The eyes should find the caller again.
- **Variation** — in **Admin → NPC editor** try the same hair and colors on broad and narrow faces. Test older, heavier and scarred officers. Play the sample, undo a randomization and reload a JSON export. The seed, shape, outfit, voice and posting should survive a saved session.
- **In game** — at 16∶9 and 9∶16, verify an audio-only answer reveals no face. Put the contact on screen, take a hit, turn the screen off, then hang up. Check both devices. Repeat with reduced motion, scripted audio, the GIF option and a paused replay.
