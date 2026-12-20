"""Generate original, intensely performed emergency takes for the three lead actors."""
import argparse
from pathlib import Path
import subprocess

REACTIONS = {
    "voss": (
        "Hold fast! Damage report! Epsilon! You fired on us during a parley!",
        "Ugh! Damage report! That missile came from your fleet. Call them off!",
        "Get down! Seal the aft bulkhead! Where did that missile come from?!",
        "A middle-aged man with a deep, resonant bass voice, a rough double reed texture, speaking precise British English. An admiral in battle. A violent cry of pain followed immediately by furiously SHOUTED orders. Explosive, breathless panic. Roar over the din of battle."
    ),
    "nera": (
        "Ah! Epsilon, you hit us! Stop firing!",
        "Ah! No, no, no! That's one of your ships! Call them off!",
        "Ah! Hold on! We're hit! I'm losing control of the cutter!",
        "A woman in her thirties, a low smooth British English voice, precise staccato consonants. A terrified test pilot in a cockpit in free fall. Cry out and then SHOUT in desperate panic. Fast and out of breath. Adrenaline."
    ),
    "sela": (
        "Ah! Everybody down! Epsilon, you just fired on a passenger ferry!",
        "Ah! Get those children below! Epsilon, your fleet is firing on us!",
        "Ah! Everybody down! Get the children away from the windows! Now!",
        "A woman in her late fifties. American English, strong warm mid-low voice with a dry slight rasp. A civilian captain under attack, yelling in terror to be heard over a deafening blast. A cry of pain followed by SHOUTED commands, a desperate plea."
    )
}

def mix(takes, output):
    """Master the nine selected takes, including the alternate directed performances."""
    output.mkdir(exist_ok=True, parents=True)
    tuning = {"voss": (20160, 1.105), "nera": (22100, 1.06), "sela": (21400, 1.08)}
    for speaker, (pitch, speed) in tuning.items():
        for blame in ("player", "fleet", "other"):
            key = f"{speaker}-{blame}"
            seed = 48211 if speaker == "sela" or blame == "fleet" else 800
            filters = (f"asetrate={pitch},aresample=24000,atempo={speed},highpass=f=78,"
                       "aecho=0.87:0.86:31|82|131:0.16|0.12|0.05,loudnorm=I=-16:TP=-1.5:LRA=9")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(takes / f"{key}-{seed}.wav"),
                            "-af", filters, "-ac", "1", "-ar", "24000", "-b:a", "80k", "-map_metadata", "-1",
                            str(output / f"{key}.mp3")], check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--seed", type=int, default=48211)
    parser.add_argument("--only", nargs="*")
    parser.add_argument("--reference", action="store_true")
    parser.add_argument("--performed", action="store_true")
    parser.add_argument("--mix", type=Path, metavar="MP3_DIRECTORY",
                        help="Encode the selected WAVs from the two generation passes without inference")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    if args.mix:
        mix(args.output, args.mix)
        raise SystemExit
    import mlx.core as mx
    import numpy as np
    import soundfile as sf
    from mlx_audio.tts.utils import load_model
    from audition import SCRIPTS
    model = load_model("mlx-community/Qwen3-TTS-12Hz-1.7B-" + ("Base" if args.reference or args.performed else "VoiceDesign") + "-8bit")
    for i, (speaker, (*texts, prompt)) in enumerate(REACTIONS.items()):
        for j, (blame, text) in enumerate(zip(["player", "fleet", "other"], texts)):
            key = f"{speaker}-{blame}"
            if args.only and key not in args.only:
                continue
            mx.random.seed(args.seed + 19*i + 3*j)
            if args.reference or args.performed:
                if args.performed:
                    anchor = "other" if speaker == "sela" else "fleet"
                    sample = args.output / f"{speaker}-{anchor}-48211.wav"
                    transcript = texts[2 if anchor == "other" else 1]
                else:
                    sample = args.output / f"{speaker}-{1 if speaker != 'nera' else 2}.wav"
                    transcript = SCRIPTS[speaker][0]
                frames = list(model.generate(text=text, ref_audio=str(sample), ref_text=transcript,
                                             lang_code="english", max_tokens=192, temperature=.84))
            else:
                frames = list(model.generate_voice_design(text=text, instruct=prompt,
                                                          language="english", max_tokens=192, temperature=.85))
            samples = np.concatenate([np.asarray(item.audio).reshape(-1) for item in frames])
            samples *= .88 / max(.02, np.max(np.abs(samples)))
            take = args.output / f"{key}-{args.seed}{'-ref' if args.reference else ''}.wav"
            sf.write(take, samples, frames[0].sample_rate, subtype="PCM_16")
            print(take, text, flush=True)
