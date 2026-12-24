# EmptyEpsilon Lua mission compatibility

The bridge runs mission Lua against its JavaScript simulation using a sandboxed Lua 5.4 interpreter (Wasmoon 1.16.0). The API is derived from the supplied EmptyEpsilon source. Ship templates, model definitions, stock helper scripts, and the science database come from that source tree. Original mission initialization, update loops, closures, scripted comms, objectives, and GM functions execute in Lua.

The simulation approximates the native game engine and provides its own rendering and crew interfaces. Compatibility varies with the mechanics and engine features a mission requires. The integration tests exercise all bundled mission entries, representative native gameplay actions, selected mission endings, and checkpoint restoration. Complete playthroughs of every branch of every mission have yet to be verified.

For optional AI, see [Lua character hails and branching decisions](agent-hails.md). `EEAI` is an extension of the Web bridge. Existing scripts can keep using the standard communications functions.

During assisted hails, Comms can show [hints from the active reply menu](agent-hails.md#hints-on-comms). Use `addCommsReply(label, callback, {hint="Ask for more time"})` to give a short public cue for an ambiguous label.

## Importing a mission

In the lobby, open **Lua missions** on the admin phone or **EmptyEpsilon missions** on the TV. Search for a bundled title or filename, or tap **Import Lua**. Select the UTF-8 `.lua` mission and any custom helpers together. Use **Folder** for a directory tree so relative `require()` and `Script():run()` references can resolve. Only Lua files are transferred. You can select up to 160 files totaling 24 MiB. Keep the phone connected until the mission settings appear, then choose the options and tap **Start mission**.

The TV or a connected admin can add scripts only in the lobby. An installed host keeps the package in its local database. In a browser game the host stores it in IndexedDB where available. Clearing that browser’s site data removes the local library. Keep a separate copy of your mission.

The library recognizes conventional `scenario_*.lua` entries and additional campaign scripts with initialization functions. It reads leading `Name`, `Description`, `Type` or `Category`, and `Setting[]` comments to populate the mission menu and options. The selected setting values and random seed are available to mission Lua. Existing stock helper scripts are supplied automatically. A selected custom helper with the same relative name overrides its stock equivalent within that import.

The import contains Lua source only. Custom external resource files, extra meshes, textures, sound files, locale catalogs, binary Lua chunks, native C++ extensions, and other installed mods are outside the imported package. A mission can reference existing bundled resources by their original names. Asset references unavailable in the bundle may fall back to existing artwork or produce a diagnostic.

`setScenario()` may switch to a known bundled mission or a named entry in the current imported campaign. File discovery is limited to those entries. Imported filenames are virtual relative paths, and the host loads no remote helper URLs or arbitrary local paths named by a script.

Five bundled scenarios currently offer a corrected edition. This uses a documented source diff at load time and defaults to enabled for these bundled entries only. Choosing **Original source** runs their original bytes. User-imported Lua always uses the selected source without automatic corrections. [Optional correction details](../legacy/patches/PATCHES.md).

## Music and script audio

The TV handles the soundtrack automatically, as in the native main screen. Its Classic estimate follows `src/threatLevelEstimate.cpp` and the original high and low thresholds. The JavaScript version estimates nearby collisions by position, derives recent shield hits from events and uses simulation time for smoothing. Different contacts and timing can change when a track switches.

Scripts can call `playSoundFile("sfx/laser.wav")` or name a bundled scenario recording or music track relative to `resources/`. The TV receives a rolling history of 32 cue IDs. It plays short effects directly, queues spoken lines in order, and lets a final dispatch finish after victory. The host does not replay missed sounds after a long disconnect. Restoring a session reconstructs the adaptive score from game state. The exact random playlist order and offsets are not recorded. To turn down the score while keeping radio instructions clear, use **Settings → Sound mix → Music**.

## Supported scripting APIs

For custom combat visuals, see [per-ship shields and explosions](combat-styles.md). The TV extensions `setShieldStyle()` and `setExplosionStyle()` work independently. Missions can leave either setting automatic.

The compatibility layer implements the legacy chainable entity methods and a native-style `entity.components` interface. It uses live simulation state for mapped components. Custom script tables, functions, entity fields, and per-entity callbacks retain their Lua identities across events. Pre-ECS `entity.typeName` reports the object class, while `entity:getTypeName()` reports the vessel template or custom designation.

| Area | Available behavior |
| --- | --- |
| Scenario lifecycle | `init`, `update(delta)`, `getScenarioTime`, `getScenarioSetting`, `getScenarioVariation`, script pause/unpause, campaign transitions, `globalMessage`, `setBanner`, `victory` |
| Lua modules and scheduling | Virtual `require`, private child `Script()` environments with variable passing, `startThread` and `yield`, bounded `toJSON` and `fromJSON`, script storage |
| World queries | Native-style entity handles, `createEntity`, component queries, position and radius queries, faction relation queries, sector coordinates, zones and distance helpers |
| Ships and stations | Player and CPU ship creation, templates, ship classes and designations, faction, reputation, callsigns, hull and shields, docking bays and ports, energy and weapon supplies |
| Movement and weapons | NPC orders, helm commands, impulse, warp, jump, combat maneuvering, dynamic beam and missile equipment, frequency calibration, projectile and collision interactions |
| Engineering and science | Ship systems, power, coolant, heat, damage, repair crew, native scan states and descriptions, radar signatures and radar blocking, probes, hacking and waypoints |
| Terrain and effects | Asteroids, nebulas, planets, gravity sources, wormholes, mines, warp jammers, pickups, zones, and bundled effect and skybox references |
| Communications | Scripted station/ship functions and separate comms scripts, interactive replies, player and GM chat state, ship logs and broadcast messages, custom mission controls |
| Multiplayer | Multiple player ships, crew position queries and transfer, new-player callbacks, control codes, faction-sensitive victory, and allowed crew positions |
| Game master | Scripted buttons, point-click callbacks, selected-entity handles, messages, and typed creation/edit/order/removal actions. Native export helpers can inspect mapped ECS fields. |

The original Lua API implementations in [scripts/api/entity](../../scripts/api/entity/) and [scripts/api/gm.lua](../../scripts/api/gm.lua) supply additional helper methods. [src/script.cpp](../../src/script.cpp) defines native globals and command bindings, [src/script/components.cpp](../../src/script/components.cpp) defines exposed component members, and [src/script/enum.h](../../src/script/enum.h) defines the enum string representations.

Many mapped component fields can be read, written, assigned as nested tables, and iterated. Some rarely used configuration or render-only fields are retained as metadata without full simulation effects. The generic component interface is not a complete implementation of arbitrary SeriousProton extensions. Existing native asset and template names are supported, while authoring and registering arbitrary new model or ship template definitions at scenario runtime has limited support. Mission translations currently use the authored English strings and basic English plural selection.

## Resource limits and isolation

The interpreter exposes standard base, table, string, math, and UTF-8 library functions with integrity and size limits. Private coroutine support backs `startThread` without exposing the unrestricted coroutine library. Host functionality is available through specific game operations that return primitive values and Lua tables.

Imports run without filesystem, operating system, network, package-loader, debug, JavaScript interop, or binary-code execution APIs. Text dependencies resolve only from the selected package and bundled script library. A script requesting an unavailable helper receives a filename-specific diagnostic.

| Resource | Limit |
| --- | --- |
| Imported package | 160 Lua files; combined virtual script catalog 240 files and 24 MB of source |
| Single source file or string crossing the Lua boundary | 1 MB |
| Lua heap | 96 MB per runtime |
| Initialization and first positive update | 300 million instructions, 12 seconds of wall time, up to 1 million host calls per event |
| Human GM actions and player creation | 100 million instructions, 5 seconds of wall time, up to 500,000 host calls per event |
| Other subsequent events | 8 million instructions, 250 ms of wall time, up to 60,000 host calls per event |
| Concurrent scripted threads | 128 |
| World contacts and separate decorative objects | 8,192 each, with at most 20,000 creations over the scenario's lifetime |
| Explicit ECS data | 32 MB total; 128 KB per component |
| Script data storage | 1 MB |
| Script callback journal | Up to 1 million events, 200,000 distinct host-read keys, and a 96 MB estimated journal budget |

Additional limits cover string pattern complexity, large table operations, JSON serialization, GM functions, larger communications menus, and custom controls. Up to 256 scripted replies and 120 custom controls per ship are allowed, with 4,096 controls per mission. Limits are enforced even when Lua uses protected calls to handle ordinary script errors. Very large or unusually expensive missions may reach the limits.

Syntax, missing dependency, and initialization errors prevent starting a mission. Fatal resource-limit errors stop the runtime with an actionable diagnostic. Ordinary comms, entity, and GM callback errors are recorded without automatically ending the mission. As in the native main update loop, five consecutive ordinary update errors disable further main-script updates while retaining diagnostics. Successful updates reset this counter.

## Saves and deterministic replay

A save combines the authoritative JavaScript world state with the Lua event journal. The runtime reconstructs Lua locals, closures, callbacks, child scripts, and scheduled threads by replaying recorded events and host-query results. World writes are suppressed while rebuilding the script state, because the save already contains their consequences. The journal compresses repeated inputs and events and checks the read stream and deterministic random state for divergence.

Replay assumes the same mission source, bundled helpers, correction edition, selected settings, and compatible engine implementation. It may take time to rebuild a long or large mission. Changes to source or bridge semantics can make an old checkpoint diverge. The seeded Lua RNG is deterministic for this simulation, but its specific random sequence and entity iteration order need not coincide with another native EmptyEpsilon process.

Script storage supports bounded serializable data; live Lua function references remain private to their running interpreter. Closures are rebuilt by replayed script execution rather than exported as executable Lua bytecode.

## Known scenario-source issues

The supplied scripts include a few documented faults for which optional corrected bundled editions are available. Their original versions retain the original behavior.

- `scenario_20_training1.lua` uses an integer format conversion for the elapsed-time string returned by `formatTime` near line 109. At times containing a colon, the completion message raises an error.
- `scenario_24_iris.lua` creates a WarpJammer without a faction near line 1357 and indexes `warp_jammer_info` using its nil faction at line 1364.
- `scenario_57_shoreline.lua` can generate more patrol followers than its formation table supports under Quixotic settings. The fault is at the table lookup near line 5824.
- `scenario_60_captureFlag.lua` assumes the Zebra referee station has a goods inventory in its undocked comms near line 5795. A missing inventory raises an error.

Other observed authored behavior remains unmodified. Payload's damage-aggro helper uses the misspelled faction `Humany Navy` at lines 491–492, so that comparison does not match Human Navy. Payload and Broken Glass use docking state 1 to mark traffic as docked, though the current API distinguishes 1 (approaching/docking) from 2 (docked). Kessler's escalation near line 276 attempts to stock an ANT 615 before giving it missile tubes, so those initial stock changes have no effect with the current native component API.

Unknown missions may contain similar assumptions, depend on an older native release, require unavailable resources, or reach unimplemented parts of the JavaScript engine. A successful import and initial update do not establish that all possible objectives, communications branches, and endings will work.
