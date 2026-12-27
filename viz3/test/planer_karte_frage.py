# questions to the map services that only a run on GitHub can answer (the chat's machine does not reach them); what came out of it: docs/planer/karte.md. Never fails, prints numbers and
# the services' own descriptions only – nothing about single parcels.
import sys, os, re, json, base64, zlib, gzip, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
if os.environ.get('GITHUB_REF_NAME') != 'planer/karte' and not os.environ.get('KARTE_DIENSTE'):
    print('OK   left out here'); print('RESULT planer_karte_frage: 1/1 ok'); sys.exit(0)
def hol(u, t=25):
    r = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'garden-planner-test'}), timeout=t); d = r.read()
    if r.headers.get('Content-Encoding') == 'gzip' or d[:2] == b'\x1f\x8b': d = gzip.decompress(d)
    return r.headers.get('Content-Type') or '', d
def sag(titel, text):
    print('==', titel); print(text, flush=True)
    for i in range(0, min(len(text), 11400), 3800):
        try:
            with open(f'/proc/{os.getppid()}/fd/1', 'w') as f: f.write(f'::notice title={titel} {i // 3800 + 1}::' + text[i:i + 3800].replace('%', '%25').replace('\r', ' ').replace('\n', '%0A') + '\n')
        except OSError as e: print('note', e)
def versuch(fn, *a):
    try: return fn(*a)
    except Exception as e: return 'FEHLT ' + repr(e)[:160]
import math
R = 6378137.0
merc = lambda lat, lon: (math.radians(lon) * R, math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)) * R)

# ---- 1. the day of the photo: GetFeatureInfo on the layers that say it
INFO = {'BY': ('https://geoservices.bayern.de/od/wms/dop/v1/dop20', 'by_dop20_info', 48.1430, 11.5800), 'BB': ('https://isk.geobasis-bb.de/mapproxy/dop20c/service/wms', 'bb_dop_info', 52.4030, 13.0375),
        'MV': ('https://www.geodaten-mv.de/dienste/adv_dop', 'mv_dop_info', 53.6220, 11.4187), 'RP': ('https://geo4.service24.rlp.de/wms/rp_dop20.fcgi', 'rp_dop20_info', 49.7509, 6.6432),
        'SL': ('https://geoportal.saarland.de/freewms/truedop', 'sl_dop_info', 49.2300, 6.9900), 'SN': ('https://geodienste.sachsen.de/wms_geosn_dop-rgb/guest', 'sn_dop_020_info', 51.0379, 13.7630),
        'TH': ('https://www.geoproxy.geoportal-th.de/geoproxy/services/DOP', 'th_dop_info', 50.9774, 11.3365)}
def datum(k):
    url, ebene, lat, lon = INFO[k]
    c = hol(url + '?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.3.0')[1].decode('utf8', 'replace')
    F = re.findall(r'<Format>([^<]+)</Format>', (re.search(r'<GetFeatureInfo>.*?</GetFeatureInfo>', c, re.S) or [''])[0])
    x, y = merc(lat, lon); aus = [f'{k}: {", ".join(F)}']
    for f in [q for q in ('application/geo+json', 'application/geojson', 'application/json', 'text/plain', 'text/xml', 'application/vnd.ogc.gml', 'text/html') if q in F][:2]:
        try:
            t = hol(f'{url}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS={ebene}&QUERY_LAYERS={ebene}&STYLES=&CRS=EPSG:3857&BBOX={x-50:.2f},{y-50:.2f},{x+50:.2f},{y+50:.2f}&WIDTH=101&HEIGHT=101&I=50&J=50&FORMAT=image/png&INFO_FORMAT={urllib.parse.quote(f)}')[1].decode('utf8', 'replace')
            if 'html' in f: t = re.sub(r'<style.*?</style>', '', t, flags=re.S); t = re.sub(r'<[^>]+>', ' ', t)
            aus.append(f'  {f}: ' + re.sub(r'\s+', ' ', t)[:420])
        except Exception as e: aus.append(f'  {f}: FEHLT {repr(e)[:120]}')
    return '\n'.join(aus)
sag('Aufnahmedatum', '\n'.join(str(versuch(datum, k)) for k in INFO))

# ---- 2. Bavaria's parcel map: only a picture
BY = 'https://geoservices.bayern.de/od/wms/alkis/v1/parzellarkarte'
c = versuch(lambda: hol(BY + '?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.3.0')[1].decode('utf8', 'replace'))
E = re.findall(r'<Layer[^>]*>\s*<Name>([^<]+)</Name>\s*<Title>([^<]*)</Title>', c)
sag('Parzellarkarte Bayern', (c[:300] if c.startswith('FEHLT') else '') + '\n'.join(f'{a} | {b}' for a, b in E) + '\nMassstab ' + ' '.join(re.findall(r'<M(?:in|ax)ScaleDenominator>[^<]+', c))[:400] + '\nBedingungen ' + re.sub(r'\s+', ' ', ' '.join(re.findall(r'<(?:Fees|AccessConstraints)>([^<]*)', c)))[:500])

