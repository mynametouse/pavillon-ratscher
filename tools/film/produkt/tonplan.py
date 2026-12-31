"""tonplan.py: what one hears in the product film, second by second. python3 tonplan.py <work folder> <film folder>   → <film folder>/ton.wav, untertitel.srt, untertitel.vtt, untertitel.en.vtt"""
import json, os, sys
import numpy as np
W, Z = sys.argv[1], sys.argv[2]; os.environ['FILMWERK'] = W
import ton
Q = ton.Q; SND = ton.SND; f = lambda n: SND + '/' + n + '.mp3'; TA = json.load(open(W + '/szenen/tasten.json')); D = 133.6

STIMME = [(0.9, 'vor1', 'Stell dir vor, du gehst durch deinen Garten.'), (5.0, 'vor2', 'Noch vor dem ersten Spatenstich.'), (12.75, 'adresse', 'Gib einfach deine Adresse ein.'), (20.35, 'findet', 'Der Planer findet dein Grundstück:'), (22.24, 'grenze', 'die Grenze, das Haus, die Bäume.'), (23.19, 'haus', None), (23.99, 'baeume', None),
    (27.3, 'sekunden', 'Und Sekunden später steht alles vor dir.'), (30.9, 'drei', 'In 3D.'), (36.5, 'klick', 'Ein Klick, und ein ganzer Garten ist angelegt.'), (42.25, 'rosen', 'Voller Rosen.'), (45.25, 'meer', 'Wie am Mittelmeer.'), (48.4, 'kinder', 'Für Kinder.'), (51.4, 'wasser', 'Am Wasser.'),
    (54.8, 'geh', 'Geh hindurch, als wärst du schon da.'), (60.5, 'hoer', 'Und hör, wer hier wohnt.'), (66.5, 'baum', 'Versetz den Baum.'), (69.5, 'weg', 'Zieh einen Weg.'), (72.6, 'feuer', 'Mach ein Feuer an.'), (75.3, 'bild', 'Ein Bild, das dir gefällt?'), (77.0, 'zieh', 'Zieh es einfach hinein.'),
    (84.4, 'laube', 'Bau eine Laube, eine Sauna, ein Gewächshaus.'), (87.15, 'sauna', None), (88.65, 'glas', None), (91.75, 'regen', 'Mit Wasser aus dem Regen und Strom von der Sonne.'), (93.95, 'sonne', None), (96.4, 'wachsen', 'Und dann sieh ihm beim Wachsen zu.'), (100.55, 'schnee', 'Im Schnee.'), (102.85, 'fruehling', 'Im Frühling.'), (106.1, 'zehn', 'In zehn Jahren.'),
    (108.3, 'erntest', 'Du siehst, was du erntest und was es kostet.'), (110.35, 'kostet', None), (112.05, 'plan', 'Und druckst deinen Plan.'), (114.9, 'dunkel', 'Wenn es dunkel wird, machst du Licht.'), (116.1, 'licht', None), (121.6, 'dein', 'Dein Garten.'), (123.2, 'graebst', 'Bevor du gräbst.')]
