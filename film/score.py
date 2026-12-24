"""Synthesises the film's music and sounds. Nothing is sampled or licensed.

Reads film/timeline.json, the same file the picture reads, so moving a moment
moves its sound. Usage: python3 film/score.py out.wav
"""
import json, sys, wave
from pathlib import Path
import numpy as np

T = json.loads(Path(__file__).with_name("timeline.json").read_text())
SR, BEAT = 48000, 60 / T["bpm"]
N = int(T["length"] * SR)
rng = np.random.default_rng(4)
music, sounds = np.zeros((N, 2)), np.zeros((N, 2))


def put(bus, at, tone, gain=1.0, pan=0.0):
    i = int(at * SR)
    tone = tone[: max(0, N - i)]
    bus[i : i + len(tone), 0] += tone * gain * np.cos((pan + 1) * np.pi / 4)
    bus[i : i + len(tone), 1] += tone * gain * np.sin((pan + 1) * np.pi / 4)


def secs(d):
    return np.arange(int(d * SR)) / SR


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def soften(x, cut):
    """One-pole low-pass."""
    a, y, out = np.exp(-2 * np.pi * cut / SR), 0.0, np.empty_like(x)
    for i, v in enumerate(x):
        y = (1 - a) * v + a * y
        out[i] = y
    return out


def marimba(note, d=0.7):
    t, f = secs(d), hz(note)
    return (np.sin(2 * np.pi * f * t) * np.exp(-t * 6) + 0.35 * np.sin(2 * np.pi * f * 3.98 * t) * np.exp(-t * 20) + 0.1 * np.sin(2 * np.pi * f * 9.6 * t) * np.exp(-t * 45)) * np.minimum(1, t * 900)


def bass(note, d=0.42):
    t, f = secs(d), hz(note)
    return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)) * np.exp(-t * 4) * np.minimum(1, t * 300) * np.minimum(1, (d - t) * 60)


def pad(notes, d):
    t = secs(d)
    x = sum(np.sin(2 * np.pi * hz(n) * (1 + k) * t) for n in notes for k in (-0.0012, 0.0012))
    return x * np.minimum(1, t / 0.25) * np.minimum(1, (d - t) / 0.4) / len(notes)


def thump(f=70, d=0.3, grit=0.3):
    t = secs(d)
    return np.sin(2 * np.pi * (f * t + 26 * (1 - np.exp(-t * 32)) / 32 * 3)) * np.exp(-t * 14) + grit * soften(rng.standard_normal(len(t)), 900) * np.exp(-t * 40) * 3


KICK, KNOCK = thump(48, 0.28, 0.12), thump(150, 0.18, 0.5)
t_ = secs(0.05)
SHAKE = (lambda n: (n - soften(n, 5000)) * np.exp(-t_ * 90))(rng.standard_normal(len(t_)))
t_ = secs(0.16)
SNAP = (lambda n: (soften(n, 5200) - soften(n, 1100)) * np.exp(-t_ * 30) * 2.2)(rng.standard_normal(len(t_)))

CHORDS = [[53, 57, 60, 64], [50, 57, 60, 65], [46, 53, 58, 62], [48, 55, 58, 64]]  # F, Dm, Bb, C7
RUN = [0, 2, 1, 3, 2, 1, 3, 2]


MINOR = [[50, 57, 60, 65], [46, 53, 58, 62], [43, 50, 58, 62], [45, 52, 57, 61]]  # Dm, Bb, Gm, A
WALK = [0, 1, 2, 3, 2, 3, 1, 2]
TUNE = [77, None, 76, 77, 81, None, 77, None, 74, None, 77, 74, 72, None, None, None, 74, None, 77, 81, 82, None, 81, 77, 79, None, 76, None, 72, None, 76, None]


