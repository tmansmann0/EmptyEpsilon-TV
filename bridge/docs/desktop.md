# Installing EmptyEpsilon TV on macOS and Windows

The desktop host runs the same local multiplayer bridge as the Linux TV box. The game server, graphics, sound assets and runtime are included. The launcher starts the host on your computer and opens the main TV in your browser. Crew members connect their phones to the same network and scan the joining QR code displayed on the TV.

The desktop downloads include the required version of Node.js and the locked game dependencies. An ordinary offline game needs no additional packages or AI account. Connect an HDMI display or projector and select it in the operating system's display and audio settings before launching the game.

## macOS

### Requirements

- macOS 13.5 or later on an Apple Silicon or Intel Mac. Download the `macos-arm64` ZIP for Apple Silicon or the `macos-x64` ZIP for Intel.
- Google Chrome, Microsoft Edge or Chromium for the automatic fullscreen TV and local auxiliary screen windows. The launcher can also open the Mac's default browser.
- A local network that allows the TV and phones to communicate.

### Install and launch

1. Download the ZIP for your Mac. If you also download the `.sha256` file, verify the archive in Terminal using `shasum -a 256 -c <filename>.zip.sha256` from the download directory (substitute the actual archive name).
2. Extract the ZIP in Finder. Move **EmptyEpsilon TV.app** into Applications or keep it in your Applications folder under your home directory.
3. Open **EmptyEpsilon TV**. Allow the application to access the local network if macOS requests it. The host opens the TV in your browser.
4. If the game is using the default browser, move that window to the TV and enable fullscreen in its browser menu or with Control+Command+F.

The Mac package carries an ad-hoc code signature for application integrity. This open-source release does not carry a Developer ID signature or Apple notarization. A Mac or managed environment may require a notarized release before it can run downloaded applications.

To end the session, use **Stop Host** in the EmptyEpsilon TV window or choose **Quit EmptyEpsilon TV** from the application's Dock/menu. Quitting the dedicated Chromium kiosk also stops the host. Wait for the host to finish shutting down so the recording is saved and optional WLED lighting is restored. The default browser is independent of the launcher, so close its TV tab when you are finished.

## Windows

### Requirements

