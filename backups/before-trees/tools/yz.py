# Quarter 17 (Rova Yud-Zayin) in the south of the city. Executed by places.py after metzuda.py; drawn by yz.js. Outlines: OpenStreetMap and the
# open building footprints. Which building is a tower, a terrace, a villa or a kindergarten, and the floors, were read off street and air views.
YZ = [(-2591, 2851), (-2547, 2921), (-2300, 3078), (-2060, 3225), (-1870, 3340), (-1593, 3500), (-1590, 3640), (-2060, 3640), (-2790, 3440), (-2790, 3120), (-2650, 2985), (-2640, 2940)]
yz = {'b': []}
in_ = lambda c: inside(*c, YZ)
FALSE_ = [(-2013, 3388), (-2549, 3019)]                                   # a shade lattice and a swimming pool, seen as houses from space
ROWS = [(-1927, 3378), (-1844, 3426), (-1722, 3519), (-1674, 3472)]        # four floor terraces
LOWS = [(-2046, 3405), (-2080, 3366), (-2049, 3374), (-2088, 3400), (-2067, 3427), (-2094, 3425)]   # villas that got the height of the towers beside them
KIDS = {(-2495, 3125): 2, (-2548, 3286): 0, (-2068, 3486): 1, (-1788, 3482): 3}
SPECIAL = {(-2073, 3458): 'chabad', (-1999, 3490): 'podium', (-2542, 3053): 'club'}
near_ = lambda c, l, d=5: next((q for q in l if math.dist(c, q) < d), None)
for b in [b for b in blds if in_(b['c'])]:
    c, h, a_ = b['c'], b['h'], area_of(b['p'])
    if names_of(b['t']) or b.get('holes'): print('yz keeps', b['id'], names_of(b['t'])[::-1]); continue
    k_ = near_(c, KIDS)
    if near_(c, FALSE_): blds.remove(b); continue
    if near_(c, SPECIAL): kind, h = SPECIAL[near_(c, SPECIAL)], 7.4
    elif k_: kind = 'kid'
    elif near_(c, ROWS): kind, h = 'row', 12.8
    elif h >= 24 and not near_(c, LOWS): kind, h = 'tower', 43.4 if h > 45 else max(h, 31.0)
    elif a_ < 40: blds.remove(b); continue                                 # sheds and pergolas in the gardens
    elif a_ <= 800: kind, h = 'villa', 6.4
    else: print('yz leaves', [round(v) for v in c], h, round(a_)); continue
    yz['b'].append([kind, h, grab(b), int(abs(c[0] * 7 + c[1] * 13)) % 9973, ''])
# the schools, the sports hall, the synagogues and the kindergarten that public.py collected
rest_ = []
for g_ in places['gen']:
    p_ = list(zip(g_[3][::2], g_[3][1::2])); c = centre(p_)
    if not in_(c): rest_.append(g_); continue
    kind, h, name = {'s': 'shirat' if c[0] < -2400 else 'makif', 'k': 'kid', 'h': 'hall', 'w': 'syn'}.get(g_[0], 'villa'), g_[1] * 3.5, g_[2]
    if 'ויזרע' in name: kind, h = 'row', 12.8
    if 'אור מנחם' in name: kind, h, name = 'villa', 6.4, ''               # the centre stands by the roundabout, not here
    yz['b'].append([kind, h, g_[3], g_[4], name])
places['gen'] = rest_
if 'nitzanim' in places['pub']: yz['b'].append(['nitzanim', 7.6, places['pub'].pop('nitzanim'), 1, ''])
yz['courts'] = [flatp(P(g) for g in way(i)['geometry'][:4]) for i in (1282102976, 1282102998)]
for p_ in yz['courts']: flats.append((list(zip(p_[::2], p_[1::2])), 12))
places['noTrees'] += [[-1936, 3552, 24], [-2550, 3237, 18], [-2549, 3021, 14], [-2239, 3226, 10], [-2008, 3382, 18], [-2291, 3369, 9]]
flats.append(([(-2239 + 10 * math.cos(t), 3226 + 10 * math.sin(t)) for t in (0, 1, 2, 3, 4, 5, 6)], 16)); flats.append(([(-2564, 3023), (-2558, 3005), (-2533, 3014), (-2540, 3032)], 12))
for q_ in yz['b']:                                                       # no tall plinths under the big buildings
    if q_[0] in ('tower', 'row', 'podium', 'club', 'nitzanim'): flats.append((list(zip(q_[2][::2], q_[2][1::2])), 13))
palms_ = []
for r in roads:
    if 'תל חי' not in r[1]: continue
    for a, c in zip(r[3], r[3][1:]):
        L_ = math.dist(a, c)
        if L_ < 1: continue
        tx, tz = (c[0] - a[0]) / L_, (c[1] - a[1]) / L_
        for k in range(int(L_ // 6) + 1):
            for s in (-1, 1):
                o = r[0] / 2 + 2.4; x, z = a[0] + tx * k * 6 - tz * o * s, a[1] + tz * k * 6 + tx * o * s
                if not on_road(x, z, .8) and not built(x, z, 2) and all(math.dist((x, z), q) > 12 for q in palms_): palms_.append((x, z))
yz['palms'] = flatp(palms_)
areas.insert(0, ['plaza', [(-2535, 2950), (-2060, 3235), (-1605, 3500), (-1640, 3625), (-1800, 3622), (-1935, 3600), (-2060, 3545), (-2480, 3430), (-2760, 3345), (-2690, 3230), (-2625, 3050), (-2605, 2975)], []])   # paved yards between the houses, not dune sand
places['yz'] = yz
for n_, x, z in (('רובע י"ז', -2255, 3300), ('בי"ס שירת הים', -2518, 3205), ('מקיף י"א', -1838, 3508), ('מרכז ניצנים', -1757, 3446), ('פארק רובע י"ז', -2239, 3226)): pois[n_] = [n_, x, z]
print('yz', dict(collections.Counter(q[0] for q in yz['b'])), 'palms', len(palms_))