# ---- 3. the vector tiles of basemap.de: which layers, which fields
def varint(b, i):
    v = s = 0
    while True:
        q = b[i]; i += 1; v |= (q & 127) << s; s += 7
        if q < 128: return v, i
def felder(b):
    i = 0
    while i < len(b):
        k, i = varint(b, i); f, w = k >> 3, k & 7
        if w == 0: v, i = varint(b, i)
        elif w == 2: n, i = varint(b, i); v = b[i:i + n]; i += n
        elif w == 5: v = b[i:i + 4]; i += 4
        else: v = b[i:i + 8]; i += 8
        yield f, v
def kachel(z, lat, lon):
    n = 2 ** z; x = int((lon + 180) / 360 * n); y = int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)
    d = hol(f'https://sgx.geodatenzentrum.de/gdz_basemapde_vektor/tiles/v2/bm_web_de_3857/{z}/{x}/{y}.pbf')[1]; aus = [f'z {z}: {len(d)} B']
    for f, L in felder(d):
        if f != 3: continue
        name = ''; keys = []; vals = []; n = 0; typ = set(); erst = None
        for g, v in felder(L):
            if g == 1: name = v.decode()
            elif g == 2:
                n += 1
                for h, w in felder(v):
                    if h == 3: typ.add(w)
                    if h == 2 and erst is None: erst = w
            elif g == 3: keys.append(v.decode())
            elif g == 4:
                for h, w in felder(v): vals.append(w.decode('utf8', 'replace') if isinstance(w, bytes) and h == 1 else w if not isinstance(w, bytes) else '#')
        bsp = {}
        if erst:
            T = []; i = 0
            while i < len(erst): q, i = varint(erst, i); T.append(q)
            bsp = {keys[T[i]]: str(vals[T[i + 1]])[:18] for i in range(0, len(T) - 1, 2)}
        aus.append(f'  {name} ×{n} t{sorted(typ)} [{",".join(keys)[:150]}]' + (' z. B. ' + json.dumps(bsp, ensure_ascii=False)[:190] if re.search('Adress|Name|Verkehrslinie', name) else ''))
    return '\n'.join(aus)
sag('Vektorkacheln', '\n'.join(str(versuch(kachel, z, 50.9795, 11.3297)) for z in (15, 14, 16)))   # (the market square of Weimar)

