"""tonplan.py: what one hears in the product film, second by second. python3 tonplan.py <work folder> <film folder>   → <film folder>/ton.wav, untertitel.srt, untertitel.vtt, untertitel.en.vtt"""
import json, os, sys
import numpy as np
W, Z = sys.argv[1], sys.argv[2]; os.environ['FILMWERK'] = W
import ton
from schnitt import AB as A, D
Q = ton.Q; SND = ton.SND; f = lambda n: SND + '/' + n + '.mp3'; TA = json.load(open(W + '/szenen/tasten.json'))

# what is said (second cut, the recording stimme2_roh.mp3): second of the film, the part of the recording, the sentence
STIMME = [(0.45, 'normal', 'Ein ganz normaler Garten.'), (2.3, 'haus', 'Ein Haus, viel Rasen, ein paar Bäume.'), (4.75, 'sommer', 'Und so könnte er nächsten Sommer aussehen.'), (7.95, 'gegraben', 'Gegraben hat dafür noch niemand.'), (10.6, 'das', 'Das ist Plotanica, ein Planer für deinen eigenen Garten.'),
    (14.7, 'adresse', 'Du gibst deine Adresse ein.'), (18.15, 'sucht', 'Der Planer sucht dein Grundstück,'), (21.95, 'grenze', 'zeichnet die Grenze ein'), (23.4, 'baeume', 'und schaut auf dem Luftbild nach, wo deine Bäume stehen.'), (30.0, 'davor', 'Kurz darauf stehst du davor.'),
    (32.45, 'faellt', 'Fällt dir noch nichts ein, probierst du fertige Gärten durch.'), (37.1, 'rosen', 'Mit Rosen.'), (39.25, 'sueden', 'Mit Kräutern wie im Süden.'), (41.55, 'kinder', 'Mit Platz für die Kinder.'), (43.9, 'teich', 'Oder mit Teich.'), (46.25, 'schreber', 'Das geht auch im Schrebergarten.'),
    (49.0, 'lauf', 'Lauf einmal durch, dann merkst du schnell, was noch fehlt.'), (54.1, 'baum', 'Der Baum steht im Weg?'), (55.4, 'schieb', 'Schieb ihn rüber.'), (57.25, 'weg', 'Hier gehört ein Weg hin.'), (59.5, 'feuer', 'Und dort hinten eine Feuerstelle.'),
    (61.6, 'matte', 'Du hast irgendwo eine schöne Hängematte gesehen?'), (64.0, 'zieh', 'Zieh das Bild hinein,'), (66.85, 'haengt', 'und sie hängt da.'), (69.95, 'laube', 'Bei der Laube und beim Gewächshaus schaust du zu, wie sie gebaut werden.'), (77.6, 'sonne', 'Du siehst, wo nachmittags noch Sonne ist.'),
    (83.0, 'winter', 'Wie es im Winter aussieht.'), (85.9, 'jahre', 'Und wie groß die Bäume in zehn Jahren sind.'), (90.82, 'kostet', 'Was das alles ungefähr kostet, steht dabei.'), (93.15, 'druckst', 'Am Ende druckst du den Plan aus'), (95.35, 'steckst', 'und steckst ihn draußen auf dem Rasen ab.'),
    (99.6, 'freunde', 'Und dann lädst du Freunde ein.'), (104.2, 'name', 'Plotanica.'), (105.9, 'probier', 'Probier es mit deinem eigenen Garten aus.')]
# (the music in whole phrases of 12 s, joined where the bass begins anew; its last 27.5 s are its own end)
MUSIK = [(0, 0, 36, 3.0, 0, 0.2), (36, 114, 138, -2.0, 0.03, 0.25), (60, 60, 84, -0.5, 0.03, 0.25), (84, 174, 201.5, -2.6, 0.03, 0.1)]
KURVE = [(0, -1), (4.6, 0), (14.2, 0), (14.3, -2), (36, -0.5), (84, 0), (99, 0.5), (104.2, 2), (109.9, 1.5), (D, -14)]
bett = lambda t, bis, name, d, **o: (t, 'datei', d, dict(f=name, s=bis - t, bett=1, ein=o.pop('ein', 0.6), aus=o.pop('aus', 0.8), **o)); laut = lambda t, name, d, **o: (t, 'datei', d, dict(f=f(name) if '/' not in name else name, **o))
T = lambda scene, u=0.0: A[scene] + u  # (a second of a scene as a second of the film)
def waechst(t, lang, n=(73, 77, 80, 85, 89, 92), d=-17, viele=11):
    """a garden runs over the lawn"""
    return [(t - 1.0, 'schwung', d + 3, dict(s=1.5)), (t - 0.05, 'wusch', d + 2, dict(s=lang, a=200, b=3400, spitze=0.42)), (t, 'glocke', d, dict(n=list(n), d=0.1))] + [(t + 0.25 + 0.17 * i + 0.05 * (i % 3), 'plopp', d - 10, dict(p=((i * 37) % 11 - 5) / 7)) for i in range(viele)]
