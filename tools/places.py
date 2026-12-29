# Named places of Ashdod that are drawn individually (positions from OpenStreetMap). Executed by build.py.
import random
rnd = random.Random(7)
def ll(lat, lon): return P({'lat': lat, 'lon': lon})
ALL = E + EXTRA
def way(i): return next((e for e in ALL if e['type'] == 'way' and e.get('id') == i), None)
waters = [a[1] for a in areas if a[0] == 'water']
def wet(x, z): return inside(x, z, sea) or any(inside(x, z, p) for p in waters)
def near_line(x, z, pts, d):
    for a, c in zip(pts, pts[1:]):
        if (a[0] - x > d and c[0] - x > d) or (x - a[0] > d and x - c[0] > d) or (a[1] - z > d and c[1] - z > d) or (z - a[1] > d and z - c[1] > d): continue   # cannot be close
        dx, dz = c[0] - a[0], c[1] - a[1]
        t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz or 1)))
        if math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < d: return True
    return False
# both lookups use a 40 m grid, so a check only visits what is nearby
RG, BG = {}, {}
def fill(grid, a, c, item):
    for i in range(int(min(a[0], c[0]) // 40), int(max(a[0], c[0]) // 40) + 1):
        for j in range(int(min(a[1], c[1]) // 40), int(max(a[1], c[1]) // 40) + 1): grid.setdefault((i, j), []).append(item)
def close_by(grid, x, z, m):
    return (it for i in range(int((x - m) // 40), int((x + m) // 40) + 1) for j in range(int((z - m) // 40), int((z + m) // 40) + 1) for it in grid.get((i, j), ()))
def on_road(x, z, m=1):
    if not RG:
        for r in roads:
            for a, c in zip(r[3], r[3][1:]): fill(RG, a, c, (r, (a, c)))
    return any(near_line(x, z, s, r[0] / 2 + m) for r, s in close_by(RG, x, z, 8 + m))
def built(x, z, m=3):
    if not BG:
        for b in blds:
            xs, zs = [q[0] for q in b['p']], [q[1] for q in b['p']]
            fill(BG, (min(xs), min(zs)), (max(xs), max(zs)), b)
    return any(inside(x, z, b['p']) or near_line(x, z, b['p'] + b['p'][:1], m) for b in close_by(BG, x, z, m))
def free(x, z, m=3): return not wet(x, z) and not on_road(x, z) and not built(x, z, m)
def r1(v): return round(v, 1)
def scatter(centre_, radius, count, gap, ok):
    got, tries = [], 0
    while len(got) < count and tries < count * 60:
        tries += 1
        x, z = centre_[0] + rnd.uniform(-radius, radius), centre_[1] + rnd.uniform(-radius, radius)
        if all(math.dist((x, z), q) > gap for q in got) and ok(x, z): got.append((x, z))
    return got
def flatp(l): return [r1(v) for q in l for v in q]
places = {}

# the theatre and the city hall keep their real outlines but get their own architecture
for name, wid in (('theatre', 98483037), ('hall', 348041566)):
    b = next((b for b in blds if b['id'] == wid), None)
    if b: blds.remove(b); places[name] = flatp(b['p'])
# Assuta Ashdod hospital: the main building is modelled from photos, the other campus buildings share its stone
campus = way(345700053)
if campus:
    ground_ = [P(g) for g in campus['geometry']]
    main_ = next((b for b in blds if b['id'] == 532920578), None)
    for b in blds:
        if b is not main_ and inside(b['c'][0], b['c'][1], ground_): b['cat'], b['h'] = 10, max(b['h'], 21.0)
    if main_:
        blds.remove(main_); places['hospital'] = flatp(main_['p'])
        lots = [centre(a[1]) for a in areas if a[0] == 'parking' and math.dist(centre(a[1]), main_['c']) < 320]
        lot = min(lots, key=lambda q: math.dist(q, main_['c'])) if lots else (main_['c'][0] - 100, main_['c'][1])
        places['hospitalFront'] = [r1(lot[0] - main_['c'][0]), r1(lot[1] - main_['c'][1])]
# Kirya arena with Makif 7 high school, Yud-Alef stadium and the new Ashdod stadium: real outlines, modelled in stadiums.js
flats = []   # (outline, margin): the ground under these is levelled
def take(i):
    b = next((b for b in blds if b['id'] == i), None)
    if not b: print('MISSING outline', i); return None
    blds.remove(b); return b
for key_, i in (('arena', 167172676), ('arenaHall', 167173066), ('makif', 167172672), ('makifSmall', 167172685),
                ('yaWest', 543577947), ('yaEast1', 543861525), ('yaEast2', 543861527), ('yaEast3', 543861526), ('yaSouth', 543861457)):
    b = take(i)
    if b: places[key_] = flatp(b['p'])
b = take(16492467 * 10)
if b: places['newStadium'], places['newStadiumHole'] = flatp(b['p']), flatp(b['holes'][0]); flats.append((b['p'], 34))
for key_, i in (('yaPitch', 100621785), ('newPitch', 1215699413)):
    p = [P(g) for g in way(i)['geometry']][:-1]
    places[key_] = flatp(p)
    c_ = centre(p)
    areas[:] = [a for a in areas if not (a[0] == 'pitch' and math.dist(centre(a[1]), c_) < 3)]   # drawn with stripes and lines instead
    if key_ == 'yaPitch': flats.append((p, 36))
yard = way(167172688)
if yard:
    places['makifYard'] = flatp([P(g) for g in yard['geometry']][:-1])
    grounds[:] = [q for q in grounds if q[2] != names_of(yard['tags'])]   # its fence is blue, see stadiums.js
exec(open(__file__.replace('build.py', 'beach.py'), encoding='utf-8').read())
exec(open(__file__.replace('build.py', 'hotels.py'), encoding='utf-8').read())
exec(open(__file__.replace('build.py', 'promenade.py'), encoding='utf-8').read())
exec(open(__file__.replace('build.py', 'public.py'), encoding='utf-8').read())
exec(open(__file__.replace('build.py', 'metzuda.py'), encoding='utf-8').read())
exec(open(__file__.replace('build.py', 'yz.py'), encoding='utf-8').read())
# paved surroundings, and the small sheds and booths inside them (they are not houses)
def grown(p, west, east, north, south):   # pitch corners NW, SW, SE, NE pushed outwards
    nw, sw, se, ne = p
    def u_(a, b): L = math.dist(a, b); return (b[0] - a[0]) / L, (b[1] - a[1]) / L
    e_, n_ = u_(sw, se), u_(sw, nw)
    m_ = lambda q, a, b: (round(q[0] + e_[0] * a + n_[0] * b, 1), round(q[1] + e_[1] * a + n_[1] * b, 1))
    return [m_(nw, -west, north), m_(sw, -west, -south), m_(se, east, -south), m_(ne, east, north)]
unflat = lambda a: list(zip(a[::2], a[1::2]))
paved = []
if yard: paved.append(unflat(places['makifYard']))
if places.get('yaPitch'): paved.append(grown(unflat(places['yaPitch']), 25, 21, 21, 18))
sheds = []
for q in paved:
    for b in [b for b in blds if b['id'] >= 9000000000 and inside(*centre(b['p']), q)]:
        blds.remove(b); sheds.append(flatp(b['p']))
places['sheds'] = sheds
print('sheds', len(sheds))
if places.get('newStadium'):
    o_ = unflat(places['newStadium']); c_ = centre(o_)
    paved.append([(round(c_[0] + (x - c_[0]) * 1.2, 1), round(c_[1] + (z - c_[1]) * 1.2, 1)) for x, z in o_])
for q in paved: areas.append(['plaza', q, []])
# City centre (Ma'ar): each building styled by what Street View shows there (looked at, nothing copied)
MAAR = {96648420: (15, 18, 'קניון סיטי'), 101976162: (16, 17, 'קניון סימול'), 189740365: (16, 11, 'גן העיר'),
        98483724: (17, 13, 'מרכז הקריה'), 189732282: (17, 13, 'מרכז קיי'), 98483628: (17, 9, 'בניין יוניטרייד'),
        98483002: (17, 19, None), 98483024: (17, 46, 'סי טאוור'), 189731596: (17, 13, None), 361968158: (17, 10, None)}
for b in blds:
    if b['id'] in MAAR:
        cat_, h_, name_ = MAAR[b['id']]
        b['cat'], b['h'] = cat_, h_
        if name_: b['t'] = dict(b['t'], name=name_)
# Shevet Naftali street: stone apartment blocks with stacked balconies, as seen on Street View (looked at, nothing copied).
# Only numbers 15 and 17 are mapped; the other odd numbers are assigned east to west, which is an estimate.
lanes = [[P(g) for g in way(i)['geometry']] for i in (121788862, 121788877) if way(i)]
home = [b for b in blds if any(near_line(b['c'][0], b['c'][1], l, 50) for l in lanes)]
def lane_d(q): return min(math.dist(q, (a[0] + (c[0] - a[0]) * i / 20, a[1] + (c[1] - a[1]) * i / 20)) for l in lanes for a, c in zip(l, l[1:]) for i in range(21))
for b in home: b['cat'], b['h'] = 18, 24.0 + rnd.choice((0, 0, 1.5, -1.5))
blank = sorted((b for b in home if not b['t'].get('addr:housenumber')), key=lambda b: lane_d(b['c']))[:7]
for n_, b in enumerate(sorted(blank, key=lambda b: -b['c'][0])): b['t'] = dict(b['t'], **{'addr:housenumber': str(2 * n_ + 1)})
walls, curbs = [], []
for l in lanes:
    for a, c in zip(l, l[1:]):
        L = math.dist(a, c)
        if L < 1: continue
        ux, uz = (c[0] - a[0]) / L, (c[1] - a[1]) / L
        ry = round(-math.atan2(uz, ux), 3)
        for sg in (1, -1):
            for off, out, step, gap in ((5.3, walls, 3, .6), (3.7, curbs, 2, .2)):
                for i in range(int(L // step)):
                    x, z = a[0] + ux * (i + .5) * step - uz * off * sg, a[1] + uz * (i + .5) * step + ux * off * sg
                    if not on_road(x, z, gap if out is walls else -.4) and not built(x, z, .3) and not (out is walls and len(out) % 9 == 8): out.append([r1(x), r1(z), ry, int(sg > 0)])
                    elif out is walls: out.append(None)
places['naftali'] = {'walls': [w for w in walls if w], 'curbs': curbs}
# Yitzhak Rabin boulevard, as seen in the Mapillary photos (Apr 2026): tall cream towers with balconies.
rabin = [[P(g) for g in e['geometry']] for e in ALL if e['type'] == 'way' and 'יצחק רבין' in e.get('tags', {}).get('name', '') and e['tags'].get('highway') and e.get('geometry')]
def rabin_d(q):
    return min((math.dist(q, (a[0] + (c[0] - a[0]) * i / 10, a[1] + (c[1] - a[1]) * i / 10)) for l in rabin for a, c in zip(l, l[1:]) for i in range(11)), default=1e9)
rabin_n = 0
for b in blds:
    if b['cat'] in (0, 1, 14) and b['h'] >= 18 and rabin_d(b['c']) < 45: b['cat'] = 14; rabin_n += 1
print('rabin towers', rabin_n, 'pieces', len(rabin))
# BIG Fashion: everything standing inside the mapped retail ground
big = way(634134015)
if big:
    poly = [P(g) for g in big['geometry']]
    for b in blds:
        if inside(b['c'][0], b['c'][1], poly): b['cat'] = 13
    c = centre(poly)
    # signs, trees and paving of BIG: see public.py
    if 0: places['bigPalms'] = flatp(scatter(c, 130, 60, 9, lambda x, z: inside(x, z, poly) and free(x, z, 2.5)))
    if 0: places['bigSails'] = flatp(scatter(c, 110, 8, 26, lambda x, z: inside(x, z, poly) and free(x, z, 9)))

# the marina clubhouse is a low pavilion
for b in blds:
    if math.dist(b['c'], ll(31.79472, 34.62806)) < 250 and wet(b['c'][0] + 0, b['c'][1] + 45): b['h'] = min(b['h'], 9.0)
# marina: boats moored on both sides of the real piers
def moor(spot, radius, step, side, clear, long_only=0):
    out = []
    lines = [r[3] for r in roads if r[2] & 16] + [a[1] + a[1][:1] for a in areas if a[0] == 'pier']
    for line in lines:
        for a, c in zip(line, line[1:]):
            L = math.dist(a, c)
            if L < max(long_only, step): continue
            tx, tz = (c[0] - a[0]) / L, (c[1] - a[1]) / L
            for i in range(int(L // step)):
                s = (i + .5) * step
                for sg in (1, -1):
                    x, z = a[0] + tx * s - tz * side * sg, a[1] + tz * s + tx * side * sg
                    if math.dist((x, z), spot) > radius or not wet(x, z) or any(near_line(x, z, q, side - 1) for q in lines): continue
                    if all(math.dist((x, z), (q[0], q[1])) > clear for q in out):
                        out.append((x, z, math.atan2(-tz * sg, tx * sg) if side < 12 else math.atan2(tz, tx)))
    return out
boats = moor(ll(31.79472, 34.62806), 330, 5.2, 8, 4.6)
places['boats'] = [r1(v) if i % 3 < 2 else round(v, 2) for q in boats for i, v in enumerate(q)]

# port: moored ships and container stacks
ships = moor(ll(31.83028, 34.64139), 1100, 120, 19, 130, 150)[:9]
places['ships'] = [round(v, 2) for q in ships for v in q]
boxes = []
terms = [[P(g) for g in e['geometry']] for e in ALL if e.get('tags', {}).get('landuse') == 'container_terminal' and e.get('geometry')]
for poly in terms:
    xs, zs = [p[0] for p in poly], [p[1] for p in poly]
    z = min(zs) + 10
    while z < max(zs):
        x = min(xs) + 10
        while x < max(xs):
            if rnd.random() < .6 and inside(x, z, poly) and free(x, z, 5) and free(x + 6, z, 3) and free(x - 6, z, 3):
                boxes.append((x, z, rnd.randint(1, 4)))
            x += 15
        z += 9
rnd.shuffle(boxes)
places['containers'] = [v for q in boxes[:650] for v in (r1(q[0]), r1(q[1]), q[2])]

# Ashdod Yam park: shelters and lifeguard towers on the beach, shade sails and pergolas in the park
yam = ll(31.7925, 34.63417)
def beach_spots(spot, span, step, inland):
    out, last = [], None
    for a, c in zip(main, main[1:]):
        L = math.dist(a, c)
        for i in range(int(L // 4) + 1):
            x, z = a[0] + (c[0] - a[0]) * i * 4 / max(L, 4), a[1] + (c[1] - a[1]) * i * 4 / max(L, 4)
            q = (x + inland, z)
            if math.dist(q, spot) < span and (not last or math.dist(q, last) > step) and free(*q): out.append(q); last = q
    return out
# shelters and lifeguard stations now stand at their real places, see beach.py
parks = [a[1] for a in areas if a[0] == 'park']
grass = lambda x, z: any(inside(x, z, p) for p in parks) and free(x, z, 6)
shade = scatter(yam, 260, 26, 16, grass)
places['sails'] = flatp(shade[:8]); places['pergolas'] = flatp(shade[8:18])
places['yamPalms'] = flatp(scatter(yam, 300, 90, 7, lambda x, z: free(x, z, 2.5)))
_y, _sq = places['yamPalms'], [centre(list(zip(places[k_][::2], places[k_][1::2]))) for k_ in SQ]
places['yamPalms'] = [v for i in range(0, len(_y), 2) if all(math.dist(_y[i:i + 2], c_) >= 70 for c_ in _sq) for v in _y[i:i + 2]]   # none on the sculpture squares

# city hall square: flags are on the building, the fountain stands in front of it
if 'hall' in places:
    c = centre(list(zip(places['hall'][::2], places['hall'][1::2])))
    spot = next((q for d in range(38, 90, 4) for q in [(c[0] - d, c[1]), (c[0] - d, c[1] + 18), (c[0] - d, c[1] - 18), (c[0], c[1] + d), (c[0], c[1] - d)] if all(free(q[0] + i, q[1] + j, 1) for i in (-9, 0, 9) for j in (-9, 0, 9))), None)
    if spot:
        places['fountain'] = flatp([spot])
        places['hallPalms'] = flatp(scatter(spot, 45, 26, 8, lambda x, z: math.dist((x, z), spot) > 15 and free(x, z, 2.5)))

# the palm avenue along Menachem Begin boulevard in the city centre
a_, c_ = ll(31.7955, 34.6345), ll(31.7870, 34.6430)
avenue = []
for r in roads:
    if 'בגין' not in r[1]: continue
    for p, q in zip(r[3], r[3][1:]):
        L = math.dist(p, q)
        for i in range(int(L // 11)):
            for sg in (1, -1):
                off = (r[0] / 2 + 2.2) * sg
                x = p[0] + (q[0] - p[0]) * (i + .5) * 11 / L - (q[1] - p[1]) / L * off
                z = p[1] + (q[1] - p[1]) * (i + .5) * 11 / L + (q[0] - p[0]) / L * off
                if a_[0] < x < c_[0] and a_[1] < z < c_[1] and all(math.dist((x, z), k) > 7 for k in avenue) and free(x, z, 1): avenue.append((x, z))
places['maarPalms'] = flatp(avenue)

# Lachish park: reeds along both banks and a wooden footbridge
river = [[P(g) for g in e['geometry']] for e in ALL if e.get('tags', {}).get('waterway') == 'river' and e.get('geometry')]
lk = ll(31.81694, 34.64972)
reeds, best = [], None
for line in river:
    for a, c in zip(line, line[1:]):
        L = math.dist(a, c)
        if L < 1: continue
        tx, tz = (c[0] - a[0]) / L, (c[1] - a[1]) / L
        for i in range(int(L // 3) + 1):
            x, z = a[0] + tx * i * 3, a[1] + tz * i * 3
            if math.dist((x, z), lk) > 900: continue
            half = []
            for sg in (1, -1):
                d = 1
                while d < 40 and wet(x - tz * d * sg, z + tx * d * sg): d += 1
                half.append(d)
                if d < 40:
                    for _ in range(2):
                        e = d + rnd.uniform(.3, 3)
                        q = (x - tz * e * sg + rnd.uniform(-1, 1), z + tx * e * sg + rnd.uniform(-1, 1))
                        if free(*q, 1): reeds.append(q)
            w = sum(half)
            if 6 < w < 60 and not on_road(x, z, 25) and (best is None or math.dist((x, z), lk) < best[0]):
                off = (half[0] - half[1]) / 2
                best = (math.dist((x, z), lk), x - tz * off, z + tx * off, round(math.atan2(tx, -tz), 2), w + 8)
rnd.shuffle(reeds)
places['reeds'] = flatp(reeds[:700])
if best: places['footbridge'] = [r1(best[1]), r1(best[2]), best[3], r1(best[4])]
places['dunes'] = flatp([q for a in areas if a[0] == 'sand' and len(a[1]) > 3 for q in scatter(centre(a[1]), 160, 14, 6, lambda x, z: inside(x, z, a[1]) and free(x, z, 1.5))][:900])
exec(open(__file__.replace('build.py', 'gates.py'), encoding='utf-8').read())
