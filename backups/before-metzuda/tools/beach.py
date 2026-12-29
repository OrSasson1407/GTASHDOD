# The two sculpture squares and the beach strip. Executed by places.py, before anything asks where buildings stand.
# Positions: OpenStreetMap (squares, lifeguard stations, restaurants). Shade tents, the separate beach fence and the
# fortress corners were placed by eye from an aerial view, to within a few metres.
SQ = {'mifrasiyot': 189600365, 'shemesh': 589937908}
for k_, i_ in SQ.items():
    p_ = [P(g) for g in way(i_)['geometry']][:-1]
    places[k_] = flatp(p_); flats.append((p_, 14)); c_ = centre(p_)
    areas[:] = [a for a in areas if not (math.dist(centre(a[1]), c_) < 9 and area_of(a[1]) > 3000)]   # no random park trees on them
pois.setdefault('כיכר המפרשיות', ['כיכר המפרשיות', -1465, 572])
pois.pop('כיכר היובל', None); pois['כיכר השמש'] = ['כיכר השמש', -2582, 2880]

GUARDS = [(1553513200, 'חוף מי עמי'), (1553513201, 'חוף לידו'), (1553513202, 'חוף אורנים'), (711930152, 'חוף הקשתות'),
          (1553513203, 'החוף הנפרד'), (1553513204, 'חוף י"א'), (711930153, 'חוף ט"ו')]
guards = []
for i_, n_ in GUARDS:
    b = take(i_)
    if not b: continue
    x, z = centre(b['p']); best = (1e9, 0, 0)
    for a, c in zip(main, main[1:]):
        dx, dz = c[0] - a[0], c[1] - a[1]; t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz or 1)))
        q = (a[0] + dx * t, a[1] + dz * t); best = min(best, (math.dist(q, (x, z)), *q))
    d_ = best[0] or 1
    guards.append([r1(x), r1(z), round((best[1] - x) / d_, 3), round((best[2] - z) / d_, 3), r1(d_), n_])
    pois.setdefault(n_, [n_, round(x), round(z)])
places['guards'] = guards

# Satellite detection reports shade roofs and tents as buildings, and without a height they became blocks of flats.
TENTS = [(-2133, 713), (-2102, 738), (-2072, 773), (-2089, 788), (-2106, 838), (-2120, 859), (-1370, -762), (-1607, -165), (-3031, 2724)]
HUTS = [(-1015, -1672), (-1008, -1649), (-1301, -834), (-1964, 456), (-2087, 548), (-2075, 840), (-3029, 3111)]
HOTEL = [b for b in blds if b['id'] >= 9000000000 and -2360 < centre(b['p'])[0] < -2290 and 1380 < centre(b['p'])[1] < 1435]
for b in HOTEL: b['h'], b['cat'] = 6.2, 0     # the two-storey hotel being built in quarter 11
close = lambda q, l: any(math.dist(q, w) < 8 for w in l)
sands = [a[1] for a in areas if a[0] == 'sand']
kiosks, gone = [], 0
for b in [b for b in blds if b['id'] >= 9000000000 and -1720 < centre(b['p'])[1] < 3200 and centre(b['p'])[0] < -990]:
    q = centre(b['p'])
    if b in HOTEL or not near_line(q[0], q[1], main, 180): continue
    on_sand = any(inside(*q, s) for s in sands)
    if close(q, TENTS) or (on_sand and not close(q, HUTS)): blds.remove(b); gone += 1; continue
    if area_of(b['p']) < 520: blds.remove(b); kiosks.append([3.3 if on_sand else 4.4, flatp(b['p'])])
for i_, h_ in ((746561209, 4.6), (432774412, 4.4)):   # Riviera beach restaurant and the hut south of it
    b = take(i_)
    if b: kiosks.append([h_, flatp(b['p'])])
for b in blds:
    if b['id'] in (98483660, 98483751, 712023034, 711695811): b['h'], b['cat'] = 6.4, 2   # seafront restaurant halls, two storeys
places['kiosks'] = kiosks
places['tents'] = flatp(TENTS)
places['beachFence'] = [flatp([(-2209, 655), (-2035, 750), (-2077, 833)]), flatp([(-2115, 926), (-2202, 887), (-2197, 821), (-2251, 795)])]
places['promenade'] = [flatp([(-1335, -842), (-1173, -1243), (-1005, -1586), (-962, -1690)]), flatp([(-1510, -396), (-1545, -375), (-1626, -200)])]
FORT = [(-2656, 1878), (-2613, 1903), (-2645, 1953), (-2686, 1933)]
places['fort'] = flatp(FORT); flats.append((FORT, 6))
pois.setdefault('מצודת אשדוד ים', ['מצודת אשדוד ים', -2650, 1917])
print('beach: removed', gone, 'low huts', len(kiosks), 'lifeguards', len(guards), 'hotel pieces', len(HOTEL))
