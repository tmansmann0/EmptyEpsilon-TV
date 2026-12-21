"""Read one English line in a registered synthetic voice with Qwen3-TTS Base."""
import argparse
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import mlx.core as mx
from mlx_audio.tts.utils import load_model
import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[1]


def lookup(voice_id):
    records = json.loads(subprocess.check_output([
        "node", "--input-type=module", "-e",
        "import {voiceOptions} from './client/npc.js'; "
        "import {specialVoices} from './client/peoples/catalog.js'; "
        "console.log(JSON.stringify([...voiceOptions,...specialVoices]))"
    ], cwd=ROOT))
    for entry in records:
        if entry["id"] == voice_id:
            return entry
    raise ValueError("Choose a registered voice from " + ", ".join(v["id"] for v in records))


def speak(voice, line, output, seed):
    sample = ROOT / "client" / voice["sample"].lstrip("/")
    if output.suffix.lower() != ".wav" or output.exists():
        raise ValueError("Choose a new output path ending in .wav")
    with TemporaryDirectory() as folder:
        ref = str(Path(folder) / "reference.wav")
        subprocess.run(["ffmpeg", "-v", "error", "-i", str(sample), "-ar", "24000", "-ac", "1", ref],
                       check=True)
        model = load_model("mlx-community/Qwen3-TTS-12Hz-1.7B-Base-8bit")
        mx.random.seed(seed)
        frames = list(model.generate(text=line, ref_audio=ref, ref_text=voice["greeting"],
                                     lang_code="english", temperature=.62, top_p=.90,
                                     max_tokens=70 + 10 * len(line.split())))
        samples = np.concatenate([np.asarray(frame.audio).reshape(-1) for frame in frames])
        peak = np.max(np.abs(samples))
        if not np.isfinite(peak) or peak < .001:
            raise ValueError("No usable signal")
        output.parent.mkdir(exist_ok=True, parents=True)
        sf.write(output, samples * (.88 / peak), frames[0].sample_rate, subtype="PCM_16")
        print(voice["label"], output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("voice", help="Registered ID, e.g. parity, or a saved officer JSON file")
    parser.add_argument("line", help="Text to speak")
    parser.add_argument("output", type=Path)
    parser.add_argument("--seed", type=int, default=12810)
    args = parser.parse_args()
    key = args.voice
    if key.endswith(".json"):
        data = json.loads(Path(key).read_text())
        key = data.get("npc", data)["voice"]
    speak(lookup(key), args.line, args.output, args.seed)
