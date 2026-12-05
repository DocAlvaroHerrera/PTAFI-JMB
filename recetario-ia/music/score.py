"""«Cómo crear un recetario con IA» — original score. A West-Coast cool-jazz combo that ASSEMBLES like the recipe book:
hook = vibraphone alone (one loose note per flying scrap) + finger snaps; title + pizzicato bass; step 1 + brushes;
step 2 + glockenspiel (celesta colour) on every card row; step 3 + flute; payoff = full combo + muted trumpet theme + ride;
ending = the band leaves, vibraphone (now in order) and bass, a last Fmaj9 with motor tremolo.
120 BPM, 4/4, swung eighths, F major. Two true silences (19.5–20.0, 43.5–44.0).
Run from the library root:  "$LIB/.venv/bin/python" <project>/music/score.py
Writes music/score.wav, music/stems/*.wav, music/hits.json."""
import sys, os, json
LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar'))
sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
from core.audio import sampler as S
from core.audio.sfx import SR, add

OUT = os.path.dirname(os.path.abspath(__file__))
S.seed(56); rng = np.random.default_rng(56)
B = 0.5; DUR = 63.0; N = int(DUR * SR); SW = 0.6
def sw(t):                                   # swing an off-beat eighth given in straight time
    k = t / B; w = np.floor(k + 1e-9); f = k - w
    return (w + (SW if abs(f - .5) < 1e-6 else f)) * B
stems = {k: np.zeros((N, 2), np.float32) for k in ('vib', 'bass', 'drums', 'lead', 'glock')}
hits = []
def hit(t, label): hits.append(dict(t=round(float(t), 4), label=label))
def M(p): return S.midi(p) if isinstance(p, str) else p
def bpf(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x).astype(np.float32)
def motor(x, rate=5.0, depth=.3):
    tt = np.arange(len(x)) / SR; return (x * (1 - depth * (.5 + .5 * np.sin(2 * np.pi * rate * tt)))).astype(np.float32)

def vib(t, ps, dur, vel=.5, pan=-.2, hard=False, trem=0., gain=1.):
    for i, p in enumerate(ps if isinstance(ps, (list, tuple)) else [ps]):
        x = S.note('vibraphone_hard' if hard else 'vibraphone', M(p), dur, vel=vel)
        if trem: x = motor(x, depth=trem)
        add(stems['vib'], x, t + i * .012, gain, pan + (i - 1.5) * .07)
def gliss(t0, t1, lo=53, hi=89, vel0=.25, vel1=.5, pan=-.1):
    scale = [m for m in range(lo, hi + 1) if m % 12 in (0, 2, 4, 5, 7, 9, 11)]
    n = len(scale); step = (t1 - t0) / n
    for i, m in enumerate(scale): add(stems['vib'], S.note('vibraphone_hard', m, .9, vel=vel0 + (vel1 - vel0) * i / n), t0 + i * step, .7, pan + .4 * i / n)
def bass(t, p, dur, vel=.62): add(stems['bass'], S.note('jazz_bass', M(p), dur, vel=vel), t, 1.0, .05)
def flute(t, p, beats, vel=.5): add(stems['lead'], S.note('flute', M(p), max(.15, beats * B * .9), vel=vel, release=.1), t - .02, .85, .25)
def tpt(t, p, beats, vel=.55): add(stems['lead'], S.note('trumpet_mute', M(p), max(.15, beats * B * .9), vel=vel, release=.12), t - .02, .8, .3)
def glock(t, p, vel=.45, pan=.35): add(stems['glock'], S.note('glockenspiel', M(p), 1.6, vel=vel), t, .55, pan)
def snap(t, g=.35):                          # finger snap: a bright noise crack with a short body
    d = .07; n = int(d * SR); x = rng.standard_normal(n).astype(np.float32)
    x = bpf(x, 1800, 7000) * np.exp(-np.arange(n) / SR / .012).astype(np.float32)
    add(stems['drums'], x / (np.abs(x).max() + 1e-9), t, g, .35)
