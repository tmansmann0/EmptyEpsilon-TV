# EmptyEpsilon TV for Android

This build hosts the bridge on the device, including the bundled Lua missions and their game assets. It works offline on Android 11 or newer with an up-to-date Android System WebView.

On the AYN Thor, enable both panels in Android and launch EmptyEpsilon TV from the top screen. The top screen shows the mission lobby and viewscreen. The lower screen has all six LCARS stations, a station picker, and mission-specific commands. Helm and Weapons split their controls into two banks so the scope and touch controls can stay usable together.

On a one-screen device, use **Controls** and **Viewscreen** to switch. The two views share the same running mission.

On the Thor, use the D-pad and A/B to operate menus. The shoulder buttons cycle console pages or available stations. Tap the gamepad icon on the bottom screen to see the controller guide and try inputs without moving the ship. Turn on **Flight Assist** in that guide to use steering, aiming, shields and missiles at every station.

In flight, push the left stick up or down to adjust impulse. Releasing the stick holds that setting. An opposite input brakes to zero, then release and push again to reverse. The D-pad trims impulse, adjusts course or strafes on equipped ships, and controls lift inside a bay. Press **B** to switch the D-pad to menu focus.

Tap the station picker → **Fly a fighter** → **Fly as Helm** to enter **Single Pilot**. The same picker lets you return to your original ship and station, even when roles are locked. The lower display opens the cockpit with launch and dock controls, radar, throttle, course, shields, and missile load and fire. The controller stays bound to flight and combat across the cockpit’s pages. The same cockpit is available on a phone.

Players can change roles during play by default. To keep everyone at their assigned stations, turn on **Lock crew roles during missions** in **Mission settings** before launch or **Menu → Crew & invites** during play. Players can still switch between consoles for their role.

**Menu → Settings → Experimental → Qwen Voice** is off initially. When enabled, NPCs use randomly assigned 3D callers and one of the nine preset voices in Qwen3-TTS 0.6B CustomVoice. The two quantized model files download once (860 MB). Comms shows download and synthesis status. An open hail can speak its latest line when the model becomes ready. Choose **On screen** to see the 3D caller.

## Play online

Open **Connect to lobby** from either screen’s lobby or from **Menu → Crew & invites** during offline play. Choose **Host online** to run the room on the Thor and share its crew room code or invite. Web and Android players can join the same room.

- **Join as crew** uses the ship’s crew room code once. Choose a station below. Its interactive radar opens above, leaving room for both control banks below. Tap the radar to steer, lock a target or select a contact. In Comms, drag to pan. A fighter’s Helm on Single Pilot or Tactical gets a forward view above and cockpit radar below. Both displays use the same crew connection, without projector approval.
- **Join multiplayer** uses the code from the host’s **Multiplayer** lobby. Choose an available ship on the upper screen, or add a ship there if the mission allows it. Use the lower screen to board its crew.
- **Connect display** pairs a dedicated display when you only need a viewscreen.

For an online ship-to-ship voice call, grant Android microphone access when starting or answering the call at Comms. Text chat also works through the room relay. Select **Menu → Crew & invites → Return offline** to go back to local play.

## Compare 3D and Tactical at 1080p and 60 fps

On the Thor hosting the mission, open **Menu → Settings → Graphics → Test 1080p / 60 fps**. This selects High quality, 100% render scale, MSAA off, and the detailed Performance HUD on this device. Run the same mission with **Front** and **Tactical** views for at least 10 seconds each. During the test, Tactical is a flat chart and stops 3D draws. In **Graphics**, choose **Local diagnostics → Copy report**. The report keeps the comparison samples and shows the actual resolution, frame rate, and frame times for each view. Use **End test and restore graphics** to return to your usual settings.

If the app exits, reopen it and copy the report. It contains recent WebView exits, graphics failures, the last uncaught Java stack, and any previous process exit reasons Android made available. Hold the physical Back button to open diagnostics when a web screen is unavailable. The report stays on the device until you copy and share it.

## Build an APK

From the repository root, install locked dependencies with `npm ci --prefix bridge` and `npm ci --prefix bridge/site`. Set `JAVA_HOME` to JDK 17 and `ANDROID_HOME` to an SDK with platform 34, Build Tools 34.0.0, NDK 27.2.12479018 and CMake 3.31.6. The build pulls pinned qwentts.cpp source and compiles its runtime for arm64 and x86-64. Set `QWEN_RUNTIME_SOURCE` to reuse an existing checkout at the pinned revision.

```sh
bridge/android/build.sh
```

The script writes a signed test APK and SHA-256 file to `bridge/dist/android`. It keeps its test key there so later test builds can install as updates. For a release build, provide `ANDROID_SIGNING_KEYSTORE`, `ANDROID_SIGNING_ALIAS`, and `ANDROID_SIGNING_PASSWORD`. If the key has a separate password, set `ANDROID_SIGNING_KEY_PASSWORD`.

On a device with USB debugging enabled, install the test build with `adb install -r path/to/EmptyEpsilon-TV-VERSION-android-thor-test.apk`.
