# a picture half way between two others, from the way everything in them has moved (12.5 pictures a second become 25)
import cv2, numpy as np
_d = None
_X = {}
def netz(h, w):
    if (h, w) not in _X: _X[(h, w)] = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    return _X[(h, w)]
def fluss(a, b):
    global _d
    if _d is None:
        _d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); _d.setFinestScale(1); _d.setPatchSize(8); _d.setPatchStride(3); _d.setVariationalRefinementIterations(5)
    return _d.calc(a, b, None)
def mitte(A, B, t=0.5):
    a, b = cv2.cvtColor(A, cv2.COLOR_BGR2GRAY), cv2.cvtColor(B, cv2.COLOR_BGR2GRAY)
    f, g = fluss(a, b), fluss(b, a); h, w = a.shape; X, Y = netz(h, w)
    # where a point of the middle picture comes from: the flow is taken where it leads to, once more from there
    def von(F, s):
        m = F * -s
        q = cv2.remap(F, X + m[..., 0], Y + m[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        return X - s * q[..., 0], Y - s * q[..., 1], q
    ax, ay, qa = von(f, t); bx, by, qb = von(g, 1 - t)
    WA = cv2.remap(A, ax, ay, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); WB = cv2.remap(B, bx, by, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    # both ways agree: mix them; they do not: take the one whose way holds there and back
    def fehler(F, G):
        r = cv2.remap(G, X + F[..., 0], Y + F[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        return np.abs(F + r).sum(2)
    ea, eb = fehler(f, g), fehler(g, f)
    ea = cv2.remap(ea, ax, ay, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); eb = cv2.remap(eb, bx, by, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    # what lies outside one of the two (a turning camera uncovers something new at the edge) comes from the other alone
    ea[(ax < 1) | (ax > w - 2) | (ay < 1) | (ay > h - 2)] = 1e5; eb[(bx < 1) | (bx > w - 2) | (by < 1) | (by > h - 2)] = 1e5
    wa, wb = (1 - t) / (0.4 + ea), t / (0.4 + eb); k = cv2.GaussianBlur(wa / (wa + wb), (0, 0), 1.2)[..., None]
    return np.clip(WA * k + WB * (1 - k), 0, 255).astype(np.uint8)
