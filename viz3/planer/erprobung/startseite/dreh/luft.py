"""luft.py: the two open aerial photos the film begins with, north up round the middle of the plot, to $ARBEIT/luft/ (Bayerische Vermessungsverwaltung, DOP20, CC BY 4.0)"""
import io, math, os, urllib.parse, urllib.request
from PIL import Image
from ort import ARBEIT, PAKET
DIENST, EBENE = 'https://geoservices.bayern.de/od/wms/dop/v1/dop20', 'by_dop20c'


def hole(meter, breite, name):
    lat, lon, r = math.radians(PAKET['ort']['lat']), math.radians(PAKET['ort']['lon']), 6378137.
    x, y = lon * r, math.log(math.tan(math.pi / 4 + lat / 2)) * r; h = meter / 2 / math.cos(lat); hoehe = round(breite * 9 / 16); k = h * hoehe / breite
    q = dict(SERVICE='WMS', VERSION='1.1.1', REQUEST='GetMap', LAYERS=EBENE, STYLES='', SRS='EPSG:3857', BBOX=f'{x - h},{y - k},{x + h},{y + k}', WIDTH=breite, HEIGHT=hoehe, FORMAT='image/png')
    im = Image.open(io.BytesIO(urllib.request.urlopen(DIENST + '?' + urllib.parse.urlencode(q), timeout=90).read())).convert('RGB')
    os.makedirs(ARBEIT + '/luft', exist_ok=True); im.save(f'{ARBEIT}/luft/{name}.png'); print(name, im.size)


if __name__ == '__main__': hole(400, 2000, 'mittel'); hole(1000, 2500, 'weit')
