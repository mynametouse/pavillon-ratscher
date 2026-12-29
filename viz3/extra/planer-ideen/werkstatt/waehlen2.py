# train only from the photos the bucket really holds
import json, pickle, sys; sys.argv = ['x']
sys.path.insert(0, '/home/user/ml/arbeit')
da = set()
with open('/home/user/ml/oi/train_da.csv', 'rb') as f:
    f.readline()
    for z in f: da.add(z[:16].decode())
L = pickle.load(open('/home/user/ml/arbeit/labels.pkl', 'rb')); L['train'] = {k: v for k, v in L['train'].items() if k in da}; print('mit Labels und vorhanden', len(L['train']))
import collections, random, klassen as K
src = open('/home/user/ml/arbeit/waehlen.py').read().split("def wahl")[1].split("W = {")[0]
R = random.Random(7); S, P, A = ([K.name(x) for x in q] for q in (K.SZENE, K.PFLANZE, K.ANDERES)); SP = set(S) | set(P)
exec("def wahl" + src)
W = json.load(open('/home/user/ml/arbeit/wahl.json')); W['train'] = wahl('train', 260, 150, 60); print(len(W['train'])); json.dump(W, open('/home/user/ml/arbeit/wahl.json', 'w'))
C = collections.Counter(x for i in W['train'] for x in L['train'][i][0]); print([(k, C[k]) for k in 'Garden,Backyard,Patio,Pergola,Gazebo,Hammock,Lavender (Plant),Fish pond,Terrace,Deck (Building),Greenhouse,Campfire,Outdoor furniture,Hydrangea,Landscaping'.split(',')])
