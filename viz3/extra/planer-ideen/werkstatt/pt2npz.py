import sys, torch, numpy as np
S = torch.load(sys.argv[1], map_location='cpu'); np.savez(sys.argv[2], **{k: v.float().numpy() for k, v in S.items()}); print(len(S), list(S)[:5], list(S)[-3:])
