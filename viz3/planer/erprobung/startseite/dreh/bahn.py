"""bahn.py: the camera's way through the minute, in metres of the garden (x east, y north, z up) and seconds of the film"""
import math
cl = lambda v, a=0., b=1.: max(a, min(b, v))
sm = lambda t: t * t * t * (t * (6 * t - 15) + 10)  # soft at both ends
so = lambda t: t * t * (3 - 2 * t)
mix = lambda a, b, f: a + (b - a) * f
SX = 0.14  # the middle of the picture sits this far to the right (part of its width): on the left the page has its words, and a phone cuts there
# ---- from above: straight down over the plot as in the photo (from R0 up 90 m fill the picture's height), then into the bird's view, then a slow drift
R0 = 45 / math.tan(math.radians(22.5))
UM = [(10.0, 180, 89.95, R0, 0, 0, 0), (17.6, 86, 35, 43, 6.0, 0.4, -1.4), (35.0, 64, 31, 38, 7.0, 0.6, -1.4)]  # second, where it stands (azimuth, height angle, distance), what it looks at


def oben(t):
    """→ place, target, angle of view, which way is up in the picture"""
    a, b, c = UM
    if t <= b[0]:
        f = cl((t - 10.7) / (b[0] - 10.7)); g = sm(f); az = mix(a[1], b[1], sm(cl(f * 1.02))); el = mix(a[2], b[2], g)
        r = math.exp(mix(math.log(a[3]), math.log(b[3]), g)); q = [mix(a[i], b[i], g) for i in (4, 5, 6)]
    else:
        f = cl((t - b[0]) / (c[0] - b[0])); g = f * f * (3 - 2 * f) * .35 + f * .65
        az, el, r = (mix(b[i], c[i], g) for i in (1, 2, 3)); q = [mix(b[i], c[i], g) for i in (4, 5, 6)]
    A, E = math.radians(az), math.radians(el)
    p = [q[0] + math.sin(A) * math.cos(E) * r, q[1] + math.cos(A) * math.cos(E) * r, q[2] + math.sin(E) * r]
    return p, q, 45., [-math.sin(A), -math.cos(A)] if el > 80 else None


def kurve(P, t):
    """through the points P = [(second, [numbers])]: with the slopes of the neighbours, at rest at both ends, and it never swings over"""
    if t <= P[0][0]: return list(P[0][1])
    if t >= P[-1][0]: return list(P[-1][1])
    i = max(k for k in range(len(P) - 1) if P[k][0] <= t); (t0, a), (t1, b) = P[i], P[i + 1]; h = t1 - t0; s = (t - t0) / h

    def m(k, j):
        if k in (0, len(P) - 1): return 0.
        (u, x), (v, y), (w, z) = P[k - 1], P[k], P[k + 1]; d0, d1 = (y[j] - x[j]) / (v - u), (z[j] - y[j]) / (w - v)
        return 0. if d0 * d1 <= 0 else 2 * d0 * d1 / (d0 + d1)
    return [(2 * s**3 - 3 * s**2 + 1) * a[j] + (s**3 - 2 * s**2 + s) * h * m(i, j) + (-2 * s**3 + 3 * s**2) * b[j] + (s**3 - s**2) * h * m(i + 1, j) for j in range(len(a))]


def zu_fuss(boden):
    """down from the bird's view and up the stone steps to the terrace; boden(x, y): the ground's height"""
    e = lambda x, y, h=1.62: [x, y, boden(x, y) + h]; p, q, f, _ = oben(34.0)
    return [(34.0, p + q + [f]), (37.2, e(27.5, .5, 6.4) + e(8, -4.2, .6) + [50.]), (39.4, e(19.6, -2.9, 1.95) + e(6, -5.2, 1.0) + [56.]), (41.6, e(16., -4.45) + e(5, -5.2, 1.1) + [58.]),
            (44.0, e(13., -5.) + e(3.4, -5.4, 1.15) + [58.]), (47.4, e(12.3, -4.95) + e(2.8, -5.5, 1.2) + [57.]), (50.4, e(12., -4.9) + e(2.6, -5.5, 1.2) + [57.])]


# over the table with the sheets: second, camera (along the table, across it, height over it), what it looks at (along, across), angle of view
TISCHWEG = [(49.8, [.02, -.98, 1.30, .02, .03, 44.]), (52.6, [-.24, -.50, .60, -.21, .035, 44.]), (54.2, [-.13, -.47, .55, -.11, .03, 44.]), (56.6, [.21, -.47, .56, .22, .03, 44.]), (59.4, [.03, -.80, 1.02, .02, .02, 44.])]
