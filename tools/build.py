"""Turns the raw download into map-data.js (global, light) and tiles/*.js (streamed).
usage: python build.py <cache-folder> <project-folder>"""
import array, base64, glob, hashlib, json, math, os, struct, sys, zlib

CACHE, OUT = sys.argv[1], sys.argv[2]
E = json.load(open(CACHE + '/osm.json', encoding='utf-8'))['elements']
LAT0, LON0 = 31.7977, 34.6496
KX, KY = 111320 * math.cos(math.radians(LAT0)), 110950
TILE, STEP = 400, 25

def P(g): return (round((g['lon'] - LON0) * KX, 1), round(-(g['lat'] - LAT0) * KY, 1))
def flat(p): return [v for q in p for v in q]
def inside(x, z, p):
    r = False
    for i in range(len(p)):
        a, c = p[i], p[i - 1]
        if (a[1] > z) != (c[1] > z) and x < a[0] + (z - a[1]) / (c[1] - a[1]) * (c[0] - a[0]): r = not r
    return r
def area_of(p): return abs(sum(p[i][0] * p[i - 1][1] - p[i - 1][0] * p[i][1] for i in range(len(p)))) / 2
def centre(p): return (sum(a for a, _ in p) / len(p), sum(b for _, b in p) / len(p))
def simp(pts, eps):
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]; dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz)
    best, bi = -1, 0
    for i in range(1, len(pts) - 1):
        p = pts[i]
        d = abs(dx * (p[1] - a[1]) - dz * (p[0] - a[0])) / L if L > .01 else math.hypot(p[0] - a[0], p[1] - a[1])
        if d > best: best, bi = d, i
    if best <= eps: return [a, b]
    return simp(pts[:bi + 1], eps)[:-1] + simp(pts[bi:], eps)
def simp_keep(pts, eps, keep):
    """simplify, but never drop a point shared with another road (a junction)"""
    out, start = [], 0
    for i in range(1, len(pts)):
        if i == len(pts) - 1 or pts[i] in keep:
            part = simp(pts[start:i + 1], eps)
            out += part if not out else part[1:]
            start = i
    return out or pts
def ring(pts, eps):
    """closed way -> open simplified ring, or None"""
    p = pts[:-1] if pts[0] == pts[-1] else pts
    if len(p) < 3: return None
    q = simp(p + [p[0]], eps)[:-1]
    return q if len(q) >= 3 else (p if len(p) >= 3 else None)
def stitch(parts):
    parts = [list(p) for p in parts if len(p) > 1]
    rings = []
    while parts:
        cur = parts.pop()
        grew = True
        while cur[0] != cur[-1] and grew:
            grew = False
            for i, q in enumerate(parts):
                if q[0] == cur[-1]: cur += q[1:]
                elif q[-1] == cur[-1]: cur += q[::-1][1:]
                else: continue
                del parts[i]; grew = True; break
        rings.append(cur)
    return rings

WIDTH = {'motorway': 16, 'trunk': 14, 'primary': 13, 'secondary': 11, 'tertiary': 9, 'residential': 7, 'unclassified': 7,
         'living_street': 6, 'service': 4, 'road': 6, 'motorway_link': 8, 'trunk_link': 8, 'primary_link': 7, 'secondary_link': 7,
         'tertiary_link': 6, 'pedestrian': 5, 'footway': 2, 'path': 2, 'cycleway': 2, 'steps': 2, 'track': 3}

def area_kind(t):
    if t.get('natural') == 'water' or t.get('leisure') in ('swimming_pool',) or t.get('waterway') == 'riverbank': return 'water'
    if t.get('natural') in ('beach', 'sand'): return 'sand'
    if t.get('amenity') == 'parking': return 'parking'
    if t.get('leisure') in ('park', 'garden', 'playground', 'dog_park') or t.get('landuse') in ('grass', 'forest', 'recreation_ground', 'village_green', 'cemetery', 'meadow') or t.get('natural') in ('wood', 'scrub', 'grassland'): return 'park'
    if t.get('leisure') in ('pitch', 'stadium', 'track'): return 'pitch'
    if t.get('man_made') in ('breakwater', 'pier', 'groyne'): return 'pier'
    if t.get('landuse') in ('industrial', 'harbour', 'port'): return 'industrial'
    if t.get('landuse') in ('commercial', 'retail') or t.get('place') == 'square' or (t.get('highway') and t.get('area') == 'yes'): return 'plaza'
    if t.get('public_transport') == 'platform' or t.get('railway') == 'platform': return 'plaza'
    return None

