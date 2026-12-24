# Installing EmptyEpsilon TV on a Linux TV box

The TV box runs the game server and a fullscreen Chromium display. Crew members join from their phones over the same local network using the QR code on the TV. A basic game works without an AI account, internet connection during play, or a game server on any other device.

**[Birth of the Atlantis ++](atlantis-local.md)** offers an optional, separately installed local radio. Install the game first, then follow the rehearsal guide before inviting the crew. The standard archives include the scripts and both versions of the mission. They omit the model weights.

## Requirements

- An amd64 (x86-64) or arm64 (AArch64) TV box running a 64-bit Debian or Ubuntu desktop. Raspberry Pi OS 64-bit with a desktop also fits these requirements.
- Chromium or Google Chrome, with functioning graphics acceleration and the system audio output set to the TV or speakers.
- Bash, tar, xz and the `flock` utility. Debian includes `flock` in `util-linux`.
- The offline runtime uses the system C++ and atomic libraries (`libstdc++6` and `libatomic1` on Debian and Ubuntu).
- The smaller archive and a source install additionally require internet access, Node.js 22.13 or newer and npm. Check both with `node --version` and `npm --version`. If your distribution ships an older Node, use the offline archive or install a supported release from [nodejs.org](https://nodejs.org/en/download).

On Debian, these commands install Chromium and the supporting packages.

```sh
sudo apt update
sudo apt install chromium util-linux xz-utils ca-certificates libstdc++6 libatomic1
```

On Ubuntu, use its Chromium package (`sudo apt install chromium-browser util-linux xz-utils ca-certificates libstdc++6 libatomic1`) or an existing Chrome installation. Install the game as your regular desktop user, without sudo.

## Install from the offline archive

Once the browser and system utilities are present, you can disconnect from the internet. Copy the `.tar.xz` archive and its `.sha256` file to a Linux directory on the TV box. In that directory, check the transfer, extract the game and install it.

```sh
sha256sum -c EmptyEpsilon-TV-0.3.8-linux-offline.tar.xz.sha256
tar -xJf EmptyEpsilon-TV-0.3.8-linux-offline.tar.xz
cd EmptyEpsilon-TV-0.3.8-linux-offline
./install.sh --autostart
```

Open **EmptyEpsilon TV** in the desktop menu. The installer picks the runtime for your CPU, verifies the game modules and installs them in your account. System Node and npm settings stay unchanged. You can move the extracted folder off the box after installation. The launcher uses the private runtime under `~/.local/share/emptyepsilon-tv/app/runtime/`. Update this runtime with the game by installing a newer archive. If you prefer the system package manager to handle Node updates, use the smaller archive.

## Install from source

For a manual launch from the desktop menu, run the installer from the repository root.

```sh
./bridge/linux/install.sh
```

Use the autostart option to launch the game when this user signs in to the graphical desktop.

```sh
./bridge/linux/install.sh --autostart
```

The installer checks the dependencies, copies the game to the user's application data directory, runs `npm ci` from the locked dependency list, and adds an EmptyEpsilon TV application entry and icon. Open **EmptyEpsilon TV** from the desktop application menu. You can also use the launcher in a terminal.

```sh
~/.local/bin/emptyepsilon-tv
```

The launcher starts the local server, checks its readiness, and opens Chromium in a fullscreen kiosk with audio autoplay enabled. The main TV uses a dedicated temporary Chromium profile for each session. You can start the game with no keyboard after enabling desktop autostart. A keyboard remains useful for troubleshooting or leaving kiosk mode.

To end the session, close the main TV kiosk window with Alt+F4 or press Ctrl+C if you started the game in a terminal. The launcher closes the server and all kiosk displays and allows the server to restore the original WLED lighting configuration, if WLED is enabled. Wait for shutdown before switching off the box. The session lock prevents two game instances or an installer from competing for the same resources.

## Build a portable installation archive

You can build the archive from the repository root on any computer with Node and Bash.

```sh
./bridge/linux/build.sh
```

The script creates `bridge/dist/EmptyEpsilon-TV-<version>-linux.tar.gz` and a companion checksum. The archive works on both supported CPU architectures because npm installs dependencies on the destination box. It contains no credentials or host configuration.

To build the offline archive on a Mac or Linux machine, install npm, curl and xz on the build computer and run the offline build.

```sh
./bridge/linux/build.sh --offline
```

This build installs the locked JavaScript dependencies in a clean staging directory. It verifies both official [Node 26.15.1 LTS archives](https://nodejs.org/en/blog/release/v26.15.1) against pinned checksums and packages the runners and their licenses. Set `NODE_ARCHIVES` to a directory containing the two original Linux `.tar.xz` downloads to reuse them. Both builds accept an output directory as the final argument. Follow [the offline instructions](#install-from-the-offline-archive) for the larger package.

### Install from the smaller archive

Transfer the archive to the TV box. Run these commands from the download directory to extract and install it.

```sh
tar -xzf EmptyEpsilon-TV-0.3.8-linux.tar.gz
cd EmptyEpsilon-TV-0.3.8-linux
./install.sh --autostart
```

Use the actual version in your archive's filename. You can keep the archive for reinstalling or sending to another TV box.

## Configure the game

The default install paths are below. The installer also supports custom XDG data, config, and state directories.

| Location | Purpose |
| --- | --- |
| `~/.local/share/emptyepsilon-tv/app/` | Game and installed dependencies |
| `~/.local/share/emptyepsilon-tv/recordings/` | Campaign database, journal, audio and saved screen configurations |
| `~/.config/emptyepsilon-tv/.env` | User configuration, retained when updating |
| `~/.local/state/emptyepsilon-tv/launcher.log` | Launcher, game server, and Chromium logs |
| `~/.local/state/emptyepsilon-tv/screen-<name>/` | Persistent auxiliary Chromium profile (Snap Chromium uses `~/snap/chromium/common/emptyepsilon-tv/`) |
| `~/.local/bin/emptyepsilon-tv` | Terminal launcher |
| `~/.config/autostart/io.github.tmansmann0.EmptyEpsilonTV.desktop` | Optional graphical desktop autostart |

Edit the configuration in an ordinary text editor while the game is stopped. Use `KEY=value` lines.

| Variable | Effect |
| --- | --- |
| `PORT` | Defaults to `8080`. Change this if another service uses the port. |
| `BIND` | Defaults to `0.0.0.0` so the TV and devices on the LAN can reach the game. |
| `LAN_NAME` | Defaults to `epsilon`, advertising `epsilon.local` via mDNS. |
| `LAN_IP` | Override the detected LAN IPv4 address, for example on a box with Ethernet and Wi-Fi. |
| `JOIN_HOST` | Override the name or IP in the crew's QR code and joining URL. Defaults to the LAN IP. |
| `MDNS=0` | Turn off mDNS advertising when local DNS or the IP address is enough. |
| `CHROMIUM_BIN` | Override the detected browser executable with an absolute path. |
| `AUX_SCREENS` | Optional named auxiliary kiosk windows on the TV box. See [multiple local displays](#multiple-local-displays). |
| `TLS_CERT`, `TLS_KEY` | PEM certificate (including chain) and private key for HTTPS. Relative paths resolve beside the configuration file. |
| `SAVE_DIR` | Absolute path for persistent recordings and screen configurations. The default is `$XDG_DATA_HOME/emptyepsilon-tv/recordings`, normally `~/.local/share/emptyepsilon-tv/recordings`. |
| `WLED_URL` | Optional WLED controller base URL, such as `http://192.168.1.50`. |
| `OPENROUTER_API_KEY`, `OPENAI_API_KEY` | Optional keys for AI game master and voice services. Keep these on the host. |

Phones join using the QR code or the manual address shown on the TV. If the firewall on the box blocks incoming connections, allow TCP port 8080 (or your configured port) from your local network. Use a private network with the TV box and all the phones on the same LAN. Guest Wi-Fi may isolate clients. Do not forward this port through your router.

### Multiple local displays

Connect the extra TVs or projectors to the Linux desktop and set each output to **Extend** in the desktop's display settings. Leave the main TV assigned as the primary display. Then edit `.env` to launch a separate kiosk for each additional output. For example, if your projectors sit to the right and left of the main TV, use their respective desktop coordinates.

```dotenv
AUX_SCREENS="right:1920,0;rear:-1920,0"
```

Use the display settings or, on X11, `xrandr --listmonitors` to find the actual coordinates. Separate names with semicolons. Each name can use up to 32 letters, numbers, hyphens or underscores and must be unique regardless of capitalization. Up to 16 auxiliary screens can be configured.

Coordinates are initial window placement hints. Fullscreen placement depends on the window manager, especially on Wayland. You can omit positions and use your desktop compositor's display assignment or move the windows manually.

```dotenv
AUX_SCREENS="right;rear"
```

On X11, the auxiliary windows use class names such as `emptyepsilon-tv-screen-right` for window manager rules. On Wayland, set the equivalent output assignments in your compositor if automatic placement is unavailable.

Restart the game. Each new projector shows a pairing code. Open **Settings → Screens & projectors** on the main TV or admin device, select the matching code and choose a name and starting layout. The game stores the layout and the corresponding browser keeps its pairing credential in a private, persistent profile. Keep the same slot names, host port and HTTP/HTTPS scheme when restarting. Closing one auxiliary window leaves the bridge and the other screens running. To launch it again along with the other kiosks, restart the main game.

Displays driven by other computers can open the `/screen` address shown under **Screens & projectors** and pair in the same way. The launcher manages only the kiosks on this Linux computer. See the [projection guide](screens.md) for alignment, lamp mounts and damage tests.

### Enable phone microphones with HTTPS

The host can handle both dictation and Live hails on an ordinary HTTP LAN. On the TV open **Settings → This device → Find microphones**, select an input and enable **Share host microphones**. Comms can then choose a shared host microphone. Reloading or disconnecting the TV ends sharing. For the phone’s own microphone, serve the controller over trusted HTTPS.

1. Select the hostname or LAN IP that the phones will use, and set `JOIN_HOST` to it. For a custom DNS name, ensure it resolves to the TV box on the LAN.
2. Obtain a certificate and private key from a CA trusted by the TV box and all crew devices. The certificate must cover both the name or IP in `JOIN_HOST` and `localhost`, because the kiosk uses `https://localhost:<port>/tv`. For a private CA, configure trust on the host's Chromium and the crew's devices before play.
3. Place the PEM files in the configuration directory, and set `TLS_CERT` and `TLS_KEY` in `.env`.
4. Restart the game. Confirm the QR code opens an HTTPS session without certificate errors, then grant microphone permission on each phone when prompted.

## Update or remove the installation

1. Exit the TV session and let it shut down.
2. Re-extract the new archive or update the repository.
3. Run the new `install.sh` as the same desktop user. It installs the new version and preserves the existing `.env`. The autostart setting is also preserved. To explicitly disable autostart, pass `--no-autostart`.

The uninstaller removes the game, desktop entry and autostart entry. It keeps your configuration, saved sessions and logs.

```sh
~/.local/share/emptyepsilon-tv/app/uninstall.sh
```

Sessions and recordings are retained even with `--purge`. Stop the host and back up the whole recordings directory before changing storage devices. [Saved sessions and returning characters](host.md#saved-sessions-and-returning-characters) explains playback, continuation and audio retention.

To also remove the game's configuration, logs, and browser profiles, append `--purge` to the uninstall command. After removing the profiles, the auxiliary kiosks will need to pair again if you reinstall the game. You can also run `./uninstall.sh` from the extracted archive. Node and the browser remain available for other applications.

## Troubleshooting

- If the app does not open, start `~/.local/bin/emptyepsilon-tv` from a terminal and check `~/.local/state/emptyepsilon-tv/launcher.log`. The launcher records startup errors and server and Chromium output. If Chromium is installed in a custom location, set `CHROMIUM_BIN`.
- If the TV shows a loading or blank screen, check that the box supports graphics acceleration, and that Chromium works when opened normally on that desktop. The launcher leaves normal graphics acceleration enabled.
- If the TV is running but phones cannot join, check their Wi-Fi network and try the LAN IP shown on the TV. Correct `LAN_IP` if the box has multiple network adapters. If mDNS is unavailable, the LAN IP still works.
- If you cannot hear the game, check that the desktop audio output is the TV's HDMI audio device or speakers. Test Chromium's audio on that desktop.
- See [Hosting and optional services](host.md) for routing, model names, audio, the lighting controller and scenario configuration.
- If WLED does not respond or restore after shutdown, verify that `WLED_URL` reaches the controller and inspect the log. Keep the TV box and controller powered and connected to the LAN until the session closes.
