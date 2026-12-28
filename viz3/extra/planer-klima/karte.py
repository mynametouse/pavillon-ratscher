# Writes viz3/src/grund/klima/klima_karte.js, the built-in climate map of Germany, from the daily values of the weather stations (docs/planer/klima.md).
#   python3 viz3/extra/planer-klima/karte.py <work folder> [laden | werten | dienst | schreiben …]      all four in this order without a step; needs numpy and pandas
#   laden      stations, their inventory and daily files (NOAA GHCN-Daily on AWS, CC0; about 520 stations, 700 MB, some minutes)
#   werten     each station's climate 1996 … 2025 → stationen.json
#   dienst     asks Open-Meteo at 54 of them (once, some minutes; it allows few questions a minute) → dienst.json: how far it is off, printed
#   schreiben  the fields on the grid, a plane with height for the sunshine (sonne_dwd.csv: normals 1991–2020 of the DWD, CC BY 4.0) → klima_karte.js, printed: how far the map is off
import sys, os, json, gzip, math, time, random, urllib.request, multiprocessing as mp, concurrent.futures as cf
import numpy as np, pandas as pd
HIER = os.path.dirname(os.path.abspath(__file__)); ZIEL = os.path.join(HIER, '../../src/grund/klima/klima_karte.js')
AB = 'https://noaa-ghcn-pds.s3.amazonaws.com/'; KASTEN = (46.9, 55.3, 5.2, 15.8); VON, BIS = 1996, 2025
ORT = sys.argv[1] if len(sys.argv) > 1 else sys.exit(__doc__ or 'work folder missing')
W = lambda *p: os.path.join(ORT, *p)
def hole(url): return urllib.request.urlopen(url, timeout=90).read()

def laden():
    os.makedirs(W('tage'), exist_ok=True)
    for n in ('ghcnd-stations.txt', 'ghcnd-inventory.txt'):
        if not os.path.exists(W(n)): open(W(n), 'wb').write(hole(AB + n))
    da = {}
    for l in open(W('ghcnd-inventory.txt')):
        lat, lon, e, a, b = float(l[12:20]), float(l[21:30]), l[31:35], int(l[36:40]), int(l[41:45])
        if KASTEN[0] <= lat <= KASTEN[1] and KASTEN[2] <= lon <= KASTEN[3] and e in ('TMIN', 'PRCP') and a <= 1999 and b >= 2022: da.setdefault(l[:11], set()).add(e)
    L = sorted(i for i, e in da.items() if 'TMIN' in e or i.startswith('GM'))  # rain alone: only the German ones
    def eine(i):
        z = W('tage', i + '.csv.gz')
        if not (os.path.exists(z) and os.path.getsize(z) > 1000): open(z, 'wb').write(hole(f'{AB}csv.gz/by_station/{i}.csv.gz'))
    with cf.ThreadPoolExecutor(10) as ex: list(ex.map(eine, L))
    print(len(L), 'stations')

def tag(t): return t.dayofyear - (1 if t.is_leap_year and t.dayofyear > 59 else 0)  # a year without a 29 February
def eine_station(f):
    d = pd.read_csv(f, header=None, usecols=[1, 2, 3, 5], names=['a', 'd', 'e', 'v', 'm', 'q', 's', 'o'], dtype={'d': str, 'q': str}, compression='gzip', skiprows=1)
    d = d[d.q.isna() & d.e.isin(['TMIN', 'TMAX', 'PRCP']) & (d.d >= '19950701') & (d.d <= f'{BIS}1231')]; r = {'id': os.path.basename(f)[:11]}
    def reihe(e):
        x = d[d.e == e]
        if not len(x): return None
        s = pd.Series(pd.to_numeric(x.v).values / 10, index=pd.to_datetime(x.d.values, format='%Y%m%d')); return s[~s.index.duplicated()].reindex(pd.date_range('1995-07-01', f'{BIS}-12-31'))
    t, x, p = reihe('TMIN'), reihe('TMAX'), reihe('PRCP'); voll = lambda s: s.notna().mean() > 0.95
    if t is not None:
        k, lf, ff = [], [], []
        for j in range(VON, BIS + 1):
            if voll(t[f'{j-1}-11-01':f'{j}-03-31']): k.append(t[f'{j-1}-10-01':f'{j}-04-30'].min())
            if voll(t[f'{j}-02-15':f'{j}-07-15']): z = t[f'{j}-01-01':f'{j}-07-15']; z = z[z < 0]; lf.append(tag(z.index[-1]) if len(z) else 1)
            if voll(t[f'{j}-07-16':f'{j}-12-15']): z = t[f'{j}-07-16':f'{j}-12-31']; z = z[z < 0]; ff.append(tag(z.index[0]) if len(z) else 365)
        if len(k) >= 20: r['tmin'] = float(np.mean(k)); r['kalt'] = float(np.min(k))
        if len(lf) >= 20: r['lf'] = float(np.mean(lf)); r['lf90'] = float(np.quantile(lf, 0.9))
        if len(ff) >= 20: r['ff'] = float(np.mean(ff))
    if x is not None:
        h = x[f'{VON}-01-01':]; j = h.groupby(h.index.year).agg(lambda s: (s >= 30).sum() if voll(s[f'{s.index[0].year}-05-01':f'{s.index[0].year}-09-30']) else np.nan)
        if j.notna().sum() >= 20: r['heiss'] = float(j.mean())
    if p is not None:
        q = p[f'{VON}-01-01':]; g = q.groupby([q.index.year, q.index.month]).agg(['sum', 'count']); g = g[g['count'] >= 27]
        g = (g['sum'] / g['count'] * g.index.get_level_values(1).map(dict(zip(range(1, 13), TAGE)))).unstack()
        if g.shape[1] == 12 and g.notna().sum().min() >= 20: r['regen'] = [round(float(v), 1) for v in g.mean()]
    return r
