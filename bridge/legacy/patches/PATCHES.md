# Bundled scenario corrections

The original scripts under `scripts/` are the source for the stock edition. The five bundled missions below use these corrections by default. Each patch applies only to the matching original source. Imports always run as supplied, including imports with a stock filename.

| Patch | Original defect | Correction |
| --- | --- | --- |
| `scenario_20_training1.patch` | Training Cruiser's `finished` formats the string returned by `formatTime(timer)` using an integer conversion. Times containing a colon raise an error after setting the finished flag. | Use a string conversion so the authored completion message appears at any elapsed time. Translation catalogs may need the corresponding message format updated. |
| `scenario_24_iris.patch` | Iris creates an additional defense WarpJammer without a faction, then indexes `warp_jammer_info` using its nil faction. The current WarpJammer constructor has no faction component. | Assign the new jammer to Independent explicitly, preserving the neutral device and its existing identifier prefix. |
| `scenario_48_visitors.patch` | Unwanted Visitors queued an assignment table as a clip name. Queued dialogue could play after Voices Off, and endings could freeze the queue before a closing line. | Pass the selected clip, clear pending dialogue when voices are disabled and send final farewells or warnings before ending the mission. |
| `scenario_57_shoreline.patch` | Quixotic patrol generation can produce more than seven followers. The script logs that situation but indexes a formation table that ends at seven. | Generate a circular formation for over-limit patrols with the existing approximate 800-metre spacing. Preserve the authored formations for two through seven followers. |
| `scenario_60_captureFlag.patch` | Zebra is inserted into the station list without a goods inventory. Undocked comms and station knowledge loops assume every station has goods. | Skip absent or empty inventories. Stations with stocked goods keep their original trade and information choices. |

The original mission scripts and metadata remain intact. Run `node bridge/tools/verify-missions.mjs --raw` to exercise the bundled originals without these corrections.