zones = [[P(g) for g in e['geometry']] for e in E if e['type'] == 'way' and e.get('tags', {}).get('landuse') in ('industrial', 'harbour', 'port')]
roads, blds, areas, points, coast, hoods, pois, boundary = [], [], [], [], [], [], {}, []
src_roads, out_roads, skipped = 0, 0, {}

def add_building(t, outer, holes, ident):
    p = ring(outer, .6)
    if not p: return
    levels = height = None
    try: height = float(t['height'].split()[0])
    except Exception: pass
    try: levels = float(t['building:levels'])
    except Exception: pass
    blds.append({'t': t, 'p': p, 'holes': [h for h in (ring(x, .6) for x in holes) if h],
                 'h': height or (levels * 3.1 if levels else None), 'id': ident})

uses = {}
for e in E:
    if e['type'] == 'way' and e.get('tags', {}).get('highway') in WIDTH:
        for q in {P(g) for g in e.get('geometry', []) if g}: uses[q] = uses.get(q, 0) + 1
junctions = {q for q, n in uses.items() if n > 1}
road_of_way = {}

for e in E:
    t = e.get('tags', {})
    name = t.get('name:he') or t.get('name') or ''
    if name and any(k in t for k in ('amenity', 'tourism', 'shop', 'leisure', 'railway')):
        if e['type'] == 'node': c = P(e)
        else:
            g = e.get('geometry') or [p for m in e.get('members', []) for p in (m.get('geometry') or []) if p]
            c = centre([P(x) for x in g if x]) if g else None
        if c: pois.setdefault(name, [name, round(c[0]), round(c[1])])
    if e['type'] == 'node':
        c = P(e)
        if 'place' in t: hoods.append([name, c[0], c[1]])
        kind = t.get('highway') if t.get('highway') in ('traffic_signals', 'crossing', 'bus_stop', 'street_lamp') else 'tree' if t.get('natural') == 'tree' else 'station' if t.get('railway') == 'station' else None
        if kind: points.append([kind, c[0], c[1]])
        continue
    if e['type'] == 'relation':
        if t.get('boundary') == 'administrative':
            boundary = stitch([[P(x) for x in m['geometry'] if x] for m in e['members'] if m.get('geometry') and m.get('role') != 'inner'])
            continue
        parts = {'outer': [], 'inner': []}
        for m in e.get('members', []):
            if m.get('geometry'): parts['inner' if m.get('role') == 'inner' else 'outer'].append([P(x) for x in m['geometry'] if x])
        outers = [r for r in stitch(parts['outer']) if r[0] == r[-1]]
        inners = [r for r in stitch(parts['inner']) if r[0] == r[-1]]
        kind = area_kind(t)
        for i, o in enumerate(outers):
            holes = [h for h in inners if inside(h[0][0], h[0][1], o)]
            if 'building' in t: add_building(t, o, holes, e['id'] * 10 + i)
            elif kind:
                p = ring(o, 1)
                if p: areas.append([kind, p, [h for h in (ring(x, 1) for x in holes) if h]])
        continue
    g = e.get('geometry')
    if not g: continue
    pts = [P(x) for x in g if x]
    closed = len(pts) > 3 and pts[0] == pts[-1]
    if t.get('natural') == 'coastline': coast.append(pts); continue
    if 'building' in t: add_building(t, pts, [], e['id']); continue
    h = t.get('highway')
    if h and t.get('area') != 'yes':
        if h not in WIDTH: skipped[h] = skipped.get(h, 0) + 1; continue
        src_roads += 1; out_roads += 1
        flags = 0
        p = pts
        if t.get('oneway') == '-1': p = pts[::-1]; flags |= 1
        elif t.get('oneway') == 'yes' or t.get('junction') == 'roundabout' or h == 'motorway': flags |= 1
        if t.get('bridge') and t['bridge'] != 'no': flags |= 2
        if t.get('tunnel') and t['tunnel'] != 'no': flags |= 4
        if t.get('junction') == 'roundabout': flags |= 32
        if h == 'cycleway' or t.get('bicycle') == 'designated' and WIDTH[h] == 2: flags |= 64
        road_of_way[e['id']] = (len(roads), -1 if t.get('oneway') == '-1' else 1)
        roads.append([WIDTH[h], name, flags, simp_keep(p, .5, junctions)])
        continue
    if t.get('railway') in ('rail', 'light_rail', 'siding'):
        roads.append([3, '', 8 | (2 if t.get('bridge') else 0), simp(pts, .5)]); continue
    kind = area_kind(t)
    if kind and closed:
        p = ring(pts, 1)
        if p: areas.append([kind, p, []])
    elif kind == 'pier': roads.append([4, '', 16, simp(pts, .5)])

