"""Loudness master without ffmpeg's loudnorm (ffmpeg 6 mis-reports the length through it; core/render/mux.sh needs ffmpeg 7).
ITU-R BS.1770-4 integrated loudness (K-weighting, 400 ms blocks, -70 LUFS absolute and -10 LU relative gates) → gain to -14 LUFS
→ true-peak limiter (4x oversampled detection, 5 ms look-ahead, 80 ms release) to -1.2 dBTP.
python tools/master.py in.wav out.wav"""
import sys, numpy as np, soundfile as sf
from scipy.signal import lfilter, resample_poly
TARGET, CEIL = -14.0, 10 ** (-1.2 / 20)

def kweight(x, sr):
    # BS.1770 pre-filter (high shelf) + RLB high-pass, coefficients re-derived for any sample rate
    import math
    f0, G, Q = 1681.974450955533, 3.999843853973347, 0.7071752369554196
    K = math.tan(math.pi * f0 / sr); Vh = 10 ** (G / 20); Vb = Vh ** 0.4996667741545416
    a0 = 1 + K / Q + K * K
    b1 = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0]; a1 = [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]
    f0, Q = 38.13547087602444, 0.5003270373238773; K = math.tan(math.pi * f0 / sr)
    b2 = [1, -2, 1]; a2 = [1, 2 * (K * K - 1) / (1 + K / Q + K * K), (1 - K / Q + K * K) / (1 + K / Q + K * K)]
    return lfilter(b2, a2, lfilter(b1, a1, x, axis=0), axis=0)

def lufs(x, sr):
    y = kweight(x, sr); n = int(.4 * sr); hop = int(.1 * sr)
    z = np.array([(y[i:i + n] ** 2).mean(0).sum() for i in range(0, len(y) - n, hop)])
    L = -0.691 + 10 * np.log10(z + 1e-12)
    z1 = z[L > -70]; Lr = -0.691 + 10 * np.log10(z1.mean()) - 10
    return -0.691 + 10 * np.log10(z[(L > -70) & (L > Lr)].mean())

def true_peak(x): return float(np.abs(resample_poly(x, 4, 1, axis=0)).max())

def limit(x, sr, ceil):
    over = np.abs(resample_poly(x, 4, 1, axis=0)).max(1).reshape(-1, 4).max(1)[:len(x)]
    need = np.minimum(1, ceil / np.maximum(over, 1e-9))
    la = int(.005 * sr); rel = np.exp(-1 / (.08 * sr))
    # look-ahead: the gain reaches its floor before the peak arrives
    from scipy.ndimage import minimum_filter1d
    need = minimum_filter1d(need, la * 2 + 1, origin=0)
    g = np.empty_like(need); cur = 1.0
    for i, v in enumerate(need):
        cur = v if v < cur else v + (cur - v) * rel
        g[i] = cur
    return x * g[:, None]

x, sr = sf.read(sys.argv[1])
L0 = lufs(x, sr); y = x * 10 ** ((TARGET - L0) / 20)
for _ in range(4):
    if true_peak(y) <= CEIL * 0.995: break
    y = limit(y, sr, CEIL * 0.97)
    y *= 10 ** ((TARGET - lufs(y, sr)) / 20)
sf.write(sys.argv[2], y.astype(np.float32), sr, subtype='PCM_24')
print(f'in {L0:.2f} LUFS → out {lufs(y, sr):.2f} LUFS, true peak {20 * np.log10(true_peak(y)):.2f} dBTP, {len(y) / sr:.3f} s')
