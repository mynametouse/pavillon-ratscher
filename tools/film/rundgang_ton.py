#!/usr/bin/env python3
"""What the walk's film sounds like (V48, viz3/src/gg/gg_film_ton.js): from the recordings of the voice, one piece of music and the garden's own sounds to small files the page loads.

  python3 tools/film/rundgang_ton.py <sources> <out: viz3/extra/natur-film/dist/film/ton>

stimme.mp3   the sentences one after the other, a quarter of a second between them; stimme.json: { name: [from, seconds, text] }
musik.mp3    the first hundred seconds of the piece; voegel, grillen, feuer, bach .mp3: loops
The levels are set here, the page only turns down what stands beside the voice while it speaks (as in mischen.py): the voice at −16 LUFS, the music 9 dB, the garden 14 dB below it,
measured where speech lives; a loud call of a bird is held down by itself."""
import json, os, subprocess, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mischen import R, dB, glatt, pegel
from scipy.ndimage import maximum_filter1d, minimum_filter1d

# name: (recording, number of its sentence)
SAETZE = {
    'herein': ('rundgang', 0), 'jetzt': ('garten', 0), 'blueht': ('rundgang', 1), 'wiese': ('rundgang', 2), 'falter': ('geniessen', 24), 'bienen': ('geniessen', 25), 'tomaten': ('geniessen', 10),
    'haus': ('rundgang', 3), 'dach': ('rundgang', 4), 'bogen': ('rundgang', 5), 'glashaus': ('rundgang', 6), 'tisch': ('rundgang', 7), 'sitzen': ('rundgang', 8), 'teich': ('geniessen', 20), 'bach': ('geniessen', 21),
    'libelle': ('geniessen', 23), 'matte': ('geniessen', 26), 'heute': ('rundgang', 9), 'kann': ('rundgang', 10), 'oben': ('rundgang', 11), 'gold': ('rundgang', 12), 'feuer': ('rundgang', 13), 'lichter': ('rundgang', 14),
    'laternen': ('geniessen', 34), 'ketten': ('geniessen', 35), 'sterne': ('geniessen', 39), 'nacht': ('rundgang', 15), 'sowird': ('garten', 52), 'werkstatt': ('werkstatt', 0), 'sauna': ('mehr', 8), 'schaukel': ('mehr', 4),
    'kino': ('mehr', 6),
    # one's own workshop (gg/gg_rundgang_werk_rein.js)
    'w-leim': ('werkstatt', 3), 'w-balken': ('werkstatt', 4), 'w-heben': ('werkstatt', 6), 'w-saege': ('werkstatt', 8), 'w-schiebt': ('werkstatt', 9), 'w-trommel': ('werkstatt', 11),
    'w-reihe': ('werkstatt', 31), 'w-nut': ('werkstatt', 28), 'w-feld': ('werkstatt', 32), 'w-fraese': ('werkstatt', 49), 'w-hand': ('werkstatt', 14), 'w-oel': ('werkstatt', 20),
    'w-maserung': ('werkstatt', 21), 'w-rand': ('werkstatt', 37), 'w-ziel': ('werkstatt', 51),
    'hilft': ('garten', 36), 'jahr': ('rundgang', 16), 'fruehling': ('geniessen', 27), 'sommer': ('geniessen', 28), 'herbst': ('geniessen', 29), 'winter': ('geniessen', 30), 'schnee': ('geniessen', 31),
    'n-waldgarten': ('rundgang', 17), 'n-abendgarten': ('rundgang', 18), 'n-haengemattengarten': ('rundgang', 19), 'n-duftgarten': ('rundgang', 20), 'n-bachgarten': ('rundgang', 21), 'n-waldrandgarten': ('rundgang', 22),
    'n-rosengarten': ('rundgang', 23), 'n-bienenwiese': ('rundgang', 24), 'n-familiengarten': ('rundgang', 25), 'n-sternengarten': ('rundgang', 26), 'n-tafelgarten': ('rundgang', 27),
}


def lies(f, kette='anull', kan=2):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', kette, '-ar', str(R), '-ac', str(kan), '-f', 'f32le', '-'], capture_output=True, check=True).stdout; return np.frombuffer(b, np.float32).reshape(-1, kan).copy()