def brush_tap(t, v=.3): add(stems['drums'], S.hit('snare2', 'taps', v), t, .5, -.15)
def pedal(t, v=.35): add(stems['drums'], S.hit('hihat', 'pedal', v), t, .45, .2)
def ride(t, v=.35): add(stems['drums'], S.hit('sus_cymbal', 'stick', v), t, .32, .3)
def bongo(t, which='bongo_high', v=.55): add(stems['drums'], S.hit('world_perc', which, v), t, .6, -.3)
def swirl(t0, t1, g=.05):                    # brush swirl: band-passed noise breathing once a beat
    n = int((t1 - t0) * SR); x = bpf(rng.standard_normal(n).astype(np.float32), 2500, 9000)
    tt = np.arange(n) / SR; x *= (.55 + .45 * np.sin(2 * np.pi * tt / B - 1.2) ** 2).astype(np.float32)
    f = min(n, int(.05 * SR)); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    add(stems['drums'], x / (np.abs(x).max() + 1e-9), t0, g, 0)

# ---------------------------------------------------------------- harmony: (start, root, chord tones for the vibes)
CH = [(0, 'F2', ['A3', 'C4', 'E4', 'G4']), (6, 'F2', ['A3', 'C4', 'E4', 'G4']), (8, 'D2', ['F#3', 'C4', 'E4', 'A4']), (10, 'G2', ['F3', 'Bb3', 'D4', 'A4']),
      (11, 'C2', ['E3', 'Bb3', 'D4', 'G4']), (12, 'F2', ['A3', 'E4', 'G4', 'C5']), (14, 'D2', ['F#3', 'C4', 'E4', 'A4']), (16, 'G2', ['F3', 'Bb3', 'D4', 'A4']), (18, 'C2', ['E3', 'Bb3', 'D4', 'G4']),
      (20, 'F2', ['A3', 'E4', 'G4', 'C5']), (22, 'C2', ['E3', 'Bb3', 'D4', 'G4']),
      (24, 'D2', ['F3', 'C4', 'E4', 'A4']), (26, 'G2', ['F3', 'Bb3', 'D4', 'A4']), (28, 'C2', ['E3', 'Bb3', 'D4', 'G4']), (30, 'F2', ['A3', 'E4', 'G4', 'C5']), (32, 'D2', ['F#3', 'C4', 'E4', 'A4']),
      (34, 'G2', ['F3', 'Bb3', 'D4', 'A4']), (35, 'Bb1', ['D4', 'F4', 'A4', 'C5']), (37, 'A1', ['G3', 'C#4', 'E4', 'Bb4']), (39, 'D2', ['F3', 'C4', 'E4', 'A4']), (41, 'G2', ['F3', 'Bb3', 'D4', 'A4']),
      (43, 'C2', ['E3', 'Bb3', 'D4', 'G4']), (44, 'F2', ['A3', 'E4', 'G4', 'C5']), (46, 'Bb1', ['D4', 'F4', 'A4', 'C5']), (48, 'C2', ['E3', 'Bb3', 'D4', 'G4']),
      (49.5, 'F2', ['A3', 'E4', 'G4', 'C5']), (51, 'D2', ['F#3', 'C4', 'E4', 'A4']), (52, 'G2', ['F3', 'Bb3', 'D4', 'A4']), (53, 'C2', ['E3', 'Bb3', 'D4', 'G4']),
      (54, 'F2', ['A3', 'E4', 'G4', 'C5']), (56, 'Bb1', ['D4', 'F4', 'A4', 'C5']), (58, 'C2', ['E3', 'Bb3', 'D4', 'G4']), (60, 'F2', ['A3', 'E4', 'G4', 'C5'])]
def chord_at(t): return [c for c in CH if c[0] <= t + 1e-6][-1]
SIL = [(19.5, 20.0), (43.5, 44.0)]
def silent(t): return any(a - 1e-6 <= t < b for a, b in SIL)

# ---------------------------------------------------------------- hook: vibes alone, one loose note per scrap, snaps on 2 and 4
for i, (t, p) in enumerate(zip([.5, 1, 1.5, 2, 2.5, 3, 3.5, 4.0], ['C5', 'A4', 'F5', 'D5', 'G5', 'Bb4', 'C6', 'A5'])):
    vib(t, p, 1.2, vel=.42 + .03 * i, hard=True, pan=-.4 + i * .1); hit(t, 'scrap')
