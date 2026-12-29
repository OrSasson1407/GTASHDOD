# City-wide streets, roundabouts and villas. Executed by build.py after places.py.
# Geometry comes from OpenStreetMap; heights of unmapped houses are estimates.

# ---- villas: quarter 15 is almost entirely private houses; tiny unmapped "blocks" elsewhere are houses too ----
def hood_of(c):
    h = min(hoods, key=lambda q: math.dist((q[1], q[2]), c))
    return h[0] if math.dist((h[1], h[2]), c) < 900 else ''
villas, q15 = 0, [0, 0]
for b in blds:
    if b['cat'] not in (0, 1): continue
    t, ar = b['t'], area_of(b['p'])
    mapped_h = t.get('height') or t.get('building:levels')
    r = int(hashlib.md5(('v%s' % b['id']).encode()).hexdigest()[:4], 16)
    in15 = hood_of(b['c']) == 'רובע ט"ו'
    if b['cat'] == 0 and not mapped_h and (ar < 450 if in15 else 60 < ar < 185):
        b['cat'] = 1; villas += 1
        b['h'] = 3.6 if ar < 60 else (5.8, 5.9, 6.0, 5.8, 8.9)[r % 5]
    if in15:
        q15[1] += 1; q15[0] += b['cat'] == 1
print('villas changed', villas, 'quarter 15 houses %d of %d' % tuple(q15))

# ---- dual carriageways: find the opposite lane, fit the widths, fill the gap with a planted median ----
segs = {}
def cells(a, c, m):
    for i in range(int((min(a[0], c[0]) - m) // 40), int((max(a[0], c[0]) + m) // 40) + 1):
        for j in range(int((min(a[1], c[1]) - m) // 40), int((max(a[1], c[1]) + m) // 40) + 1): yield i, j
for ri, r in enumerate(roads):
    if r[2] & 24 or r[0] < 4: continue
    for a, c in zip(r[3], r[3][1:]):
        for k in cells(a, c, 0): segs.setdefault(k, []).append((ri, a, c))
def around(x, z, m):
    return {s for k in cells((x, z), (x, z), m) for s in segs.get(k, [])}
def foot(x, z, a, c):
    dx, dz = c[0] - a[0], c[1] - a[1]
    t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz or 1)))
    return a[0] + dx * t, a[1] + dz * t
def dual(r): return r[2] & 1 and not r[2] & 62 and 9 <= r[0] <= 14
pairs_ = []
gaps = {}
for ri, r in enumerate(roads):
    if not dual(r): continue
    for a, c in zip(r[3], r[3][1:]):
        L = math.dist(a, c)
        if L < 2: continue
        ux, uz = (c[0] - a[0]) / L, (c[1] - a[1]) / L
        n = max(1, round(L / 8))
        for i in range(n):
            x, z = a[0] + ux * L * (i + .5) / n, a[1] + uz * L * (i + .5) / n
            best = None
            for rj, p, q in around(x, z, 30):
                if rj == ri or not dual(roads[rj]): continue
                M_ = math.dist(p, q)
                if M_ < 1 or ((q[0] - p[0]) * ux + (q[1] - p[1]) * uz) / M_ > -.93: continue
                f = foot(x, z, p, q); d = math.dist(f, (x, z))
                if abs((f[0] - x) * ux + (f[1] - z) * uz) < 1.5 and 8 < d < 30 and (not best or d < best[0]): best = (d, rj, f)
            if best:
                gaps.setdefault(ri, []).append(best[0])
                if ri < best[1]: pairs_.append((ri, best[1], (x, z), best[2], best[0], ux, uz, L / n))
narrowed = 0
for ri, g in gaps.items():
    d = sorted(g)[len(g) // 2]
    w = round(min(roads[ri][0], max(7, d - 3)), 1)
    if w < roads[ri][0]: roads[ri][0] = w; narrowed += 1
medians = []
for ri, rj, p, f, d, ux, uz, l in pairs_:
    w1, w2 = roads[ri][0], roads[rj][0]
    gap = d - w1 / 2 - w2 / 2 - .5
    if gap < 1.4: continue
    k = (w1 / 2 + .25 + gap / 2) / d
    x, z = p[0] + (f[0] - p[0]) * k, p[1] + (f[1] - p[1]) * k
    if any(s[0] not in (ri, rj) and math.dist(foot(x, z, s[1], s[2]), (x, z)) < roads[s[0]][0] / 2 + 3.5 + l / 2 for s in around(x, z, 14)): continue
    if built(x, z, 1): continue
    h = l / 2 + .1
    medians.append([r1(x - ux * h), r1(z - uz * h), r1(x + ux * h), r1(z + uz * h), r1(min(gap, 16)), roads[ri][1] or roads[rj][1]])
print('narrowed carriageways', narrowed, 'median pieces', len(medians), 'km %.1f' % (sum(math.dist(m[:2], m[2:4]) for m in medians) / 1000))

# ---- roundabouts: join the mapped arcs and measure the island in the middle ----
rounds, todo = [], [r for r in roads if r[2] & 32]
while todo:
    grp, ends_ = [todo.pop()], None
    grew = True
    while grew:
        grew = False
        ends_ = {q for r in grp for q in (r[3][0], r[3][-1])}
        for r in todo:
            if r[3][0] in ends_ or r[3][-1] in ends_: grp.append(r); todo.remove(r); grew = True; break
    pts_ = []
    for r in grp:
        for a, c in zip(r[3], r[3][1:]):
            n = max(1, int(math.dist(a, c)))
            pts_ += [(a[0] + (c[0] - a[0]) * i / n, a[1] + (c[1] - a[1]) * i / n) for i in range(n)]
    if len(pts_) < 8: continue
    c = ((min(p[0] for p in pts_) + max(p[0] for p in pts_)) / 2, (min(p[1] for p in pts_) + max(p[1] for p in pts_)) / 2)
    ds = [math.dist(c, p) for p in pts_]
    inner = min(ds) - max(r[0] for r in grp) / 2 - .3
    if max(ds) > 70 or max(ds) / min(ds) > 1.7: continue
    if inner < .9:   # small ring: the drawn road is wider than the real one
        w = max(4.5, (min(ds) - 1.5) * 2 * .6)
        for r in grp: r[0] = min(r[0], max(6, round(w, 1)))
        inner = min(ds) - max(r[0] for r in grp) / 2 - .3
    if inner < .7: continue
    rounds.append([r1(c[0]), r1(c[1]), r1(inner), next((r[1] for r in grp if r[1]), '')])
print('roundabout islands', len(rounds), 'radius', sorted(q[2] for q in rounds)[::max(1, len(rounds) // 8)])