MUSIK = [(0, 0, 36, 3.0, 0, 0.2), (36, 114, 138, -2.0, 0.03, 0.25), (60, 60, 84, -0.5, 0.03, 0.25), (84, 138, 162, -3.2, 0.03, 0.12), (108, 174, 201.5, -2.6, 0.03, 0.1)]
KURVE = [(0, 0), (12, 0), (12.01, -2), (36, -0.5), (84, 0), (120, 0.5), (126, 2), (132, 1.5), (133.6, -14)]
bett = lambda t, bis, name, d, **o: (t, 'datei', d, dict(f=name, s=bis - t, bett=1, ein=o.pop('ein', 0.6), aus=o.pop('aus', 0.8), **o)); laut = lambda t, name, d, **o: (t, 'datei', d, dict(f=f(name) if '/' not in name else name, **o))
TOENE = [bett(0, 10.6, f('amb_birds_day'), -11, ein=0.3, aus=2.2), laut(2.1, 'bird_blackbird_01', -17, p=0.5), laut(6.3, 'bird_robin_02', -18, p=-0.5), (1.0, 'biene', -25, dict(s=4.5, n=3, ein=0.8, aus=1.0)), bett(9.5, 12.2, f('amb_wind'), -17), (8.95, 'wusch', -21, dict(s=2.7, a=1500, b=260, spitze=0.45))]
TOENE += [(12 + t, 'taste', -22, dict(p=-0.25)) for t in TA] + [(15.3, 'klick', -13, dict(p=0.1)), (15.95, 'wusch', -18, dict(s=3.6, a=140, b=1500, spitze=0.72)), (18.9, 'wusch', -24, dict(s=2.6, a=300, b=2600, spitze=0.5)), (21.7, 'wusch', -24, dict(s=1.5, a=500, b=4200)), (23.19, 'glocke', -20, dict(n=[80]))]
TOENE += [(23.99 + 0.12 * i, 'glocke', -22, dict(n=[n])) for i, n in enumerate((85, 87, 89, 92, 94, 97, 99))]
TOENE += [(28.2, 'schwung', -12, dict(s=1.6)), (29.2, 'wusch', -15, dict(s=2.4, a=160, b=3000, spitze=0.4)), (29.25, 'glocke', -17, dict(n=[73, 80, 85, 89], d=0.07)), (31.3, 'plumps', -17), bett(31.5, 42.4, f('amb_birds_day'), -15, ein=2.5), laut(34.2, 'bird_chaffinch_01', -20, p=0.4)]
TOENE += [(36.15, 'wusch', -27, dict(s=0.6, a=400, b=2500)), (37.42, 'klick', -12, dict(p=-0.7)), (37.6, 'wusch', -15, dict(s=2.4, a=220, b=3600, spitze=0.45)), (37.65, 'glocke', -17, dict(n=[73, 77, 80, 85, 89, 92], d=0.1)), (39.75, 'wusch', -28, dict(s=0.6, a=2500, b=400))] + [(37.9 + 0.17 * i + 0.05 * (i % 3), 'plopp', -27, dict(p=((i * 37) % 11 - 5) / 7)) for i in range(11)]
for t, n in ((42, (73, 77, 80, 87)), (45, (78, 82, 85, 89)), (48, (75, 80, 84, 87)), (51, (73, 80, 85, 92))): TOENE += [(t - 0.1, 'wusch', -17, dict(s=1.5, a=260, b=3800, spitze=0.4)), (t, 'glocke', -18, dict(n=list(n), d=0.07)), (t + 1.46, 'wusch', -27, dict(s=0.5, a=300, b=1800))]
TOENE += [bett(43.4, 45.1, f('amb_birds_day'), -12), (43.5, 'biene', -24, dict(s=1.6, n=3, ein=0.2, aus=0.3)), bett(46.5, 48.1, f('nacht/grillen'), -15, ein=0.2, aus=0.3, g=1.5), bett(49.4, 51.1, f('amb_birds_day'), -13), bett(52.4, 54.4, Q + '/bach.wav', -10, ein=0.2, aus=0.5)]
TOENE += [bett(54, 66.3, f('amb_birds_day'), -11), bett(54, 60.2, f('amb_wind'), -20)] + [laut(54.1 + (j + 0.5) / 1.75, f'step_{BODEN}_{(j * 3) % 6 + 1:02d}', -15, p=0.25 if j % 2 else -0.25) for BODEN in ('gravel',) for j in range(10)]
TOENE += [(59.8, 'biene', -13.5, dict(s=3.4, n=6, ein=0.35, aus=0.5)), laut(62.6, 'bird_greattit_02', -14, p=0.3), laut(63.9, 'bird_robin_03', -15, p=-0.4), laut(65.0, 'bird_greattit_01', -16, p=0.5)]
TOENE += [bett(66, 72.2, f('amb_birds_day'), -14), (66.15, 'klick', -18), (66.3, 'wusch', -18, dict(s=2.0, a=900, b=5200, spitze=0.4)), (68.45, 'plumps', -12)] + [(69.45 + 0.085 * i, 'papier', -26 + 4 * np.sin(i / 23 * np.pi), dict(s=0.16, p=0)) for i in range(23)] + [laut(69.5 + 0.27 * i, f'step_gravel_{i % 8 + 1:02d}', -21, p=-0.3 + 0.08 * i) for i in range(8)]
TOENE += [(72.02, 'streichholz', -13), bett(72.3, 75.3, Q + '/feuer.wav', -8, ein=0.3, aus=0.5), bett(72, 75.3, f('nacht/grillen'), -19, ein=0.2, aus=0.4)]
TOENE += [(75.05, 'plopp', -17), (76.0, 'wusch', -28, dict(s=0.6)), (76.55, 'klick', -17), (76.6, 'wusch', -21, dict(s=1.5, a=300, b=2400)), (77.95, 'plopp', -14, dict(p=0.4))] + [(78.4 + 0.1 * i, 'glocke', -21, dict(n=[n])) for i, n in enumerate((80, 85, 89))] + [(80.05, 'klick', -13, dict(p=0.5)), (80.95, 'glocke', -17, dict(n=[73, 80, 85, 89], d=0.08)), (80.9, 'wusch', -19, dict(s=1.2, a=260, b=3000, spitze=0.4)), bett(81, 84.2, f('amb_birds_day'), -11), laut(82.4, 'bird_blackbird_02', -18, p=-0.4)]
TOENE += [laut(83.95, 'saw_cut_01', -19, s=1.1, ein=0.05, aus=0.2, p=-0.3)] + [(84.35 + 0.19 * i + 0.03 * (i % 2), 'hammer', -17) for i in range(12)] + [(t, 'plumps', d) for t, d in ((86.7, -14), (87.0, -13), (88.5, -14), (90.0, -13))] + [(t, 'glocke', -20, dict(n=list(n), d=0.05)) for t, n in ((87.0, (73, 80)), (88.5, (85, 92)), (90.0, (77, 85)))] + [bett(84, 91.7, f('amb_birds_day'), -16)]
TOENE += [bett(91.4, 94.0, Q + '/regen.wav', -7, ein=0.15, aus=0.4), (91.6, 'plopp', -20, dict(p=0.2)), (92.4, 'plopp', -21, dict(p=-0.3)), (93.1, 'plopp', -20, dict(p=0.4)), (93.72, 'glocke', -17, dict(n=[73, 80, 85, 90, 92], d=0.06)), (93.7, 'schwung', -16, dict(s=1.6)), bett(93.8, 98.4, f('amb_birds_day'), -15)]
TOENE += [bett(98.0, 101.8, f('amb_wind'), -9, ein=0.8, aus=0.9), (98.3, 'wusch', -21, dict(s=1.6, a=400, b=1800)), (99.85, 'wusch', -21, dict(s=1.8, a=300, b=1200)), (100.2, 'glocke', -23, dict(n=[97, 101, 104], d=0.23)), (101.9, 'wusch', -18, dict(s=1.6, a=300, b=3400)), bett(102, 108.3, f('amb_birds_day'), -11), laut(102.3, 'bird_blackbird_03', -15, p=0.3)] + [(96 + t, 'glocke', -20, dict(n=[n])) for t, n in ((7.5, 73), (7.95, 75), (8.4, 77), (8.8, 80), (9.15, 82), (9.45, 85), (9.7, 87), (9.95, 92))]
TOENE += [(108.05, 'papier', -21, dict(s=0.35)), (108.9, 'papier', -23, dict(s=0.3)), laut(109.5, 'bird_chaffinch_02', -21, p=0.4)] + [(110.3 + 0.05 * i, 'taste', -30) for i in range(12)] + [(110.25, 'wusch', -25, dict(s=0.6, a=400, b=2500)), (110.95, 'glocke', -20, dict(n=[80, 85]))] + [(111.75 + 0.13 * i, 'papier', -14, dict(s=0.45)) for i in range(4)]
TOENE += [bett(114, 117, f('amb_dusk'), -14, ein=0.5, aus=1.5), bett(115.2, 133.6, f('nacht/grillen'), -13, ein=2.5, aus=2.2), (116.55, 'klick', -18)] + [(116.6 + 0.16 * i, 'glocke', -21, dict(n=[n])) for i, n in enumerate((73, 77, 80, 85, 89, 92))] + [bett(119.5, 131, Q + '/feuer.wav', -19, ein=1.5, aus=3), laut(125.0, 'owl_01', -24, p=-0.6), (127.0, 'glocke', -17, dict(n=[73, 80, 85, 89], d=0.12))]
PLAN = dict(stimme=[(t, w) for t, w, _ in STIMME], musik=MUSIK, kurve=KURVE, toene=TOENE)


