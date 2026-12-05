"""Mix: score (music/score.wav) + narration (voices/*.wav) + foley by material + room tone -> out/mix.wav
Run: "$LIB/.venv/bin/python" mix.py  (needs events.json from core/render/events.mjs)
Three layers: ambience (warm room tone; the mantel clock at E0; the stove's sizzle at E2), foley (tin, paper, screen, ceramic,
pencil, rubber stamp, cardboard book), music. Music ducks ~8 dB under the voice. Two true silences: everything off,
ambience included, so the first sound after each one is the step (the send click, the stamp)."""
import sys, os, json
LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar'))
sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from core.audio.sfx import SR, t_, env_exp, bp, lp, hp, norm, brown, click, clack, whoosh, thump, ding, pop, add, compress, limit
D = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(D, 'events.json'))); DUR = E['dur']; N = int(round(DUR * SR)); EV = E['ev']
rng = np.random.default_rng(56)
def nz(d): return rng.standard_normal(len(t_(d)))
def sine(f, d): return np.sin(2 * np.pi * np.cumsum(np.broadcast_to(f, len(t_(d))).astype(float)) / SR)
def M(*xs): n = max(len(x) for x in xs); return sum(np.pad(x, (0, n - len(x))) for x in xs)
def env_ad(d, a=.004, tau=.1):
    x = env_exp(d, tau); n = int(a * SR)
    if n: x[:n] *= np.linspace(0, 1, n)
    return x

# ---------------- foley by material ----------------
def tin_lid(): d = .14; return norm(M(bp(nz(d), 2500, 8000) * env_exp(d, .01), sine(1900, d) * env_exp(d, .03) * .4, sine(2650, d) * env_exp(d, .02) * .25))
def paper_pop(): d = .12; return norm(M(bp(nz(d), 900, 5000) * env_exp(d, .015), sine(320, d) * env_exp(d, .02) * .3))
def paper_swish(d=.3): return norm(bp(nz(d), 1800, 8000)) * np.sin(np.pi * t_(d) / d) ** 2
def flutter(d=1.0):
    tt = t_(d); x = bp(nz(d), 1500, 7000) * (0.4 + .6 * (np.sin(2 * np.pi * 14 * tt) > .2)); return norm(x) * np.sin(np.pi * tt / d)
def swat(): d = .25; return norm(M(whoosh(.18, 1)[:int(d * SR)] * .6, lp(nz(d), 1200) * env_exp(d, .03) * .5))
def stamp(): d = .3; tt = t_(d); return norm(sine(140 * (1 - .4 * tt), d) * env_exp(d, .035) + lp(nz(d), 1800) * env_exp(d, .012) * .9)
def stamp_big(): d = .5; tt = t_(d); return norm(M(sine(110 * (1 - .35 * tt), d) * env_exp(d, .06), lp(nz(d), 1500) * env_exp(d, .02), thump(.5, 70)[:int(d * SR)] * .5))
def pen_write(d=.5): x = bp(nz(d), 2000, 7000) * (0.5 + .5 * np.abs(np.sin(2 * np.pi * 11 * t_(d)))); return norm(x) * np.sin(np.pi * t_(d) / d)
def pencil(d=.6): x = bp(nz(d), 1200, 5000) * (0.45 + .55 * np.abs(np.sin(2 * np.pi * 7 * t_(d)))); return norm(x) * np.sin(np.pi * t_(d) / d) ** .6
def screen_tap(): d = .08; return norm(M(hp(nz(d), 2500) * env_exp(d, .004), sine(1800, d) * env_exp(d, .01) * .4))
def send_click():
    d = .5; x = np.zeros(len(t_(d))); a = norm(clack(1.2, 1)[:int(.1 * SR)]); x[:len(a)] += a
    w = norm(M(sine(np.linspace(900, 1800, len(t_(.25))), .25) * env_ad(.25, .005, .08))); x[int(.03 * SR):int(.03 * SR) + len(w)] += w * .5
    return norm(x)
def bubble_pop(): d = .15; f = np.linspace(500, 1100, len(t_(d))); return norm(sine(f, d) * env_ad(d, .003, .05))
def chime(): return norm(M(ding(1)[:int(.8 * SR)], np.pad(ding(1.5)[:int(.7 * SR)], (int(.08 * SR), 0)) * .6))
def ceramic_stir(d):
    tt = t_(d); x = bp(nz(d), 1500, 6000) * (0.3 + .7 * (np.sin(2 * np.pi * 4 * tt) > .6)); clinks = np.zeros_like(tt)
    for k in np.arange(.1, d, .25): s = int(k * SR); c = sine(2400, .08) * env_exp(.08, .015); clinks[s:s + len(c)] += c[:len(clinks) - s]
    return norm(x * .4 + clinks)
def sip(): d = .4; tt = t_(d); return norm(bp(nz(d), 600, 3000) * np.sin(np.pi * tt / d) ** 2 * (0.6 + .4 * np.sin(2 * np.pi * 9 * tt)))
def boing(): d = .45; f = 260 * (1 + .25 * np.sin(2 * np.pi * 9 * t_(d)) * np.exp(-t_(d) / .2)); return norm(sine(f, d) * env_exp(d, .18))
def footstep(): d = .12; return norm(lp(nz(d), 700) * env_exp(d, .02) + sine(90, d) * env_exp(d, .03) * .5)
def card_flip(): return paper_swish(.18)
def file_card(): d = .14; return norm(M(paper_pop() * .6, lp(nz(d), 2500) * env_exp(d, .01)))
def book_close(): d = .45; return norm(M(thump(.6, 75)[:int(d * SR)], lp(nz(d), 1200) * env_exp(d, .03) * .7, paper_swish(.2) * .3))
def tick(): d = .1; return norm(M(clack(1.6, 1)[:int(d * SR)] * .5, pencil(.1) * .5))
def sizzle(d):
    tt = t_(d); crack = (rng.random(len(tt)) > .9965) * rng.standard_normal(len(tt)) * 3
    x = hp(nz(d), 4000) * .25 + bp(crack, 2000, 9000); e = np.minimum(1, tt / .5) * np.minimum(1, (d - tt) / .6)
    return norm(x) * e
