# a colony of allotments that nobody has, painted into the aerial photo of the made-up map (planer_karte_muster.py): for planer_schreber.py and planer_schreber_laube.py
#   GAERTEN[column, row] → its corners, LAUBEN[column, row] → those of its hut, in metres round the colony’s middle (x east, y north); ort(x, y) → lon, lat; SCHRAEG: the garden a way cuts a corner off
#   GIEBEL: the huts whose roof has two sides, the eastern one in the sun. The others are flat
import math
import planer_karte_muster as M
LON, LAT = M.KOLONIE; K = math.cos(math.radians(LAT))
# ---- the colony: gardens of 13 × 23 m on both sides of paths, 14 degrees off north, each with hedge, hut, shadow, beds and a tree ----
BR, TI, WEG, DREH = 13.0, 23.0, 2.6, math.radians(14)
dreh = lambda x, y: (math.cos(DREH) * x - math.sin(DREH) * y, math.sin(DREH) * x + math.cos(DREH) * y)
GAERTEN, LAUBEN, FARBEN, GIEBEL = {}, {}, [], set(); SCHRAEG = (3, 0)
def kasten(x, y, b, h, farbe): FARBEN.append(([dreh(x, y), dreh(x + b, y), dreh(x + b, y + h), dreh(x, y + h)], farbe))
kasten(-128, -128, 256, 256, (178, 170, 152))
for r in range(-5, 5):
    y0 = r * TI + (r // 2) * WEG
    for i in range(-9, 9):
        x0 = i * BR; z = lambda k: ((i * 7919 + r * 104729 + k * 31337) % 1009) / 1009
        g = z(1) * 26 - 13; GAERTEN[i, r] = [dreh(x0, y0), dreh(x0 + BR, y0), dreh(x0 + BR, y0 + TI), dreh(x0, y0 + TI)]
        kasten(x0, y0, BR, TI, (52 + int(8 * z(2)), 76 + int(8 * z(3)), 42)); h = .5                                          # the hedge round it
        kasten(x0 + h, y0 + h, BR - 2 * h, TI - 2 * h, (int(104 + g), int(132 + g * .8), int(78 + g * .5)))                   # lawn
        o = 3 if r % 2 else TI - 8; hx = x0 + 1.4 + z(4) * 5
        kasten(hx + .8, y0 + o - .9, 4.6, 5.2, (44, 56, 40)); kasten(hx, y0 + o, 4.4, 5, [(154, 84, 62), (132, 132, 130), (96, 82, 74)][int(z(5) * 3)]); LAUBEN[i, r], dach = FARBEN[-1]
        if z(8) < .5: GIEBEL.add((i, r)); [kasten(hx + s * 2.2, y0 + o, 2.2, 5, tuple(int(c * (.78, 1.28)[s]) for c in dach)) for s in (0, 1)]
        # beds: dark soil, a tenth or more darker than the lawn, as on real photos, and with lawn between them (three flat brown stripes side by side look like a roof to the net, hedged by no plant as they are here)
        for b in range(2 + int(z(6) * 3)): kasten(x0 + 1.5 + b * 2.8, y0 + (12 if r % 2 else 4), 1.2, 5.5, (104, 86, 66))
        tx, ty = x0 + 3 + z(7) * 7, y0 + (18.5 if r % 2 else 12.5); FARBEN.append(([dreh(tx + 1.9 * math.cos(a), ty + 1.9 * math.sin(a)) for a in [k * math.pi / 5 for k in range(10)]], (70, 98, 52)))
# … and one garden with five corners: a way cuts one off, a hedge runs along it
x0, y0 = SCHRAEG[0] * BR, SCHRAEG[1] * TI; A, B = (x0 + 5.5, y0), (x0 + BR, y0 + 8); GAERTEN[SCHRAEG] = [dreh(*p) for p in ((x0, y0), A, B, (x0 + BR, y0 + TI), (x0, y0 + TI))]
FARBEN += [([dreh(*p) for p in (A, (x0 + BR, y0), B)], (178, 170, 152)), ([dreh(*p) for p in (A, B, (B[0], B[1] + .75), (A[0] - .7, A[1]))], (54, 78, 42))]
ort = lambda x, y: (LON + x / (M.R * K) * 180 / math.pi, LAT + y / M.R * 180 / math.pi)