def groove(start, end, chords=CHORDS, run=RUN, drums=1.0, bells=0.17, tune=False):
    first = int(round(start / BEAT * 2))
    for k in range(first, int(round(end / BEAT * 2))):
        at, j = k * BEAT / 2, k - first
        chord = chords[(j // 8) % 4]
        put(music, at, marimba(chord[run[j % 8]] + 12), bells, 0.35 if j % 2 else -0.35)
        put(music, at + (0.012 if j % 2 else 0), SHAKE, 0.05 if j % 2 else 0.028, 0.2)
        if j % 8 in (0, 3, 6):
            put(music, at, bass(chord[0] - 12), 0.3)
        if drums and j % 4 == 0:
            put(music, at, KICK, 0.42 * drums)
        if drums and j % 4 == 2:
            put(music, at, SNAP, 0.17 * drums, -0.1)
        if j % 8 == 0:
            put(music, at, pad(chord, min(BEAT * 4, end - at + 0.3)), 0.055)
        if tune and TUNE[j % 32]:
            put(music, at, marimba(TUNE[j % 32], 1.0), 0.2, 0.1)


def chime(at, notes, gain=0.22, step=0.07, d=2.2):
    for i, n in enumerate(notes):
        put(music, at + i * step, marimba(n, d), gain, -0.4 + i * 0.8 / max(1, len(notes) - 1))


# What it is: the name, then straight into a walk.
chime(T["logo"], (65, 69, 72, 77))
put(music, T["logo"], pad([41, 53, 57, 60, 64], 2.4), 0.13)
put(music, T["logo"], KICK, 0.45)
groove(T["what"][0], T["ask"][0], drums=0.9)
# The question: lighter, with a held breath after the answer.
groove(T["ask"][0], T["says"][0], drums=0.5, bells=0.12)
groove(T["says"][0], T["s1"][0], MINOR, WALK, drums=0, bells=0.11)
# How it works: back in the light.
groove(T["s1"][0], T["tries"][0], drums=0.9)
# The music thins out while the armchair tries.
for k in range(int((T["s3"][0] - T["tries"][0]) / BEAT)):
    put(music, T["tries"][0] + k * BEAT, bass(41 + (k % 2) * 7, 0.2), 0.22)
    put(music, T["tries"][0] + (k + 0.5) * BEAT, SHAKE, 0.05)
groove(T["s3"][0], T["answer"][0], drums=0.8, bells=0.12)
# What you get, and everything else it does: the full band and a tune.
groove(T["answer"][0], T["just"][0], tune=True)
groove(T["just"][0], T["held"][0], tune=True)
groove(T["held"][0], T["end"], run=WALK, drums=0.9)
chime(T["end"], (65, 69, 72, 77, 81), 0.24)
put(music, T["end"], pad([41, 53, 57, 60, 65], 4.3), 0.15)
put(music, T["end"], KICK, 0.5)
chime(T["end"] + 1.4, (77, 81, 84), 0.12, 0.12)


def pop(at, note, gain=0.2, side=0.0):
    put(sounds, at, marimba(note, 0.3), gain, side)
    put(sounds, at, thump(240, 0.08, 0.2), 0.12, side)


for i, at in enumerate(T["minis"]):
    put(sounds, at + 0.12, thump(70 + 20 * i, 0.3, 0.35), 0.4, -0.5 + i * 0.5)
    pop(at + 0.12, (65, 69, 72)[i], 0.2, -0.5 + i * 0.5)
pop(T["question"], 72, side=0.3)
pop(T["typing"], 67, 0.12, -0.3)
pop(T["reply"], 76, 0.24, -0.3)
for i, at in enumerate(T["measure"]):
    pop(at, (65, 69, 72, 74, 77)[i], 0.2, -0.5 + i * 0.25)
put(sounds, T["couch"], thump(58, 0.35, 0.4), 0.55, 0.1)


def nope(at, gain=1.0):
    """Two dull notes a semitone apart: it doesn't go."""
    put(sounds, at, thump(88, 0.3, 0.7), 0.6 * gain, 0.15)
    put(sounds, at + 0.02, marimba(48, 0.5) + marimba(49, 0.5), 0.26 * gain)


for at in T["tries"]:
    nope(at + T["hit"])
for i, at in enumerate(T["ticks"]):
    pop(at, (65, 67, 69, 72, 74, 77)[i], 0.2, -0.5)
a, b = T["count"]
for i in range(24):
    put(sounds, a + (b - a) * i / 24, marimba(77 + (i % 4) * 2, 0.12), 0.05, -0.5)
put(sounds, T["sure"], marimba(72, 0.9) + marimba(76, 0.9), 0.16)
put(sounds, T["cross"], thump(130, 0.16, 0.9), 0.35, -0.3)
put(sounds, T["tested"], marimba(60, 1.0) + marimba(65, 1.0) + marimba(69, 1.0), 0.14, 0.2)
pop(T["fix"], 72, 0.16)
# A clock ticks while dinner cooks and the van drives.
for a, b in (T["cooking"], T["driving"]):
    for i in range(int((b - a) * 8)):
        put(sounds, a + i / 8, thump(900 if i % 2 else 700, 0.03, 0.1), 0.07, 0.4 if i % 2 else -0.4)
nope(T["late"], 0.7)
for i, n in enumerate((72, 76, 79)):
    put(sounds, T["found"] + i * 0.08, marimba(n, 0.9), 0.16, -0.2 + i * 0.2)
for i, at in enumerate(T["tiles"]):
    put(sounds, at + 0.1, KNOCK, 0.28, -0.4 if i % 2 == 0 else 0.4)
    pop(at + 0.1, (65, 67, 69, 72, 74, 77)[i], 0.13, -0.4 if i % 2 == 0 else 0.4)
for i in range(18):
    put(sounds, T["grid"] + 0.33 + i * 0.05, thump(170, 0.1, 0.5), 0.12, -0.4 + i * 0.045)
for i in range(8):
    put(sounds, T["red"] + i * 0.06, marimba(60 - i, 0.4), 0.1, -0.3 + i * 0.08)

mix = music * 0.95 + sounds
# A small room, so it doesn't sound dry.
for delay, g in ((0.031, 0.16), (0.047, 0.12), (0.071, 0.08), (0.113, 0.05)):
    k = int(delay * SR)
    mix[k:] += mix[:-k, ::-1] * g
fade = int(1.2 * SR)
mix[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.5
mix = np.tanh(mix / np.abs(mix).max() * 2.2) * 0.84
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2), w.setsampwidth(2), w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