TAGE = (31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31)
def werten():
    S = {l[:11]: (float(l[12:20]), float(l[21:30]), float(l[31:37]), l[41:71].strip()) for l in open(W('ghcnd-stations.txt'))}
    with mp.Pool() as P: R = P.map(eine_station, sorted(W('tage', f) for f in os.listdir(W('tage'))), chunksize=4)
    for r in R: r.update(zip(('lat', 'lon', 'h', 'name'), S[r['id']]))
    json.dump(R, open(W('stationen.json'), 'w')); print(sum('tmin' in r for r in R), 'with temperature,', sum('regen' in r for r in R), 'with rain')

# ---- a weighted plane round a place, the slope with height that of the whole country ----
def feld(R, f): return np.array([(r['lat'], r['lon'], r['h'], f(r)) for r in R if f(r) is not None and -5 < r['h'] < 1300], float)
def steigung(P): return np.linalg.lstsq(np.c_[np.ones(len(P)), P[:, 0], P[:, 1], P[:, 0]**2, P[:, 1]**2, P[:, 0] * P[:, 1], P[:, 2] / 100], P[:, 3], rcond=None)[0][-1]
def fern(P, lat, lon): return np.c_[(P[:, 1] - lon) * 111.2 * math.cos(math.radians(lat)), (P[:, 0] - lat) * 111.2]
def ebene(P, lat, lon, weit, b, ohne=None):
    d = fern(P, lat, lon); w = np.exp(-(d**2).sum(1) / (2 * weit * weit))
    if ohne is not None: w[ohne] = 0
    A = np.c_[np.ones(len(P)), d / 100]; y = P[:, 3] - b * P[:, 2] / 100; return np.linalg.solve((A * w[:, None]).T @ A + np.diag([1e-6, 0.6, 0.6]), (A * w[:, None]).T @ y)[0]
Z = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
def raster(P, weit, von, schritt, rand, B, L):
    b = steigung(P); s = ''
    for lat in B:
        for lon in L: s += '~' if np.hypot(*fern(P, lat, lon).T).min() > rand else Z[int(np.clip(round((ebene(P, lat, lon, weit, b) - von) / schritt), 0, 63))]
    return [round(von, 4), schritt, round(float(b), 4), s]
def sonne():
    A = np.loadtxt(os.path.join(HIER, 'sonne_dwd.csv'), delimiter=';', comments='#', usecols=range(1, 16)); b = A[:, 0] - 51
    return np.linalg.lstsq(np.c_[np.ones(len(A)), b, A[:, 1] - 10.5, A[:, 2] / 100, b * b], A[:, 3:] / TAGE, rcond=None)[0].T.round(3)
FELDER = {'tmin': (50, -17.5, 0.25), 'kalt': (50, -30, 0.5), 'lf': (50, 64, 1), 'lf90': (50, 76, 1), 'ff': (50, 282, 1), 'heiss': (50, 0, 0.5), 'regen': (40, math.log(400), 0.025)}
WERT = lambda k: (lambda r: math.log(sum(r['regen'])) if 'regen' in r else None) if k == 'regen' else (lambda r: r.get(k))