for t in np.arange(0.5, 6.0, 1.0): snap(t)
gliss(4.5, 5.9, 60, 84, .2, .45); hit(6.0, 'title')
vib(6.0, ['F3', 'A3', 'E4', 'G4', 'C5'], 2.2, vel=.5, trem=.2)

# ---------------------------------------------------------------- bass enters at the title; walking quarters (half notes under the voice in step 1)
def walk(t0, t1, half=False):
    t = t0
    while t < t1 - 1e-6:
        if not silent(t):
            st, root, tones = chord_at(t); r = M(root); nxt = M(chord_at(t + 2.0)[1]) if t + 2.0 < DUR else r
            beat = int(round((t - st) / B)) % 4
            line = [r, r + 4 if M(tones[0]) % 12 == (r + 4) % 12 else r + 3, r + 7, nxt + (1 if nxt < r + 7 else -1)]
            if half: bass(t, r if beat < 2 else r + 7, B * 1.9, .58)
            else: bass(t, line[beat] if line[beat] > 28 else line[beat] + 12, B * .95, .6 + .05 * (beat == 0))
        t += 2 * B if half else B
walk(6.0, 12.0); walk(12.0, 19.5, half=True); walk(20.0, 33.5); walk(35.0, 43.5); walk(44.0, 49.5); walk(49.5, 54.0)
for t in np.arange(54.0, 60.0, 1.0): bass(t, chord_at(t)[1], 0.9, .5)
bass(60.0, 'F1' if S.midi('F1') >= 24 else 'F2', 3.0, .6)
for t in [7.0, 7.5, 8.0]: bongo(t, 'bongo_high', .6); hit(t, 'medal')
for t in [6.5, 9.5]: snap(t, .25)

# ---------------------------------------------------------------- comping: vibes chords on 1 and the "and" of 2 (swung), from the title on
def comp(t0, t1, vel=.36, every=2.0):
    t = t0
    while t < t1 - 1e-6:
        if not silent(t) and not silent(t + .75):
            tones = chord_at(t)[2]; vib(t, tones, .9, vel=vel, pan=-.25); vib(sw(t + .75), tones[1:], .5, vel=vel * .8, pan=-.2)
        t += every
comp(8.0, 10.5); comp(14.0, 19.5, .3); comp(22.0, 24.0); comp(26.0, 33.5); comp(37.0, 43.5, .3); comp(45.0, 48.5); comp(50.0, 54.0, .4)
# travels: glissandi (L-cut over the arrival)
for a, b in [(10.5, 11.9), (33.5, 34.9), (48.5, 49.4)]: gliss(a, b, 60, 86, .22, .5)

# ---------------------------------------------------------------- step chords (each step has its own vibraphone chord)
vib(12.0, ['F3', 'A3', 'E4', 'G4', 'C5'], 2.4, vel=.55, trem=.25); hit(12.0, 'step1')
vib(20.0, ['A4'], .5, vel=.35, hard=True)                       # the send: after the silence
gliss(20.05, 20.45, 72, 89, .25, .45); vib(20.5, ['A3', 'E4', 'G4', 'C5', 'F5'], 2.0, vel=.5, trem=.25); hit(20.0, 'send')
vib(24.0, ['F3', 'C4', 'E4', 'A4', 'D5'], 2.4, vel=.55, trem=.25); hit(24.0, 'step2')
vib(35.0, ['D4', 'F4', 'A4', 'C5', 'E5'], 2.4, vel=.55, trem=.25); hit(35.0, 'step3')

# ---------------------------------------------------------------- drums: brushes from step 1 on (taps on 2 & 4, swirl), pedal hat
def brushes(t0, t1, v=.28):
    swirl(t0, t1)
    for t in np.arange(t0, t1 - 1e-6, B):
        k = int(round(t / B)) % 4
        if silent(t): continue
        if k in (1, 3): brush_tap(t, v); pedal(t, .3)
for a, b in [(12.0, 19.5), (20.0, 33.5), (35.0, 43.5), (44.0, 49.5)]: brushes(a, b)
# payoff: sticks on the ride, swung pattern 1, 2, 2a, 3, 4, 4a
for t in np.arange(49.5, 54.0, B):
    k = int(round(t / B)) % 4; ride(t, .4 if k in (0, 2) else .32)
    if k in (1, 3): ride(sw(t + .25 * 2) if False else t + B * SW, .28); pedal(t, .4)