TOENE = [bett(0, 14.6, f('amb_birds_day'), -11, ein=0.3, aus=1.6), laut(1.9, 'bird_blackbird_01', -18, p=0.5)] + waechst(4.75, 2.9) + [(7.4, 'wusch', -25, dict(s=0.9, a=300, b=1500)), (7.6, 'biene', -25, dict(s=3.0, n=3, ein=0.5, aus=0.8)), laut(9.4, 'bird_robin_02', -19, p=-0.5), (T('a1', 0.6), 'glocke', -20, dict(n=[73, 80, 85, 89], d=0.09)), bett(12.5, 15.0, f('amb_wind'), -18)]
TOENE += [(T('adresse', t), 'taste', -22, dict(p=-0.25)) for t in TA] + [(T('adresse', 3.3), 'klick', -13, dict(p=0.1)), (T('flug', -0.2), 'wusch', -18, dict(s=3.0, a=140, b=1500, spitze=0.72)), (T('flug', 1.9), 'wusch', -24, dict(s=2.0, a=300, b=2600, spitze=0.5))]
TOENE += [(T('erkannt', 0.46), 'wusch', -24, dict(s=1.5, a=500, b=4200)), (T('erkannt', 1.95), 'glocke', -20, dict(n=[80]))] + [(T('erkannt', 2.75 + 0.12 * i), 'glocke', -22, dict(n=[n])) for i, n in enumerate((85, 87, 89, 92, 94, 97, 99))]
L0 = T('verwandlung', 0.76)  # (the photograph begins to stand up)
TOENE += [(L0 - 1.04, 'schwung', -12, dict(s=1.6)), (L0 - 0.04, 'wusch', -15, dict(s=2.4, a=160, b=3000, spitze=0.4)), (L0 + 0.01, 'glocke', -17, dict(n=[73, 80, 85, 89], d=0.07)), (L0 + 2.06, 'plumps', -17), bett(L0 + 2.2, T('rosen', 0.35), f('amb_birds_day'), -15, ein=2.0), laut(T('verwandlung', 5.0), 'bird_chaffinch_01', -21, p=0.4)]
TOENE += [(T('wahl', 0.11), 'wusch', -27, dict(s=0.6, a=400, b=2500)), (T('wahl', 1.07), 'klick', -12, dict(p=-0.7)), (T('wahl', 1.2), 'wusch', -15, dict(s=2.0, a=220, b=3600, spitze=0.45)), (T('wahl', 1.24), 'glocke', -17, dict(n=[73, 77, 80, 85, 89, 92], d=0.1)), (T('wahl', 2.8), 'wusch', -28, dict(s=0.6, a=2500, b=400))] + [(T('wahl', 1.45 + 0.13 * i + 0.04 * (i % 3)), 'plopp', -27, dict(p=((i * 37) % 11 - 5) / 7)) for i in range(11)]
for n_, c in (('rosen', (73, 77, 80, 87)), ('meer', (78, 82, 85, 89)), ('kinder', (75, 80, 84, 87)), ('wasser', (73, 80, 85, 92))): TOENE += [(T(n_, -0.1), 'wusch', -17, dict(s=1.15, a=260, b=3800, spitze=0.4)), (T(n_), 'glocke', -18, dict(n=list(c), d=0.06)), (T(n_, 0.96), 'wusch', -27, dict(s=0.5, a=300, b=1800))]
TOENE += [bett(T('rosen', 0.9), T('rosen', 2.35), f('amb_birds_day'), -12, ein=0.2, aus=0.3), (T('rosen', 1.0), 'biene', -24, dict(s=1.3, n=3, ein=0.2, aus=0.3)), bett(T('meer', 0.9), T('meer', 2.35), f('nacht/grillen'), -15, ein=0.2, aus=0.3, g=1.5), bett(T('kinder', 0.9), T('kinder', 2.35), f('amb_birds_day'), -13, ein=0.2, aus=0.3), bett(T('wasser', 0.9), T('wasser', 2.5), Q + '/bach.wav', -10, ein=0.2, aus=0.5)]
TOENE += [bett(T('schreber'), T('gehen', 0.35), f('amb_birds_day'), -14, ein=0.3)] + waechst(T('schreber', 0.55), 2.0, (75, 80, 84, 87), -18, 8)
TOENE += [bett(T('gehen', -0.25), T('baum', 0.3), f('amb_birds_day'), -11), bett(T('gehen', -0.25), T('biene', 0.1), f('amb_wind'), -20)] + [laut(T('gehen', 0.1) + (j + 0.5) / 1.75, f'step_gravel_{(j * 3) % 6 + 1:02d}', -15, p=0.25 if j % 2 else -0.25) for j in range(6)]
TOENE += [(T('biene', -0.25), 'biene', -13.5, dict(s=2.0, n=6, ein=0.35, aus=0.4)), laut(T('biene', 0.7), 'bird_greattit_02', -17, p=0.3)]
TOENE += [bett(T('baum', -0.1), T('feuer', 0.15), f('amb_birds_day'), -14), (T('baum', 0.15), 'klick', -18), (T('baum', 0.3), 'wusch', -18, dict(s=2.0, a=900, b=5200, spitze=0.4)), (T('baum', 2.45), 'plumps', -12)] + [(T('weg', 0.3 + 0.064 * i), 'papier', -26 + 4 * np.sin(i / 23 * np.pi), dict(s=0.16, p=0)) for i in range(23)] + [laut(T('weg', 0.4 + 0.24 * i), f'step_gravel_{i % 8 + 1:02d}', -21, p=-0.3 + 0.08 * i) for i in range(7)]
TOENE += [(T('feuer', 0.02), 'streichholz', -13), bett(T('feuer', 0.3), T('idee', 0.2), Q + '/feuer.wav', -8, ein=0.3, aus=0.4), bett(T('feuer'), T('idee', 0.2), f('nacht/grillen'), -19, ein=0.2, aus=0.4)]
TOENE += [(T('idee', 0.04), 'plopp', -17), (T('idee', 1.68), 'wusch', -28, dict(s=0.6)), (T('idee', 2.38), 'klick', -17), (T('idee', 2.4), 'wusch', -21, dict(s=1.1, a=300, b=2400)), (T('idee', 3.5), 'plopp', -14, dict(p=0.4))] + [(T('idee', 3.75 + 0.08 * i), 'glocke', -21, dict(n=[n])) for i, n in enumerate((80, 85, 89))] + [(T('idee', 4.83), 'klick', -13, dict(p=0.5))]
TOENE += [(T('haengematte', -0.05), 'glocke', -17, dict(n=[73, 80, 85, 89], d=0.08)), (T('haengematte', -0.1), 'wusch', -19, dict(s=1.2, a=260, b=3000, spitze=0.4)), bett(T('haengematte'), T('laube', 0.25), f('amb_birds_day'), -11, ein=0.3, aus=0.4), laut(T('haengematte', 1.2), 'bird_blackbird_02', -18, p=-0.4)]
TOENE += [laut(T('laube', -0.05), 'saw_cut_01', -19, s=1.1, ein=0.05, aus=0.2, p=-0.3)] + [(T('laube', 0.35 + 0.19 * i + 0.03 * (i % 2)), 'hammer', -17) for i in range(12)] + [(T('glas', -0.3), 'plumps', -14), (T('glas', 0.0), 'plumps', -14), (T('glas'), 'glocke', -20, dict(n=[85, 92], d=0.05)), bett(69.75, 74.4, f('amb_birds_day'), -16)]
TOENE += [bett(74.15, 75.95, Q + '/regen.wav', -8, ein=0.15, aus=0.3), (74.5, 'plopp', -20, dict(p=0.2)), (75.2, 'plopp', -21, dict(p=-0.3)), (T('sonne', -0.03), 'glocke', -17, dict(n=[73, 80, 85, 90, 92], d=0.06)), (T('sonne', -0.05), 'schwung', -16, dict(s=1.6)), bett(75.8, 81.6, f('amb_birds_day'), -14)]
TOENE += [(T('tag', 0.05), 'wusch', -24, dict(s=3.6, a=240, b=1500, spitze=0.55)), laut(79.9, 'bird_blackbird_01', -18, p=0.4)] + [(T('tag', 0.3 + 0.62 * i), 'glocke', -25, dict(n=[n])) for i, n in enumerate((80, 82, 85, 87, 85, 80))]
J = lambda u: T('jahre', u - 2.0)  # (a second of the drawn scene; the film comes in at its second 2.0)
TOENE += [bett(J(2.0), J(5.8), f('amb_wind'), -9, ein=0.8, aus=0.9), (J(2.3), 'wusch', -21, dict(s=1.6, a=400, b=1800)), (J(3.85), 'wusch', -21, dict(s=1.8, a=300, b=1200)), (J(4.2), 'glocke', -23, dict(n=[97, 101, 104], d=0.23)), (J(5.9), 'wusch', -18, dict(s=1.6, a=300, b=3400)), bett(J(6.0), 91.0, f('amb_birds_day'), -11), laut(J(6.3), 'bird_blackbird_03', -15, p=0.3)]
TOENE += [(J(t), 'glocke', -20, dict(n=[n])) for t, n in ((7.5, 73), (7.95, 75), (8.4, 77), (8.8, 80), (9.15, 82), (9.45, 85), (9.7, 87), (9.95, 92))] + [laut(89.6, 'bird_chaffinch_02', -20, p=0.4), (T('ernte', 0.5), 'biene', -26, dict(s=1.0, n=2, ein=0.2, aus=0.3))]
TOENE += [(T('kosten'), 'wusch', -25, dict(s=0.6, a=400, b=2500)), (T('kosten', 0.7), 'glocke', -20, dict(n=[80, 85]))] + [(T('kosten', 0.05 + 0.05 * i), 'taste', -30) for i in range(12)] + [(T('plan', 0.13 * i), 'papier', -14, dict(s=0.45)) for i in range(4)]
TOENE += [bett(T('pflock'), 99.4, f('amb_birds_day'), -13, ein=0.3, aus=0.8)] + [(T('pflock', u), 'schlegel', -6.5, dict(n=i % 3 + 1, p=0.05)) for i, u in enumerate((0.43, 1.03))] + [q for q in waechst(T('pflock', 1.78), 1.9, (73, 80, 85, 89, 92), -18, 8) if q[1] != 'schwung']
TOENE += [bett(T('freunde'), 106.5, Q + '/feuer.wav', -11, ein=0.4, aus=2.2), bett(T('freunde'), D, f('nacht/grillen'), -14, ein=0.6, aus=2.0), (T('schluss', 0.75), 'glocke', -17, dict(n=[73, 80, 85, 89], d=0.12)), laut(108.9, 'owl_01', -25, p=-0.6)]
TOENE += [(T('freunde', 0.35 + 0.16 * i), 'glocke', -25, dict(n=[n])) for i, n in enumerate((73, 77, 80, 85))]
PLAN = dict(stimme=[(t, w) for t, w, _ in STIMME], musik=MUSIK, kurve=KURVE, toene=TOENE)


# the same in English, sentence by sentence (untertitel.en.vtt)
ENGLISCH = """A perfectly ordinary garden.
A house, a lot of lawn, a few trees.
And this is how it could look next summer.
Nobody has done any digging yet.
This is Plotanica, a planner for your own garden.
You type in your address.
The planner looks for your plot,
draws in the boundary
and checks the aerial photo to see where your trees are.
A moment later, you are standing in front of it.
If you have no ideas yet, try out ready-made gardens.
With roses.
With herbs like in the south.
With room for the children.
Or with a pond.
It works for an allotment, too.
Walk through it once, and you soon notice what is missing.
The tree is in the way?
Push it aside.
A path belongs here.
And a fire pit over there.
Have you seen a nice hammock somewhere?
Drag the picture in,
and there it hangs.
You watch the summer house and the greenhouse being built.
You can see where there is still sun in the afternoon.
What it looks like in winter.
And how big the trees will be in ten years.
It also tells you roughly what it all costs.
In the end, you print out the plan
and mark it out on the lawn.
And then you invite your friends.
Plotanica.
Try it with your own garden.""".split('\n')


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