def dienst():
    R = [r for r in json.load(open(W('stationen.json'))) if r['id'].startswith('GM') and all(k in r for k in ('tmin', 'lf', 'ff', 'regen'))]; random.seed(4); random.shuffle(R); L, O = [], {}
    for r in R:
        if all(math.hypot(r['lat'] - q['lat'], (r['lon'] - q['lon']) * 0.63) > 0.62 for q in L): L.append(r)
    alt = json.load(open(W('dienst.json'))) if os.path.exists(W('dienst.json')) else {}
    for r in L:
        if r['id'] in alt: O[r['id']] = alt[r['id']]; continue
        u = f"https://archive-api.open-meteo.com/v1/archive?latitude={r['lat']:.2f}&longitude={r['lon']:.2f}&elevation={r['h']:.0f}&start_date={VON}-01-01&end_date={BIS}-12-31&daily=temperature_2m_min,temperature_2m_max,precipitation_sum,sunshine_duration&timezone=GMT&models=era5_seamless"
        d = json.loads(hole(u))['daily']; time.sleep(6); ix = pd.to_datetime(d['time']); t, x, p, s = (pd.Series(d[k], ix, dtype=float) for k in ('temperature_2m_min', 'temperature_2m_max', 'precipitation_sum', 'sunshine_duration'))
        def tage(a, b, grenze, letzter): V = [t[f'{j}-{a}':f'{j}-{b}'] for j in range(VON, BIS + 1)]; V = [v[v < grenze] for v in V]; return [tag(v.index[-1 if letzter else 0]) if len(v) else (1 if letzter else 365) for v in V]
        O[r['id']] = {'tmin': float(np.mean([t[f'{j-1}-10-01':f'{j}-04-30'].min() for j in range(VON + 1, BIS + 1)])), 'lf': float(np.mean(tage('01-01', '07-15', 1.5, True))), 'lf90': float(np.quantile(tage('01-01', '07-15', 2, True), 0.9)),
            'ff': float(np.mean(tage('07-16', '12-31', 2, False))), 'heiss': float((x >= 30).sum() / (BIS + 1 - VON)), 'regen': float(p.sum() / (BIS + 1 - VON)), 'sonne': [float(v) / 3600 for v in s.groupby(s.index.month).mean()]}
        json.dump({**alt, **O}, open(W('dienst.json'), 'w'))
    S = {r['id']: r for r in R}
    for k in ('tmin', 'lf', 'lf90', 'ff', 'heiss', 'regen'):
        o = np.array([O[i][k] for i in O]); w = np.array([sum(S[i][k]) if k == 'regen' else S[i][k] for i in O]); a = np.polyfit(o, w, 1); print(f'{k}: service - station {(o - w).mean():.2f} ± {(o - w).std():.2f}; station = {a[0]:.3f} · service + {a[1]:.2f}, ± {(np.polyval(a, o) - w).std():.2f}')

def schreiben():
    R = json.load(open(W('stationen.json'))); B, L = np.arange(47, 55.51, 0.5), np.arange(5.5, 16.01, 0.75); o = {}
    for k, (weit, von, schritt) in FELDER.items():
        P = feld(R, WERT(k)); b = steigung(P); e = np.array([ebene(P, *P[i, :2], weit, b, ohne=i) + b * P[i, 2] / 100 - P[i, 3] for i in range(len(P))])
        print(f'{k}: {len(P)} stations, each left out: ± {e.std():.3f}'); o[k] = raster(P, weit, von, schritt, 85, B, L)
    monat = [raster(feld(R, lambda r, m=m: r['regen'][m] / sum(r['regen']) if 'regen' in r else None), 90, 0.034, 0.0018, 160, np.arange(47, 56, 2), np.arange(5.5, 16.1, 2.5)) for m in range(12)]
    C = sonne(); S = {r['id']: r for r in R}; O = json.load(open(W('dienst.json'))); f = []
    for i, d in O.items(): r = S[i]; b = r['lat'] - 51; f.append(C @ [1, b, r['lon'] - 10.5, r['h'] / 100, b * b] / np.array(d['sonne']))
    zeile = lambda v: '[%s]' % ', '.join("'%s'" % x if isinstance(x, str) else '%g' % x for x in v); kopf = open(ZIEL, encoding='utf8').read().split('/* prettier-ignore */')[0]
    t = kopf + '/* prettier-ignore */\nexport const KLIMAKARTE = {\n  fein: { lat: 47, lon: 5.5, dlat: 0.5, dlon: 0.75, nx: 15, ny: 18 },\n  grob: { lat: 47, lon: 5.5, dlat: 2, dlon: 2.5, nx: 5, ny: 5 },\n'
    t += ''.join(f'  {k}: {zeile(v)},\n' for k, v in o.items()) + '  monat: [\n' + ''.join(f'    {zeile(v)},\n' for v in monat) + '  ],\n  sonne: [\n' + ''.join(f'    {zeile(v)},\n' for v in C) + '  ],\n  sonneOM: ' + zeile(np.mean(f, 0).round(3)) + ',\n};\n'
    open(ZIEL, 'w', encoding='utf8').write(t); print(len(t), 'bytes →', os.path.relpath(ZIEL))

if __name__ == '__main__':
    for s in sys.argv[2:] or ['laden', 'werten', 'dienst', 'schreiben']: print('--', s, flush=True); globals()[s]()