# ---- 4. in the page: do real neighbours join? And what is on Bavaria's picture?
PLAETZE = {'BW': (49.0094, 8.4044), 'BE': (52.5075, 13.3903), 'BB': (52.4009, 13.0591), 'HB': (53.0759, 8.8072), 'MV': (53.6290, 11.4148), 'NI': (52.3719, 9.7357), 'RP': (49.7566, 6.6412), 'SL': (49.2337, 6.9950), 'SN': (51.1510, 14.9880), 'TH': (50.9795, 11.3297)}
FUGE = """async ([land, lat, lon]) => {
  const { FLUR, UMRISS, LAND, GRUNDGEO: G } = PLANER, z = LAND.zone(land), [e, n] = G.utm(lon, lat, z);
  try {
    const t0 = performance.now(), r = await fetch(FLUR.adresse(land, [e - 150, n - 150, e + 150, n + 150])), L = FLUR.lies(await r.text(), land), dt = performance.now() - t0;
    const P = L.filter(f => f.teile.length === 1).map(f => ({ f, R: f.teile[0].aussen.map(p => G.meter({ lat, lon }, p[0], p[1])) })), A = R => Math.abs(UMRISS.flaeche(R));
    const E = new Map(); P.forEach((p, i) => p.R.forEach(q => { const k = q.map(v => Math.round(v * 50)).join(); (E.get(k) || E.set(k, new Set()).get(k)).add(i); }));
    const paare = new Map(); for (const s of E.values()) { const l = [...s]; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const k = l[i] + ',' + l[j]; paare.set(k, (paare.get(k) || 0) + 1); } }
    const z2 = { gut: 0, null: 0, getrennt: 0, inhalt: 0, loch: 0 }; let ecken = 0, max = 0, t = 0;
    for (const [k, zahl] of paare) { if (zahl < 2) continue; const [i, j] = k.split(',').map(Number), t1 = performance.now(), v = UMRISS.vereinige([P[i].R, P[j].R]); t += performance.now() - t1;
      if (!v) z2.null++; else if (v.teile.some(Boolean)) z2.getrennt++; else if (v.loecher.length) z2.loch++; else if (Math.abs(A(v.ring) - A(P[i].R) - A(P[j].R)) > 0.5 + 0.002 * A(v.ring)) z2.inhalt++; else z2.gut++; }
    let ab = 0, zahl = 0; for (const p of P) if (p.f.flaeche > 100) { ab += Math.abs(A(p.R) - p.f.flaeche) / p.f.flaeche; zahl++; }
    for (const p of P) { ecken += p.R.length; max = Math.max(max, p.R.length); }
    return `${land}: ${L.length} Flurstücke (${L.length - P.length} mehrteilig), Ecken im Mittel ${Math.round(ecken / P.length)}, höchstens ${max} · Paare ` + JSON.stringify(z2).replace(/"/g, '') + ` in ${Math.round(t)} ms · Fläche weicht im Mittel ${(100 * ab / zahl).toFixed(2)} % von der amtlichen ab · ${(dt / 1000).toFixed(1)} s`;
  } catch (x) { return land + ': FEHLT ' + String(x).slice(0, 120); }
}"""
BILD = """async ([b64, stufen]) => {
  const b = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob()), c = new OffscreenCanvas(b.width, b.height), g = c.getContext('2d'); g.drawImage(b, 0, 0);
  const d = g.getImageData(0, 0, b.width, b.height).data, F = {}; let da = 0;
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > 127) da++; const k = [d[i] >> 4, d[i + 1] >> 4, d[i + 2] >> 4, d[i + 3] >> 6].join('.'); F[k] = (F[k] || 0) + 1; }
  const top = Object.entries(F).sort((x, y) => y[1] - x[1]).slice(0, 7).map(q => q[0] + ':' + (100 * q[1] / (d.length / 4)).toFixed(1) + '%').join(' ');
  let s = ''; const sx = b.width / 100, sy = sx * 2;
  for (let y = 0; y + sy <= b.height; y += sy) { for (let x = 0; x < 100; x++) { let n = 0; for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) { const k = ((Math.floor(y + j) * b.width) + Math.floor(x * sx + i)) * 4; const dunkel = d[k + 3] > 127 && (stufen || d[k] + d[k + 1] + d[k + 2] < 600); if (dunkel) n++; } s += n > sx * sy * 0.3 ? '#' : n ? '+' : ' '; } s += '\\n'; }
  return `${b.width}×${b.height}, deckend ${(100 * da / (d.length / 4)).toFixed(1)} % · ${top}\\n${s}`;
}"""
with lib.browser() as b:
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}, bypass_csp=True); pg = ctx.new_page()
    pg.goto(f'http://localhost:{port}/planer/neu.html', wait_until='domcontentloaded'); pg.wait_for_function('window.PLANER', timeout=20000)
    sag('Nachbarn vereinigen', '\n'.join(versuch(pg.evaluate, FUGE, [k, *v]) for k, v in PLAETZE.items()))
    # (names of streets are public; of the house numbers only how many)
    WEG = "(async () => { PLANER.karte.zeige(11.3297, 50.9795, 18.6, { sofort: true }); const t0 = Date.now(); await new Promise(r => setTimeout(r, 900)); while (PLANER.namen.laedt() && Date.now() - t0 < 25000) await new Promise(r => setTimeout(r, 200)); await new Promise(r => setTimeout(r, 400)); const L = PLANER.namen.gezeigt(); return [...new Set(L.filter(q => q.art === 'strasse').map(q => q.text))].join(', ') + ' · Hausnummern: ' + L.filter(q => q.art === 'nummer').length + ' · ' + (Date.now() - t0) + ' ms'; })()"
    sag('Namen in Weimar', str(versuch(pg.evaluate, WEG)))
    x, y = merc(48.1392, 11.5802); k = 1 / math.cos(math.radians(48.14)); w, h = 48 * k, 24 * k   # (round the Residenz in Munich, 96 × 48 m)
    for ebene in [a for a, t in E if 'umr' in a.lower()][:2] or [a for a, t in E][:1]:
        def karte():
            typ, d = hol(f'{BY}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS={ebene}&STYLES=&CRS=EPSG:3857&BBOX={x-w:.2f},{y-h:.2f},{x+w:.2f},{y+h:.2f}&WIDTH=960&HEIGHT=480&FORMAT=image/png&TRANSPARENT=TRUE')
            return ebene + ' ' + typ + ' ' + (pg.evaluate(BILD, [base64.b64encode(d).decode(), True]) if 'png' in typ else d[:300].decode('utf8', 'replace'))
        sag('Bild ' + ebene, str(versuch(karte)))
    ctx.close()
print('OK   asked'); print('RESULT planer_karte_frage: 1/1 ok')
