"""mischen.py: how a film sounds. Voice, music and what one hears in the garden come here one beside the other and are put together so that the voice is always understood.

Falko, 26.12.2026: „Bitte darauf achten, dass die Hintergrundgeräusche nicht lauter sind als die Stimme … kommen so laute Vögel … und dann versteht man die Stimme kaum noch.“

  mische(E, F, (voice, music, garden), sentences [(from, to) in seconds], length, wav)      E: ffmpeg's inputs, F: its filters, which end in these three labels
What stands beside the voice makes room before a sentence begins and comes back after it. Everywhere the levels are measured where speech lives (250 … 8000 Hz): in every sentence the music
stays 21 dB and the garden 25 dB below this sentence, a loud call of a bird is held down by itself; between the sentences the garden stays 14 dB, the music 9 dB below the voice.
The whole is made as loud as speech should be (−16 LUFS) with one gain for all of it: a loudness that follows would lift the birds as soon as nobody speaks.
Returns the smallest distance of voice and everything else over all sentences; below 17 dB it stops."""
import os, re, subprocess, tempfile
import numpy as np
from scipy.ndimage import maximum_filter1d, minimum_filter1d
from scipy.signal import butter, sosfilt

R, T = 48000, 480  # samples a second; one step of the levels: 10 ms
SATZ = {'musik': 21, 'garten': 25}
PAUSE = {'musik': 9, 'garten': 14}
RUNTER, HOCH, KURZ = 0.45, 0.9, 1.5  # seconds: down before a sentence, up after it; a shorter pause than this stays quiet
dB = lambda x: 20 * np.log10(np.maximum(x, 1e-6))


def pegel(x):
    """The level of each 10 ms in the band of speech."""
    m = sosfilt(butter(3, [250, 8000], 'bandpass', fs=R, output='sos'), x.mean(1)).astype(np.float32); n = len(m) // T
    return np.sqrt((m[:n * T].reshape(n, T) ** 2).mean(1))


def glatt(x, n):
    """The same over n steps (power, so that a short call counts)."""
    w = np.hanning(n + 2)[1:-1]; return np.sqrt(np.convolve(x * x, w / w.sum(), 'same'))


def mische(E, F, namen, saetze, D, aus, still=False):
    with tempfile.TemporaryDirectory() as tmp:
        d = [os.path.join(tmp, n + '.raw') for n in ('stimme', 'musik', 'garten')]; m = []
        for l, f in zip(namen, d): m += ['-map', f'[{l}]', '-t', str(D), '-ar', str(R), '-ac', '2', '-f', 'f32le', f]
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *E, '-filter_complex', ';'.join(F), *m], check=True); N = round(D * R); S = {}
        for k, f in zip(('stimme', 'musik', 'garten'), d): x = np.fromfile(f, np.float32).reshape(-1, 2)[:N]; S[k] = np.vstack([x, np.zeros((N - len(x), 2), np.float32)]) if len(x) < N else x; os.remove(f)
        P = {k: pegel(x) for k, x in S.items()}; n = len(P['stimme']); s = lambda t: int(min(n, max(0, round(t * 100))))
        # how loud each sentence is (its spoken parts), and the voice as a whole
        def laut(a, b):
            q = P['stimme'][s(a):s(b)]; q = q[q > q.max() * 0.1] if len(q) else q; return float(dB(np.sqrt((q ** 2).mean()))) if len(q) else -30.0
        L = [(a, b, laut(a, b)) for a, b in saetze]; ganz = float(np.median([v for *_, v in L]))
        # sentences that follow each other closely are one stretch
        Z = []
        for a, b, v in sorted(L):
            if Z and a - Z[-1][1] < KURZ: Z[-1][1] = max(b, Z[-1][1]); Z[-1][2] = min(v, Z[-1][2])
            else: Z.append([a, b, v])
        t = np.arange(n) / 100.0; G = {}
        for k in ('musik', 'garten'):
            # the ceiling over time: high between the stretches, low in them
            grenze = np.full(n, ganz - PAUSE[k])
            for a, b, v in Z:
                u = np.clip(np.minimum((t - (a - RUNTER)) / RUNTER, ((b + HOCH) - t) / HOCH), 0, 1); u = u * u * (3 - 2 * u); grenze = np.minimum(grenze, ganz - PAUSE[k] + u * (v - SATZ[k] - (ganz - PAUSE[k])))
            if k == 'garten':
                # each call by itself: 80 ms ahead, softly back
                p = dB(maximum_filter1d(glatt(P[k], 6), 5)); g = np.minimum(0, grenze - p); g = minimum_filter1d(g, 17); w = np.hanning(23)[1:-1]; g = np.convolve(np.pad(g, 10, 'edge'), w / w.sum(), 'valid')
            else:
                # the music as a whole: its loud passages of the next seconds count
                p = dB(maximum_filter1d(glatt(P[k], 40), 300)); g = np.minimum(0, grenze - p); w = np.hanning(63)[1:-1]; g = np.convolve(np.pad(minimum_filter1d(g, 41), 30, 'edge'), w / w.sum(), 'valid')
            G[k] = 10 ** (g[:n] / 20); S[k] *= np.interp(np.arange(N) / T - 0.5, np.arange(n), G[k]).astype(np.float32)[:, None]
        rest = S['musik'] + S['garten']; q = glatt(pegel(rest), 20); A = [(v - float(dB(q[s(a):s(b)].max())), a) for a, b, v in L]; kl = min(A)
        pause = np.ones(n, bool)
        for a, b, _ in Z: pause[s(a - RUNTER):s(b + HOCH)] = False
        if not still: print(f'voice {ganz:.1f} dB; everything else below it: least {kl[0]:.1f} dB at {kl[1]:.1f} s, usually {np.median([x for x, _ in A]):.1f} dB; between the sentences {ganz - float(dB(q[pause].max())) if pause.any() else 0:.1f} dB', flush=True)
        if kl[0] < 17: raise SystemExit(f'the voice stands only {kl[0]:.1f} dB above the rest at {kl[1]:.1f} s')
        x = S['stimme'] + rest; roh = os.path.join(tmp, 'x.raw'); x.tofile(roh); R_ = ['-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', roh]
        o = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *R_, '-af', 'loudnorm=print_format=summary', '-f', 'null', '-'], capture_output=True, text=True).stderr; i = float(re.search(r'Input Integrated:\s*(-?[\d.]+)', o)[1])
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *R_, '-af', f'volume={-16 - i:.2f}dB,alimiter=limit=0.8:attack=4:release=80:level=disabled', '-c:a', 'pcm_s16le', aus], check=True)
        return kl[0]
