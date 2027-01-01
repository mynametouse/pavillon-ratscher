"""ort.py: the garden of the film and where its pictures lie on the way (docs/planer/startseite.md)"""
import json, os
HIER = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HIER, '../../../../..'))
ARBEIT = os.environ.get('ARBEIT', '/tmp/startseite'); FILM = os.path.join(ARBEIT, 'film', ''); PORT = int(os.environ.get('PORT', 9471))
PAKET = json.load(open(os.path.join(HIER, 'garten.json'), encoding='utf8')); GRENZE = PAKET['grenze']
W, H, FPS, SEKUNDEN = 1600, 900, 25, 60
os.makedirs(FILM, exist_ok=True)
