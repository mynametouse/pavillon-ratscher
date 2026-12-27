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


if __name__ == '__main__': p = dorf(); print({k: len(v) for k, v in p['umgebung'].items() if isinstance(v, list)}, len(json.dumps(p)) // 1000, 'kB')
