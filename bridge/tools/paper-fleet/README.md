# Paper Fleet

Build a short escort mission by editing a radio encounter. Rook demands a passenger list. The crew can disclose it, challenge the threat or try to run. A damaged freighter still has to survive long enough to jump.

## Try it

1. Open [index.html](index.html) locally in a browser. The entire editor is in that file. No server, provider key or build step is needed.
2. Edit the hail, choose two or three replies and assign a consequence to each. Test the results in **Try a reply**. On the patrol decision, pick a fixed outcome, a human GM or a single AI choice. The latter two use your fallback after 15 or 6 simulation seconds respectively.
3. Use **Save project** for editable JSON. Use **Export Lua** for a playable mission. In the bridge lobby, open **Lua missions → Import Lua**, choose the exported file, start the mission and hail Rook from Comms within 90 seconds.

The starting project uses a scripted patrol response and ordinary reply buttons. [The default Lua export](scenario_paper_fleet.lua) is ready to import. The editor understands its own encounter template and project JSON. It cannot turn arbitrary Lua into a diagram.

## Try the hints

Use **Open project** to load [rook.json](rook.json). This example enables the optional officer preset and gives all three replies public prompts. The patrol remains scripted. Enable **AI character hails** in the installed host’s mission settings to interpret paraphrases. Rook uses the authored text and cannot request GM actions. Confirm the suggested reply or tap **Replies** to choose directly.

For a separate AI decision about the patrol, pick **Ask AI** in the editor and enable branch decisions in mission settings. Only a challenge can trigger that choice. The script supplies both outcomes, handles timing, spawns any ships and checks survival. With AI disabled the original controls and scripted fallback still work. The preview runs locally. Using an actual provider in the game can incur charges.

See the [Lua officer guide](../../docs/agent-hails.md) for the underlying calls. From `bridge`, run `node --test test/paper-fleet.test.js` to check the editor’s generated Lua in the game.
