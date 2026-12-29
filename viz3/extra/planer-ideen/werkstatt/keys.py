import numpy as np, sys
for f in sys.argv[1:]:
    z = np.load(f, allow_pickle=False)
    ks = sorted(z.files)
    print('==', f, len(ks))
    for k in ks:
        a = z[k]
        if 'encoderblock_' in k and not ('encoderblock_0/' in k): continue
        print('  ', k, a.shape, a.dtype)
