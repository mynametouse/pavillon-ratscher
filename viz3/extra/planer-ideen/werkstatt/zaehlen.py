import sys, csv, collections, pickle
sys.path.insert(0, '/home/user/ml/arbeit'); import klassen as K
N = {r[1]: r[0] for r in csv.reader(open('/home/user/ml/oi/klassen.csv', encoding='utf8'))}
alle = [K.name(x) for x in K.SZENE + K.PFLANZE + K.ANDERES]
fehlt = [a for a in alle if a not in N]; print('fehlt:', fehlt)
M = {N[a]: a for a in alle if a in N}; B = {k.encode() for k in M}
out = {}
for teil in ('val', 'test', 'train'):
    D = collections.defaultdict(lambda: [set(), set()]); n = 0
    with open(f'/home/user/ml/oi/{teil}_labels.csv', 'rb') as f:
        f.readline()
        for z in f:
            # ImageID,Source,LabelName,Confidence
            a, _, m, c = z.rstrip(b'\r\n').split(b',')
            if m in B: D[a.decode()][0 if c[:1] == b'1' else 1].add(M[m.decode()]); n += 1
    out[teil] = {k: (sorted(v[0]), sorted(v[1])) for k, v in D.items()}
    C = collections.Counter(x for v in out[teil].values() for x in v[0])
    print(teil, n, len(D), sorted(C.items(), key=lambda q: -q[1])[:400] if teil != 'val' else '')
pickle.dump(out, open('/home/user/ml/arbeit/labels.pkl', 'wb'))
