# Ashdod-Yam fortress and dunes, Amphi Ashdod, Ashdod-Yam park with its lake, cafe, courts and skate park. Executed by places.py after
# public.py; drawn by metzuda.js. Outlines and positions: OpenStreetMap. Ground levels start from the radar heights and are shaped in mould().
def ring_(i): return [P(g) for g in way(i)['geometry']][:-1]
mz = {}
FORT = ring_(238402362); mz['fort'] = flatp([FORT[0], FORT[1], FORT[3], FORT[4]])   # NW, SW, SE, NE
LAKE = ring_(191406806); mz['lake'] = flatp(LAKE)
AMPHI = ring_(709683715); mz['amphi'] = flatp(AMPHI)
COURTS = [ring_(i) for i in (546790233, 546790236, 546790238)]; mz['courts'] = [flatp(p) for p in COURTS]
SKATE = ring_(1013192690); mz['skate'] = flatp(SKATE)
mz['polo'] = flatp(ring_(1013192686)); mz['rocks'] = flatp(ring_(447043953)); mz['play'] = flatp(ring_(447022797))
for key_, i in (('cafe', 1550654687), ('kiosk', 447026894), ('service', 447041291)):
    b = next((b for b in blds if b['id'] == i), None)
    if b: blds.remove(b)
    mz[key_] = flatp([q for n, q in enumerate(ring_(i)) if q not in ring_(i)[:n]])
c_ = centre(LAKE)   # satellite detection saw tents, stands and the stage as houses
gone_ = [b for b in blds if b['id'] >= 9000000000 and (inside(*b['c'], ring_(191430744)) or inside(*b['c'], AMPHI) or inside(*b['c'], FORT))]
for b in gone_: blds.remove(b)
places['mz'] = mz
places['kiosks'] = [k for k in places['kiosks'] if math.dist(centre(list(zip(k[1][::2], k[1][1::2]))), (-2592, 1893)) > 26]   # the ticket booth is modelled
drawn_ = [centre(p) for p in COURTS] + [centre(SKATE), centre(ring_(1013192686)), centre(ring_(447022797)), centre(ring_(447043953))]
areas[:] = [a for a in areas if not (a[0] in ('pitch', 'park') and any(math.dist(centre(a[1]), q) < 4 for q in drawn_))]
eco_ = ring_(100619187)   # an ecological park: dunes with low scrub, not a lawn with palms
for n, a in enumerate(areas):
    if a[0] == 'park' and math.dist(centre(a[1]), centre(eco_)) < 60 and area_of(a[1]) > 50000: areas[n] = ('sand',) + tuple(a[1:])
mz['scrub'] = flatp(scatter((-2620, 2200), 640, 900, 4, lambda x, z: inside(x, z, eco_) and free(x, z, 2) and math.dist((x, z), centre(FORT)) > 48))
mz['vines'] = flatp([(x, z) for x in range(-2398, -2352, 3) for z in range(1900, 1950, 3) if free(x, z, 3)])
roads[:] = [r for r in roads if r[1] != 'גשר האורות']   # a real raised bridge instead
places.setdefault('own', []).extend([[x, z, 6] for x, z in ((-1469, 201), (-1531, 113), (-1417, 71), (-1321, 168), (-1416, 409), (-1400, -44), (-1362, -10))])
places['noTrees'] += [[r1(centre(p)[0]), r1(centre(p)[1]), 27] for p in COURTS] + [[-1232, 228, 38], [-1300, -120, 52], [-1322, 14, 38], [-1362, -10, 12], [-1442, -115, 20], [-1400, -44, 9],
                      [-1416, 409, 9], [-1518, 52, 20], [-1420, 95, 26], [-1470, 40, 30], [-1475, 110, 45], [-1395, 158, 24], [-2643, 1916, 50], [-2568, 1910, 14]]
places['noTrees'] += [[x, z, 7] for x in range(-1530, -1395, 11) for z in range(10, 176, 11) if inside(x, z, LAKE) or near_line(x, z, LAKE + LAKE[:1], 5)]   # no trees in the water
for n_, x, z in (('אמפי אשדוד', -1311, -120), ('פארק אשדוד ים', -1470, 175), ('קפה גן סיפור', -1518, 43), ('סקייטפארק אשדוד', -1232, 228), ('גן הסלעים', -1340, 0)): pois[n_] = [n_, x, z]
pois['מצודת אשדוד ים'] = ['מצודת אשדוד ים', -2643, 1916]

AX, FM = (.3, .954), (-1311, -129)            # amphitheatre: direction from the stage to the audience, middle of the stage front
def mould(H):
    def level(poly, m, y=None):
        pick = [(j, i) for j in range(nz) for i in range(nx) if near_line(x0 + i * STEP, z0 + j * STEP, poly + poly[:1], m) or inside(x0 + i * STEP, z0 + j * STEP, poly)]
        y = y if y is not None else sum(H[j][i] for j, i in pick) / len(pick)
        for j, i in pick: H[j][i] = y
        return round(y, 1)
    def off(x, z, poly): return min(math.dist((x, z), (a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t)) for a, c in zip(poly, poly[1:] + poly[:1]) for t in (max(0, min(1, ((x - a[0]) * (c[0] - a[0]) + (z - a[1]) * (c[1] - a[1])) / (math.dist(a, c) ** 2 or 1))),))
    L = 14.0
    for j in range(nz):
        for i in range(nx):
            x, z = x0 + i * STEP, z0 + j * STEP
            if not (-1620 < x < -1320 and -80 < z < 260): continue
            d = 0 if inside(x, z, LAKE) else off(x, z, LAKE)
            if d < 60: H[j][i] = max(min(H[j][i], L + .45 * max(0, d - 26)), L - .16 * max(0, d - 26))
    mz['lakeY'] = L
    hull = [COURTS[0][3], COURTS[0][2], COURTS[2][2], COURTS[2][1], COURTS[2][0], COURTS[1][0]]
    mz['courtY'] = level(hull, 18); mz['skateY'] = level(SKATE, 20)
    base = 17.6; mz['amphiY'] = base
    for j in range(nz):
        for i in range(nx):
            dx, dz = x0 + i * STEP - FM[0], z0 + j * STEP - FM[1]; a, v = dx * AX[0] + dz * AX[1], dx * AX[1] - dz * AX[0]
            r = math.hypot(a + 26, v)
            if -52 < a <= 10 and abs(v) < 56: H[j][i] = base
            elif a > 10 and r < 84 and abs(v) < 72: H[j][i] = base - .7 + .19 * max(0, min(r, 78) - 34)
    mz['fortY'] = level(FORT, 26)
    ok = lambda x, z: not any(math.dist((x, z), centre(p)) < 30 for p in COURTS + [SKATE]) and math.dist((x, z), centre(LAKE)) > 75 and math.dist((x, z), FM) > 75
    for k in ('sails', 'pergolas', 'yamPalms'):
        l = places[k]; places[k] = [v for i in range(0, len(l), 2) if ok(l[i], l[i + 1]) for v in l[i:i + 2]]
    print('metzuda: levels', {k: v for k, v in mz.items() if k.endswith('Y')}, 'false houses removed', len(gone_), 'scrub', len(mz['scrub']) // 2, 'vines', len(mz['vines']) // 2)
