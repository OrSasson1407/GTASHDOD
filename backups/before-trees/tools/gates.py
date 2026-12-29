# School fronts, Ashdod port and the entrances to the town. Executed at the end of places.py; drawn by gates.js.
# Port: gate roofs, quays, cranes and terminals are mapped in OpenStreetMap; where container rows, car lots and ships lie was read by eye
# from an air view. Road signs: the destinations of Ad Halom are OpenStreetMap tags, the other sign texts are an estimate.
# the coast has thousands of points, so the port waters are rasterised once (3 m cells) and looked up from there
PX0, PZ0, PX1, PZ1, PS = -1700, -5000, 1500, -1400, 3
PW = [bytearray((PX1 - PX0) // PS + 1) for _ in range((PZ1 - PZ0) // PS + 1)]
for poly in [sea] + waters:
    ed_ = [(a, c) for a, c in zip(poly, list(poly[1:]) + [poly[0]]) if a[1] != c[1] and max(a[1], c[1]) > PZ0 and min(a[1], c[1]) < PZ1]
    for j, row in enumerate(PW):
        z = PZ0 + (j + .5) * PS; xs = sorted(a[0] + (z - a[1]) / (c[1] - a[1]) * (c[0] - a[0]) for a, c in ed_ if (a[1] > z) != (c[1] > z))
        for u, v in zip(xs[::2], xs[1::2]):
            for i in range(max(0, math.ceil((u - PX0) / PS - .5)), min(len(row) - 1, math.floor((v - PX0) / PS - .5)) + 1): row[i] = 1
def pwet(x, z):
    i, j = int((x - PX0) // PS), int((z - PZ0) // PS)
    return bool(PW[j][i]) if 0 <= j < len(PW) and 0 <= i < len(PW[0]) else wet(x, z)
def pfree(x, z, m=3): return not pwet(x, z) and not on_road(x, z) and not built(x, z, m)
def ground_dir(x, z, far=90):
    """direction (radians) from a point on a quay to the closest water"""
    best = None
    for k in range(32):
        a = k * math.pi / 16
        d = next((d for d in range(2, far, 2) if pwet(x + math.cos(a) * d, z + math.sin(a) * d)), 999)
        # look at a fan, so that the answer is square to the quay and not along it
        w = sum(pwet(x + math.cos(a + t) * (d + 12), z + math.sin(a + t) * (d + 12)) for t in (-.5, -.25, 0, .25, .5))
        if best is None or (d - w * 3) < best[0]: best = (d - w * 3, a, d)
    return best[1], best[2]
port = {}; import time; t0_ = time.time()
places.pop('ships'); places.pop('containers')

# ---- gate canopies: they were solid blocks standing across the lanes ----
port['roofs'] = []
for i_ in (250506298, 250506297, 250506299, 250504709, 250504320, 250467025, 250467018):
    b = next((b for b in blds if b['id'] == i_), None)
    if not b: print('MISSING port roof', i_); continue
    blds.remove(b); p = b['p']
    port['roofs'].append([flatp(p), [], []]); flats.append((p, 8))
    n_ = len(p); e_ = max(range(n_), key=lambda i: math.dist(p[i], p[(i + 1) % n_])); a, c = p[e_], p[(e_ + 1) % n_]; L_ = math.dist(a, c); tx, tz = (c[0] - a[0]) / L_, (c[1] - a[1]) / L_
    cc = centre(p); s_ = 1 if (cc[0] - a[0]) * -tz + (cc[1] - a[1]) * tx > 0 else -1; W_ = 2 * abs((cc[0] - a[0]) * -tz + (cc[1] - a[1]) * tx); nx_, nz_ = -tz * s_, tx * s_
    for k in range(int(L_ // 5) + 1):
        for o in ((W_ * .5,) if W_ < 16 else (W_ * .2, W_ * .8)):
            x, z = a[0] + tx * k * 5 + nx_ * o, a[1] + tz * k * 5 + nz_ * o
            if not on_road(x, z, 1.5): port['roofs'][-1][1 if k % 2 == 0 else 2] += [r1(x), r1(z)]
    port['roofs'][-1].append(round(-math.atan2(tz, tx), 3))

# ---- cranes ----
sts, mobile, yard_, lift = [], [], [], []
for e in {(e['type'], e['id']): e for e in ALL if e.get('tags', {}).get('man_made') == 'crane'}.values():
    if e['type'] == 'way':
        (ax, az), (cx, cz) = outline(e)[0], outline(e)[-1]
        if ax > cx: ax, az, cx, cz = cx, cz, ax, az
        port.setdefault('rails', []).append([ax, az, cx, cz])
        continue
    x, z = P(e)
    if z > -1500: lift.append([x, z, 0]); continue
    a, d = ground_dir(x, z); (sts if z < -3850 else mobile).append([x, z, round(a, 3)])
for x in (-410, -308, -176, -58, -20, 14): sts.append([x, -3788, round(ground_dir(x, -3788)[0], 3)])      # south quay of the container dock, air view
for z, xs in ((-4218, (-300, -40, 210, 480)), (-4187, (-380, -120, 130, 400)), (-4277, (-200, 60, 330)), (-3676, (-280, 20)), (-3632, (-190, 70))): yard_ += [[x, z, 0] for x in xs]
port['sts'], port['mobile'], port['yardCranes'], port['lift'] = sts, mobile, [q for q in yard_ if not on_road(q[0], q[1], 1)], lift

print('  t %.1f' % (time.time() - t0_), 'contain')
# ---- containers: whole rows side by side, as they lie in the terminals ----
def A1(px, py): return 38 + (px - 605) * 1.69, -3972 + (py - 454) * 1.69
def A2(px, py): return -397.4 + (px - 605) * 1.69, -2896 + (py - 454) * 1.69
rows_ = []
for py, segs in ((240, ((625, 745), (765, 870))), (268, ((385, 455), (480, 612), (625, 745), (765, 870))), (293, ((350, 455), (475, 612), (630, 745), (765, 870), (885, 965))), (311, ((350, 455), (475, 612), (630, 745), (765, 870), (885, 965))),
                 (326, ((350, 455), (475, 612), (630, 745), (765, 870), (885, 965))), (346, ((315, 455), (475, 612), (630, 745), (765, 870))),
                 (387, ((660, 750), (765, 870))), (422, ((680, 755), (765, 870))), (437, ((680, 755), (765, 870))), (452, ((680, 755), (765, 870))), (490, ((675, 745), (775, 870))),
                 (598, ((320, 480), (508, 652))), (618, ((390, 480), (508, 652))), (637, ((390, 480), (508, 645))), (657, ((390, 480), (508, 640)))):
    for a, c in segs: rows_.append((A1(a, py), A1(c, py)))
for a, c in (((432, 412), (690, 532)), ((428, 424), (680, 542)), ((508, 540), (690, 618)), ((505, 552), (690, 632)), ((605, 640), (690, 694)), ((612, 628), (700, 684)), ((890, 585), (1000, 645)), ((895, 600), (990, 655))): rows_.append((A2(*a), A2(*c)))
stacks_ = []
for a, c in rows_:
    L_ = math.dist(a, c); tx, tz = (c[0] - a[0]) / L_, (c[1] - a[1]) / L_; ry = round(-math.atan2(tz, tx), 3)
    for k in range(int(L_ // 13)):
        if rnd.random() < .12: continue
        for o in (-4.6, 4.6):
            x, z = a[0] + tx * (k + .5) * 13 - tz * o, a[1] + tz * (k + .5) * 13 + tx * o
            if all(pfree(x + tx * u - tz * v, z + tz * u + tx * v, 2) and not on_road(x + tx * u - tz * v, z + tz * u + tx * v, 1.5) for u in (-6.3, 0, 6.3) for v in (-4.2, 4.2)): stacks_.append([r1(x), r1(z), ry])
port['stacks'] = stacks_

print('  t %.1f' % (time.time() - t0_), 'lots fu')
# ---- lots full of new cars ----
lots_ = [[A1(*q) for q in poly] for poly in (
    ((885, 385), (1000, 383), (905, 555), (800, 552), (690, 548), (690, 505), (875, 505)), ((1030, 390), (1085, 402), (1052, 470), (1040, 560), (1000, 640), (925, 590), (1000, 430)), ((905, 665), (960, 640), (1050, 700), (1050, 740), (940, 735)),
    ((470, 200), (700, 196), (860, 216), (620, 216), (480, 216)), ((690, 562), (780, 562), (740, 650), (692, 640)), ((800, 570), (890, 575), (850, 640), (770, 640)), ((840, 760), (930, 800), (900, 880), (790, 840)))]
lots_ += [[A2(*q) for q in poly] for poly in (((628, 350), (770, 415), (735, 520), (598, 455)), ((722, 222), (775, 228), (790, 260), (745, 340), (690, 300)), ((715, 640), (765, 640), (725, 760), (700, 745)))]
lots_ += [[(511, -3385), (596, -3370), (545, -3300), (470, -3330)], [(585, -3350), (690, -3330), (690, -3290), (655, -3285)]]
cars_ = []
for poly in lots_:
    e_ = max(zip(poly, poly[1:] + poly[:1]), key=lambda s: math.dist(*s)); L_ = math.dist(*e_); tx, tz = (e_[1][0] - e_[0][0]) / L_, (e_[1][1] - e_[0][1]) / L_
    cx, cz = centre(poly); R_ = max(math.dist((cx, cz), q) for q in poly); ry = round(-math.atan2(tx, -tz), 3); v = -R_; r_ = 0
    while v < R_:
        u = -R_
        while u < R_:
            x, z = cx + tx * u - tz * v, cz + tz * u + tx * v
            if inside(x, z, poly) and pfree(x, z, 4) and not on_road(x, z, 4) and rnd.random() > .06: cars_.append((x, z, ry))
            u += 3
        r_ += 1; v += 5.4 if r_ % 3 else 11
rnd.shuffle(cars_); cars_ = cars_[:4200]
port['cars'] = [[r1(x), r1(z), ry] for x, z, ry in cars_]

print('  t %.1f' % (time.time() - t0_), 'ships a')
# ---- ships at their berths; each is pushed away from the quay until its whole outline floats ----
def floats(x, z, a, L, W):
    return all(pwet(x + math.cos(a) * u * L / 2 - math.sin(a) * v * W / 2, z + math.sin(a) * u * L / 2 + math.cos(a) * v * W / 2) for u in (-1, -.75, -.5, -.25, 0, .25, .5, .75, 1) for v in (-1.1, 0, 1.1))
ships_ = []
for (x, z), deg, L, kind in ((A1(390, 414), 0, 250, 0), (A1(555, 411), 180, 150, 1), (A1(616, 490), 90, 125, 0), (A1(455, 531), 0, 300, 0), (A1(222, 546), 0, 100, 1), (A2(441, 150), 28, 175, 1), (A2(427, 290), 26, 185, 1), (A2(546, 350), 26, 185, 1),
                             (A2(402, 352), 206, 160, 0), (A2(544, 424), 26, 160, 1), (A2(430, 617), 45, 165, 1), (A2(529, 112), 28, 110, 1), (A2(595, 228), 28, 125, 1), (A2(665, 265), 28, 95, 1)):
    a = math.radians(deg); W = L / 6.6; got = None
    for r in range(0, 60, 2):
        for s in range(-3, 4):
            for t in ((1, -1) if r else (1,)):
                q = (x - math.sin(a) * r * t + math.cos(a) * s * 8, z + math.cos(a) * r * t + math.sin(a) * s * 8)
                if floats(*q, a, L, W) and all(math.dist(q, o[:2]) > (W + o[3] / 6.6) / 2 + 6 and (math.dist(q, o[:2]) > (L + o[3]) / 2 or abs((q[0] - o[0]) * math.sin(a) - (q[1] - o[1]) * math.cos(a)) > (W + o[3] / 6.6) / 2 + 6) for o in ships_): got = q; break
            if got: break
        if got: break
    if got: ships_.append([r1(got[0]), r1(got[1]), round(a, 3), L, kind])
    else: print('no berth for ship', round(x), round(z), L)
port['ships'] = ships_

print('  t %.1f' % (time.time() - t0_), 'the lon')
# ---- the long raised conveyor gallery, high masts, date palms by the gate ----
belt_ = [A1(125, 577), A1(350, 690), A1(470, 760), A1(560, 810), A1(690, 878), (143, -3249)]
port['belt'] = flatp(belt_); port['beltLegs'] = []
for a, c in zip(belt_, belt_[1:]):
    L_ = math.dist(a, c)
    for k in range(int(L_ // 24) + 1):
        x, z = a[0] + (c[0] - a[0]) * k * 24 / L_, a[1] + (c[1] - a[1]) * k * 24 / L_
        if not on_road(x, z, 2) and not pwet(x, z): port['beltLegs'] += [r1(x), r1(z)]
def clear(x, z, m=2): return not pwet(x, z) and not on_road(x, z, m) and not built(x, z, 3) and not any(near_line(x, z, list(zip(q[0][::2], q[0][1::2])) + [tuple(q[0][:2])], 3) or inside(x, z, list(zip(q[0][::2], q[0][1::2]))) for q in port['roofs'])
port['masts'] = flatp([q for q in ([A1(px, py) for px in range(330, 960, 105) for py in (256, 335)] + [A1(px, py) for px in range(340, 660, 100) for py in (586, 668)] + [A1(px, 470) for px in (700, 790, 900)] + [(560, -3345), (700, -3330), (690, -3420), (800, -3340), (520, -3400)] + [A2(*q) for q in ((470, 170), (560, 300), (450, 400), (600, 480), (690, 470), (640, 590))]) if clear(*q)])
palms_ = []
for r in roads:
    if r[0] < 7.5 or r[2] & 62: continue
    for a, c in zip(r[3], r[3][1:]):
        L_ = math.dist(a, c)
        if L_ < 4 or not (690 < (a[0] + c[0]) / 2 < 1250 and -3480 < (a[1] + c[1]) / 2 < -3250): continue
        for k in range(int(L_ // 9) + 1):
            for s in (-1, 1):
                o = r[0] / 2 + 5; x, z = a[0] + ((c[0] - a[0]) * k * 9 - (c[1] - a[1]) * o * s) / L_, a[1] + ((c[1] - a[1]) * k * 9 + (c[0] - a[0]) * o * s) / L_
                if clear(x, z, 2) and all(math.dist((x, z), q) > 8 for q in palms_): palms_.append((x, z))
port['palms'] = flatp(palms_[:110])
places['port'] = port

print('  t %.1f' % (time.time() - t0_), 'entranc')
# ---- entrances: signs over and beside the roads. at = a point on the lane, heading = compass-like (x, z) of the traffic ----
def lane_at(x, z, dx, dz):
    best = None
    for r in roads:
        if r[0] < 7.5 or r[2] & 8 or not r[2] & 1: continue
        for a, c in zip(r[3], r[3][1:]):
            L_ = math.dist(a, c)
            if L_ < .5: continue
            t = max(0, min(1, ((x - a[0]) * (c[0] - a[0]) + (z - a[1]) * (c[1] - a[1])) / L_ ** 2)); q = (a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t); d = math.dist(q, (x, z)); u = ((c[0] - a[0]) / L_, (c[1] - a[1]) / L_)
            if u[0] * dx + u[1] * dz > .6 and d < 60 and (best is None or d < best[0]): best = (d, q, u, r[0], r[2])
    return best
gates_ = []
OVER = [((2420, -3360), (-1, 0), [['אשדוד', 'Ashdod', '', 0], ['נמל אשדוד', 'Ashdod Port', '41', 0]]), ((2210, -3365), (1, 0), [['תל אביב', 'Tel Aviv', '4', 0], ['אשקלון', 'Ashqelon', '4', 0]]),
        ((1700, -3400), (-1, 0), [['מרכז העיר', 'City Center', '', 1], ['נמל אשדוד', 'Ashdod Port', '41', 0]]), ((1380, 2207), (.8, .6), [['אשקלון', 'Ashqelon', '4', 0], ['תל אביב-יפו', 'Tel Aviv-Yafo', '4', 0]]),
        ((1700, 2222), (-1, .1), [['אשדוד (דרום)', 'Ashdod (South)', '', 0]]), ((1000, -3432), (-1, 0), [['נמל אשדוד', 'Ashdod Port', '', 0]])]
for (x, z), (dx, dz), text in OVER:
    b = lane_at(x, z, dx, dz)
    if not b: print('no lane for sign', x, z); continue
    done_ = False
    for k in (0, 12, -12, 24, -24, 36, -36, 50, -50):
        q = (b[1][0] + b[2][0] * k, b[1][1] + b[2][1] * k); o = b[3] / 2 + 1.6; rgt = (-b[2][1], b[2][0])
        if not on_road(*q, 0): continue
        both = [not on_road(q[0] + rgt[0] * o * s, q[1] + rgt[1] * o * s, .5) and not built(q[0] + rgt[0] * o * s, q[1] + rgt[1] * o * s, 1) for s in (1, -1)]
        if both[0]: gates_.append([r1(q[0]), r1(q[1]), round(b[2][0], 3), round(b[2][1], 3), b[3], int(both[1]), text]); done_ = True; break
    if not done_: print('no room for sign', x, z, text[0][0][::-1])
hello_ = []
for (x, z), (dx, dz) in (((2330, -3372), (-1, 0)), ((1400, 2200), (-.85, -.5)), ((-1470, 3320), (.5, -.86)), ((1655, 1306), (-1, -.3)), ((1995, -3200), (0, 1))):
    b = lane_at(x, z, dx, dz)
    if not b: print('no lane for welcome', x, z); continue
    for k in range(0, 120, 6):
        q = (b[1][0] + b[2][0] * k, b[1][1] + b[2][1] * k); hit = None
        for o in (9, 11, 13, 7):
            c = (q[0] - b[2][1] * (b[3] / 2 + o), q[1] + b[2][0] * (b[3] / 2 + o))
            if all(pfree(c[0] + u, c[1] + v, 3) and not on_road(c[0] + u, c[1] + v, 1) for u in (-4, 0, 4) for v in (-4, 0, 4)): hit = c; break
        if hit: hello_.append([r1(hit[0]), r1(hit[1]), round(b[2][0], 3), round(b[2][1], 3)]); flats.append(([(hit[0] + u, hit[1] + v) for u, v in ((-6, -6), (6, -6), (6, 6), (-6, 6))], 4)); break
    else: print('no room for welcome', x, z)
# steel guard rails where the photos show them: both sides of route 41 east of the town and of the Ad Halom ramps
rails_ = []
for r in roads:
    if r[0] < 7.9 or r[2] & 58 or not r[2] & 1: continue
    for a, c in zip(r[3], r[3][1:]):
        L_ = math.dist(a, c); gx_, gz_ = (a[0] + c[0]) / 2, (a[1] + c[1]) / 2
        if L_ < 4 or not ((2090 < gx_ < 3300 and -3500 < gz_ < -3300) or (1400 < gx_ < 1900 and 2190 < gz_ < 2620)): continue
        for k in range(int(L_ // 4)):
            for s in (-1, 1):
                o = r[0] / 2 + .9; x, z = a[0] + ((c[0] - a[0]) * (k + .5) * 4 - (c[1] - a[1]) * o * s) / L_, a[1] + ((c[1] - a[1]) * (k + .5) * 4 + (c[0] - a[0]) * o * s) / L_
                if not on_road(x, z, .6): rails_.append([r1(x), r1(z), round(-math.atan2(c[1] - a[1], c[0] - a[0]), 3)])
places['entry'] = {'over': gates_, 'hello': hello_, 'rails': rails_}

print('  t %.1f' % (time.time() - t0_), 'schools')
# ---- schools: a gate in the fence towards the street, hoops along the kerb and shade trees inside the yard ----
def nearest_street(x, z, far=26):
    best = None
    for r, (a, c) in close_by(RG, x, z, far):
        if r[0] < 5.5 or r[2] & 14: continue
        L_ = math.dist(a, c)
        if L_ < 1: continue
        t = max(0, min(1, ((x - a[0]) * (c[0] - a[0]) + (z - a[1]) * (c[1] - a[1])) / L_ ** 2)); d = math.hypot(x - a[0] - (c[0] - a[0]) * t, z - a[1] - (c[1] - a[1]) * t)
        if d < far and (best is None or d < best[0]): best = (d, r, a, c)
    return best
on_road(0, 0)
sg_, hoops_, shade_ = [], [], []
pitch_ = [a[1] for a in areas if a[0] == 'pitch']
for gk, poly, gname in grounds:
    if gk != 7 or len(poly) < 4 or area_of(poly) < 900: continue
    cands = []
    for a, c in zip(poly, poly[1:] + poly[:1]):
        L_ = math.dist(a, c)
        for k in range(1, int(L_ // 4)):
            x, z = a[0] + (c[0] - a[0]) * k * 4 / L_, a[1] + (c[1] - a[1]) * k * 4 / L_
            if L_ - k * 4 < 4: continue
            b = nearest_street(x, z)
            if not b or b[0] < b[1][0] / 2 + 1.5 or built(x, z, 3): continue
            d_ = min((math.dist((x, z), g_c) for g_c in [centre(list(zip(q[3][::2], q[3][1::2]))) for q in places['gen'] if q[0] == 's'] if inside(*g_c, poly)), default=40)
            cands.append((b[0] - b[1][0] / 2 + d_ * .25, x, z, (c[0] - a[0]) / L_, (c[1] - a[1]) / L_, b))
    if not cands: continue
    _, x, z, tx, tz, b = min(cands, key=lambda q: q[0]); n = (-tz, tx)
    if inside(x + n[0] * 1.5, z + n[1] * 1.5, poly): n = (tz, -tx)
    name = gname or next((q[2] for q in places['gen'] if q[0] == 's' and q[2] and inside(*centre(list(zip(q[3][::2], q[3][1::2]))), poly)), '')
    sg_.append([r1(x), r1(z), round(n[0], 3), round(n[1], 3), name, len(sg_)])
    _, r, a, c = b; L_ = math.dist(a, c); ux, uz = (c[0] - a[0]) / L_, (c[1] - a[1]) / L_; side = 1 if (x - a[0]) * -uz + (z - a[1]) * ux > 0 else -1; t0 = (x - a[0]) * ux + (z - a[1]) * uz
    for k in range(-7, 8):
        if abs(k) == 1 and len(sg_) % 2: continue
        t = t0 + k * 2.6
        if not 4 < t < L_ - 4: continue
        q = (a[0] + ux * t - uz * side * (r[0] / 2 + .75), a[1] + uz * t + ux * side * (r[0] / 2 + .75))
        if not on_road(*q, .3) and not built(*q, 1): hoops_.append([r1(q[0]), r1(q[1]), round(-math.atan2(uz, ux), 3)])
    for a, c in zip(poly, poly[1:] + poly[:1]):
        L_ = math.dist(a, c)
        if L_ < 12: continue
        m_ = (-(c[1] - a[1]) / L_, (c[0] - a[0]) / L_)
        if not inside((a[0] + c[0]) / 2 + m_[0] * 2, (a[1] + c[1]) / 2 + m_[1] * 2, poly): m_ = (-m_[0], -m_[1])
        for k in range(1, int(L_ // 10) + 1):
            q = (a[0] + (c[0] - a[0]) * k * 10 / L_ + m_[0] * 3.6, a[1] + (c[1] - a[1]) * k * 10 / L_ + m_[1] * 3.6)
            if inside(*q, poly) and math.dist(q, (x, z)) > 7 and not built(*q, 3.5) and not on_road(*q, 2) and not any(inside(*q, p_) or near_line(*q, p_ + p_[:1], 2) for p_ in pitch_) and not any(math.dist(q, t_[:2]) < t_[2] for t_ in places['noTrees']) and all(math.dist(q, s_) > 7 for s_ in shade_[-400:]): shade_.append((r1(q[0]), r1(q[1])))
places['school'] = {'gates': sg_, 'hoops': hoops_, 'trees': flatp(shade_)}
print('port', {k: len(v) for k, v in port.items()}); print('entries', len(gates_), 'welcome', len(hello_), 'rails', len(rails_)); print('school gates', len(sg_), 'hoops', len(hoops_), 'trees', len(shade_))
print('  t %.1f' % (time.time() - t0_), 'end')
