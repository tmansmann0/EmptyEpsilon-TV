# Lua officers and branching decisions

**Lua owns the mission.** A writer can ask for a single choice or cast one officer on a ship or station. Nothing here starts a roaming captain, gives a model helm control or lets it run code. AI hails and GM review both start off. The standard radio menus still work.

## Play Birth of the Atlantis ++

The [original Birth of the Atlantis](../../scripts/scenario_08_atlantis.lua) is unchanged. [Birth of the Atlantis ++](../examples/scenario_atlantis_plus.lua) loads it and adds a distinct radio story for Shipyard-Gamma and JC-88. Both use the original flight and victory checks.

1. Follow [local radio setup and the six-station rehearsal](atlantis-local.md). Run `npm start` in `bridge/`.
2. Choose **Birth of the Atlantis ++** on the TV and join as **Comms**. The first crew member is the admin. Wait for **Officers ready**. Open **Tune the radio** to adjust pace, voice and GM assistance.
3. Answer Gamma. **Hints** shows what you can talk about. Ask “Which systems do we need at full power?” With GM review enabled, ask “Run a power check now and send the list to our log.” The check reads the same seven systems as the undocking gate. Engineering still has to power them up.
4. After clearance, ask Gamma for a waypoint to F-1's drop. Accept **Mark F-1's drop** to add it to the plot. Ask JC-88 how the docking couplers work. At the end of the trials, try “We need another minute.” Confirm the suggested reply or choose one yourself.
5. Later, when Gamma reestablishes contact behind the defense line, hail JC-88 for a pickup waypoint. The carrier can mark its rendezvous. Your crew has to find a way through. Directions, sensor values, flying and fighting remain crew responsibilities.

The [playtest notes](atlantis-playtest.md) include spoilers, comparisons and limitations. Run `npm run play:atlantis -- --full` from `bridge` to repeat both flights offline. [First Watch](../examples/scenario_atlantis_watch.lua) is a separate example with additional characters and a disputed flight record. It installs its own actors and permissions.

### Installed host with a provider for other missions

These controls apply to other scripts with opted-in actors. The ++ mission on the normal installed host always uses its local radio or written replies.

Run `npm start`. Add `OPENAI_API_KEY` or `OPENROUTER_API_KEY` to the host's ignored `bridge/.env` file before starting. Choose the text, playback and Live providers in **Settings**. See the [host and recording guide](host.md) for the complete configuration and data retention details.

- **Voice playback** uses the selected speech model to read the officer's words. You can type or dictate. The active TV ship owns the shared speaker and microphone. Other crews can use independent text conversations.
- **Live two-way voice** is optional. Select **Live** during a call to start microphone audio. The Lua default is `gpt-live-1.1`, configurable via `LUA_LIVE_MODEL` or the shared `LIVE_MODEL`. The streaming voice delegates to the host officer. The same rules for choices and GM permission apply.
- The non-streaming path can check a line before displaying and reading it. A Live voice can ad-lib before a delegation returns. Treat the written choices, dispatches and actual ship state as authoritative. For critical dialogue, set `verbatim=true` to use the written text and speech playback with Live disabled.

Provider calls may cost money. A conversational turn can use several requests for interpretation, a private GM decision, independent consent checking or dialogue review. `AGENT_TURNS` sets the host's inference budget, 80 by default. Generated speech has a separate clip limit. Live audio has separate usage and a ten-minute session limit. Closing a channel stops further interaction. A model timeout, a lost link or an exhausted budget leaves written replies usable.

A provider may receive dialogue, actor instructions, authorized facts, recent observations and, for GM review, a private mission brief. Voice services receive enabled audio or text. Host recordings include gameplay, transcripts and active microphone audio. Keep credentials and personal data out of missions, prompts and voice alias names. Use scripts from authors you trust. Review what a script sends through `EEAI` before enabling AI.

### Local Mac playtest