# the same in English, sentence by sentence (untertitel.en.vtt)
ENGLISCH = """Imagine walking through your garden.
Before the first spade goes in.
Just type in your address.
The planner finds your plot:
its boundary, the house, the trees.
And seconds later, it all stands before you.
In 3D.
One click, and a whole garden is laid out.
Full of roses.
Like the Mediterranean.
For children.
By the water.
Walk through it as if you were already there.
And hear who lives here.
Move the tree.
Draw a path.
Light a fire.
A picture you like?
Just drag it in.
Build a summer house, a sauna, a greenhouse.
With water from the rain and power from the sun.
And then watch it grow.
In the snow.
In spring.
In ten years.
You see what you will harvest and what it costs.
And you print your plan.
When it gets dark, you turn on the lights.
Your garden.
Before you dig.""".split('\n')


def texte():
    """what is said, for eyes: every sentence as long as it is heard, and a little longer"""
    L = []
    for i, (t, w, s) in enumerate(STIMME):
        a, b = ton.SAGT[w]; e = t + b - a
        if s: L.append([t, e, s])
        else: L[-1][1] = e
    for i, q in enumerate(L): q[1] = min(q[1] + 0.5, (L[i + 1][0] - 0.05) if i + 1 < len(L) else D); q[1] = max(q[1], min(q[0] + 1.2, (L[i + 1][0] - 0.04) if i + 1 < len(L) else D))
    z = lambda t, k: f'{int(t // 3600):02d}:{int(t // 60) % 60:02d}:{int(t % 60):02d}{k}{int(round(t * 1000)) % 1000:03d}'
    open(Z + '/untertitel.srt', 'w', encoding='utf-8').write('\n'.join(f'{i + 1}\n{z(a, ",")} --> {z(b, ",")}\n{s}\n' for i, (a, b, s) in enumerate(L))); assert len(ENGLISCH) == len(L), (len(ENGLISCH), len(L))
    for datei, saetze in (('untertitel.vtt', [q[2] for q in L]), ('untertitel.en.vtt', ENGLISCH)): open(f'{Z}/{datei}', 'w', encoding='utf-8').write('WEBVTT\n\n' + '\n'.join(f'{z(a, ".")} --> {z(b, ".")}\n{s}\n' for (a, b, _), s in zip(L, saetze)))
    return L


if __name__ == '__main__':
    ton.mische(PLAN, D, Z + '/ton.wav', spuren=Z + '/spur'); print(len(texte()), 'sentences')
