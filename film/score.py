"""Generate the original stereo score and weather bed. Requires NumPy."""
from pathlib import Path
import sys
import wave

import numpy as np


RATE = 44100
DURATION = 30
time = np.arange(RATE * DURATION) / RATE
mix = np.zeros((len(time), 2))
rng = np.random.default_rng(327)


def fade(t, start, end):
    level = np.clip((t - start) / (end - start), 0, 1)
    return level * level * (3 - 2 * level)


def note(start, midi, length, gain, pan, bell=False):
    i = round(start * RATE)
    count = min(round(length * RATE), len(time) - i)
    t = np.arange(count) / RATE
    phase = 2 * np.pi * (440 * 2 ** ((midi - 69) / 12)) * t
    if bell:
        wavelet = np.sin(phase) + .30 * np.sin(phase * 2.006) + .13 * np.sin(phase * 3.013)
        envelope = fade(t, 0, .018) * np.exp(-t * 1.85)
    else:
        wavelet = np.sin(phase + .018 * np.sin(t * 3)) + .16 * np.sin(2 * phase)
        envelope = fade(t, 0, 1.15) * np.exp(-t * .19)
    sound = gain * wavelet * envelope * (1 - fade(t, length - .6, length))
    mix[i:i + count] += sound[:, None] * np.sqrt([1 - pan, pan])


for bar, chord in enumerate([(50,57,64,66), (47,54,62,66), (43,55,62,69),
                             (45,57,64,71), (50,57,62,66)]):
    for voice, pitch in enumerate(chord):
        note(bar * 6 + voice * .12, pitch, 7.5, .055, .24 + .16 * voice)
for i, (beat, pitch) in enumerate([(1.3,74),(2.6,78),(4.5,81),(6.9,78),
        (9.3,76),(13.1,71),(15.6,74),(17.2,78),(19.2,81),(21.5,83),
        (23.1,81),(25.5,78),(27.8,74)]):
    note(beat, pitch, 3.2, .105, .32 + .18 * (i % 3), bell=True)

rain = fade(time, 9, 11.7) * (1 - fade(time, 14.4, 17.5))
wind = fade(time, 14.8, 17.2) * (1 - fade(time, 20.4, 23))
for channel in range(2):
    white = rng.normal(0, 1, len(time))
    hiss = np.convolve(white, np.ones(6) / 6, mode="same")
    breeze = np.convolve(white, np.hanning(130) / 18, mode="same")
    mix[:,channel] += .067 * rain * hiss + .063 * wind * breeze * (.7 + .3 * np.sin(time * 1.7))
mix *= (fade(time, 0, .65) * (1 - fade(time, 28.4, 30)))[:,None]
peak = max(np.max(np.abs(mix)), 1e-12)
out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent / "frames" / "score.wav"
out.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(out), "wb") as audio:
    audio.setparams((2, 2, RATE, 0, "NONE", "not compressed"))
    audio.writeframes(np.int16(mix / peak * 21000).astype("<i2").tobytes())
