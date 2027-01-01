#!/usr/bin/env python3
"""zeigen_schneiden.py <folder with scenes> [id …]: the short silent clips of „So geht's“ (viz3/src/grund/zeigen/; docs/planer/zeigen.md).
The scenes are <nr>_<name>.mp4 or <name>.mp4 (1920 × 1080 or 1280 × 720, 25 a second): those of the product film (tools/film/produkt/film.py) and those of viz3/test/film_zeigen.py.
For each clip come out
    viz3/planer/zeigen/<id>.mp4      960 × 540, without sound, under 600 kB; its end runs into its beginning, so that it can go round and round
    viz3/planer/zeigen/<id>.webp     its picture, for the list, for a slow net and for who wants no moving pictures
A clip whose scenes are not all there stays as it is (it says so)."""
import glob, os, subprocess, sys, tempfile

HIER = os.path.dirname(os.path.abspath(__file__)); ZIEL = os.path.join(HIER, '..', '..', 'viz3', 'planer', 'zeigen')
GROSS, WEICH = 560e3, 0.32  # bytes at most; seconds in which the end runs into the beginning
# id: (the second its picture is taken from, [(scene, from, to, how many times as fast)])
CLIPS = {
    'gaerten': (2.4, [('wahl', 0.9, 4.1, 1), ('rosen', 0.1, 1.6, 1), ('meer', 0.1, 1.7, 1)]),
    'gehen': (2.0, [('gehen', 0, 5.9, 1)]),
    'zeichnen': (3.5, [('weg', 0, 3.0, 0.66)]),
    'bild': (3.1, [('idee', 1.3, 5.7, 1.15), ('haengematte', 0, 2.2, 1)]),
    'licht': (4.6, [('jahre', 1.2, 8.0, 1.9), ('daemmerung', 1.2, 5.0, 1.3)]),
    'ernte': (1.5, [('ernte', 0, 2.2, 0.74), ('kosten', 0, 1.5, 0.75)]),
    'plan': (2.9, [('plan', 0, 2.2, 0.5)]),
    'bauen': (2.9, [('laube', 0, 3.0, 0.85), ('sauna', 0, 1.5, 1), ('glas', 0, 1.5, 1)]),
}


def ff(*a): subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)
def szene(von, name): return next(iter(sorted(glob.glob(os.path.join(von, f'[0-9][0-9]_{name}.mp4')) + glob.glob(os.path.join(von, f'{name}.mp4')))), None)
def lang(f): return float(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', f], capture_output=True, text=True, check=True).stdout.strip().strip(','))


def schneide(von, k):
    bild, S = CLIPS[k]; da = [(szene(von, n), a, e, v) for n, a, e, v in S]
    if not all(d[0] for d in da): return print(f'{k}: not there: {", ".join(n for (n, *_), d in zip(S, da) if not d[0])}')
    with tempfile.TemporaryDirectory() as tmp:
        for i, (f, a, e, v) in enumerate(da):
            e = min(e, lang(f) - 0.04)
            ff('-ss', f'{a}', '-t', f'{e - a:.3f}', '-i', f, '-vf', f'setpts=(PTS-STARTPTS)/{v},fps=25,scale=960:540:flags=lanczos,format=yuv420p', '-an', '-c:v', 'libx264', '-crf', '8', '-preset', 'veryfast', f'{tmp}/{i:02d}.mp4')
        open(f'{tmp}/l.txt', 'w').write(''.join(f"file '{tmp}/{i:02d}.mp4'\n" for i in range(len(da))))
        ff('-f', 'concat', '-safe', '0', '-i', f'{tmp}/l.txt', '-c', 'copy', f'{tmp}/ganz.mp4'); t = lang(f'{tmp}/ganz.mp4')
        # (from the WEICH-th second to the end, and over its last part lies the beginning: the last picture is the first one again)
        rund = f"[0:v]split[a][b];[a]trim={WEICH}:{t:.3f},setpts=PTS-STARTPTS[x];[b]trim=0:{WEICH},setpts=PTS-STARTPTS[y];[x][y]xfade=transition=fade:duration={WEICH}:offset={t - 2 * WEICH:.3f},format=yuv420p[v]"
        ff('-i', f'{tmp}/ganz.mp4', '-filter_complex', rund, '-map', '[v]', '-r', '25', '-c:v', 'libx264', '-crf', '8', '-preset', 'veryfast', f'{tmp}/rund.mp4'); t = lang(f'{tmp}/rund.mp4')
        rate = int(GROSS * 8 / t * 0.97); w = ['-i', f'{tmp}/rund.mp4', '-an', '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-g', '100']
        # good enough at a steady quality? else two passes, as large as it may be
        ff(*w, '-crf', '25', '-movflags', '+faststart', f'{tmp}/aus.mp4')
        if os.path.getsize(f'{tmp}/aus.mp4') > GROSS:
            for p in ('1', '2'): ff(*w, '-b:v', str(rate), '-maxrate', str(rate * 2), '-bufsize', str(rate * 3), '-pass', p, '-passlogfile', f'{tmp}/p', *(['-f', 'mp4', os.devnull] if p == '1' else ['-movflags', '+faststart', f'{tmp}/aus.mp4']))
        ff('-ss', f'{max(0, min(bild, t - 0.2)):.2f}', '-i', f'{tmp}/rund.mp4', '-frames:v', '1', '-vf', 'scale=640:360:flags=lanczos', '-c:v', 'libwebp', '-quality', '74', f'{ZIEL}/{k}.webp')
        subprocess.run(['cp', f'{tmp}/aus.mp4', f'{ZIEL}/{k}.mp4'], check=True)
    print(f'{k}: {t:.1f} s, {os.path.getsize(f"{ZIEL}/{k}.mp4") // 1000} kB, picture {os.path.getsize(f"{ZIEL}/{k}.webp") // 1000} kB')


if __name__ == '__main__':
    os.makedirs(ZIEL, exist_ok=True)
    for k in sys.argv[2:] or CLIPS: schneide(sys.argv[1], k)
