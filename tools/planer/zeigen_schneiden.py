#!/usr/bin/env python3
"""zeigen_schneiden.py <folder with scenes> [id …]: the short silent clips of „So geht's“ (viz3/src/grund/zeigen/; docs/planer/zeigen.md).
The scenes are <nr>_<name>.mp4 or <name>.mp4 (1920 × 1080 or 1280 × 720, 25 a second), those of the product film (tools/film/produkt/film.py), or folders <name>/0001.jpg …, those of
viz3/test/film_zeigen.py; a folder with every eighth picture only gives a rough cut of the same length.
For each clip come out
    viz3/planer/zeigen/<id>.mp4      960 × 540, without sound, under 600 kB; its end runs into its beginning, so that it can go round and round
    viz3/planer/zeigen/<id>.webp     its picture, for the list, for a slow net and for who wants no moving pictures
A clip whose scenes are not all there stays as it is (it says so)."""
import glob, os, subprocess, sys, tempfile

HIER = os.path.dirname(os.path.abspath(__file__)); ZIEL = os.path.join(HIER, '..', '..', 'viz3', 'planer', 'zeigen')
GROSS, WEICH = 560e3, 0.32  # bytes at most; seconds in which the end runs into the beginning
# id: (the second its picture is taken from, [(scene, from, to, how many times as fast)])
# a folder of pictures may be looked at from nearer: NAH[scene] = [(second, how many times larger, the middle of the cut-out in parts of the width and the height) …], softly from one to the next
NAH = {
    'umstellen': [(0, 1.34, 0.373, 0.53)],  # (without what opens on the right)
    'setzen': [(0, 1.45, 0.3, 0.44), (2.1, 1.45, 0.3, 0.44), (3.1, 1, 0.5, 0.5)],
    # (the plus above, its window, the window for the link, what it says below)
    'behalten': [(0, 1, 0.5, 0.5), (0.2, 1, 0.5, 0.5), (0.95, 1.7, 0.31, 0.294), (1.2, 1.7, 0.31, 0.294), (1.9, 1.7, 0.31, 0.47), (2.34, 1.7, 0.31, 0.47), (2.72, 1.7, 0.5, 0.53), (3.28, 1.7, 0.5, 0.53), (3.42, 1.55, 0.51, 0.677)],
    # (the shelf; the garden, while the tree finds its place; the shed and what can be chosen for it)
    'heute': [(0, 1.6, 0.3125, 0.4), (2.95, 1.6, 0.3125, 0.4), (3.4, 1.35, 0.47, 0.5), (5.5, 1.35, 0.47, 0.5), (5.9, 1.45, 0.655, 0.6)],
    # (the door beside the search; the picture, large; what has been cut out and what grows after it; the button into the garden; the garden; what stands there)
    'bild': [(0, 1.55, 0.33, 0.33), (0.86, 1.55, 0.33, 0.33), (1.2, 1, 0.5, 0.5), (2.62, 1, 0.5, 0.5), (3.0, 1.55, 0.678, 0.36), (7.35, 1.55, 0.678, 0.36), (7.62, 1.55, 0.678, 0.62), (7.88, 1.55, 0.678, 0.62), (8.25, 1.3, 0.6, 0.55), (9.55, 1.3, 0.6, 0.55), (10.05, 1.9, 0.47, 0.52)],
}
CLIPS = {
    'umsehen': (1.9, [('umsehen', 0, 99, 1)]),
    'heute': (6.7, [('heute', 0, 99, 1)]),
    'umstellen': (1.9, [('umstellen', 0.1, 99, 1.05)]),
    'setzen': (4.6, [('setzen', 0, 3.92, 1), ('setzen', 3.84, 3.96, 0.07)]),  # (the last one: what was set stands there for a moment, before the next one of its kind hangs on the pointer)
    'behalten': (2.75, [('behalten', 0, 3.42, 1), ('behalten', 3.42, 3.58, 0.1)]),  # (the last one: what it says stands there long enough to be read)
    'gaerten': (2.4, [('wahl', 0.9, 4.1, 1), ('rosen', 0.1, 1.6, 1), ('meer', 0.1, 1.7, 1)]),
    'gehen': (3.2, [('zufuss', 0.12, 99, 1.08)]),
    'zeichnen': (3.5, [('weg', 0, 3.0, 0.66)]),
    'bild': (5.05, [('bild', 0, 99, 1)]),
    'licht': (4.6, [('jahre', 1.2, 8.0, 1.9), ('daemmerung', 1.2, 5.0, 1.3)]),
    'ernte': (1.5, [('ernte', 0, 2.2, 0.74), ('kosten', 0, 1.5, 0.75)]),
    'plan': (2.9, [('plan', 0, 2.2, 0.5)]),
    'bauen': (2.9, [('laube', 0, 3.0, 0.85), ('sauna', 0, 1.5, 1), ('glas', 0, 1.5, 1)]),
}


def ff(*a): subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)
def szene(von, name): return next(iter(sorted(glob.glob(os.path.join(von, f'[0-9][0-9]_{name}.mp4')) + glob.glob(os.path.join(von, f'{name}.mp4')) + [os.path.dirname(f) for f in glob.glob(os.path.join(von, name, '0001.jpg'))])), None)
def sanft(k): k = max(0.0, min(1.0, k)); return k * k * (3 - 2 * k)


def bilder(ordner, ziel):
    """a folder of pictures as a film of 960 × 540, cut out as NAH says"""
    from PIL import Image
    L = sorted(glob.glob(os.path.join(ordner, '[0-9]*.jpg'))); N = [int(os.path.basename(f)[:-4]) for f in L]; weit = N[1] - N[0] if len(N) > 1 else 1; nah = NAH.get(os.path.basename(ordner), [(0, 1, 0.5, 0.5)])
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '960x540', '-r', f'25/{weit}', '-i', '-', '-r', '25', '-c:v', 'libx264', '-crf', '8', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', ziel], stdin=subprocess.PIPE)
    for f, n in zip(L, N):
        t = (n - 1) / 25; i = max([j for j, q in enumerate(nah) if q[0] <= t] or [0]); a, b = nah[i], nah[min(i + 1, len(nah) - 1)]; k = sanft((t - a[0]) / (b[0] - a[0])) if b[0] > a[0] else 0
        z, x, y = (u + (v - u) * k for u, v in zip(a[1:], b[1:])); im = Image.open(f).convert('RGB'); w, h = im.width / z, im.height / z; l, o = min(max(0, x * im.width - w / 2), im.width - w), min(max(0, y * im.height - h / 2), im.height - h)
        p.stdin.write(im.resize((960, 540), Image.LANCZOS, box=(l, o, l + w, o + h)).tobytes())
    p.stdin.close(); p.wait(); return ziel


def lang(f): return float(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', f], capture_output=True, text=True, check=True).stdout.strip().strip(','))


def schneide(von, k):
    bild, S = CLIPS[k]; da = [(szene(von, n), a, e, v) for n, a, e, v in S]
    if not all(d[0] for d in da): return print(f'{k}: not there: {", ".join(n for (n, *_), d in zip(S, da) if not d[0])}')
    with tempfile.TemporaryDirectory() as tmp:
        for i, (f, a, e, v) in enumerate(da):
            if os.path.isdir(f): f = bilder(f, f'{tmp}/b{i:02d}.mp4')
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
