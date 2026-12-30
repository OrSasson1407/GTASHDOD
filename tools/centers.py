"""K Towers, City Mall with the central bus station, and the Safra park quarter with its two shopping squares; drawn by centers.js.
Runs on the finished output of build.py (no download needed) and can be repeated safely.   usage: python tools/centers.py <project-folder>
Outlines: OpenStreetMap. The west podium at the Seasons square and the four square towers were placed by air views."""
import array, base64, io, json, math, sys

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
arc = lambda c, r, a, b, n: [(round(c[0] + math.cos(math.radians(a + (b - a) * i / n)) * r, 1), round(c[1] + math.sin(math.radians(a + (b - a) * i / n)) * r, 1)) for i in range(n + 1)]
SEASONS, TRIBES = (-1044.7, 1815.8), (-1278.8, 2219.3)
C = {
 'kPodium': [(-760.9, 365.8), (-815.5, 332.9), (-811.2, 325.9), (-867.6, 291.8), (-880.6, 312.2), (-871.9, 342.5), (-863.7, 343), (-854, 345.6), (-845.4, 349.6), (-839.8, 355.2), (-835.8, 362.3), (-833, 370.9), (-833.2, 387.5), (-835, 392.2), (-792.9, 416.9)],
 'k1': [(-815.6, 342.6), (-830.7, 368), (-800.7, 385.7), (-785.7, 360.2)],
 'k2': [(-857.3, 301.3), (-872.3, 326.7), (-842.4, 344.4), (-827.3, 318.9)],
 'cityMall': [(-920.2, 843.6), (-920.3, 831.8), (-894.1, 846.3), (-900.2, 828.3), (-919.5, 751.7), (-920, 707.4), (-914, 698), (-943.2, 685), (-943.7, 695), (-955.2, 688.3), (-955.5, 718.6), (-961.6, 736.1), (-972.9, 730.2), (-999.2, 778.9), (-1014, 777.9), (-1025.9, 781.1), (-1026.8, 788.3), (-928.9, 843)],
 'seasonsW': arc(SEASONS, 39.4, 130, 197, 8) + [(-1088, 1797), (-1107, 1782), (-1131, 1813), (-1095.6, 1839.3), (-1107.2, 1858.4), (-1087, 1871), (-1083.5, 1868)],
 'seasonsE': arc(SEASONS, 36, 103, 59, 5) + [(-1018, 1847.5), (-1003.1, 1861.4), (-1011.4, 1871.4), (-1037, 1879), (-1053.4, 1891.9), (-1072.5, 1880.4)],
 'tribesW': [(-1309.2, 2149), (-1285.9, 2163.3), (-1277.3, 2148.7), (-1253.4, 2162.6), (-1267.6, 2186.9), (-1275.7, 2182.1), (-1293.6, 2179.9), (-1306.4, 2186.2), (-1337.7, 2168), (-1325.4, 2147.1), (-1331.4, 2143.6), (-1315.7, 2116.8), (-1296.8, 2127.8)],
 'tribesE': [(-1251.8, 2196.3), (-1245.1, 2206.5), (-1242.6, 2214.7), (-1242.4, 2220.3), (-1244, 2231.1), (-1215.2, 2243.7), (-1211.5, 2219.5), (-1212, 2209), (-1213, 2199), (-1214.7, 2188.1), (-1237, 2173.6)],
}
TOWERS = {'seasonsW': [(-1095.6, 1839.3), (-1076.5, 1850.8), (-1088, 1869.9), (-1107.2, 1858.4)], 'seasonsE': [(-1061, 1861.3), (-1041.9, 1872.8), (-1053.4, 1891.9), (-1072.5, 1880.4)],
          'tribesW': [(-1277.3, 2148.7), (-1253.4, 2162.6), (-1267.6, 2186.9), (-1291.5, 2172.9)], 'tribesE': [(-1237, 2173.6), (-1214.7, 2188.1), (-1228.5, 2210.2), (-1250.7, 2195.7)]}
flat = lambda l: [v for p in l for v in p]
def inside(x, z, p):
    r = False
    for i in range(len(p)):
        a, c = p[i], p[i - 1]
        if (a[1] > z) != (c[1] > z) and x < a[0] + (z - a[1]) / (c[1] - a[1]) * (c[0] - a[0]): r = not r
    return r