def schreib(x, f, *art):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', str(x.shape[1]), '-i', '-', *art, f], input=np.clip(x, -1, 1).astype(np.float32).tobytes(), check=True)
    print(os.path.basename(f), f'{len(x) / R:.1f} s', os.path.getsize(f) // 1000, 'KB', flush=True)


def main():
    q, aus = sys.argv[1:3]; os.makedirs(aus, exist_ok=True); W, D = {}, {}
    for n in {a for a, _ in SAETZE.values()}: W[n] = lies(f'{q}/{n}.mp3', 'highpass=f=70,acompressor=threshold=-20dB:ratio=2.2:attack=8:release=140:makeup=1.6', 1); D[n] = json.load(open(f'{q}/{n}.json'))
    T, J, t = [], {}, 0.1; T.append(np.zeros((round(0.1 * R), 1), np.float32))
    for k, (n, i) in SAETZE.items():
        s = D[n][i]; a, b = max(0, s['von'] - 0.05), s['bis'] + 0.1; x = W[n][round(a * R):round(b * R)].copy(); e = round(0.03 * R); u = round(0.09 * R)
        x[:e] *= np.linspace(0, 1, e, dtype=np.float32)[:, None]; x[-u:] *= np.linspace(1, 0, u, dtype=np.float32)[:, None]
        # every sentence as loud as the others
        p = pegel(np.repeat(x, 2, 1)); p = p[p > p.max() * 0.1]; x *= 10 ** ((-20 - float(dB(np.sqrt((p ** 2).mean())))) / 20)
        J[k] = [round(t, 3), round(len(x) / R, 3), s['text']]; T += [x, np.zeros((round(0.25 * R), 1), np.float32)]; t += len(x) / R + 0.25
    v = np.concatenate(T); m = np.abs(v).max(); f = min(1.0, 0.92 / m); ziel = -20 + 20 * np.log10(f)
    print(f'voice {ziel:.1f} dB in the band, peak {20 * np.log10(m * f):.1f} dB'); schreib(v * f, f'{aus}/stimme.mp3', '-c:a', 'libmp3lame', '-b:a', '64k'); json.dump(J, open(f'{aus}/stimme.json', 'w'), ensure_ascii=False)
    # the music: its loud passages 9 dB below the voice
    x = lies(f'{q}/fresh-air.mp3')[:100 * R]; p = dB(np.percentile(glatt(pegel(x), 40), 95)); schreib(x * 10 ** ((ziel - 9 - float(p)) / 20), f'{aus}/musik.mp3', '-c:a', 'libmp3lame', '-b:a', '112k')
    # the garden: no call louder than 14 dB below it, the loop closed by a cross-fade
    for n, g, lang, unter in (('voegel', 'vogel.wav', 19, 14), ('grillen', 'grillen.mp3', 28, 16), ('feuer', 'feuer.wav', 19, 14), ('bach', 'bach.wav', 19, 17)):
        x = lies(f'{q}/{g}'); k = round(1.0 * R); N = round(lang * R); y = x[:N].copy(); w = np.linspace(0, 1, k, dtype=np.float32)[:, None]; y[:k] = y[:k] * np.sqrt(w) + x[N:N + k] * np.sqrt(1 - w)
        x = y; h = glatt(pegel(x), 100); x = x * 10 ** ((ziel - unter - float(dB(np.percentile(h, 80)))) / 20); p = dB(maximum_filter1d(glatt(pegel(x), 6), 5)); g_ = np.minimum(0, (ziel - unter) - p); g_ = np.convolve(np.pad(minimum_filter1d(g_, 17), 10, 'edge'), np.hanning(23)[1:-1] / np.hanning(23)[1:-1].sum(), 'valid')
        x = x * (10 ** (np.interp(np.arange(len(x)) / 480 - 0.5, np.arange(len(g_)), g_) / 20)).astype(np.float32)[:, None]; schreib(x, f'{aus}/{n}.mp3', '-c:a', 'libmp3lame', '-b:a', '80k')


if __name__ == '__main__': main()