brushes(54.0, 58.0, .2)

# ---------------------------------------------------------------- step 2: glockenspiel on every card row
for t, p in zip([28.5, 29.5, 30.5, 31.0], ['A5', 'C6', 'D6', 'F6']): glock(t, p, .5); hit(t, 'row')

# ---------------------------------------------------------------- step 3: flute joins (soft, under the voice)
FL = [(35.5, 'C5', 1), (36.0, 'D5', 1), (36.5, 'F5', 2), (37.5, 'E5', 1), (38.0, 'D5', 1), (38.5, 'C5', 3),
      (40.0, 'A4', 1), (40.5, 'Bb4', 1), (41.0, 'C5', 2), (42.0, 'D5', 1), (42.5, 'E5', 1), (43.0, 'F5', 1)]
for t, p, b in FL: flute(sw(t) if (t / B) % 1 else t, p, b, .42)
# the stamp after silence 2
vib(44.0, ['A3', 'E4', 'G4', 'C5', 'F5'], 2.0, vel=.6, hard=True, trem=.2); add(stems['drums'], S.hit('sus_cymbal', 'hit', .5), 44.0, .5, .2); hit(44.0, 'stamp')
for t, p, b in [(45.0, 'A5', 1), (45.5, 'G5', 1), (46.0, 'F5', 2), (47.0, 'C5', 2)]: flute(t, p, b, .4)

# ---------------------------------------------------------------- payoff: muted trumpet theme, glock on every card filed
TP = [(49.5, 'C5', 1), (50.0, 'F5', 1), (50.5, 'A5', 1), (51.0, 'G5', 1.5), (51.75, 'F5', .5), (52.0, 'D5', 1), (52.5, 'E5', 1), (53.0, 'F5', 2)]
for t, p, b in TP: tpt(t, p, b, .55)
for i, t in enumerate([50.0, 50.5, 51.0, 51.5, 52.0, 52.5]): glock(t, ['C6', 'D6', 'E6', 'F6', 'G6', 'A6'][i], .38, -.2 + .08 * i); hit(t, 'file')
vib(53.0, ['F3', 'A3', 'E4', 'G4', 'C5'], 1.0, vel=.6, hard=True); bongo(53.0, 'bongo_low_high_velocity', .6); hit(53.0, 'book')

# ---------------------------------------------------------------- ending: the band leaves; vibes in order, ticks, the last chord
for i, (t, p) in enumerate(zip([54.5, 55.0, 55.5], ['C6', 'E6', 'G6'])): glock(t, p, .42); hit(t, 'tick')
for t, p in zip(np.arange(56.0, 60.0, 0.5), ['F4', 'A4', 'C5', 'E5', 'G5', 'E5', 'C5', 'A4']): vib(t, p, .9, vel=.34, pan=-.1)
vib(60.0, ['F3', 'A3', 'E4', 'G4', 'C5', 'F5'], 3.0, vel=.55, trem=.32); hit(60.0, 'final')

# ---------------------------------------------------------------- mix the stems
G = {'vib': 1.0, 'bass': .95, 'drums': .8, 'lead': .8, 'glock': .7}
mix = sum(stems[k] * g for k, g in G.items())
for a, b in SIL:                              # true silences: nothing rings through
    s, e = int(a * SR), int(b * SR); f = int(.03 * SR)
    mix[s - f:s] *= np.linspace(1, 0, f)[:, None]; mix[s:e] = 0
mix = S.room(mix, size=.38, mix=.16)
for a, b in SIL: mix[int(a * SR):int(b * SR)] = 0
pk = np.abs(mix).max(); mix = mix / pk * .89
os.makedirs(os.path.join(OUT, 'stems'), exist_ok=True)
for k, v in stems.items(): sf.write(os.path.join(OUT, 'stems', k + '.wav'), (v / (np.abs(v).max() + 1e-9) * .8).astype(np.float32), SR)
sf.write(os.path.join(OUT, 'score.wav'), mix.astype(np.float32), SR)
json.dump({'bpm': 120, 'hits': sorted(hits, key=lambda h: h['t']), 'silences': SIL}, open(os.path.join(OUT, 'hits.json'), 'w'), indent=1)
print('score.wav', mix.shape, f'{DUR:.1f}s', 'hits', len(hits))
