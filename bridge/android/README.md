# EmptyEpsilon TV for Android

This build hosts the bridge on the device, including the bundled Lua missions and their game assets. It works offline on Android 11 or newer with an up-to-date Android System WebView.

On the AYN Thor, enable both panels in Android and launch EmptyEpsilon TV from the top screen. Use **Play** on the top screen to choose a mission. **Mission settings** stays below the preview as you browse. The lower lobby shows the selection and its briefing so you can launch from either screen. The lower screen has all six LCARS stations, a station picker, and mission-specific commands. Helm and Weapons split their controls into two banks so the scope and touch controls can stay usable together.

On a one-screen device, use **Controls** and **Viewscreen** to switch. The two views share the same running mission.

On the Thor, use the D-pad and A/B to operate menus. The shoulder buttons cycle console pages or available stations. Tap the gamepad icon on the bottom screen to see the controller guide and try inputs without moving the ship. Turn on **Flight Assist** in that guide to use steering, aiming, shields and missiles at every station.

In flight, push the left stick up or down to adjust impulse. Releasing the stick holds that setting. An opposite input brakes to zero, then release and push again to reverse. Tilt the right stick left or right to turn. If you also control Weapons, hold **R3** and point the right stick to aim missiles. Center the stick after releasing **R3** to steer again. With Weapons alone you can aim directly. **L2** restores automatic aim.

On the D-pad, left and right strafe, up boosts and down brakes. Ships without strafe get 5° course adjustments. Ships without boost get 5% throttle adjustments. Manual bay flight uses up and down for lift. Press **B** to switch the D-pad to menu focus.

Tap the station picker → **Fly a fighter** → **Fly as Helm** to enter **Single Pilot**. The same picker lets you return to your original ship and station, even when roles are locked. The top screen follows the local pilot to the fighter and back to the original ship. The lower display opens the cockpit with launch and dock controls, radar, throttle, course, shields, and missile load and fire. The controller stays bound to flight and combat across the cockpit’s pages. The same cockpit is available on a phone.

Players can change roles during play by default. To keep everyone at their assigned stations, turn on **Lock crew roles during missions** in **Mission settings** before launch or **Menu → Crew & invites** during play. Players can still switch between consoles for their role.

**Menu → Settings → Experimental → Qwen Voice** is off initially. When enabled, NPCs use randomly assigned 3D callers and one of the nine preset voices in Qwen3-TTS 0.6B CustomVoice. The two quantized model files download once (860 MB). Comms shows download progress and the phrase being prepared. Keep the hail open. Long messages play in short phrases, with pauses while the CPU generates more speech. An open hail can speak its latest line when the model becomes ready. Choose **On screen** to see the 3D caller.

## Play online

Open **Connect to lobby** from either screen’s lobby or from **Menu → Crew & invites** during offline play. Choose **Host online** to run the room on the Thor and share its crew room code or invite. Web and Android players can join the same room.

- **Join as crew** uses the ship’s crew room code once. Choose a station below. Its interactive radar opens above, leaving room for both control banks below. Tap the radar to steer, lock a target or select a contact. In Comms, drag to pan. A fighter’s Helm on Single Pilot or Tactical gets a forward view above and cockpit radar below. Both displays use the same crew connection, without projector approval.
- **Join multiplayer** uses the code from the host’s **Multiplayer** lobby. Choose an available ship on the upper screen, or add a ship there if the mission allows it. Use the lower screen to board its crew.
- **Connect display** pairs a dedicated display when you only need a viewscreen.

For an online ship-to-ship voice call, grant Android microphone access when starting or answering the call at Comms. Text chat also works through the room relay. Select **Menu → Crew & invites → Return offline** to go back to local play.

## Compare 3D and Tactical at 1080p and 60 fps

On the Thor hosting the mission, open **Menu → Settings → Graphics → Test 1080p / 60 fps**. This selects High quality, 100% render scale, MSAA off, and the detailed Performance HUD on this device. Run the same mission with **Front** and **Tactical** views for at least 10 seconds each. During the test, Tactical is a flat chart and stops 3D draws. In **Graphics**, choose **Local diagnostics → Copy report**. The report keeps the comparison samples and shows the actual resolution, frame rate, and frame times for each view. Use **End test and restore graphics** to return to your usual settings.

If the app exits, reopen it and copy the report. It contains recent WebView exits, graphics failures, the last uncaught Java stack, and any previous process exit reasons Android made available. Hold the physical Back button to open diagnostics when a web screen is unavailable. The report stays on the device until you copy and share it.

## Flight deck memory

The Thor can have free system RAM while its 32-bit WebView renderer runs out of address space. Both screens share that renderer. The Android package keeps the four original game archives seekable so a request for a 64 KiB directory reads only that range. The Android client gives each slice a separate URL so WebView reads from offset zero within the slice. Verify an actual hull after loading the directory, since a successful directory read alone cannot establish that nonzero offsets work. Keep `-0 pack` in the Android packaging command because `AssetManager.openFd` requires uncompressed entries.

The APK limits embedded hangar images and packed PNG color maps to 768 pixels on the longest edge. It limits other packed PNG maps to 512 pixels. Mobile browsers limit packed PNG maps to 512 pixels. Both defer secondary camera uploads, batch distant ships, and keep up to eight detailed foreground crew per crowd plus emergency contact poses. The mobile deck keeps the main service roads, taxi traffic and the pilot’s boarding sequence. It omits background passenger routines and side districts. Desktop browsers keep the full deck. The Thor defaults to High at native resolution with a 60 fps cap and MSAA on.

To check a build on the Thor, open **More missions → Open Berth**, set **Location** to **Carrier**, launch from Helm, then dock with Halcyon again. Leave the deck running for several minutes and repeat the cycle. Also check the **Orbital** start at Lantern Quay. Watch for a renderer restart in **Local diagnostics**.

## Build an APK

From the repository root, install locked dependencies with `npm ci --prefix bridge` and `npm ci --prefix bridge/site`. Set `JAVA_HOME` to JDK 17 and `ANDROID_HOME` to an SDK with platform 34, Build Tools 34.0.0, NDK 27.2.12479018 and CMake 3.31.6. The build pulls pinned qwentts.cpp source and compiles its runtime for arm64 and x86-64. Set `QWEN_RUNTIME_SOURCE` to reuse an existing checkout at the pinned revision.

```sh
bridge/android/build.sh
```

The script writes a signed test APK and SHA-256 file to `bridge/dist/android`. It keeps its test key there so later test builds can install as updates. For a release build, provide `ANDROID_SIGNING_KEYSTORE`, `ANDROID_SIGNING_ALIAS`, and `ANDROID_SIGNING_PASSWORD`. If the key has a separate password, set `ANDROID_SIGNING_KEY_PASSWORD`.

On a device with USB debugging enabled, install the test build with `adb install -r path/to/EmptyEpsilon-TV-VERSION-android-thor-test.apk`.
