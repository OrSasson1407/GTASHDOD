# Leonardo Plaza, Brown Seaside (West) hotel, Beit HaLochem and five more squares. Executed by places.py right after beach.py.
# Outlines and positions: OpenStreetMap; the squares without a mapped name were identified by the coordinates of their Wikimedia Commons photos.
for k_, i_, n_ in (('leonardo', 238281900, 'מלון לאונרדו פלאזה'), ('brown', 321354658, 'מלון בראון'), ('lochem', 1428257903, 'בית הלוחם אשדוד')):
    b = take(i_)
    if not b: print('MISSING', k_); continue
    places[k_] = flatp(b['p']); flats.append((b['p'], 10)); c_ = centre(b['p'])
    pois[n_] = [n_, round(c_[0]), round(c_[1])]
for b in [b for b in blds if b['id'] >= 9000000000 and any(math.dist(centre(b['p']), q) < 6 for q in ((-2748, 2999), (-2686, 3074), (-2658, 3029), (-2647, 3014)))]:
    blds.remove(b); kiosks.append([3.2, flatp(b['p'])])   # pool bar, guard booth and power hut, not houses
SQUARES = [('כיכר הספירלה', -1152.9, 748.3, 14.4), ('כיכר אילן רמון', -629.6, 1046.7, 32.3), ('כיכר הפועלים', -685.1, -678.9, 6.7),
           ('כיכר הבונים החופשיים', -1051.2, -300.9, 3.8), ('כיכר האמנות', -1199.2, -242.2, 10.1)]
places['squares'] = [[x, z, r] for _, x, z, r in SQUARES]
places['own'] = [[x, z, r + 6] for _, x, z, r in SQUARES] + [[-1465, 572, 50], [-2582, 2880, 75]]   # no invented centrepieces here
for n_, x, z, r in SQUARES:
    pois[n_] = [n_, round(x), round(z)]
    flats.append(([(x + math.cos(t * math.pi / 8) * r, z + math.sin(t * math.pi / 8) * r) for t in range(16)], 8))
    areas[:] = [a for a in areas if not (math.dist(centre(a[1]), (x, z)) < 8 and area_of(a[1]) < 5000)]