# the generic blocks that stood here (by the middle of their outline) make way for the models
OLD = {'-3_0': [(-838, 352), (-850, 323), (-808, 364)], '-3_1': [(-960, 766)], '-3_4': [(-1041, 1865), (-1092, 1855)], '-4_5': [(-1231, 2207), (-1298, 2157)]}
for k, spots in OLD.items():
    f = f'{OUT}/tiles/t_{k}.js'; s = io.open(f, encoding='utf-8').read(); i, j = s.index('{'), s.rindex('}') + 1; d = json.loads(s[i:j]); keep = []
    for b in d['b']:
        xs, zs = b[1][::2], b[1][1::2]; mid = ((min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2)
        old = next((q for q in spots if math.dist(mid, q) < 16 and len(xs) >= 4 and (max(xs) - min(xs)) > 25), None)
        if old: print('replaced', k, [round(v) for v in mid], b[3])
        else: keep.append(b)
    if len(keep) < len(d['b']): d['b'] = keep; io.open(f, 'w', encoding='utf-8', newline='').write(s[:i] + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + s[j:])

f = OUT + '/map-data.js'; s = io.open(f, encoding='utf-8').read(); HEAD = s[:s.index('=') + 1]; M = json.loads(s[len(HEAD):].rstrip().rstrip(';')); P = M['places']
done = P.get('centers', {}).get('level', 0)
P['centers'] = {'level': 1, 'b': {k: flat(v) for k, v in C.items()}, 't': {k: flat(v) for k, v in TOWERS.items()}, 'islands': [[*SEASONS, 19.1], [*TRIBES, 18.6]]}
# level ground under the complexes, melting into the streets around them (once: the marker 'level' stays in the data)
def dist(x, z, l):
    if inside(x, z, l): return 0
    o = 1e9
    for a, c in zip(l, l[1:] + l[:1]):
        dx, dz = c[0] - a[0], c[1] - a[1]; t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz or 1))); o = min(o, math.hypot(x - a[0] - dx * t, z - a[1] - dz * t))
    return o
if not done:
    g = array.array('h'); g.frombytes(base64.b64decode(M['terrain'])); bx0, bz0, bx1, bz1 = M['bounds']; st = M['step']; nx = round((bx1 - bx0) / st) + 1; assert len(g) == nx * (round((bz1 - bz0) / st) + 1)
    for names, y in ((('seasonsW', 'seasonsE'), 326), (('tribesW', 'tribesE'), 242), (('cityMall',), 376), (('kPodium',), 390)):
        n = 0
        for j in range(len(g) // nx):
            for i in range(nx):
                d = min(dist(bx0 + i * st, bz0 + j * st, C[k]) for k in names) if abs(bx0 + i * st - C[names[0]][0][0]) < 260 and abs(bz0 + j * st - C[names[0]][0][1]) < 260 else 99
                w = max(0, min(1, (62 - d) / 40))
                if w: g[j * nx + i] = round(g[j * nx + i] * (1 - w) + y * w); n += 1
        print('levelled', names, n, 'points')
    M['terrain'] = base64.b64encode(g.tobytes()).decode()
CLEAR = [[-1141, 2040, 13], [-1100, 1964, 9], [-1186, 2071, 10], [-1074, 1868, 7], [-1066, 1853, 7], [-1246, 2168, 7]]    # plaza, playgrounds, passages: no trees
P['noTrees'] = [q for q in P['noTrees'] if q not in CLEAR] + CLEAR
own = [[*SEASONS, 24], [*TRIBES, 24]]; P['own'] = [q for q in P['own'] if q not in own] + own
for n, x, z in (('מגדלי K', -829, 343), ('כיכר העונות', -1045, 1816), ('כיכר השבטים', -1279, 2219), ("מג'יק סנטר", -1262, 2190)):
    M['pois'] = [q for q in M['pois'] if q[0] != n] + [[n, x, z]]
io.open(f, 'w', encoding='utf-8', newline='').write(HEAD + json.dumps(M, ensure_ascii=False, separators=(',', ':')) + ';')
print('centers', {k: len(v) for k, v in C.items()})
