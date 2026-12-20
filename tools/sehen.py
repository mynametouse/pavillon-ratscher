#!/usr/bin/env python3
"""Ask the loaded LM Studio model about an image (tools/sehtest, E1.3).
Nutzung:
  python3 tools/sehen.py <bild> "<Frage>"   # print the local model's answer to one image
  python3 tools/sehen.py --selbsttest        # three self-drawn pictures, verdict ja/nein
Standard library only; Pillow (optional) resizes to <=1024 px on the longest edge. Only the
loaded model is asked - never load, unload or download a model, never change settings.
Exit 0 once the server answered (also for "nein"); 1 for an empty answer; 2 if unreachable."""
import base64, io, json, os, re, struct, sys, tempfile, urllib.request, zlib
PORT, FRIST, MAX_KANTE = 1234, 180, 1024
# response limit in tokens; SEHEN_MAX_TOKENS overrides the default (thinking models spend the budget on reasoning)
MAX_TOKENS=int(os.environ.get('SEHEN_MAX_TOKENS', 2000) or 2000)
def _gateway():
    try:
        for line in open('/proc/net/route').read().splitlines()[1:]:
            p = line.split()
            if len(p) > 2 and p[1] == '00000000':
                b = bytes.fromhex(p[2])[:4][::-1]
                return '%d.%d.%d.%d' % (b[0], b[1], b[2], b[3])
    except Exception:
        pass
    return ''
def _kandidaten():
    if u := os.environ.get('LMSTUDIO_URL'):
        yield u.rstrip('/')
    yield 'http://localhost:%d' % PORT
    if gw := _gateway():
        yield 'http://%s:%d' % (gw, PORT)
    yield 'http://192.168.1.1:%d' % PORT
def _get(base, path):
    with urllib.request.urlopen(base + path, timeout=FRIST) as r:
        return json.loads(r.read().decode('utf-8'))
def _post(base, path, body):
    h = {'Content-Type': 'application/json', 'Authorization': '***'}
    req = urllib.request.Request(base + path, data=json.dumps(body).encode(), headers=h, method='POST')
    with urllib.request.urlopen(req, timeout=FRIST) as r:
        return json.loads(r.read().decode('utf-8'))
def finde_host():
    for base in _kandidaten():
        try:
            _get(base, '/v1/models'); return base
        except Exception:
            continue
    return None
def waehle(base):
    d = _get(base, '/api/v0/models')['data']
    g = [m for m in d if m.get('state') == 'loaded']
    if not g:
        return None, d
    return ([m for m in g if m.get('type') == 'vlm'] or g)[0]['id'], d
class Bild:
    def __init__(s, w, h, bg=(235, 235, 235)):
        s.w, s.h = w, h
        s.px = [[list(bg) for _ in range(h)] for _ in range(w)]
    def _s(s, x, y, c):
        if 0 <= x < s.w and 0 <= y < s.h:
            s.px[x][y] = list(c)
    def rechteck(s, x0, y0, x1, y1, c):
        for x in range(x0, x1 + 1):
            for y in range(y0, y1 + 1):
                s._s(x, y, c)
    def kreis(s, mx, my, r, c):
        for x in range(s.w):
            for y in range(s.h):
                if (x - mx) ** 2 + (y - my) ** 2 <= r * r:
                    s._s(x, y, c)
    def dreieck(s, a, b, c, col):
        (ax, ay), (bx, by), (cx, cy) = a, b, c
        for x in range(s.w):
            for y in range(s.h):
                t = [((bx - ax) * (y - ay) - (by - ay) * (x - ax)),
                     ((cx - bx) * (y - by) - (cy - by) * (x - bx)),
                     ((ax - cx) * (y - cy) - (ay - cy) * (x - cx))]
                if (t[0] >= 0 and t[1] >= 0 and t[2] >= 0) or (t[0] <= 0 and t[1] <= 0 and t[2] <= 0):
                    s._s(x, y, col)
    def png(s):
        rows = b''.join(bytearray([0]) + b''.join(bytes(s.px[x][y]) for x in range(s.w)) for y in range(s.h))
        ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
        hdr = struct.pack('>IIBBBBB', s.w, s.h, 8, 2, 0, 0, 0)
        return b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', hdr) + ch(b'IDAT', zlib.compress(rows, 9)) + ch(b'IEND', b'')
ROT, BLAU, GRUEN, GELB, GRAU = (200, 30, 30), (30, 70, 200), (40, 160, 40), (235, 200, 30), (120, 120, 120)
def _b1():
    b = Bild(200, 140); b.kreis(55, 70, 34, ROT); b.rechteck(112, 44, 164, 96, BLAU); return b
def _b2():
    b = Bild(200, 140)
    for i in range(5):
        b.rechteck(16 + i * 37, 30, 40 + i * 37, 110, GRUEN)
    return b
