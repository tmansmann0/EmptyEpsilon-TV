# EmptyEpsilon TV for Android

This build hosts the bridge on the device, including the bundled Lua missions and their game assets. It works offline on Android 11 or newer with an up-to-date Android System WebView.

On the AYN Thor, enable both panels in Android and launch EmptyEpsilon TV from the top screen. The top screen shows the mission lobby and viewscreen. The lower screen has all six LCARS stations, a station picker, and mission-specific commands. Helm and Weapons split their controls into two banks so the scope and touch controls can stay usable together.

On a one-screen device, use **Controls** and **Viewscreen** to switch. The two views share the same running mission.

On the Thor, use the D-pad and A/B to operate menus, and the shoulder buttons to switch stations. Tap the gamepad icon on the bottom screen to see the controller guide and try inputs without moving the ship. Turn on **Flight Assist** in that guide to use steering, aiming, shields and missiles at every station.

**Settings → Experimental → Qwen Voice** is off initially. When enabled, NPCs use randomly assigned 3D callers and one of the nine preset voices in Qwen3-TTS 0.6B CustomVoice. The two quantized model files download once (860 MB). Comms shows download and synthesis status. An open hail can speak its latest line when the model becomes ready. Choose **On screen** to see the 3D caller.

## Play online

Open **Connect to lobby** on the top screen. Choose **Host online** to run the room on the Thor and share its crew room code or invite. Web and Android players can join the same room.

- **Join as crew** uses the ship’s crew room code. Choose your station on the lower screen. The host can pair the Thor’s upper screen as a viewscreen.
- **Join multiplayer** uses the code from the host’s **Multiplayer** lobby. Choose an available ship on the upper screen, or add a ship there if the mission allows it. Use the lower screen to board its crew.
- **Connect display** uses the host’s room code to request a paired upper screen.

For an online ship-to-ship voice call, grant Android microphone access when starting or answering the call at Comms. Text chat also works through the room relay. Select **Return offline** to go back to local play.

## Compare 3D and Tactical at 1080p and 60 fps

On the Thor hosting the mission, open **Settings → Test 1080p / 60 fps**. This selects High quality, 100% render scale, MSAA off, and the detailed Performance HUD on this device. Run the same mission with **Front** and **Tactical** views for at least 10 seconds each. During the test, Tactical is a flat chart and stops 3D draws. Copy the results from **Settings → Local diagnostics → Copy report**. The report keeps the comparison samples and shows the actual resolution, frame rate, and frame times for each view. Use **End test and restore graphics** to return to your usual settings.

If the app exits, reopen it and copy the report. It contains recent WebView exits, graphics failures, the last uncaught Java stack, and any previous process exit reasons Android made available. Hold the physical Back button to open diagnostics when a web screen is unavailable. The report stays on the device until you copy and share it.

## Build an APK

From the repository root, install locked dependencies with `npm ci --prefix bridge` and `npm ci --prefix bridge/site`. Set `JAVA_HOME` to JDK 17 and `ANDROID_HOME` to an SDK with platform 34, Build Tools 34.0.0, NDK 27.2.12479018 and CMake 3.31.6. The build pulls pinned qwentts.cpp source and compiles its runtime for arm64 and x86-64. Set `QWEN_RUNTIME_SOURCE` to reuse an existing checkout at the pinned revision.

```sh
bridge/android/build.sh
```

The script writes a signed test APK and SHA-256 file to `bridge/dist/android`. It keeps its test key there so later test builds can install as updates. For a release build, provide `ANDROID_SIGNING_KEYSTORE`, `ANDROID_SIGNING_ALIAS`, and `ANDROID_SIGNING_PASSWORD`. If the key has a separate password, set `ANDROID_SIGNING_KEY_PASSWORD`.

On a device with USB debugging enabled, install the test build with `adb install -r path/to/EmptyEpsilon-TV-VERSION-android-thor-test.apk`.
