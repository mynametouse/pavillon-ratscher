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


def see():
    """… and one by a lake, as large as the museum garden that stood still for seven seconds on 1 January 2027: three houses, 36 trees, hedges and ways, 23 houses and 124 trees round
    it, a quarter of the near ground is water. The lake has fifteen corners here; drawn round, its bank has some 1,700"""
    P = dorf(); r = random.Random(29); G = [[-62, -36], [-30, -43], [8, -46], [44, -48], [74, -50], [77, -31], [69, -12], [60, 6], [22, 15], [-14, 17], [-58, 12]]
    S = [[58, -149], [66, -118], [72, -84], [63, -52], [69, -20], [61, 12], [62, 40], [56, 68], [28, 94], [-22, 104], [-72, 110], [-149, 114], [-149, 149], [149, 149], [149, -149]]
    def drin(Q, x, y): return sum((b[1] > y) != (a[1] > y) and x < (a[0] - b[0]) * (y - b[1]) / (a[1] - b[1]) + b[0] for a, b in zip(Q, Q[1:] + Q[:1])) % 2 == 1
    def rand(Q, x, y):
        m = 1e9
        for a, b in zip(Q, Q[1:] + Q[:1]):
            u, v = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v))); m = min(m, math.hypot(a[0] + u * t - x, a[1] + v * t - y))
        return m
    land = lambda x, y, n: not drin(S, x, y) and rand(S, x, y) > n
    z = lambda x, y: -200 if drin(S, x, y) else round(-200 + min(800, 60 + 4.5 * rand(S, x, y) + 20 * math.sin(x / 19) * math.cos(y / 23)))
    haus = lambda x, y, b, t, **k: {'typ': 'haus', 'grundriss': [[x, y], [x + b, y], [x + b, y + t], [x, y + t]], 'quelle': 'basemap', **k}
    def streue(n, geht, L):
        while len(L) < n:
            x, y = round(r.uniform(-140, 140), 1), round(r.uniform(-140, 140), 1)
            if geht(x, y) and all(math.hypot(x - q[0], y - q[1]) > 3.5 for q in L): L.append((x, y))
        return L
    H = [haus(-22, -24, 24, 14, id='haus1', dach='walm', traufe=6.4, first=11.2, az=0, sicher=1), haus(-52, -6, 14, 9, id='haus2', dach='sattel', traufe=3.4, first=6.9, az=90, sicher=1),
         haus(14, 2, 6, 5, id='haus3', dach='flach', traufe=2.9, first=2.9, sicher=0.6)]
    weg = lambda x, y: any(h['grundriss'][0][0] - 3 < x < h['grundriss'][2][0] + 3 and h['grundriss'][0][1] - 3 < y < h['grundriss'][2][1] + 3 for h in H)
    innen = lambda x, y: drin(G, x, y) and rand(G, x, y) > 2 and land(x, y, 4) and not weg(x, y)
    P['grenze'] = G; P['bestand'] = H + [{'id': 'wasser1', 'typ': 'wasser', 'art': 'see', 'sicher': 0.9, 'umriss': [[64.5, -49.2], [74, -50], [77, -31], [69.5, -13], [69.2, -20], [67.5, -28]]}]
    P['bestand'] += [{'id': f'baum{i + 1}', 'typ': 'baum', 'x': x, 'y': y, 'krone': r.choice([4, 6, 8, 11]), 'hoehe': r.choice([6, 9, 13, 17]), 'art': r.choice(['laubbaum', 'laubbaum', 'nadelbaum'])}
                     for i, (x, y) in enumerate(streue(36, innen, []))]
    P['bestand'] += [{'id': f'strauch{i + 1}', 'typ': 'strauch', 'x': x, 'y': y, 'krone': 2.6, 'hoehe': 2.2} for i, (x, y) in enumerate(streue(4, innen, []))]
    P['bestand'] += [{'id': f'hecke{i + 1}', 'typ': 'hecke', 'linie': L, 'breite': 1.1, 'hoehe': 1.8, 'art': 'hainbuche'} for i, L in enumerate(
        ([[-60, -30], [-58, 8]], [[4, -24], [4, -10]], [[8, -40], [36, -42]], [[-40, 12], [-18, 14]], [[24, -6], [44, -8]]))]
    P['bestand'] += [{'id': f'weg{i + 1}', 'typ': 'weg', 'art': 'weg', 'linie': L, 'breite': 1.6, 'belag': 'kies'} for i, L in enumerate(
        [[[-60, -28 + 2 * k], [-30 + 4 * k, -30 + 3 * k]] for k in range(6)] + [[[6 + 6 * k, -36], [8 + 6 * k, -14 + k], [10 + 6 * k, 0]] for k in range(7)] + [[[2, -34 + 5 * k], [58, -36 + 5 * k]] for k in range(6)])]
    P['gelaende'] = {'x0': -113, 'y0': -84, 'schritt': 1, 'nx': 227, 'ny': 169, 'z': [z(-113 + i, -84 + j) for j in range(169) for i in range(227)],
                     'fern': {'x0': -400, 'y0': -400, 'schritt': 10, 'nx': 81, 'ny': 81, 'z': [z(-400 + 10 * i, -400 + 10 * j) for j in range(81) for i in range(81)]}}
    U = P['umgebung']; frei = lambda x, y: land(x, y, 9) and (not drin(G, x, y) and rand(G, x, y) > 12)
    U['haeuser'] = [h for h in U['haeuser'] if all(frei(*q) for q in h['grundriss'])][:23]; U['radius'] = 142
    U['baeume'] = [[x, y, r.choice([5, 7, 9]), r.choice([7, 11, 15]), 'laubbaum'] for x, y in streue(124, lambda x, y: frei(x, y) and all(math.hypot(x - h['grundriss'][0][0], y - h['grundriss'][0][1]) > 8 for h in U['haeuser']), [])]
    U['wege'] = [{'typ': 'weg', 'art': 'strasse', 'linie': [[-70, -148], [-74, 0], [-78, 90]], 'breite': 6, 'belag': 'asphalt'}] + [
        {'typ': 'weg', 'art': 'weg', 'linie': [[-140 + 7 * k, -140], [-138 + 7 * k, -70 - k]], 'breite': 2, 'belag': 'kies'} for k in range(28)]
    U['wasser'] = [{'typ': 'wasser', 'art': 'see', 'umriss': S, 'quelle': 'basemap'}]; U['linien'] = []; U['flaechen'] = []
    P.update(id='see', name='Erfundener Garten am See')
    return P


if __name__ == '__main__': p = dorf(); print({k: len(v) for k, v in p['umgebung'].items() if isinstance(v, list)}, len(json.dumps(p)) // 1000, 'kB')
