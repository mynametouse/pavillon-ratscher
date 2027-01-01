#!/usr/bin/env python3
"""schau_schneiden.py <folder with the scenes of the product film>: the short silent film of the loading screen (viz3/planer/schau.js; docs/planer/tempo.md, „Der Ladebildschirm“).
The scenes are the files <nr>_<scene>.mp4 of tools/film/produkt/film.py (1920 × 1080, 25 a second). Out come
    viz3/planer/schau/schau.mp4      960 × 540, without sound, about 4.6 MB, a key frame where each chapter begins
    viz3/planer/schau/<id>.webp      a picture of each chapter, for a slow net and for who wants no moving pictures
    viz3/planer/schau_kapitel.js     when each chapter begins
A scene that is not there is left out, a chapter without any scene as well (it says so); --streng: then it stops."""
import glob, os, subprocess, sys, tempfile

HIER = os.path.dirname(os.path.abspath(__file__)); PLANER = os.path.join(HIER, '..', '..', 'viz3', 'planer'); ZIEL = os.path.join(PLANER, 'schau')
GROSS = 4.6e6  # bytes
# chapter (SCHAUREIN.SAETZE): the second its picture is taken from, then [(scene, from, to, how many times as fast)]
KAPITEL = {
    'gaerten': (2.6, [('wahl', 0.9, 4.1, 1), ('rosen', 0.1, 1.6, 1), ('meer', 0.1, 1.7, 1)]),
    'baum': (2.2, [('baum', 0, 3.0, 1)]),
    'weg': (2.6, [('weg', 0, 3.0, 1)]),
    'feuer': (2.2, [('feuer', 0, 3.0, 1)]),
    'bauen': (2.4, [('laube', 0, 3.0, 1), ('sauna', 0, 1.5, 1), ('glas', 0, 1.5, 1)]),
    'idee': (3.4, [('idee', 1.3, 5.7, 1.15), ('haengematte', 0, 2.2, 1)]),
    'jahre': (1.9, [('jahre', 1.2, 11.4, 1.7)]),
    'ernte': (1.6, [('ernte', 0, 2.25, 0.74)]),
    'plan': (2.4, [('plan', 0, 2.25, 0.74)]),
    'licht': (4.4, [('daemmerung', 0.8, 5.9, 1)]),
}


def ff(*a): subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)
def szene(von, name): return next(iter(sorted(glob.glob(os.path.join(von, f'[0-9][0-9]_{name}.mp4')))), None)
def lang(f): return float(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', f], capture_output=True, text=True, check=True).stdout.strip().strip(','))


def main():
    von = sys.argv[1]; streng = '--streng' in sys.argv; os.makedirs(ZIEL, exist_ok=True); L, teile, t, bild = [], [], 0.0, {}
    for k, (b, S) in KAPITEL.items():
        da = [(szene(von, n), a, e, v) for n, a, e, v in S]
        fehlt = [n for (n, *_), d in zip(S, da) if not d[0]]
        if fehlt: print(f'{k}: not there yet: {", ".join(fehlt)}'); streng and sys.exit(1)
        # (a scene that was cut shorter since: the last picture of it is the last one here, or the table would say the wrong times)
        da = [(f, a, min(e, lang(f) - 0.04), v) for f, a, e, v in da if f]
        for (n, a, e, _), d in zip([q for q in S if q[0] not in fehlt], da):
            if d[2] < e - 0.1: print(f'{k}: {n} ends at {d[2]:.2f} s, not at {e} s')
        da = [d for d in da if d[2] - d[1] > 0.4]
        if not da: continue
        L.append((k, t)); bild[k] = t + min(b, sum((e - a) / v for _, a, e, v in da) - 0.2)
        for f, a, e, v in da:
            n = round((e - a) / v * 25); teile.append((f, a, n, v)); t += n / 25
    with tempfile.TemporaryDirectory() as tmp:
        for i, (f, a, n, v) in enumerate(teile):
            ff('-ss', f'{a}', '-i', f, '-vf', f'setpts=(PTS-STARTPTS)/{v},fps=25,scale=960:540:flags=lanczos,format=yuv420p', '-frames:v', str(n), '-an', '-c:v', 'libx264', '-crf', '10', '-preset', 'veryfast', f'{tmp}/{i:02d}.mp4')
        open(f'{tmp}/l.txt', 'w').write(''.join(f"file '{tmp}/{i:02d}.mp4'\n" for i in range(len(teile))))
        ff('-f', 'concat', '-safe', '0', '-i', f'{tmp}/l.txt', '-c', 'copy', f'{tmp}/ganz.mp4')
        rate = int(GROSS * 8 / t); w = ['-i', f'{tmp}/ganz.mp4', '-an', '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-b:v', str(rate), '-maxrate', str(int(rate * 2.2)), '-bufsize', str(rate * 4), '-g', '100', '-force_key_frames', ','.join(f'{q[1]:.3f}' for q in L)]
        ff(*w, '-pass', '1', '-passlogfile', f'{tmp}/p', '-f', 'mp4', os.devnull)
        ff(*w, '-pass', '2', '-passlogfile', f'{tmp}/p', '-movflags', '+faststart', f'{tmp}/schau.mp4')
        for f in glob.glob(ZIEL + '/*.webp'):
            if not os.path.basename(f).startswith('pflock'): os.remove(f)  # (the film about the pegs lies here too: viz3/src/grund/zeigen/pflock_film.js)
        for k, s in bild.items(): ff('-ss', f'{s:.2f}', '-i', f'{tmp}/ganz.mp4', '-frames:v', '1', '-vf', 'scale=800:450:flags=lanczos', '-c:v', 'libwebp', '-quality', '72', f'{ZIEL}/{k}.webp')
        os.replace(f'{tmp}/schau.mp4', f'{ZIEL}/schau.mp4') if os.stat(tmp).st_dev == os.stat(ZIEL).st_dev else subprocess.run(['cp', f'{tmp}/schau.mp4', f'{ZIEL}/schau.mp4'], check=True)
    p = os.path.join(PLANER, 'schau_kapitel.js'); s = open(p, encoding='utf8').read(); s = s[:s.index('export const KAPITEL')] + 'export const KAPITEL = {\n  dauer: %g,\n  L: [\n%s  ],\n};\n' % (round(t, 2), ''.join(f"    ['{k}', {round(a, 2):g}],\n" for k, a in L))
    open(p, 'w', encoding='utf8').write(s); print(f'{len(L)} chapters, {t:.1f} s, {os.path.getsize(ZIEL + "/schau.mp4") / 1e6:.2f} MB, pictures {sum(os.path.getsize(f) for f in glob.glob(ZIEL + "/*.webp")) // 1000} kB')


if __name__ == '__main__': main()
