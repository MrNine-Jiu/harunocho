"""Generate the original stereo score and weather bed. Requires NumPy."""
from pathlib import Path
import sys
import wave

import numpy as np


RATE = 44100
DURATION = 125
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


# One motif changes register and tempo as the camera moves from glass to timber.
harmony = [(50,57,64,66), (55,62,66,69), (50,57,64,69), (47,54,62,66),
           (43,54,59,66), (45,52,59,64), (43,55,62,69), (50,57,62,66),
           (47,54,62,69), (45,57,64,71), (50,57,64,66)]
bridge = [(55,59,62,69), (52,59,64,67), (45,57,62,66), (47,54,62,69),
          (50,57,64,66), (43,55,62,67)]
harmony = harmony[:4] + bridge[:2] + harmony[4:8] + bridge[2:] + harmony[8:]
for bar, chord in enumerate(harmony):
    for voice, pitch in enumerate(chord):
        note(bar * 7.2 + voice * .15, pitch, 8.6, .050, .23 + .16 * voice)
melody = [(1.4,74),(3.3,78),(6.6,81),(9,78),(12.8,76),(16.8,81),(19.2,83),
          (23.6,78),(26.2,76),(29,71),(32.3,74),(36.6,69),(40.3,71),(43.6,74),
          (46.3,78),(49,81),(52.6,78),(55.8,76),(60,83),(64.2,81),(67.6,78),
          (71.6,76),(74.6,78),(77.3,74)]
melody = [(beat * 1.54,pitch) for beat,pitch in melody] + [
    (27.5,83),(34.3,78),(55.7,71),(67.4,78),(91.6,76),(100.1,81),(121.5,74)]
for i,(beat,pitch) in enumerate(melody):
    note(beat,pitch,3.4,.102,.32+.18*(i%3),bell=True)
rain = fade(time, 39, 45) * (1 - fade(time, 61, 64))
wind = fade(time, 68, 74) * (1 - fade(time, 86, 91))
for channel in range(2):
    white = rng.normal(0, 1, len(time))
    hiss = np.convolve(white, np.ones(6) / 6, mode="same")
    breeze = np.convolve(white, np.hanning(130) / 18, mode="same")
    mix[:,channel] += .067 * rain * hiss + .063 * wind * breeze * (.7 + .3 * np.sin(time * 1.7))
mix *= (fade(time, 0, .65) * (1 - fade(time, 121.8, DURATION)))[:,None]
peak = max(np.max(np.abs(mix)), 1e-12)
out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent / "frames" / "score.wav"
out.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(out), "wb") as audio:
    audio.setparams((2, 2, RATE, 0, "NONE", "not compressed"))
    audio.writeframes(np.int16(mix / peak * 21000).astype("<i2").tobytes())
