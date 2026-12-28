"""tempo_dorf.py – an invented garden in an invented village: the example „hang“ with as much round about as a real place has (some 140 houses, 90 trees, streets, hedges,
a wood and a field), always the same. For tempo.py and viz3/test/planer_tempo.py: real packets do not go into the repository."""
import json, math, os, random
HIER = os.path.dirname(os.path.abspath(__file__))


def dorf():
    with open(os.path.join(HIER, '..', '..', 'viz3', 'planer', 'beispiele', 'hang.json'), encoding='utf8') as f: P = json.load(f)
    r = random.Random(27); U = {'radius': 150, 'haeuser': [], 'baeume': [], 'wege': [], 'linien': [], 'flaechen': [], 'wasser': []}
    frei = lambda x, y, n: abs(x) > 24 + n or abs(y) > 38 + n  # (the property itself)
    # streets 46 m apart with a row of houses on either side
    for i in range(-3, 4):
        y = i * 46 + 46 * 0.5
        U['wege'].append({'typ': 'weg', 'art': 'strasse', 'linie': [[-148, y + 4], [-40, y], [40, y - 1], [148, y + 3]], 'breite': 6, 'belag': 'asphalt'})
        for s in (-1, 1):
            for k in range(-6, 7):
                x = k * 22 + r.uniform(-3, 3); yy = y + s * r.uniform(11, 14); b, t = r.uniform(9, 13), r.uniform(8, 11)
                if not frei(x, yy, 7) or math.hypot(x, yy) > 145 or r.random() < 0.06: continue
                w = math.radians(r.uniform(-6, 6)); c, q = math.cos(w), math.sin(w); trauf = r.choice([3.4, 5.6, 5.9, 6.2])
                U['haeuser'].append({'typ': 'haus', 'grundriss': [[round(x + u * c - v * q, 2), round(yy + u * q + v * c, 2)] for u, v in ((-b / 2, -t / 2), (b / 2, -t / 2), (b / 2, t / 2), (-b / 2, t / 2))],
                                     'traufe': trauf, 'first': round(trauf + t * r.uniform(0.32, 0.5), 2), 'dach': r.choice(['sattel', 'sattel', 'sattel', 'walm', 'krueppelwalm', 'flach']), 'az': 0, 'funktion': r.choice(['wohnhaus'] * 5 + ['scheune', 'garage'])})
    U['wege'].append({'typ': 'weg', 'art': 'weg', 'linie': [[-60, -148], [-52, -20], [-58, 148]], 'breite': 2.5, 'belag': 'kies'})
    while len(U['baeume']) < 90:
        x, y = r.uniform(-140, 140), r.uniform(-140, 140)
        if frei(x, y, 3) and all(math.hypot(x - h['grundriss'][0][0], y - h['grundriss'][0][1]) > 9 for h in U['haeuser']): U['baeume'].append([round(x, 1), round(y, 1), round(r.uniform(4, 11), 1), round(r.uniform(6, 17), 1), r.choice(['laubbaum', 'laubbaum', 'nadelbaum', 'apfel', 'birke'])])
    for k in range(10): U['linien'].append({'typ': 'hecke', 'linie': [[-130 + k * 26, 52], [-112 + k * 26, 52.6]], 'breite': 0.8, 'hoehe': 1.6, 'art': 'liguster'})
    U['flaechen'] = [{'typ': 'flaeche', 'art': 'wald', 'umriss': [[96, 60], [148, 60], [148, 148], [96, 140]]}, {'typ': 'flaeche', 'art': 'acker', 'umriss': [[-148, -148], [-80, -148], [-84, -100], [-148, -96]]}]
    P.update(id='dorf', name='Erfundenes Dorf', umgebung=U)
    return P


def gross():
    """… and a property of 7,900 m² in it, long and narrow, a river beside it: what is quick in a garden of 1,500 m² may take half a minute here"""
    P = dorf(); r = random.Random(28); G = [[-34, -68], [-8, -80], [2, -62], [4, -42], [33, -46], [41, 24], [-6, 77], [-25, 76], [-28, 8]]
    P['grenze'] = G; z = lambda x, y: round(100 * (0.012 * x - 0.02 * y + 0.35 * math.sin(x / 19) * math.cos(y / 23)))
    P['gelaende'] = {'x0': -62, 'y0': -100, 'schritt': 1, 'nx': 125, 'ny': 201, 'z': [z(-62 + i, -100 + j) for j in range(201) for i in range(125)],
                     'fern': {'x0': -400, 'y0': -400, 'schritt': 20, 'nx': 41, 'ny': 41, 'z': [z(-400 + 20 * i, -400 + 20 * j) for j in range(41) for i in range(41)]}}
    P['bestand'] = [{'id': 'haus1', 'typ': 'haus', 'dach': 'sattel', 'sicher': 1, 'grundriss': [[8, -40], [27, -42.5], [29, -27], [10, -24.5]], 'traufe': 4.2, 'first': 9.5, 'az': 97, 'funktion': 'wohnhaus'}]
    P['bestand'] += [{'id': f'baum{i + 1}', 'typ': 'baum', 'x': x, 'y': y, 'krone': k, 'hoehe': h, 'art': a} for i, (x, y, k, h, a) in enumerate([(34, 12, 6, 8, 'apfel'), (36, 2, 5, 6, 'kirsche'), (30, -20, 7, 9, 'linde'), (-26, 30, 9, 14, 'erle'), (-24, 62, 8, 12, 'weide'), (-14, -70, 7, 9, 'birke'), (26, 36, 6, 7, 'birne')])]
    U = P['umgebung']; nah = lambda x, y: -48 < x < 56 and -96 < y < 92
    U['haeuser'] = [h for h in U['haeuser'] if not nah(*h['grundriss'][0])]; U['baeume'] = [b for b in U['baeume'] if not nah(b[0], b[1])]; U['wege'] = U['wege'][-1:]; U['linien'] = []
    U['wasser'] = [{'typ': 'wasser', 'art': 'fluss', 'linie': [[2, 146], [22, 86], [58, 34], [74, -20], [70, -90], [92, -146]], 'breite': 9}]
    P.update(id='gross', name='Großer erfundener Garten')
    return P


if __name__ == '__main__': p = dorf(); print({k: len(v) for k, v in p['umgebung'].items() if isinstance(v, list)}, len(json.dumps(p)) // 1000, 'kB')
