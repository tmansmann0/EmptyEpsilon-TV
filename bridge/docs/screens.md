# Windows, TVs and projectors

## Browser rooms

Open [Pair a display](https://tmansmann0.github.io/EmptyEpsilon-TV/screen/) in a second browser and enter the TV’s eight-character room code. Open **Screens & projectors** on the TV or admin phone and match the four letters shown by that display. Choose a layout and select **Pair screen**. The [projector test](https://tmansmann0.github.io/EmptyEpsilon-TV/projector/) runs a separate demonstration.

Pairing a screen does not take a crew seat. During a large battle, a relayed screen prioritizes the direction of its own windows and nearby combat. The simulation continues to track every ship. Keep the TV tab open and visible. Browser pairings belong to the current room.

## Installed hosts

Use one TV for the forward viewscreen and a second output for a wall of windows. Each additional browser renders a view of the same sector, even during a hail, a tactical view or a recording. It has no crew station, microphone, dialogue, game controls or sound.

![A starboard wall with three projected windows, a rotating alarm and a damaged breaker bay](projector.webp)

## A full-screen view for each ship

Start a Lua mission with multiple player ships. In **Screens & projectors**, pair an extra display using **Open viewport** for a full-screen exterior, then open that display’s settings and select its **Ship**. Each display can follow a different ship in the same room. **Follow main TV** follows the host’s current ship.

Browser rooms support displays on other networks through the room’s direct connection or relay. Share the display link from **Screens & projectors**, then approve the four-letter code when it appears. Installed hosts serve displays on the host’s LAN.

Ship selections apply to the current mission and survive a display disconnect. If the assigned ship is lost, the display waits for that ship. Pick another ship in **Screens & projectors** to give it a new view.

## First setup

1. Extend the Linux desktop to the projector. For an automatic fullscreen window, set up [multiple local displays](linux.md#multiple-local-displays). A separate computer on the bridge LAN can also drive a projector.
2. On the main TV open **Settings → Screens & projectors**. On the first crew member’s device use **Admin → Screens & projectors**. Open the address shown there on the projector computer, usually [epsilon.local:8080/screen](http://epsilon.local:8080/screen). For a projector connected directly to the TV box, you can use **Open in a new tab here** on the host and move the new window to the projector.
3. Select the four letters shown by the projector, name the output, choose a starting layout and select **Pair screen**. Use **F** or click the projected scene for fullscreen.
4. Select **Grid**. Align the projector physically, then use **Device** to fine-tune rotation and keystone. Switch the grid off. In **Layout**, drag a port or the whole arrangement in the preview. **Undo** reverses the last edit.
5. Try **Alert** and **Damage**. These tests animate the selected receiver and can play sound on the main TV. They run even when the mission is paused. Selecting a running test again stops it. **Blackout** blanks normal playback while leaving alignment tests available.

Up to 16 registered outputs can be saved. The host keeps names and settings in `screens.json` beside the recordings. The browser keeps the pairing credential. Bookmark the full URL, including `?slot=...` if present, and use the same profile, hostname and port next time. For two windows in one browser profile give each a unique slot, such as `/screen?slot=right` and `/screen?slot=rear`. **Remove screen** forgets the pairing. A dropped connection blanks a paired display until it reconnects.

## Pick a layout

| Room setup | Starting layout |
| --- | --- |
| One 1080p projector on the right or left wall | **Starboard · three ports** or **Port · three ports** |
| A single window spanning the same wall | **Starboard · long porthole** or **Port · long porthole** |
| One projector behind the crew | **Aft · two ports** |
| Separate TVs | **Starboard** or **Port** 1–3, or **Aft** 1–2 |
| Windows cut into a real wall | **Recessed projection**, **Deep round cut** or **Deep gallery** |
| TV that should show a complete interior | **Observation deck**, **Panoramic window**, **Aft gallery** or **Cabin window** |
| Physical frames or an unobstructed exterior | **Glass only** or **Open viewport** |

Side windows are numbered from bow to stern. Aft 1 is on the ship’s port side. Facing the back of the ship puts that window on your right. Individual displays crop a shared perspective view. Use matching mount positions and fields of view for a continuous bank of separate screens.

## Place the camera

Open **Camera** on the paired screen's editor. The ship diagram points right. The amber marker is the camera and the green cone shows its view. Tap a mount or use **Camera mount** to choose the bow, bridge, a side or the stern. Drag for a custom position. The mount sets the facing initially. Change **Facing**, turn, pitch and field of view to aim the lens independently. For a single window, **View segment** can show just its share of the wider view.

Under **Position on hull**, zero is the centre. A setting of 100% reaches the edge of the current ship. **Below / above** changes the height. The camera follows the hull as it turns, including in Lua missions. **Reset camera** restores the preset's view without moving the windows on the wall.

Before launch the paired windows show empty space. Starting a mission ends any calibration test and fades in the live sector behind the glass. **Reduce motion and flicker** makes the switch immediate. For a standalone timing check, use [Projector check](https://tmansmann0.github.io/EmptyEpsilon-TV/projector/). Turn on **Clock** to compare delays or **Test damage** to run a 21-second loop of impacts and repairs.

The [orthographic camera](https://threejs.org/docs/pages/OrthographicCamera.html) keeps the 3D hardware aligned with the wall. The [perspective camera](https://threejs.org/docs/pages/PerspectiveCamera.html) renders the world outside. For the horizontal field of view, start with `2 × atan(image width / (2 × viewing distance))` measured from the center seat. For example, a 3 m image at 2 m gives about 74°. Measure the full image, including the black gaps. This approximation favors the center seat and does not track individual heads.

![A single starboard window with three impact sites, a damaged relay, a leaking pipe and an electrical fire](long-port.webp)

The long porthole has one continuous curved pane. Hits near the bow, middle and stern can each start a fracture. Heavy damage sends a split from a new impact to a neighboring break. Moving ships bend at the edges of the lens and shift across broken shards. Light from the view catches the inner lip of the frame. The alarm and cabin lights also illuminate the outer metal.

## Light and glass

- **Frames on black** draws the hardware. **Recess on black** and **Deep cut on black** draw only the openings and inside faces. **Glass on black** removes the metal. A physical projector’s black level still depends on the room and projector.
- **Overhead lights** can run alongside one or two rotating alert beacons. Choose **Ceiling** to hang the bracket from the top edge or **Wall** for a circular face. **Light height** adjusts their position. **Cast light on bare wall** adds spill from lights, impacts and burning equipment. With it off, the fixtures still light the 3D rims and catch the glass.
- When red alert clears, the bulbs dim over about two seconds. The reflectors coast to a stop in about three seconds. Their final angles depend on when the power cuts out. Start **Alert** again during that time to see them accelerate from their current speed.
- **Glass effect** adjusts the intact lens. **Crack visibility** sets edge contrast and width. Projection presets start at 115% for 1080p. Check from the seating area. **Shard refraction** controls how far the view shifts across a fracture. Set it to zero for cracks without displacement.
- **Reduce motion and flicker** holds rotating hardware still and suppresses flashes and sparks. **Light flicker** alone controls flicker without freezing the motor. Try **Low** graphics quality on a slower receiver. **High** allows resolutions up to 3840 × 2160.

## Place the panels

1. Choose **Panels → Hold panels open** to see all the equipment on the wall while you work. The preview ends after five minutes or when you select **End panel preview**. **Grid** also marks the panel positions.
2. Choose up to three panels. **Scattered** and **Mirrored scatter** open them in order of physical size, smallest first. Resizing can change that order. **Row · nearest hit** opens the closest panel first.
3. Drag each numbered panel in the preview, or use the position and size sliders. Leave room for the hinged covers to swing and for steam to rise. **Reset panel** restores the selected panel’s defaults.
4. Set **Contents** and **Cover** separately. Try a relay with **Sparking wires** and **Swing open**, a leaking **Coolant pipes** bay, and a **Power & fire** bay with **Blow off**. **Auto** uses the defaults for that placement. Sparks, steam and fire can each be disabled.
5. On a projector, select **Show repaired panels** to adjust their brightness from your seat. This shows every panel after repairs for up to five minutes, even in the lobby. **End repair preview** returns to the actual damage on that side of the ship.

## Sound

The TV plays the sound for the room. In a browser room, choose **Enable sound** on the TV first. In each display’s **Effects** tab, **Sound on main TV** is on by default. Turn it off to silence that display during tests and missions. **Settings → Sound mix → Ship effects** controls the volume. The red alert horn follows the klaxon setting.

Port sounds come from the left speaker, starboard from the right, and aft hits follow the window position. A hit, breaking glass, a flying cover, an electrical arc and a pipe vent have different cues. Two displays showing the same event share the sound. The standalone projector check and the receiver itself stay silent.

## Damage and repairs

**Damage** runs in one continuous 21-second take. The view outside keeps the same camera, even while a live mission is running. Test damage fades back to the ship’s actual condition. It never changes the simulation. At 1.15 seconds the shields catch a shot. On the three-port and long projection presets, the hits at 3, 6.1 and 9.3 seconds break the glass and open successively larger panels. A fourth hit extends an existing break. At 14.7 seconds repairs begin. The wiring reconnects, the fire dies down and a sleeve seals the pipe. The pressure needle returns to normal and the indicators turn green.

Projectors default to **Panels → After repairs → Leave exposed**. Broken covers stay off and hinged covers hang open. The repaired equipment dims to **78%** and remains visible for the rest of the mission, including after a reconnect or in replay. Adjust **Repaired brightness** for the room. A later hit can damage the same equipment again. The preview resets when it ends.

Choose **Refit covers** to have the lids close and fade to a faint seam after repairs. Set **Repaired seams** to 0% for solid black. A modeled wall always closes the covers and keeps them visible.

In a mission, hull repairs from docking or a GM restore the bays as structural damage falls. Repairing an unrelated subsystem leaves them alone. A new break gets a random pattern, shared by receivers and saved for replays. Further hits extend it. Epsilon draws in about 10% of the outer cracks on full hull repair. Repeated repairs at full health leave the remaining break intact.

When the ship is destroyed, the damaged glass and opened panels stay visible while the crew waits for another ship. A reconnected display recovers the same cracks. On respawn or transfer the windows follow the ship now on the TV, including any damage it already has. A ship that has yet to launch starts in empty space.

Scenario authors can set `glassRepair` on the scenario or `engine.state.player.glassRepair` on the ship during setup. Use `0` for permanent fractures, `0.1` for Epsilon’s default or `1` for fully regenerating laminate. **Effects → Preview self-healing glass** demonstrates the full repair on one screen without changing the live ship. The calibration pattern is repeatable for comparing settings.