def _b3():
    b = Bild(200, 140); b.rechteck(50, 92, 150, 124, GRAU); b.dreieck((100, 20), (54, 90), (146, 90), GELB); return b
SELFTEST = [
    (_b1, [('Wie viele Figuren sind auf dem Bild?', '2'), ('Welche Farbe hat die runde Figur links?', 'rot')]),
    (_b2, [('Wie viele Balken siehst du?', '5'), ('Welche Farbe haben die Balken?', 'gruen')]),
    (_b3, [('Wie viele Figuren sind auf dem Bild?', '2'), ('Welche Farbe hat die Figur oben?', 'gelb')])]
def _mime(datei):
    l = datei.lower()
    if l.endswith('.png'):
        return 'image/png'
    if l.endswith(('.jpg', '.jpeg')):
        return 'image/jpeg'
    if l.endswith('.webp'):
        return 'image/webp'
    return 'application/octet-stream'
def b64_url(datei):
    roh, mime = open(datei, 'rb').read(), _mime(datei)
    try:
        from PIL import Image
        im = Image.open(io.BytesIO(roh)).convert('RGB')
        im.thumbnail((MAX_KANTE, MAX_KANTE))
        buf = io.BytesIO(); im.save(buf, format='PNG'); roh, mime = buf.getvalue(), 'image/png'
    except Exception:
        pass
    return 'data:%s;base64,%s' % (mime, base64.b64encode(roh).decode('ascii'))
def frage(base, modell, text, url):
    body = {'model': modell, 'temperature': 0, 'max_tokens': MAX_TOKENS,
            'messages': [{'role': 'user', 'content': [
                {'type': 'text', 'text': text}, {'type': 'image_url', 'image_url': {'url': url}}]}]}
    return _post(base, '/v1/chat/completions', body)['choices'][0]['message']['content']
ZAHL = {'1': 'eins', '2': 'zwei', '3': 'drei', '4': 'vier', '5': 'fünf'}
FARBE = {'rot': ('rot', 'red'), 'gruen': ('gruen', 'green'), 'gelb': ('gelb', 'yellow')}
def _trefft(antwort, erwart):
    a = antwort.lower().replace('ü', 'ue')
    if erwart in ZAHL:
        m = re.findall(r'\d+', a)
        return bool(m and m[0] == erwart) or ZAHL[erwart] in a
    return any(v in a for v in FARBE.get(erwart, (erwart,)))
def selbsttest(base):
    modell, _ = waehle(base)
    if not modell:
        print('SIEHT: nein (kein Modell geladen)'); return 0
    print('Modell: %s' % modell, flush=True)
    tmp = tempfile.mkdtemp(); ok = total = geantwortet = 0
    for melder, fragen in SELFTEST:
        p = os.path.join(tmp, 'bild.png')
        with open(p, 'wb') as f:
            f.write(melder().png())
        url = b64_url(p)
        for frage_t, erwart in fragen:
            total += 1
            try:
                antw = frage(base, modell, frage_t, url); geantwortet += 1
            except Exception as e:
                print('  Frage: %s\n  erwartet: %s\n  bekommen: FEHLER %s' % (frage_t, erwart, type(e).__name__))
                continue
            passt = _trefft(antw, erwart); ok += 1 if passt else 0
            print('  Frage: %s\n  erwartet: %s\n  bekommen: %s\n  -> %s'
                  % (frage_t, erwart, ' '.join(antw.split())[:200], 'ok' if passt else 'falsch'))
    if not geantwortet:
        print('SIEHT: nein (Modell hat auf keine Frage geantwortet)'); return 0
    print(('SIEHT: ja (%d von %d Fragen richtig)' if ok >= 4 else 'SIEHT: nein (nur %d von %d Fragen richtig)')
          % (ok, total)); return 0
def main(argv):
    if '--selbsttest' in argv:
        base = finde_host()
        if not base:
            print('SIEHT: nein (LM Studio nicht erreichbar)'); return 2
        return selbsttest(base)
    if len(argv) >= 2:
        base = finde_host()
        if not base:
            print('Fehler: LM Studio nicht erreichbar', file=sys.stderr); return 2
        modell, _ = waehle(base)
        if not modell:
            print('Fehler: kein Modell geladen', file=sys.stderr); return 2
        antw = frage(base, modell, argv[1], b64_url(argv[0]))
        if not antw or not antw.strip():
            print('Fehler: leere Antwort, SEHEN_MAX_TOKENS erhöhen', file=sys.stderr); return 1
        print(antw); return 0
    print('Nutzung: python3 tools/sehen.py <bild> "<Frage>"   oder   python3 tools/sehen.py --selbsttest'); return 2
if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