# coastline: join directed pieces and keep the longest north-south chain
chains = [c[:] for c in coast]; merged = True
while merged:
    merged = False
    for i, a in enumerate(chains):
        for j, b in enumerate(chains):
            if i != j and a[-1] == b[0]:
                chains[i] = a + b[1:]; del chains[j]; merged = True; break
        if merged: break
main = max(chains, key=lambda c: max(p[1] for p in c) - min(p[1] for p in c))
main = simp(main, 1.5)
sea = main + [(-12000, main[-1][1]), (-12000, main[0][1])]

# ---- buildings that only Overture knows (Microsoft satellite detection) ----
EXTRA = json.load(open(CACHE + '/extra.json', encoding='utf-8'))['elements']
town = max(boundary, key=len)
def cell(x, z): return (int(x // 60), int(z // 60))
have = {}
for b in blds: have.setdefault(cell(*centre(b['p'])), []).append(b['p'])
def covered(x, z):
    i, j = cell(x, z)
    return any(inside(x, z, p) for a in (-1, 0, 1) for c in (-1, 0, 1) for p in have.get((i + a, j + c), []))
added = 0
for n, f in enumerate(json.load(open(CACHE + '/overture_building.geojson', encoding='utf-8'))['features']):
    pr, g = f['properties'], f['geometry']
    if pr['sources'][0]['dataset'] == 'OpenStreetMap' or g['type'] != 'Polygon': continue
    p = ring([P({'lon': lo, 'lat': la}) for lo, la in g['coordinates'][0]], .6)
    if not p or area_of(p) < 25: continue
    cx, cz = centre(p)
    if not inside(cx, cz, town) or covered(cx, cz): continue
    t = {'building': 'yes'}
    blds.append({'t': t, 'p': p, 'holes': [], 'h': pr.get('height') or (pr['num_floors'] * 3.1 if pr.get('num_floors') else None), 'id': 9000000000 + n})
    added += 1

# height estimate for unmapped buildings: neighbours with mapped heights, else footprint
known = {}
for b in blds:
    b['c'] = centre(b['p'])
    if b['h']: known.setdefault((int(b['c'][0] // 150), int(b['c'][1] // 150)), []).append(b['h'])
stats = {'mapped': 0, 'neighbours': 0, 'footprint': 0}
for b in blds:
    t, p, (cx, cz) = b['t'], b['p'], b['c']
    ar = area_of(p); kind = t.get('building')
    r = int(hashlib.md5(str(b['id']).encode()).hexdigest()[:4], 16)
    low = kind in ('house', 'detached', 'semidetached_house', 'kindergarten', 'shed', 'garage', 'roof', 'hut', 'service', 'synagogue')
    industrial = kind in ('industrial', 'warehouse', 'manufacture', 'hangar') or any(inside(cx, cz, z) for z in zones)
    h = b['h']
    if h: stats['mapped'] += 1
    else:
        k = (int(cx // 150), int(cz // 150))
        near = sorted(v for i in (-1, 0, 1) for j in (-1, 0, 1) for v in known.get((k[0] + i, k[1] + j), []))
        if len(near) >= 3 and ar > 180 and not low and not industrial:
            h = near[len(near) // 2] + (r % 3 - 1) * 3.1; stats['neighbours'] += 1
        else:
            stats['footprint'] += 1
            h = 4 + r % 3 if ar < 90 or low else 6 + r % 6 if industrial else 9.3 + r % 5 * 3.1
    h = max(3, h)
    if t.get('amenity') == 'place_of_worship' or kind in ('synagogue', 'church', 'mosque') or 'religion' in t: cat = 6
    elif industrial or kind == 'roof': cat = 4
    elif kind in ('school', 'kindergarten', 'university', 'public', 'townhall', 'fire_station', 'train_station', 'civic', 'hospital', 'sports_hall') or t.get('amenity') in ('school', 'kindergarten', 'library', 'townhall', 'community_centre', 'police', 'hospital', 'college', 'university'): cat = 5
    elif kind == 'office' or 'office' in t or (h >= 36 and kind in ('commercial', 'retail')): cat = 3
    elif h >= 36: cat = 14  # Ashdod's towers are mostly homes: light walls and balconies, not glass
    elif kind in ('retail', 'commercial', 'supermarket') or 'shop' in t: cat = 2
    elif kind in ('house', 'detached', 'semidetached_house', 'bungalow') or (kind == 'yes' and h < 9): cat = 1
    else: cat = 0
    b['h'], b['cat'] = round(h, 1), cat

# ---- public buildings: from the building itself, the grounds it stands in, or a mall / hall mapped there ----
SCHOOL, KINDER, WORSHIP, MALL, MEDICAL, CIVIC = 7, 8, 9, 10, 11, 12
KIND = {'school': SCHOOL, 'college': SCHOOL, 'university': SCHOOL, 'kindergarten': KINDER, 'childcare': KINDER,
        'place_of_worship': WORSHIP, 'synagogue': WORSHIP, 'church': WORSHIP, 'mosque': WORSHIP,
        'hospital': MEDICAL, 'clinic': MEDICAL, 'townhall': CIVIC, 'library': CIVIC, 'community_centre': CIVIC, 'police': CIVIC,
        'fire_station': CIVIC, 'courthouse': CIVIC, 'arts_centre': CIVIC, 'theatre': CIVIC, 'museum': CIVIC, 'civic': CIVIC, 'public': CIVIC, 'mall': MALL}
def names_of(t): return t.get('name:he') or t.get('name') or ''
def outline(e): return [P(g) for g in e.get('geometry', []) if g]
grounds = []
for e in E + EXTRA:
    t = e.get('tags', {})
    k = KIND.get(t.get('amenity')) or KIND.get(t.get('shop')) or KIND.get(t.get('tourism'))
    if not k: continue
    if e['type'] == 'way' and 'building' not in t:
        p = outline(e)
        if len(p) > 3 and p[0] == p[-1]: grounds.append((k, p[:-1], names_of(t)))
for b in blds:
    t = b['t']
    k = KIND.get(t.get('amenity')) or KIND.get(t.get('building')) or KIND.get(t.get('shop')) or KIND.get(t.get('tourism'))
    name = None
    if not k:
        for gk, poly, gname in grounds:
            if inside(b['c'][0], b['c'][1], poly): k, name = gk, gname; break
    if k:
        b['cat'] = k
        low = {SCHOOL: 9.6, KINDER: 4.2, WORSHIP: 7.5}.get(k)
        if low and not (t.get('height') or t.get('building:levels')): b['h'] = min(b['h'], low)
        if name and not names_of(t) and k in (MALL, CIVIC, MEDICAL): b['t'] = dict(t, name=name)
# a named hall or mall that is only a point goes to the building at (or next to) that point
spots = []
for e in E + EXTRA:
    t = e.get('tags', {})
    k = KIND.get(t.get('amenity')) or KIND.get(t.get('shop')) or KIND.get(t.get('tourism'))
    if k in (MALL, CIVIC, MEDICAL) and names_of(t):
        c = P(e) if e['type'] == 'node' else centre(outline(e)) if e.get('geometry') else None
        if c: spots.append((k, c, names_of(t)))
for k, (x, z), name in spots:
    near = [b for b in blds if abs(b['c'][0] - x) < 60 and abs(b['c'][1] - z) < 60]
    if not near or any(names_of(b['t']) == name for b in near): continue
    hit = [b for b in near if inside(x, z, b['p'])]
    best = hit[0] if hit else min(near, key=lambda b: math.dist(b['c'], (x, z)) - min(area_of(b['p']), 2000) / 100)
    best['cat'] = k; best['t'] = dict(best['t'], name=name)

exec(open(__file__.replace('build.py', 'places.py'), encoding='utf-8').read())
exec(open(__file__.replace('build.py', 'streets.py'), encoding='utf-8').read())
exec(open(__file__.replace('build.py', 'city.py'), encoding='utf-8').read())

# extent of the world
allpts = [q for r in roads for q in r[3]] + [q for b in blds for q in b['p']] + [q for r in boundary for q in r]
x0 = math.floor((min(q[0] for q in allpts) - 200) / TILE) * TILE; x1 = math.ceil((max(q[0] for q in allpts) + 200) / TILE) * TILE
z0 = math.floor((min(q[1] for q in allpts) - 200) / TILE) * TILE; z1 = math.ceil((max(q[1] for q in allpts) + 200) / TILE) * TILE

# ---- elevation ----
def png(path):
    d = open(path, 'rb').read(); i, idat = 8, b''
    while i < len(d):
        n = struct.unpack('>I', d[i:i + 4])[0]; typ = d[i + 4:i + 8]; body = d[i + 8:i + 8 + n]
        if typ == b'IHDR': w, h, depth, ct = struct.unpack('>IIBB', body[:10]); assert depth == 8 and ct in (2, 6); bpp = 3 if ct == 2 else 4
        if typ == b'IDAT': idat += body
        i += 12 + n
    raw = zlib.decompress(idat); stride = w * bpp; prev = bytearray(stride); rows = []
    for y in range(h):
        f = raw[y * (stride + 1)]; line = bytearray(raw[y * (stride + 1) + 1:(y + 1) * (stride + 1)])
        for x in range(stride):
            a = line[x - bpp] if x >= bpp else 0; b = prev[x]; c = prev[x - bpp] if x >= bpp else 0
            if f == 1: line[x] = (line[x] + a) & 255
            elif f == 2: line[x] = (line[x] + b) & 255
            elif f == 3: line[x] = (line[x] + (a + b) // 2) & 255
            elif f == 4:
                p = a + b - c; pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                line[x] = (line[x] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        rows.append(line); prev = line
    return rows, bpp
Z = json.load(open(CACHE + '/dem/meta.json'))['z']
dem = {}
def elevation(x, z):
    lon, lat = LON0 + x / KX, LAT0 - z / KY
    n = 2 ** Z
    fx = (lon + 180) / 360 * n * 256 - .5
    fy = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n * 256 - .5
    def px(i, j):
        key = (i // 256, j // 256)
        if key not in dem:
            path = f'{CACHE}/dem/{key[0]}_{key[1]}.png'
            dem[key] = png(path) if os.path.exists(path) else None
        if not dem[key]: return 0
        rows, bpp = dem[key]; o = (i % 256) * bpp; row = rows[j % 256]
        return row[o] * 256 + row[o + 1] + row[o + 2] / 256 - 32768
    i, j = int(fx // 1), int(fy // 1); u, v = fx - i, fy - j
    return (px(i, j) * (1 - u) + px(i + 1, j) * u) * (1 - v) + (px(i, j + 1) * (1 - u) + px(i + 1, j + 1) * u) * v

nx, nz = (x1 - x0) // STEP + 1, (z1 - z0) // STEP + 1
grid_ = [x0, z0, nx, nz, STEP, Z]; saved_ = CACHE + '/ground.json'   # smoothed ground, the same in every build
H = json.load(open(saved_)) if os.path.exists(saved_) else None
if H and H['grid'] == grid_: H = H['H']
else:
    H = [[elevation(x0 + i * STEP, z0 + j * STEP) for i in range(nx)] for j in range(nz)]
    for _ in range(2):   # the radar data includes some roof noise
        H = [[sum(H[min(nz - 1, max(0, j + b))][min(nx - 1, max(0, i + a))] for a in (-1, 0, 1) for b in (-1, 0, 1)) / 9 for i in range(nx)] for j in range(nz)]
    json.dump({'grid': grid_, 'H': H}, open(saved_, 'w'))
fix_coast(H, main)   # see promenade.py
for poly_, m_ in flats:   # stadium grounds are level
    bx0, bx1, bz0, bz1 = min(q[0] for q in poly_) - m_, max(q[0] for q in poly_) + m_, min(q[1] for q in poly_) - m_, max(q[1] for q in poly_) + m_
    pick_ = [(j, i) for j in range(nz) if bz0 < z0 + j * STEP < bz1 for i in range(nx) if bx0 < x0 + i * STEP < bx1
             and (inside(x0 + i * STEP, z0 + j * STEP, poly_) or near_line(x0 + i * STEP, z0 + j * STEP, poly_ + poly_[:1], m_))]
    if not pick_: continue   # smaller than the 25 m grid
    mean_ = sum(H[j][i] for j, i in pick_) / len(pick_)
    print('levelled', len(pick_), 'points, was %.1f..%.1f m' % (min(H[j][i] for j, i in pick_), max(H[j][i] for j, i in pick_)))
    for j, i in pick_: H[j][i] = mean_
mould(H)   # lake, amphitheatre, courts and fortress, see metzuda.py
shore = set()   # grid points right by the water are lowered, the beach is drawn over them
for a, c in zip(main, main[1:]):
    n = int(math.dist(a, c) / 10) + 1
    for k in range(n + 1):
        x, z = a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n
        gi, gj = round((x - x0) / STEP), round((z - z0) / STEP)
        for di in (-1, 0, 1):
            for dj in (-1, 0, 1):
                if math.hypot(x0 + (gi + di) * STEP - x, z0 + (gj + dj) * STEP - z) < 24: shore.add((gj + dj, gi + di))
heights = array.array('h')
for j in range(nz):
    z = z0 + j * STEP
    xs = sorted(a[0] + (z - a[1]) / (c[1] - a[1]) * (c[0] - a[0]) for a, c in zip(sea, sea[-1:] + sea[:-1]) if (a[1] > z) != (c[1] > z))
    for i in range(nx):
        x = x0 + i * STEP
        in_sea = sum(1 for v in xs if v > x) % 2 == 1
        heights.append(-15 if in_sea or (j, i) in shore else int(round(max(.4, H[j][i]) * 10)))

# ---- tiles ----
def key(x, z): return f'{int(x // TILE)}_{int(z // TILE)}'
tiles = {}
def tile(k): return tiles.setdefault(k, {'b': [], 'p': []})
for b in blds:
    t = b['t']
    tile(key(*b['c']))['b'].append([b['h'], flat(b['p']), b['cat'], t.get('name:he') or t.get('name') or ''] + ([[flat(h) for h in b['holes']]] if b['holes'] else []))
for kind, x, z in points: tile(key(x, z))['p'].append([kind, x, z])

def put(x, z, field, value): tile(key(x, z)).setdefault(field, []).append(value)
# ---- house numbers ----
numbers = 0
for b in blds:
    n = b['t'].get('addr:housenumber')
    if n: put(*b['c'], 'n', [round(b['c'][0], 1), round(b['c'][1], 1), n[:6]]); numbers += 1
for e in EXTRA:
    n = e.get('tags', {}).get('addr:housenumber')
    if n and e['type'] == 'node': put(*P(e), 'n', [*P(e), n[:6]]); numbers += 1
# ---- shop signs: real business names (only storefront kinds, confident entries) ----
FRONT = ('restaurant', 'food', 'store', 'shop', 'cafe', 'bar', 'bakery', 'pharmacy', 'bank', 'gym', 'salon', 'beauty', 'eatery', 'supermarket', 'dealer', 'dental', 'clinic', 'shopping')
shops, seen = 0, set()
for f in json.load(open(CACHE + '/overture_place.geojson', encoding='utf-8'))['features']:
    pr = f['properties']; cat = pr.get('basic_category') or ''
    name = ((pr.get('names') or {}).get('primary') or '').strip()
    if pr.get('confidence', 0) < .75 or not 2 <= len(name) <= 30 or not any(w in cat for w in FRONT): continue
    lo, la = f['geometry']['coordinates']; x, z = P({'lon': lo, 'lat': la})
    k = (name, int(x // 80), int(z // 80))
    if k in seen or not inside(x, z, town): continue
    seen.add(k)
    group = 0 if any(w in cat for w in ('restaurant', 'food', 'cafe', 'bar', 'bakery', 'eatery')) else 1 if any(w in cat for w in ('bank',)) else 2 if any(w in cat for w in ('pharmacy', 'dental', 'clinic')) else 3 if any(w in cat for w in ('beauty', 'salon', 'gym')) else 4
    put(x, z, 's', [x, z, name, group]); shops += 1
# ---- fences and walls, as mapped, plus the fences around school yards ----
fences = 0
def fence_line(p, kind):
    global fences
    for a, c in zip(p, p[1:]):
        L = math.dist(a, c)
        for i in range(int(L // 3)):
            x, z = a[0] + (c[0] - a[0]) * (i + .5) * 3 / L, a[1] + (c[1] - a[1]) * (i + .5) * 3 / L
            if kind == 2 and any(abs(x - g[0]) < 4.2 and abs(z - g[1]) < 4.2 and math.dist((x, z), g[:2]) < 4.2 for g in places['school']['gates']): continue   # the gate
            put(x, z, 'f', [round(x, 1), round(z, 1), round(-math.atan2(c[1] - a[1], c[0] - a[0]), 2), kind]); fences += 1
for e in EXTRA:
    b = e.get('tags', {}).get('barrier')
    if b and e['type'] == 'way': fence_line(outline(e), 0 if b in ('fence', 'hedge') else 1)
for k, poly, _ in grounds:
    if k in (SCHOOL, KINDER): fence_line(poly + poly[:1], 2 if k == SCHOOL else 0)
# ---- landmarks seen from far away ----
marks = {'crane': [], 'chimney': [], 'tank': [], 'silo': [], 'lighthouse': [], 'art': [], 'monument': [], 'ruins': []}
done = set()
for e in E + EXTRA:
    t = e.get('tags', {})
    k = {'crane': 'crane', 'chimney': 'chimney', 'storage_tank': 'tank', 'silo': 'silo', 'lighthouse': 'lighthouse'}.get(t.get('man_made'))
    if not k: k = 'art' if t.get('tourism') == 'artwork' else 'monument' if t.get('historic') in ('memorial', 'monument') else 'ruins' if t.get('historic') in ('ruins', 'archaeological_site') else None
    if not k or (e['type'], e.get('id')) in done: continue
    done.add((e['type'], e.get('id')))
    if e.get('id') == 238402362: continue   # the fortress has its own model
    p = [P(e)] if e['type'] == 'node' else outline(e) if e['type'] == 'way' else [P(g) for m in e.get('members', []) for g in (m.get('geometry') or []) if g]
    if not p: continue
    c = centre(p)
    if k == 'ruins': marks[k].append(flat(p if len(p) > 1 else [(c[0] - 10, c[1]), (c[0] + 10, c[1])]))
    else:
        r = max(math.dist(c, q) for q in p)
        marks[k] += [round(c[0], 1), round(c[1], 1), round(r, 1)]
os.makedirs(OUT + '/tiles', exist_ok=True)
for f in glob.glob(OUT + '/tiles/t_*.js'): os.remove(f)
for k, v in tiles.items():
    open(f'{OUT}/tiles/t_{k}.js', 'w', encoding='utf-8').write(f'TILE("{k}",' + json.dumps(v, ensure_ascii=False, separators=(',', ':')) + ');')
# ---- real bus routes: which roads each mapped line drives, and in which direction ----
bus, route_refs = {}, []
for rel in json.load(open(CACHE + '/routes.json', encoding='utf-8'))['elements']:
    ways = [(m['ref'], [(g['lat'], g['lon']) for g in m['geometry'] if g]) for m in rel['members'] if m['type'] == 'way' and m.get('geometry') and not m.get('role', '').startswith('platform')]
    rid = len(route_refs); route_refs.append(rel.get('tags', {}).get('ref', ''))
    for i, (wid, g) in enumerate(ways):
        if wid not in road_of_way: continue
        nxt = ways[i + 1][1] if i + 1 < len(ways) else []
        prv = ways[i - 1][1] if i else []
        if g[-1] in (nxt[:1] + nxt[-1:]): d = 1
        elif g[0] in (nxt[:1] + nxt[-1:]): d = -1
        elif g[0] in (prv[:1] + prv[-1:]): d = 1
        elif g[-1] in (prv[:1] + prv[-1:]): d = -1
        else: continue
        road, sign = road_of_way[wid]
        lists = bus.setdefault(road, [[], []])
        side = 0 if d * sign > 0 else 1
        if rid not in lists[side]: lists[side].append(rid)
def of_kind(k): return [v for kind, x, z in points if kind == k for v in (x, z)]
data = {'rounds': rounds, 'medians': medians, 'places': places, 'marks': marks, 'bus': bus, 'routes': route_refs, 'signals': of_kind('traffic_signals'), 'crossings': of_kind('crossing'), 'stops': of_kind('bus_stop'), 'origin': [LAT0, LON0], 'bounds': [x0, z0, x1, z1], 'step': STEP, 'tile': TILE,
        'terrain': base64.b64encode(heights.tobytes()).decode(),
        'boundary': [flat(simp(r, 5)) for r in boundary], 'coast': flat(main),
        'roads': [[w, n, f, flat(p)] for w, n, f, p in roads],
        'areas': [[k, flat(p)] + ([[flat(x) for x in h]] if h else []) for k, p, h in areas],
        'tiles': sorted(tiles), 'pois': list(pois.values()), 'hoods': hoods}
open(OUT + '/map-data.js', 'w', encoding='utf-8').write('window.MAP=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';')

# ---- report ----
def length(p): return sum(math.dist(a, b) for a, b in zip(p, p[1:])) / 1000
src_km = sum(length([P(g) for g in e['geometry']]) for e in E if e['type'] == 'way' and e.get('tags', {}).get('highway') in WIDTH and e['tags'].get('area') != 'yes' and 'building' not in e['tags'])
print('road ways osm/game', src_roads, out_roads, ' km osm %.1f game %.1f' % (src_km, sum(length(r[3]) for r in roads if not r[2] & 8 and r[1] is not None)))
print('not drawn (not built yet in reality):', skipped)
print('rail km %.1f' % sum(length(r[3]) for r in roads if r[2] & 8))
print('overture buildings added', added, 'house numbers', numbers, 'shop signs', shops, 'fence pieces', fences, 'public', {k: sum(b['cat'] == k for b in blds) for k in range(7, 13)})
print('places', {k: len(v) for k, v in places.items()})
print('marks', {k: len(v) // (1 if k == 'ruins' else 3) for k, v in marks.items()})
print('bus routes', len(route_refs), 'lines', len(set(route_refs)), 'roads served', len(bus))
print('buildings', len(blds), stats)
print('areas', len(areas), {k: sum(a[0] == k for a in areas) for k in {a[0] for a in areas}})
print('points', {k: sum(a[0] == k for a in points) for k in {a[0] for a in points}})
print('oneway', sum(1 for r in roads if r[2] & 1), 'bridge', sum(1 for r in roads if r[2] & 2), 'tunnel', sum(1 for r in roads if r[2] & 4))
land = [v / 10 for v in heights if v > 0]
print('terrain %dx%d  max %.1f m  mean %.1f m' % (nx, nz, max(land), sum(land) / len(land)))
print('boundary rings', len(boundary), 'bounds', x0, z0, x1, z1, 'tiles with data', len(tiles), 'hoods', len(hoods), [h[0] for h in hoods])
import subprocess; subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'centers.py'), OUT], check=True)   # K Towers, City Mall, Safra park quarter