Run `npm run start:local-officers`. Open [the TV](http://127.0.0.1:8091/tv) and the crew URL printed in the terminal in a second tab on this Mac. Birth of the Atlantis ++ is preselected. This special development command substitutes the Apple runtime for Qwen. Use **Settings** to switch on the two features, or open the mission settings from the title. Stop the host with Control-C.

This optional development host uses Apple Intelligence through the Foundation Models framework and macOS speech voices. It needs an available system model and Swift command-line tools. It binds to loopback, ignores cloud keys and offers typed dialogue with voice playback. Its two stock speech voices are stand-ins. Dictation and Live are unavailable here. The ordinary installed host and browser edition do not need Swift.

### Offline and browser-only sessions

With AI off, `EEAI.choose` delivers its fallback on the next simulation step. A cast actor keeps the original Lua hail and menu. Previously accepted actions persist because they are real mission events. The static browser host never needs a provider key. To use the optional model features, use an installed host.

## Start with one decision

Use this inside a mission function or trigger. The callback is asynchronous even in offline play. Recheck that its subjects still exist and the current phase still permits the result.

```lua
local token = EEAI.choose({
    id = "pilot_response",
    question = "Should the pilot wait for an escort or return to the yard?",
    options = {"hold", "return"},
    context = {cargo = "medical", escortInRange = false},
    fallback = "hold", timeout = 6
}, function(result)
    if not pilot:isValid() or not yard:isValid() then return end
    if result == "return" then pilot:orderDock(yard)
    else pilot:orderIdle() end
end)
-- If the scene ends before the callback, use EEAI.cancelChoice(token).
```

Supply 2–24 distinct option IDs, a fallback in that list and a unique pending request ID. IDs use letters, digits, underscores or hyphens, up to 64 characters. There can be 16 pending requests, with two in flight. The timeout is 0.25–30 simulation seconds. Canceled choices never call Lua. Late or invalid results cannot override the fallback.

## Give a contact autonomy

In an existing `init`, after creating the contact and its normal comms function, add the following.

```lua
EEAI.giveShipAutonomy(carrier, {
    name = "Captain Mire", race = "osari", background = "cuf", seed = 82,
    persona = "A patient survey pilot who counts every passenger twice.",
    goal = "Get the survey team home.", backstory = "You trained the launch crew.",
    script = "Offer only the current route. Refer requests for a recovery marker.",
    testimony = {{
        topic = "Who trained the launch crew?",
        hint = "Ask about the launch crew's training",
        line = "I did. They still count heads twice before they leave."
    }},
    voiceRef = "survey", canAskGM = true,
    refusal = "I can't clear that. Our standing orders still hold."
})
EEAI.setContext(carrier, {manifest = "sealed", launchAvailable = true})
```

`giveShipAutonomy` returns the contact. An empty preset uses a repeatable seed derived from the mission seed and contact. A fresh unseeded mission gets a new seed. Use `race`, `rig` or `species` for the same field. `background` selects a set, such as `navy`, `tsn` or `cuf`. `backstory` is the role's history. `character` selects a [catalogue character](../client/peoples/catalog.js) such as `purdue`. The [character generator](../client/npc.js) selects a compatible face, name and stock voice from the available race and presentation data. Set `voice` to a supported stock voice ID to override the default.

For a custom voice, set a host alias like `HAIL_VOICE_SURVEY=voice_…` to an approved voice ID for that OpenAI project. In Lua use only `voiceRef="survey"`. The host resolves aliases for direct OpenAI speech and Live. Other routes use a stock voice. Lua cannot read a file, fetch a URL or supply a credential through this field.

- `EEAI.setScript(contact, text)` replaces the officer's standing instructions.
- `EEAI.setContext(contact, table)` **replaces** the supplied facts. Include only information that actor should know. Send updates at meaningful changes, since changes invalidate outstanding decisions.
- `EEAI.setTestimony(contact, answers)` replaces up to 12 topic and line pairs. Matching a topic returns the exact authored line. Set `improvise=true` on an individual entry to allow one short variation and a continuity check. A failed check restores the original wording.
- Automatic observations cover the contact's own situation, caller, nearby visible traffic, recent hits, the current radio exchange, current choices and recent conversations with that crew. Different officers don't share private transcripts. A dispatch that both should know belongs in both contexts.
- `EEAI.setGMAccess(contact, true)` or `false` updates permission. `EEAI.stop(contact)` removes the preset. Recasting replaces the old script, memory and permissions. If the original comms callback refuses the hail, that refusal stands.
- `EEAI.setHailEnabled(contact, false)` suspends the officer and withdraws offers, preserving memory. Resume with `true`. Atlantis uses this during the radio blackout. A `greeting` can open a channel for a contact with an empty comms script.
- `asides=false` keeps written orders free from extra remarks. `readbacks={["Yes."]="I copy affirmative. Confirm?"}` changes the request for confirmation when the officer interprets a paraphrase. Keys must match the actual reply labels.
- `verbatim=true` restricts dialogue to authored transmissions, testimony, choices and fixed responses. Otherwise improvised lines get a second continuity check. This helps catch invented information and is fallible. The model never supplies executable code.

Exact reply labels go through the existing Lua callback. A paraphrase is a suggestion until the crew confirms it or taps the actual reply. Numeric-only menus accept the crew's value directly and ask for confirmation of spoken English digits. They never send a request to infer a puzzle answer.

## Hints on Comms

To try this visually, use the [Paper Fleet encounter editor](../tools/paper-fleet/README.md) and open the included `rook.json` project.

During an assisted hail, read **Hints** and speak or type in your own words. Tap **Hints** again to hide them. **Replies** opens the current Lua buttons. Switching views is local to the phone. It keeps the draft, sends nothing and makes no model request. The original buttons appear automatically for confirmations, approved GM offers and numeric readings. Scripted play keeps its existing menu.

The guide reads only currently available reply labels. It recognizes common commands such as “Report status” and keeps unfamiliar labels intact, including prices. When two menus say “Yes” and “No” in different situations, give each reply a short public hint. The optional third argument leaves the callback and its label unchanged.

```lua
setCommsMessage("Are you ready for departure?")
addCommsReply("Yes.", function()
    setCommsMessage("Stand by for the departure signal.")
end, {hint = "Report ready for departure"})
addCommsReply("No.", function()
    setCommsMessage("Hail us when you're ready.")
end, {hint = "Ask for more time"})
```

An officer can also publish a `hint` on an entry in `testimony` or `EEAI.allowGM`. This works even on a channel with no menu. A GM request appears only while the officer has permission, review is enabled and the action is available. A hint grants no permission. Keep the wording public and within 120 characters. The guide never reads the contents of a callback, a private topic, an answer or a GM brief. Replace testimony and revoke actions as the situation changes.

## Grant a GM a specific power

The host switch, the officer's permission and an active registration must all agree. Register only safe actions, near the phase that allows them. The private brief goes to the GM only. Use `request` for the public scope the NPC should recognize.

```lua
EEAI.setGMBrief("Protect the survey. No gifts, shortcuts or changes to the objective.")
EEAI.allowGM(carrier, {
    id = "mark_site", mode = "offer",
    hint = "Ask for a recovery marker",
    request = "Arrange a marker for the recovery team.",
    brief = "One marker at the approved recovery site. Never waive a scan.",
    veto = {"no marker", "without a marker"},
    label = "Mark the recovery site",
    line = "I can mark the site. Science still has to scan it."
}, function(source, target)
    if source ~= player or target ~= carrier or not recoveryOpen then
        setCommsMessage("That window has closed.")
        return
    end
    Artifact():setPosition(siteX, siteY):setCallSign("Survey marker")
    setCommsMessage("The marker is away.")
    addCommsReply("Who will collect it?", function()
        setCommsMessage("The survey team. Keep the approach clear.")
    end)
end)
-- When the recovery window closes, call EEAI.revokeGM(carrier, "mark_site").
```

An **offer** adds one or two approved alternatives to the current hail. The player chooses before anything runs. The choices expire after 120 simulation seconds. An **act** can run its callback immediately after GM approval and independent verification of an explicit order. Reserve it for low-risk actions. Both routes use host validation and a single-use Lua callback with the original caller and target. Put every consequential check in Lua too.

An optional `followUp` field in the officer preset grants one scoped clarifying question during a call. A reply within 90 simulation seconds goes back to review. `cancel` withdraws it. `veto` phrases can rule out incompatible actions. They are literal checks and cannot establish consent. Each contact can have 12 registered actions, with at most four consumed per actor and twelve across the mission. The GM can deny the request, ask, assemble a new choice or invoke a permitted action. No model can name arbitrary positions, send unregistered commands, read the whole game state or execute generated Lua.

First Watch shows how to make a branch matter. Gamma can release a recorder, its placement opens a new capability on a different ship, and Bell can dispatch a vulnerable tender. A real Science scan and physical collection determine what survives. The later debrief checks that record before permitting a new statement. The original plot, damage, cargo and victory rules continue to run.

For the bridge-specific `EEAI` extension, guard calls with `if EEAI then … end` when sharing a script with native EmptyEpsilon. Keep a normal Lua path in that case. The bundled wrapper loads its base through the release catalogue. When importing your own wrapper, include the base Lua file and any custom helpers in the import.
