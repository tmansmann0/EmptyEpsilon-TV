"""Render two takes for each original character on Apple silicon. No voice cloning."""
import argparse
from pathlib import Path

import mlx.core as mx
import numpy as np
import soundfile as sf
from mlx_audio.tts.utils import load_model

SCRIPTS = {
    'voss': (
        "You have arrived at a sacred tide. Turn your ship away, and I will permit the refuge ferry to depart. Veyra owes my people a debt of breath.",
        "A middle-aged man with a deep, resonant bass voice, a rough double reed texture, speaking precise British English. Measured and grave, almost tender. An admiral delivering an ultimatum.",
        "Older male voice in lightly accented Irish English. Commanding low gravelly baritone, tightly controlled, quietly furious, intentional pauses before the threat."),
    'nera': (
        "Keep this channel narrow. I have the return-flow records. The marshal has told our people that Veyra has stolen their water. It has not.",
        "Young adult woman speaking lightly Irish accented English. Soft, quiet, breathy alto with a bright edge. A quick confidential warning with restrained urgency and an emphatic ending.",
        "A woman in her thirties, a low smooth British English voice, precise staccato consonants, confidential, urgent, holding back fear. A technical pilot revealing a secret."),
    'sela': (
        "Epsilon, this is Sela Orr. I have a city under the clouds and a ferry full of children. The air is thinning. Please tell me you came to help.",
        "A woman in her late fifties. American English, strong warm mid-low voice with a dry slight rasp. Exhausted but still in charge, speaking naturally and with feeling, last line is a plea.",
        "Middle aged female voice with a warm Australian accent, frayed, direct, grounded and clear. Urgent civilian distress call. Genuine desperation breaks through her professional composure.")
}

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    args.output.mkdir(exist_ok=True, parents=True)
    model = load_model('mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit')
    for i, (character, (text, *takes)) in enumerate(SCRIPTS.items()):
        for n, prompt in enumerate(takes, 1):
            mx.random.seed(4420 + 2 * i + n)
            output = list(model.generate_voice_design(text=text, instruct=prompt,
                          language='english', max_tokens=260, temperature=0.78))
            samples = np.concatenate([np.asarray(item.audio).reshape(-1) for item in output])
            samples *= 0.88 / max(0.02, np.max(np.abs(samples)))
            name = args.output / f'{character}-{n}.wav'
            sf.write(name, samples, output[0].sample_rate, subtype='PCM_16')
            print(name, round(len(samples) / output[0].sample_rate, 1), 'seconds', flush=True)
