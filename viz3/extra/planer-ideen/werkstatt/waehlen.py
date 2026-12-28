import pickle, random, sys, collections, json
sys.path.insert(0, '/home/user/ml/arbeit'); import klassen as K
L = pickle.load(open('/home/user/ml/arbeit/labels.pkl', 'rb')); R = random.Random(7)
S, P, A = ([K.name(x) for x in q] for q in (K.SZENE, K.PFLANZE, K.ANDERES)); SP = set(S) | set(P)
def wahl(teil, ns, np_, na, gesamt=None):
    D = L[teil]; by = collections.defaultdict(list)
    for i, (p, n) in D.items():
        for x in p: by[x].append(i)
    # photos with several garden words first: whole scenes
    w = {i: len(SP & set(p)) for i, (p, n) in D.items()}
    out = set()
    KERN = set('Garden,Backyard,Patio,Yard,Landscaping,Courtyard,Terrace,Pergola,Gazebo,Porch,Deck (Building),Botanical garden,Garden buildings,Outdoor furniture,Fish pond,Water feature'.split(','))
    for L0, m in ((S, ns), (P, np_), (A, na)):
        for x in L0:
            q = by.get(x, [])[:]; R.shuffle(q); q.sort(key=lambda i: -min(3, w[i]) if L0 is not A else (w[i] > 0))
            out |= set(q[:m * (2 if x in KERN else 1)])
    return sorted(out)
W = {'train': wahl('train', 170, 95, 45), 'val': wahl('val', 40, 25, 12), 'test': wahl('test', 60, 40, 15)}
print({k: len(v) for k, v in W.items()})
json.dump(W, open('/home/user/ml/arbeit/wahl.json', 'w'))
