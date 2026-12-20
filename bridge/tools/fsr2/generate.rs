// Generate the browser shaders from sp-fidelity 0.3.5. See README.md.
use sp_fidelity::blob_accessors::fsr2_shaderblobs::fsr2_get_permutation_blob_by_index;
use sp_fidelity::fsr2::{FfxFsr2Pass::*, private::*};
use sp_fidelity::shaders::{FfxWgslSpdPhase, FfxWgslUpscalerOptions, ffx_get_upscaler_wgsl_source};
use std::{env, fs, path::PathBuf};

// Deliberately pinned to the 0.3.5 port. Fail loudly on upstream changes.
fn adapt(name: &str, mut s: String) -> String {
    let mut swap = |from: &str, to: &str| {
        assert!(s.contains(from), "missing source in {name}: {from}");
        s = s.replace(from, to);
    };
    if matches!(name, "lock" | "accumulate") {
        // A full-resolution scratch buffer avoids read-write storage textures.
        swap(
            "var rw_new_locks: texture_storage_2d<r32float, read_write>",
            "var<storage, read_write> rw_new_locks: array<f32>",
        );
        swap(
            "textureDimensions(rw_new_locks)",
            "FfxUInt32x2(DisplaySize())",
        );
        swap(
            "textureLoad(rw_new_locks, iPxPos).x",
            "rw_new_locks[iPxPos.y * u32(DisplaySize().x) + iPxPos.x]",
        );
        swap(
            "textureStore(rw_new_locks, iPxPos, FfxFloat32x4(ffxWgslUnorm8(newLock)));",
            "rw_new_locks[iPxPos.y * u32(DisplaySize().x) + iPxPos.x] = ffxWgslUnorm8(newLock);",
        );
    }
    if matches!(name, "clip" | "reconstruct") {
        swap(
            "var r_input_depth: texture_2d<FfxFloat32>",
            "var r_input_depth: texture_depth_2d",
        );
        swap(
            "textureLoad(r_input_depth, iPxPos, 0).x",
            "textureLoad(r_input_depth, iPxPos, 0)",
        );
        swap(
            "textureSampleLevel(r_input_depth, s_LinearClamp, fUV, 0.0f).x",
            "textureSampleLevel(r_input_depth, s_LinearClamp, fUV, 0)",
        );
    }
    if matches!(name, "accumulate" | "reconstruct") {
        swap(
            "texture_storage_2d<rg16float, write>",
            "texture_storage_2d<rgba16float, write>",
        );
    }
    // All three reconstructed-depth callbacks share one GPU buffer. Reverse
    // the positive IEEE depth word order so a zeroed buffer means far (1.0).
    // atomicMax in this order selects exactly the same bits as atomicMin.
    match name {
        "reconstruct" => {
            swap(
                "texture_storage_2d<r16float, write>",
                "texture_storage_2d<r32float, write>",
            );
            swap(
                "rw_lock_input_luma, iPxPos, FfxFloat32x4(fLuma)",
                "rw_lock_input_luma, iPxPos, FfxFloat32x4(quantizeToF16(fLuma))",
            );
            swap(
                "atomicMin(&rw_reconstructed_previous_nearest_depth[uTexel], uDepth); // min for standard, max for inverted depth",
                "atomicMax(&rw_reconstructed_previous_nearest_depth[uTexel], 0x3f800000u - uDepth);",
            );
            swap(
                " + iPxSample.x], uValue);",
                " + iPxSample.x], 0x3f800000u - uValue);",
            );
        }
        "clip" => {
            swap(
                "texture_storage_2d<rg8unorm, write>",
                "texture_storage_2d<rgba8unorm, write>",
            );
            swap(
                "var r_reconstructed_previous_nearest_depth: texture_2d<FfxUInt32>",
                "var<storage, read> r_reconstructed_previous_nearest_depth: array<u32>",
            );
            swap(
                "textureDimensions(r_reconstructed_previous_nearest_depth)",
                "FfxUInt32x2(MaxRenderSize())",
            );
            swap(
                "textureLoad(r_reconstructed_previous_nearest_depth, iPxPos, 0).x",
                "0x3f800000u - r_reconstructed_previous_nearest_depth[iPxPos.y * u32(MaxRenderSize().x) + iPxPos.x]",
            );
        }
        "lock" => {
            swap(
                "var rw_reconstructed_previous_nearest_depth: texture_storage_2d<r32uint, write>",
                "var<storage, read_write> rw_reconstructed_previous_nearest_depth: array<u32>",
            );
            swap(
                "textureDimensions(rw_reconstructed_previous_nearest_depth)",
                "FfxUInt32x2(MaxRenderSize())",
            );
            swap(
                "textureStore(rw_reconstructed_previous_nearest_depth, iPxSample, FfxUInt32x4(uValue));",
                "rw_reconstructed_previous_nearest_depth[iPxSample.y * u32(MaxRenderSize().x) + iPxSample.x] = 0x3f800000u - uValue;",
            );
        }
        "luminance" => {
            // The scene has fixed exposure. Run SPD through the shading-change
            // mip; no global handoff, exposure reduction or tail mips needed.
            swap(
                "texture_storage_2d<r16float, write>",
                "texture_storage_2d<rgba16float, write>",
            );
            let from = s.find("        // FSR2_AutoExposure").unwrap();
            let to = s[from..].find("var rw_auto_exposure:").unwrap() + from;
            let end = to + s[to..].find(';').unwrap() + 1;
            s.replace_range(from..end, "");
            s.replace_range(
                s.find("fn SPD_LoadExposureBuffer(").unwrap()
                    ..s.find("fn SPD_LoadMipmap5(").unwrap(),
                "",
            );
            let from = s.find("fn SpdStore(pix:").unwrap();
            let to = s.find("fn SpdLoadIntermediate(").unwrap();
            s.replace_range(from..to, r#"fn SpdStore(pix: FfxInt32x2, outValue: FfxFloat32x4, index: FfxUInt32, slice: FfxUInt32) {
    if (index == u32(LumaMipLevelToUse()) && !ffxWgslOutside(pix, textureDimensions(rw_img_mip_shading_change))) {
        textureStore(rw_img_mip_shading_change, pix, outValue);
    }
}

"#);
            let from = s.find("    if (mips <= 6u || spdPhase == 1u)").unwrap();
            let to = s[from..].find("\n}").unwrap() + from;
            s.replace_range(from..to, "");
        }
        "accumulate" => {
            // Bind only SPD mip 4 as its own single-level texture.
            swap("FfxInt32(mipLevel);", "0i;");
            swap(
                "r_imgMips, s_LinearClamp, fUV, FfxFloat32(mipLevel)",
                "r_imgMips, s_LinearClamp, fUV, 0.0f",
            );
        }
        _ => {}
    }
    // Keep one complete copy of the repeated AMD license per pass.
    let start = s
        .find("// This file is part of the FidelityFX SDK.")
        .unwrap();
    let end = start + s[start..].find("\n\n").unwrap();
    let license = &s[start..end];
    let mut output = format!(
        "// Generated by bridge/tools/fsr2/generate.rs from sp-fidelity 0.3.5.\n// Copyright (c) 2026 Steve Pryde (Rust/WGSL port and tooling).\n{license}\n\n"
    );
    for line in s.replace(license, "").lines() {
        let line = line.trim_end();
        if !line.is_empty() || !output.ends_with("\n\n") {
            output.push_str(line);
            output.push('\n');
        }
    }
    output
}

fn main() {
    let out = PathBuf::from(env::args().nth(1).expect("output directory"));
    let flags = FSR2_SHADER_PERMUTATION_HDR_COLOR_INPUT
        | FSR2_SHADER_PERMUTATION_LOW_RES_MOTION_VECTORS
        | FSR2_SHADER_PERMUTATION_ENABLE_SHARPENING;
    for (name, pass) in [
        ("luminance", ComputeLuminancePyramid),
        ("reconstruct", ReconstructPreviousDepth),
        ("clip", DepthClip),
        ("lock", Lock),
        ("accumulate", AccumulateSharpen),
        ("rcas", Rcas),
    ] {
        let blob = fsr2_get_permutation_blob_by_index(pass as u32, flags).unwrap();
        let source = ffx_get_upscaler_wgsl_source(
            &blob,
            FfxWgslUpscalerOptions {
                core_formats: true,
                buffer_atomics: true,
                strict: true,
                no_wave_operations: true,
                spd_phase: (pass == ComputeLuminancePyramid).then_some(FfxWgslSpdPhase::Tiles),
            },
        )
        .unwrap();
        fs::write(out.join(format!("{name}.wgsl")), adapt(name, source)).unwrap();
    }
}
