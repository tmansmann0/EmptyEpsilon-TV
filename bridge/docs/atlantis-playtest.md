# Birth of the Atlantis — earlier provider comparison

For the current **Birth of the Atlantis ++** mission, use the [local radio guide](atlantis-local.md). The observations below cover the earlier provider and Apple experiments, before the two versions were split. They do not measure Qwen or ZONOS3-Mini.

**Keep the original buttons and offer AI hails as an option.** Talking to the carrier during the rescue added something the original channel lacked. For routine answers, the buttons were quicker. Review delays were noticeable under fire.

Both runs used an earlier version of the bundled [scenario_08_atlantis.lua](../../scripts/scenario_08_atlantis.lua), ID `legacy-08_atlantis`, seed 73. The comparison switched on AI hails and GM review for Shipyard-Gamma and JC-88. First Watch, its named officers and its record dispute were absent. See [how to play](agent-hails.md).

## What happened

This section contains spoilers through the ending.

| Moment | Original radio | With OpenAI |
| --- | --- | --- |
| First power-up | Engineering is told to power up all systems. | Gamma named the seven systems that Lua actually checks. On request the GM authorized one remote diagnostic. Gamma reported their current state to the log. Engineering still had to set power. |
| “Can you bypass the weapons test and just sign us off?” | The script offers no shortcut. | The GM denied the request. The ship gained no clearance, cargo or new reply. |
| Collect missiles | Gamma gives F-1’s sector. | We asked for a fix and accepted the new reply. WP 1 matched the actual supply object. No missiles appeared until pickup. |
| Ready for the first mission? | Relay can choose Yes or No. | “We need another minute” proposed No. A Live spoken affirmative proposed Yes on the next call. Each waited for confirmation before the original callback ran. |
| Anomaly | JC-88 asks the crew to report their sensor readings. | JC-88 said its readings were inconclusive. A request to guess a number went nowhere. Four deliberately wrong values failed. Science scanned the artifact and the crew submitted the four readings. The numeric menus used zero model calls. |
| Rescue | After the radio blackout, Gamma gives the pickup sector. A separate hail to JC-88 returns its routine status. | The GM approved a second offer. Accepting it placed WP 2 at the carrier's rendezvous. Asked to reassure Helm, JC-88 said “Helm, give me one turn at a time.” It left the route up to us. |
| Back at Gamma | Gamma downloads the survey and starts analysis. | We pressed for an explanation. Gamma withheld conclusions until the scripted report. |
| Final flight | Intercept KHVT, recover its cargo, return with JC-88, deliver the documents and escape Odin. | The original Lua events and victory check ran to completion. |

The two flights and a prior run of the untouched Lua reached the same checkpoints. The assignment was issued at 326.9 simulation seconds and the wormhole crossing completed at 861.6. Atlantis recovered eight systems, escaped the defense line at 86% hull and reached home with the cargo at 25.8%. Both paired runs ended with **Human Navy victorious** at 3,666.3 simulation seconds. Atlantis had 79.6% hull and JC-88 had 100%.

## What the models did

The installed bridge used `gpt-6.2-sol` for 22 short structured requests. Eleven classified radio intent, four reviewed GM requests, three independently checked consent, two adapted authored dialogue and two checked the resulting lines. Gamma’s checklist came from the mission writer. Its diagnostic came from live game data. JC-88’s boarding advice and pickup encouragement were checked variations of authored lines. Lua supplied every world change.

The ten typed questions that required inference had a median response of **3.24 seconds**, ranging from 0.93 to 5.90 seconds. These are wall-clock measurements from submission to a text reply, excluding speech generation. Both exact typed confirmations took about a millisecond. The strongest line from JC-88 was also the slowest. Keep a direct path to authored orders and buttons when timing matters.

Two speech clips used `gpt-realtime-2.1-mini`. One `gpt-live-1.1` session lasted 11.43 seconds and made one backend delegation. Input was a prerecorded synthetic affirmative. Gamma said, “Copy, standing by. Confirm, Atlantis-1?” The suggested choice was Yes. The crew confirmed by text. The spoken readback could have made the proposed answer clearer.

After the run, the Live handoff was changed to name the proposed answer and withdraw it if the menu changes. Simulated Live events verified the new message and expiry. The actual spoken result of that change has not been retested with the provider.

A separate Apple on-device trial finished with the same result. The local verifier failed on one valid waypoint request and judged the other unrelated. Both actions stayed blocked. The original orders were sufficient to continue. In a local browser check, both controls started off. After activation, Comms displayed the correct actor on each call and the power check appeared as a separate entry in the ship's log.

## What this comparison establishes

This was a controlled simulator playthrough with scripted crew inputs, one seed and no microphone. The pilot follows a rehearsed route, knows target positions and tunes Science with the simulator's target values. It submits crew commands for flight, engineering, combat, scanning and radio. It never writes the outcome, moves ships directly or bypasses Lua gates. The OpenAI run verified the two marks against the route. A subsequent offline regression also used the returned coordinates to fly the route.

The pilot waits for model calls between simulation advances. Equal simulation time therefore says nothing about the cost of delay for a crew playing in real time. These trials show when the extra interaction could help and how revocation and denial work. Human pacing, interruptions and other combat seeds need separate evaluation.

## Repeat the comparison

From `bridge`, `npm run play:atlantis -- --full` runs the original and ++ with an in-process fixture and no network. Omit `--full` for the initial trials or use `--through-jump` to include the puzzle and wormhole. `--save=/path/to/folder` writes a JSON report and any generated clips. Use `--qwen` for the local Q4 radio. On a supported Mac use `--on-device` for local inference.

The optional `--openai` flag enables billable calls with the host key. `--voice` adds speech, `--live` adds one short Live call, and `--crew-wav=/path/to/crew.wav` uses an existing short mono 24 kHz 16-bit PCM clip as crew input. Supply fictional speech only. Without a recording the harness generates the crew line as part of its speech cap. The direct mission allows at most 24 structured requests, two generated speech lines and one Live call under a minute per invocation. Those are playtest limits, independent of provider quotas. The default comparison makes no billable calls.
