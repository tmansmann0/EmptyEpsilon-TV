"""Record scripted replies using the three original synthetic audition takes. Apple silicon."""
import argparse
import json
from pathlib import Path
import subprocess

import mlx.core as mx
import numpy as np
import soundfile as sf
from mlx_audio.tts.utils import load_model

from audition import SCRIPTS
from impact_voices import REACTIONS

ROOT = Path(__file__).resolve().parents[1]
SELECTED = {"voss": 1, "nera": 2, "sela": 1}
# The three most urgent plot beats use their own performances. The
# speaker's emergency take supplies breath and projection for these lines.
PICKUPS = {
    "sela-front": ("player", 625, 21100, 1.05),
    "nera-surplus": ("fleet", 887, 22100, 1.045),
    "voss-force": ("fleet", 895, 20160, 1.05),
}


def render(model, speaker, key, text, args):
    name = f"{speaker}-{key}"
    target = args.output / f"{name}.mp3"
    if target.exists() and not args.replace:
        return
    take = args.takes / f"{speaker}-{SELECTED[speaker]}.wav"
    spoken = text.replace("105%", "one hundred and five percent")
    prompt = SCRIPTS[speaker][0]
    seed = args.seed + sum((i+1)*ord(c) for i, c in enumerate(name))
    settings = dict(temperature=.62, top_p=.90, max_tokens=60 + 9 * len(spoken.split()))
    filters = ""
    if name in PICKUPS and args.directed:
        anchor, seed, pitch, speed = PICKUPS[name]
        take = args.takes / f"{speaker}-{anchor}-48211.wav"
        prompt = REACTIONS[speaker][["player", "fleet", "other"].index(anchor)]
        if name == "voss-force":
            spoken = spoken.replace(".", "!")
        if name == "sela-front":
            spoken = spoken.rstrip(".") + "!"
        settings = dict(temperature=.83, top_p=.93, max_tokens=240)
        filters = f"asetrate={pitch},aresample=24000,atempo={speed},"
    mx.random.seed(seed)
    frames = list(model.generate(text=spoken, ref_audio=str(take), ref_text=prompt,
                                 lang_code="english", **settings))
    samples = np.concatenate([np.asarray(item.audio).reshape(-1) for item in frames])
    if not np.isfinite(samples).all() or np.max(np.abs(samples)) < .001:
        raise ValueError(f"No usable signal for {name}")
    samples *= .88 / np.max(np.abs(samples))
    rate = frames[0].sample_rate
    temp = args.takes / f"{name}.wav"
    sf.write(temp, samples, rate, subtype="PCM_16")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(temp), "-ac", "1",
                    "-af", filters + "highpass=f=65,loudnorm=I=-18:TP=-2:LRA=10",
                    "-ar", "24000", "-b:a", "72k", "-map_metadata", "-1", str(target)], check=True)
    print(name, round(len(samples) / rate, 2), "s", len(text.split()), "words", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("takes", type=Path, help="Directory from audition.py, also used for WAV output")
    parser.add_argument("--output", type=Path, default=ROOT / "client/assets/voice")
    parser.add_argument("--only", nargs="*", help="Selected speaker-key names")
    parser.add_argument("--seed", type=int, default=198027)
    parser.add_argument("--replace", action="store_true")
    parser.add_argument("--directed", action="store_true", help="Use the selected action takes from impact_voices.py")
    args = parser.parse_args()
    args.output.mkdir(exist_ok=True, parents=True)
    lines = json.loads(subprocess.check_output([
        "node", "--input-type=module", "-e",
        "import {recordings} from './scenarios/recordings.js'; console.log(JSON.stringify(recordings))"
    ], cwd=ROOT))
    model = load_model("mlx-community/Qwen3-TTS-12Hz-1.7B-Base-8bit")
    for speaker, table in lines.items():
        for key, text in table.items():
            if not args.only or f"{speaker}-{key}" in args.only:
                render(model, speaker, key, text, args)