def wood_tick(): return norm(clack(1.1, 1)[:int(.1 * SR)])

fx = np.zeros((N, 2)); vo = np.zeros((N, 2)); amb = np.zeros((N, 2))
for e in EV:
    t, ty, g = e['t'], e['type'], e.get('gain', 1.0)
    if ty in ('vo', 'section', 'silence', 'final'): continue
    if ty == 'scrap_pop': add(fx, paper_pop(), t, .45, .15 + .05 * (e['n'] % 3))
    elif ty == 'lid': add(fx, tin_lid(), t, .22, .2)
    elif ty == 'swish_small': add(fx, paper_swish(.2), t, .2, -.1)
    elif ty == 'swat': add(fx, swat(), t, .45, -.1)
    elif ty == 'flutter': add(fx, flutter(e.get('dur', 1.0)), t, .3 * g, -.2)
    elif ty == 'pen_write': add(fx, pen_write(e.get('dur', .5)), t, .2, .2)
    elif ty == 'pop': add(fx, pop(1), t, .3 * g, .2)
    elif ty == 'stamp': add(fx, stamp(), t, .7 * g, -.2)
    elif ty == 'whoosh': add(fx, whoosh(e.get('dur', .4), 1), t, .22, .0)
    elif ty == 'step': add(fx, footstep(), t, .15, -.2)
    elif ty == 'slide': add(fx, paper_swish(.25), t, .2, -.4)
    elif ty == 'tap': add(fx, screen_tap(), t, .45, .3)
    elif ty == 'bubble': add(fx, bubble_pop(), t, .35, .3)
    elif ty == 'send': add(fx, send_click(), t, .85, .25)
    elif ty == 'chime': add(fx, chime(), t, .22, .1)
    elif ty == 'paper_swish': add(fx, paper_swish(.32), t, .35 * g, .4)
    elif ty == 'row': add(fx, screen_tap(), t, .3, .3)
    elif ty == 'sizzle': add(amb, sizzle(e.get('dur', 10)), t, .05, .25)
    elif ty == 'stir': add(fx, ceramic_stir(e.get('dur', 1)), t, .35, .2)
    elif ty == 'sip': add(fx, sip(), t, .3 * g, .1)
    elif ty == 'boing': add(fx, boing(), t, .25, .1)
    elif ty == 'pencil': add(fx, pencil(e.get('dur', .5)), t, .3, .3)
    elif ty == 'ding': add(fx, ding(1), t, .25 * g, .1)
    elif ty == 'stamp_big': add(fx, stamp_big(), t, 1.0, .25)
    elif ty == 'flip': add(fx, card_flip(), t, .22, -.1)
    elif ty == 'file': add(fx, file_card(), t, .4, .3)
    elif ty == 'book': add(fx, book_close(), t, .9, .2)
    elif ty == 'tick': add(fx, tick(), t, .5, .3)

# ---------------- narration ----------------
voice_env = np.zeros(N)
for e in EV:
    if e['type'] != 'vo': continue
    y, sr = sf.read(os.path.join(D, 'voices', e['id'] + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    y = resample_poly(y, SR, sr) if sr != SR else y
    y = compress(norm(y, .9), thr=.3, ratio=3.0)
    add(vo, y, e['t'], .9, 0)
    s = int(e['t'] * SR); voice_env[s:s + len(y)] = 1

# ---------------- ambience: room tone everywhere, the mantel clock while we are at E0 ----------------
room = lp(brown(DUR), 900) * .018
amb += np.stack([room, np.roll(room, 311)], 1)
for k in range(int(12.0 / 1.0)): add(amb, wood_tick(), k * 1.0, .03, -.6)

# ---------------- music + ducking ----------------
mus, msr = sf.read(os.path.join(D, 'music', 'score.wav'))
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
k = int(.15 * SR); sm = np.convolve(voice_env, np.ones(k) / k, 'same')
mus = mus * (1 - sm * (1 - 10 ** (-8 / 20)))[:, None]

# ---------------- the two true silences (and room tone only before the ending) ----------------
def gate(buf, a, b, keep=0.0, fade=.03):
    s, e = int(a * SR), int(b * SR); f = int(fade * SR)
    m = np.ones(N); m[s:e] = keep; m[max(0, s - f):s] = np.linspace(1, keep, min(f, s)); m[e:e + f] = np.linspace(keep, 1, len(m[e:e + f]))
    buf *= m[:, None]
for a, b in [(19.5, 20.0), (43.5, 44.0)]:
    gate(amb, a, b); gate(fx, a, b - .005)

mix = mus * .85 + fx * .9 + vo + amb
mix = limit(mix, .95)
os.makedirs(os.path.join(D, 'out'), exist_ok=True)
sf.write(os.path.join(D, 'out', 'mix.wav'), mix.astype(np.float32), SR)
print('mix.wav', mix.shape, 'peak', round(float(np.abs(mix).max()), 3))