- A supported 64-bit edition of Windows 10 or 11 on Intel/AMD or ARM64. Download the `windows-x64` ZIP for Intel or AMD processors or the `windows-arm64` ZIP for ARM processors. [Node runtime requirements](https://github.com/nodejs/node/blob/v26.15.1/BUILDING.md#platform-list), [Go runtime requirements](https://go.dev/wiki/MinimumRequirements#windows).
- Microsoft Edge, Chrome or Chromium for the automatic fullscreen TV and local auxiliary screen windows. The launcher can also open the registered default browser.
- A local network that allows the TV and phones to communicate.

### Install and launch

1. Download the ZIP for your PC. To verify the archive, compare the checksum in the `.sha256` download with the output of `Get-FileHash -Algorithm SHA256 .\<filename>.zip` in PowerShell (substitute the actual archive name).
2. Right-click the ZIP and choose **Extract All**. Keep the entire extracted folder together in a convenient location, such as your Documents folder.
3. Double-click **EmptyEpsilon TV.exe** in the extracted folder. You can create a shortcut to this executable on the desktop or Start menu. The `app` and `runtime` folders must stay beside it.
4. When Windows asks about local network access, allow the game on your private network. The host opens the main TV in your browser. If it uses the default browser, move that window to the TV and enable fullscreen (typically F11).

The Windows launcher is an unsigned open-source executable. The bundled Node runtime is the official Windows distribution. Windows security policy may require a signed launcher before it can run downloaded applications.

To end the session, select **Stop Host** in the EmptyEpsilon TV window or close the dedicated Chromium kiosk using Alt+F4. Wait for the host window to close so the game can save its session and restore optional WLED lighting. If the default browser was opened, close its TV tab when you are finished.

## Configure the desktop host

Select **Open Data Folder** in the launcher to find your settings and recordings. The folder is created when you run the app for the first time.

| Platform | Game data directory |
| --- | --- |
| macOS | `~/Library/Application Support/EmptyEpsilon TV/` |
| Windows | `%LOCALAPPDATA%\EmptyEpsilon TV\` |

| File or folder | Purpose |
| --- | --- |
| `.env` | Your host configuration, retained when updating. On macOS, press Command+Shift+. in Finder to reveal dotfiles. |
| `recordings/` | Campaign database, journal, saved audio and paired screen configurations |
| `launcher.log` | Current launcher, host and browser diagnostic log |
| `launcher.previous.log` | Previous launcher log after rotation |
| `profiles/screen-*` | Persistent local screen browser profiles used for projector pairing |

Stop the host before editing `.env` in a text editor. Use one `KEY=value` line per setting. Windows paths containing spaces can be quoted.

| Variable | Effect |
| --- | --- |
| `PORT` | Defaults to `8080`. Change this if another service uses the port. |
| `BIND` | Defaults to `0.0.0.0` so phones and other LAN devices can join. |
| `LAN_NAME` | Defaults to `epsilon`, advertising `epsilon.local` via mDNS. |
| `LAN_IP` | Override the auto-detected IPv4 address if you have several network adapters. |
| `JOIN_HOST` | Override the hostname or IP shown in the joining URL and QR code. Defaults to the LAN IP. |
| `MDNS=0` | Disable mDNS advertising if you prefer to use the LAN IP or local DNS. |
| `SAVE_DIR` | Set a different writable directory for recordings and screen configurations. |
| `CHROMIUM_BIN` | Absolute path to a Chromium-based browser executable in a nonstandard location. |
| `AUX_SCREENS` | Optional named additional local displays. See [additional displays](#additional-displays). |
| `TLS_CERT`, `TLS_KEY` | PEM certificate and private key for HTTPS. Relative paths resolve beside `.env`. |
| `WLED_URL` | Optional local WLED controller base URL. |
| `OPENROUTER_API_KEY`, `OPENAI_API_KEY` | Optional credentials for AI game master and voice services. Keep these in the host's configuration. |

By default the host automatically detects an installed Chrome, Edge or Chromium and opens the dedicated TV kiosk with audio autoplay enabled. It uses a separate temporary browser profile for the main TV. If none of those browsers is detected, the launcher opens your system's default browser and the host stays active until you select **Stop Host**.

Join phones using the QR code or displayed manual address. If a firewall prevents access, allow TCP port 8080 (or your configured port) from your local network. Make sure the phones and computer are on a network that allows devices to communicate with one another. Guest Wi-Fi can isolate devices. Keep the bridge on your local network without router port forwarding.

### Additional displays

The game supports separate paired projection surfaces. Set up extended displays in your operating system and add their names to `.env` if a supported Chromium browser is installed. This example launches right and rear local projectors with their initial desktop coordinates.

```dotenv
AUX_SCREENS="right:1920,0;rear:-1920,0"
```

Coordinates are initial placement hints that depend on your browser and the operating system. Omit them if you plan to arrange the windows manually. Each slot name has a separate persistent browser profile. Keep the slot names, port and HTTP/HTTPS scheme the same when restarting the game so the paired screens reconnect.

You can also open `/screen` on a remote laptop or browser connected to the same network. On the main TV or admin device, open **Settings → Screens & projectors** to pair a new screen, choose a layout, and adjust alignment. See [the projection guide](screens.md) for more detail.

### Microphones and optional services

For local network games over HTTP, the host can share its own microphones with the crew. On the TV, open **Settings → This device → Find microphones**, select the input and enable **Share host microphones**. To use the crew's phone microphones directly, serve the bridge over a trusted HTTPS connection.

See [Hosting and optional services](host.md) for provider configuration, audio permissions, WLED and saved sessions.

## Update or remove the installation

Stop the active host and download the new package for your computer.

- On macOS, replace the existing **EmptyEpsilon TV.app** with the new app bundle.
- On Windows, extract the new archive to a new folder. Open the new executable and update any shortcuts to point to it. You can delete the old application folder once the update works.

Your configuration, logs, recordings and screen pairing data live in the game data directory, separately from either installation. Removing the application only removes its packaged files. To back up a campaign, stop the host and copy the complete `recordings` folder (or custom `SAVE_DIR`), including the database and audio. To remove local game data as well, delete the game data directory after making any desired backup.

## Build the desktop archives

The build requires Bash, Node.js 22.13 or later, npm, curl, zip, unzip and the standard archive tools. Build Mac targets on macOS with the Xcode command-line tools. Windows targets cross-compile from macOS or Linux using the Go compiler (Go 1.24 or later).

Run the following command from the repository root on a Mac to build all four downloads.

```sh
./bridge/desktop/build.sh all
```

You can also select any single target (`macos-arm64`, `macos-x64`, `windows-arm64` or `windows-x64`), as in this Windows x64 build.

```sh
./bridge/desktop/build.sh windows-x64
```

The final optional argument sets the output directory. By default the ZIP files and SHA-256 companions are in `bridge/dist/desktop/`. Set `GO_BIN` to the path to the Go compiler if needed. Set `NODE_ARCHIVES` to a directory holding the original runtime distribution archives to reuse them locally.

To test the packaged host without opening a browser, extract its ZIP on the target operating system and run `node bridge/desktop/smoke.mjs <extracted-folder>` from the repository. You can use the packaged Node executable to run this command. The smoke test starts a private loopback bridge, verifies the client resources and crew join, saves a test session, and checks graceful shutdown.

The builder installs the lockfile's production dependencies in a clean staging directory, validates the original [Node.js v26.15.1](https://nodejs.org/en/blog/release/v26.15.1) distributions against the pinned [official SHA-256 manifest](https://nodejs.org/dist/v26.15.1/SHASUMS256.txt), and includes the Node license. The Windows build also includes the Go runtime license. Each release archive ships the game, launchers and source, with a clean starter configuration.

## Troubleshooting

- If the app opens and immediately closes, select **Open Data Folder** or navigate to the data folder using the path above. Check `launcher.log` for the startup error. A busy port can be changed in `.env`.
- If the TV is blank or animations are slow, try an updated browser with hardware acceleration enabled. Chrome, Edge and Chromium provide the dedicated kiosk experience. If you use the default browser, test the game's fullscreen and audio controls there.
- If you cannot hear the game, select the correct HDMI/audio output in the host's sound settings. Browser microphone permissions are handled by the browser.
- If the phones cannot join, verify their Wi-Fi connection, network permissions and the LAN address in the QR code. If the host chooses an incorrect adapter, set `LAN_IP` explicitly.
- If the game asks you to start a new session after an update, confirm the recordings directory still points to your existing data. Check any custom `SAVE_DIR` and the archive history in the bridge settings.
- Use [Hosting and optional services](host.md) for network routing and optional integrations, and [the projection guide](screens.md) for screen pairing and visual alignment.
