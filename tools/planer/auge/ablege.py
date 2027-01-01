# step 6, a net of lerne.py → what the page loads: python tools/planer/auge/ablege.py netz-gross.pt gross viz3/planer/netz/auge
import sys, json, numpy as np, torch
from lerne import Netz, PLAENE
def ablege(pt, plan, ziel):
    netz = Netz(PLAENE[plan]); netz.load_state_dict(torch.load(pt)); netz.eval(); LAGEN, B = [], bytearray()
    for name, *_, von in PLAENE[plan]:
        m = getattr(netz, name); c, bn = (m, None) if name == 'z' else (m[0], m[1]); g, b = c.weight, c.bias
        if bn: f = bn.weight / torch.sqrt(bn.running_var + bn.eps); g, b = g * f[:, None, None, None], bn.bias - bn.running_mean * f
        g, b = g.detach().numpy(), b.detach().numpy(); s = np.abs(g).reshape(len(g), -1).max(1) / 127 + 1e-9; an = len(B); B.extend(np.round(g / s[:, None, None, None]).astype(np.int8).tobytes()); B.extend(b'\0' * (-len(B) % 4))
        LAGEN.append({'name': name, 'von': von, 'form': list(g.shape), 'an': an, 'skala': len(B), 'schritt': c.stride[0], 'weit': c.dilation[0]}); B.extend(s.astype('<f4').tobytes()); B.extend(b.astype('<f4').tobytes())
    LAGEN[-1].update(namen=['pflaster', 'dach', 'rasen', 'baum', 'erde', 'wasser'], eine=True)
    open(ziel + '.bin', 'wb').write(bytes(B)); json.dump({'v': 1, 'm': 0.25, 'lagen': LAGEN}, open(ziel + '.json', 'w')); print(ziel, len(B) // 1024, 'kB')
if __name__ == '__main__': ablege(*sys.argv[1:4])
