# FSR 2 browser shaders

The browser loads six checked-in WGSL files from `bridge/client/space/fsr2`. The JavaScript host uses the **unofficial** [sp-fidelity 0.3.5 WGSL port](https://crates.io/crates/sp-fidelity/0.3.5) of FSR 2.3.3 from [AMD FidelityFX SDK 1.1.4](https://github.com/GPUOpen-LibrariesAndSDKs/FidelityFX-SDK/tree/c6efa6bf7f2027b3ec94f28578bb5965eabb9e55). The MIT notices are retained in [LICENSE.txt](../../client/space/fsr2/LICENSE.txt). This integration has no AMD endorsement or independent SDK conformance certification.

## Regeneration

Normal builds and gameplay require no Rust tools. To regenerate the shaders, use Rust 1.88 or newer from the repository root. The crate is dependency-free. The checksum below pins the exact source archive.

```sh
set -eu
work=$(mktemp -d)
curl -fLsS https://static.crates.io/crates/sp-fidelity/sp-fidelity-0.3.5.crate -o "$work/sp-fidelity.crate"
echo "7a454dddce664e9a4379ffc29f42c910bd72ddcaa0c5115951a143f97f850ce8  $work/sp-fidelity.crate" | shasum -a 256 -c -
tar -xzf "$work/sp-fidelity.crate" -C "$work"
src="$work/sp-fidelity-0.3.5"
rustc +stable --edition=2024 --crate-name sp_fidelity --crate-type rlib "$src/src/lib.rs" -o "$work/libsp_fidelity.rlib"
rustc +stable --edition=2024 bridge/tools/fsr2/generate.rs --extern sp_fidelity="$work/libsp_fidelity.rlib" -o "$work/generate"
"$work/generate" bridge/client/space/fsr2
cp "$src/LICENSE.txt" bridge/client/space/fsr2/LICENSE.txt
```

The generator requests the upstream FP32, HDR, low-resolution motion and sharpening permutation. It uses the browser-safe, subgroup-free source assembler. Edit the generator when changing a shader adaptation so regeneration can reproduce the result.

## Dispatch contract

Use an independent `createFSR2(device)` instance per camera. Submit the scene render first, invoke `dispatch` once per rendered frame, then sample the output in the presentation pass. All textures must come from the same device and be single-sample 2D resources. Inputs have equal dimensions.

| Parameter | Convention |
| --- | --- |
| `color` | Linear HDR `rgba16float`, before tone mapping |
| `depth` | Raw `depth32float`, 0 near and 1 far |
| `motion` | `rgba16float` with unjittered previous UV minus current UV in XY, positive Y down |
| `output` | Separate display-sized `rgba16float` with storage and sampled usage |
| `jitterX`, `jitterY` | Displacement of projected geometry in input pixels, right and down positive |
| `near`, `far`, `fovY` | Finite perspective depth range and vertical field of view in radians |
| `deltaMs` | Frame interval in milliseconds |
| `sharpness` | Optional RCAS strength from 0 to 1, default 0.35 |
| `reset` | Discard temporal history on a cut or projection discontinuity |

The driver allocates new history on either resolution change. Calling `dispose()` frees all internally owned textures and buffers. The caller owns the four external textures and the device.

## WebGPU adaptations

- The renderer supplies fixed exposure. Single Pass Downsampler computes the shading-change luminance mip at 1/32 resolution. No exposure-tail dispatch is needed. The upstream zero-exposure fallback gives unity exposure. Optional external reactive and transparency masks default to zero. Depth clipping still computes motion-dependent reactive masks.
- Reconstructed depth uses one atomic storage buffer across reconstruction, clipping and the subsequent lock pass. Reversing the order of positive float words makes zero the far value. Atomic maximum then selects the nearest sample. The lock pass clears that buffer for the next frame.
- New locks use a storage buffer. The port's UNORM quantization stays in place. Other narrow storage textures use wider core formats. The scalar lock luminance retains half precision via `quantizeToF16`.
- Temporal accumulation ping-pongs dilated motion, upscaled HDR color, lock status and luminance history. Adjusting RCAS sharpening updates the presentation uniform and preserves unsharpened history. Changing a resolution preset restarts jitter and accumulation. The [TV controls](../../docs/host.md#tv-graphics-and-performance) use 35% sharpening by default.

## GPU smoke test

Run from the repository root with Node.js, Playwright and a recent Chromium with WebGPU and `Float16Array`. Playwright serves the checked-in driver and shaders from disk through intercepted localhost requests. The test runs independently of Three.js and the game server.

```sh
node bridge/tools/fsr2/smoke.mjs
node bridge/tools/fsr2/smoke.mjs --swiftshader
```

The first command uses the default WebGPU adapter. The second requests the SwiftShader software adapter and enables Chromium's experimental GPU flags for the test browser only. Set `CHROME_BIN` to the path of an installed Chrome executable to use it in place of Playwright's Chromium.

For a temporary Playwright installation outside the project, use the following commands in a POSIX shell.

```sh
testdir=$(mktemp -d)
npm install --prefix "$testdir" --no-save playwright
"$testdir/node_modules/.bin/playwright" install chromium
NODE_PATH="$testdir/node_modules" node bridge/tools/fsr2/smoke.mjs
```

The test reads back HDR colors at several resolutions, including odd dimensions and 1080p. It checks for missing edge pixels, nonfinite values and GPU validation errors. It also compares a moving foreground over a patterned background with variants that flatten depth, zero motion or discard history. Each variant must change the reconstruction. Resetting and replaying the original sequence must reproduce its output. A failed check exits with a nonzero status.
