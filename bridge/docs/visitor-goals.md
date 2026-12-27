# Visitors at Flight Control

Look for the buildings with the rotating approach radar. Each has ten visitors across two floors. The three groups keep different hours, so a change of plans upstairs can lead to a chance encounter downstairs.

## What to watch for

**The wrong gallery.** A traveller rides up to meet a friend by one of the departure boards. When the traveller goes to the wrong end of the balcony, a ship spotter points out the other board. The traveller checks how far they can get before the friend leaves and the lift returns. They might walk, hurry, run or give up and send a solo picture. Watch the little figures projected above the slate. On the return trip, the traveller checks that picture and heads for the corrected meeting place. Friends who have time can change viewpoints and take turns behind the camera.

**The folded guide.** A winged route guide launches from the ticket map under the west stairs. It can take a shortcut, mistake a boarding pass or chase a camera. A regular might recognise the visitor, check passes first or decline to help. Watch the guide land in the regular’s palm and fly back to its owner. If they decline, the clerk recalls the guide and explains the route. A successful escort changes the greeting next time.

**Copy the step.** Watch the two circles on the east side. The lit circle identifies the leader, then the other dancer tries the same move. The three small lamps turn green for a match and red for a miss. A good round lets the second dancer lead. A difficult round brings a slower lesson. The spectator may join for a group routine or stay behind the camera while the pair rehearses.

After riding down, the traveller can show the picture to somebody waiting nearby. A free spectator can strike a pose for the camera. A free regular on the other side can point back to the lift. They finish their own activities before responding.

## Repeatable shots

These cues use [Open Berth](hangars.md) with scenario seed `1219`, **Orbital**, **Transit** and **Mixed**. The times are seconds on the flight-line clock. Coordinates are metres relative to the terminal’s `slot.face` in X, Y, Z order.

| Time | Terminal seed | Where to aim | Action |
| ---: | ---: | --- | --- |
| 33.44 | 2015761621 | 16, 1, −0.18 | A Human spectator joins an Osari and an Exuari dancing |
| 38.02 | 2015761621 | 18, 1.4, −0.18 | The photographer captures the trio |
| 69.23 | 2015761621 | −20.75, 6, −1.69 | The Kraylor takes a solo picture at the wrong board |
| 123.95 | 3523784096 | 5.6, 1.4, −1.67 | One Osari shows a photo and another poses |
| 127.23 | 2015761621 | −13.65, 1.45, −1.27 | The guide perches on a Skandar’s hand |
| 195.18 | 2015761621 | 9.32, 6, −1.69 | The Kraylor meets the waiting Human on the next trip |
| 205.24 | 2015761621 | 9.32, 6, −1.69 | The friends get their portrait |

## Integration and checks

[Flight Control visitors](../client/space/hangar/visitor-goals.js) occupy the original ten crowd slots per control building and share two prop batches across the hall. The host’s species list and faction determine the cast. An empty list leaves the terminals unstaffed. The schedules stay inside the terminal frontage and leave ship traffic, player controls and mission state alone.

Each group exposes `read(seconds)` for inspecting a visit. Add `visit.epoch` to an event’s `at` value to recover its station time. The gallery reconstructs the earlier meeting when planning the return. The other groups read the last round or escort result from the seed and consult the gallery’s return time. This keeps memory bounded during long runs and makes the result independent of which projector saw the encounter.

Run the focused checks from `bridge` with `node --test test/visitor-goals.test.js`. They cover the moving lift, right-hand contacts on all eight close-up rigs, wide travellers, role changes, inter-group responses, camera culling, seeking and prop budgets.
