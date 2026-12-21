"""Build original NPC greeting auditions on Apple silicon."""
import argparse
import json
from pathlib import Path
import subprocess

import mlx.core as mx
import numpy as np
import soundfile as sf
from mlx_audio.tts.utils import load_model

ROOT = Path(__file__).resolve().parents[1]
DIRECTIONS = {
    "flint": "A man in his fifties with a worn deep bass rumble and a very slight American Southern drawl. A grizzled veteran quietly reassuring another pilot on the radio. Intimate and clear.",
    "reed": "Male in his forties, even measured English with a soft Scottish accent. A clear, mellow mid-low baritone. Calmly speaking to a colleague on another deck.",
    "kite": "A man in his twenties with a quick, bright tenor. Natural Australian English, a watchful junior officer, direct and just a little impatient.",
    "lake": "A woman in her forties speaking relaxed, measured American English. Warm, grounded and authoritative. Medium pitch and clear pronunciation, dry understated humor.",
    "vale": "A middle-aged woman with a husky, low contralto speaking soft, precise British English. A neutral captain deciding whether to offer help. Reserved and dignified.",
    "lark": "Woman in her twenties speaking clear Indian English. A bright musical voice with a light, steady rhythm, professional and alert, friendly with restrained urgency."
}

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--peoples", action="store_true", help="Render the race package voice designs")
    parser.add_argument("--only", nargs="*")
    parser.add_argument("--seed", type=int, default=826)
    args = parser.parse_args()
    model = load_model("mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit")
    voices = json.loads(subprocess.check_output([
        "node", "--input-type=module", "-e",
        "import {voices} from './client/peoples/voices.js'; console.log(JSON.stringify(voices))" if args.peoples else
        "import {voiceOptions} from './client/npc.js'; console.log(JSON.stringify(voiceOptions))"
    ], cwd=ROOT))
    args.output.mkdir(exist_ok=True, parents=True)
    for i, voice in enumerate(voices):
        key = voice["id"]
        if (not args.peoples and key not in DIRECTIONS) or (args.only and key not in args.only):
            continue
        mx.random.seed(voice.get("seed", args.seed + 23 * i))
        frames = list(model.generate_voice_design(text=voice["greeting"], instruct=voice.get("direction") or DIRECTIONS[key],
                                                  language="english", max_tokens=145, temperature=.72))
        samples = np.concatenate([np.asarray(item.audio).reshape(-1) for item in frames])
        samples *= .88 / max(.02, np.max(np.abs(samples)))
        take = args.output / (key + ".wav")
        sf.write(take, samples, frames[0].sample_rate, subtype="PCM_16")
        target = ROOT / "client" / voice["sample"].lstrip("/")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(take), "-ac", "1",
                        "-af", "highpass=f=65,loudnorm=I=-18:TP=-2:LRA=10",
                        "-ar", "24000", "-b:a", "72k", "-map_metadata", "-1", str(target)], check=True)
        print(key, voice["greeting"], flush=True)
