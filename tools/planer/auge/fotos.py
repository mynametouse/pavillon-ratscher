# step 2, python tools/planer/auge/fotos.py: the photo of each window (f), the same in infrared (r), the heights above the ground (h: Saxony a picture of 25 cm; MV, BB, BE one number a metre)
import json, os, io, math, time, random, threading, collections, concurrent.futures as cf, urllib.request, sys
import numpy as np
from PIL import Image
D = os.environ.get('AUGE', '/tmp/auge/'); W, N = 48, 384; ICH = {'User-Agent': 'garden-planner-test/1.0'}
FOTO = {'SN': ('https://geodienste.sachsen.de/wms_geosn_dop-rgb/guest', 'sn_dop_020'), 'TH': ('https://www.geoproxy.geoportal-th.de/geoproxy/services/DOP', 'th_dop'), 'MV': ('https://www.geodaten-mv.de/dienste/adv_dop', 'mv_dop'),
        'SL': ('https://geoportal.saarland.de/freewms/truedop', 'sl_dop20_rgb'), 'BY': ('https://geoservices.bayern.de/od/wms/dop/v1/dop20', 'by_dop20c'), 'BB': ('https://isk.geobasis-bb.de/mapproxy/dop20c/service/wms', 'bebb_dop20c'), 'BE': ('https://gdi.berlin.de/services/wms/oi_dop2026', 'OI.OrthoimageCoverage')}
ROT = {'SN': ('https://geodienste.sachsen.de/wms_geosn_dop-cir/guest', 'sn_dop_020_cir'), 'TH': (FOTO['TH'][0], 'th_dop20cir'), 'MV': ('https://www.geodaten-mv.de/dienste/gdimv_dopcir', 'gdimv_dopcir'), 'SL': (FOTO['SL'][0], 'sl_dop20_cir'), 'BY': (FOTO['BY'][0], 'by_dop20cir')}
HOCH = ('https://geodienste.sachsen.de/wms_geosn_hoehe/guest', 'hoehendifferenz'); LGB = 'https://isk.geobasis-bb.de/ows/'
WCS = {'MV': {'h': ('https://www.geodaten-mv.de/dienste/ndom_wcs', 'mv_ndom')}, 'BB': {'o': (LGB + 'bdom_wcs', 'bb_bdom'), 'u': (LGB + 'dgm_wcs', 'bb_dgm')}}; WCS['BE'] = WCS['BB']
def utm(lat, lon, zone=33):   # ETRS89 / UTM (Krueger's series), degrees → metres
    a, f = 6378137.0, 1 / 298.257222101; n = f / (2 - f); A = a / (1 + n) * (1 + n * n / 4 + n ** 4 / 64); al = (n / 2 - 2 * n * n / 3 + 5 * n ** 3 / 16, 13 * n * n / 48 - 3 * n ** 3 / 5, 61 * n ** 3 / 240); e = 2 * np.sqrt(n) / (1 + n)
    p, l = np.radians(lat), np.radians(lon) - math.radians(zone * 6 - 183); t = np.sinh(np.arctanh(np.sin(p)) - e * np.arctanh(e * np.sin(p))); x = np.arctan2(t, np.cos(l)); y = np.arctanh(np.sin(l) / np.sqrt(1 + t * t))
    E = 500000 + 0.9996 * A * (y + sum(c * np.cos(2 * (i + 1) * x) * np.sinh(2 * (i + 1) * y) for i, c in enumerate(al))); return E, 0.9996 * A * (x + sum(c * np.sin(2 * (i + 1) * x) * np.cosh(2 * (i + 1) * y) for i, c in enumerate(al)))
lies = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=ICH), timeout=35).read()
def wms(url, ebene, f, fmt, mehr=''):
    k = 1 / math.cos(math.radians(f['lat'])); x = 6378137 * math.radians(f['lon']); y = 6378137 * math.log(math.tan(math.pi / 4 + math.radians(f['lat']) / 2)); b = (x - W * k, y - W * k, x + W * k, y + W * k)
    return lies(f'{url}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS={ebene}&STYLES=&CRS=EPSG:3857&BBOX={",".join(f"{v:.3f}" for v in b)}&WIDTH={N}&HEIGHT={N}&FORMAT={fmt}{mehr}')
def wcs(url, name, f): E, No = utm(f['lat'], f['lon']); e, n = round(float(E)) - 54, round(float(No)) - 54; return lies(f'{url}?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID={name}&SUBSETTINGCRS=http://www.opengis.net/def/crs/EPSG/0/25833&OUTPUTCRS=http://www.opengis.net/def/crs/EPSG/0/25833&SUBSET=x({e},{e + 108})&SUBSET=y({n},{n + 108})&SCALESIZE=x(108),y(108)&INTERPOLATION=NEAREST&FORMAT=image/tiff')
if __name__ == '__main__':
    os.makedirs(D + 'foto', exist_ok=True)
    F = json.load(open(D + 'orte.json')); TOR = collections.defaultdict(lambda: threading.Semaphore(3)); t = time.time(); n = collections.Counter(); schief = {}
    def hol(a):
        f, was = a; z = D + f"foto/{f['id']}-{was}." + {'f': 'jpg', 'r': 'jpg'}.get(was, 'png' if f['land'] == 'SN' else 'tif')
        if os.path.exists(z): return
        with TOR[f['land'] + was]:
            for i in range(3):
                try:
                    d = wms(*(FOTO if was == 'f' else ROT)[f['land']], f, 'image/jpeg') if was in 'fr' else wms(*HOCH, f, 'image/png', '&TRANSPARENT=TRUE') if f['land'] == 'SN' else wcs(*WCS[f['land']][was], f)
                    b = Image.open(io.BytesIO(d)); b.load()
                    if was not in 'fr' or np.asarray(b.convert('RGB')).std() > 9: open(z, 'wb').write(d); n[f['land'] + was] += 1
                    return
                except Exception as e: schief[f['land'] + was] = repr(e)[:160]; time.sleep(1 + 2 * i)
    nur = sys.argv[1].split(',') if len(sys.argv) > 1 else None; A = [(f, w) for f in F for w in 'fr' if w == 'f' or f['land'] in ROT] + [(f, 'h') for f in F if f['land'] == 'SN'] + [(f, w) for f in F for w in WCS.get(f['land'], {})]
    A = [a for a in A if not nur or a[0]['id'] in nur]; random.Random(5).shuffle(A)
    with cf.ThreadPoolExecutor(40) as ex: list(ex.map(hol, A))
    print(dict(n), schief, round(time.time() - t), 's')
