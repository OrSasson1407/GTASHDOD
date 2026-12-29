# The rest of the city: every building that has no model of its own gets the look of its quarter.
# The looks were read by eye from street level views, quarter by quarter; footprints are from the map.
# Heights that nobody mapped are estimates, kept inside the range seen in that quarter.
# Categories 19+ are described in city.js.
BLOCK_TAN, BLOCK_STAIR, BLOCK_CREAM, TOWER_WHITE, BLOCK_GABLE, STONE_SHAFT, PODIUM, MARINA, BLOCK_WIDE, TOWER_SAND = range(19, 29)
COT_WHITE, COT_STONE, COT_TILE, VILLA, WORKSHOP, HALL, SHED, CENTRE, BLOCK_BOW = range(29, 38)
# quarter: (kinds of block, kind of high building, low, high, kind of house, largest footprint of a house)
LOOK = {
    "רובע א'": ((BLOCK_TAN, BLOCK_TAN, BLOCK_WIDE), BLOCK_TAN, 12.4, 24.8, COT_TILE, 210),
    "רובע ב'": ((BLOCK_TAN, BLOCK_TAN, BLOCK_BOW), BLOCK_TAN, 12.4, 24.8, COT_TILE, 230),
    "רובע ג'": ((BLOCK_TAN, BLOCK_BOW, BLOCK_CREAM), BLOCK_TAN, 12.4, 18.6, COT_TILE, 130),
    "רובע ד'": ((BLOCK_TAN, BLOCK_TAN, BLOCK_WIDE), STONE_SHAFT, 12.4, 21.7, COT_TILE, 230),
    "רובע ה'": ((BLOCK_STAIR, BLOCK_STAIR, BLOCK_TAN), BLOCK_WIDE, 12.4, 18.6, COT_TILE, 230),
    "רובע ו'": ((BLOCK_TAN, BLOCK_BOW, BLOCK_TAN), BLOCK_BOW, 12.4, 21.7, COT_TILE, 130),
    "רובע ז'": ((BLOCK_CREAM,), BLOCK_CREAM, 15.5, 21.7, COT_WHITE, 130),
    "רובע ח'": ((BLOCK_BOW, BLOCK_CREAM, TOWER_WHITE), TOWER_WHITE, 15.5, 31, COT_WHITE, 180),
    "רובע ט'": ((TOWER_WHITE,), TOWER_WHITE, 12.4, 31, COT_TILE, 450),
    "רובע י'": ((BLOCK_GABLE,), BLOCK_WIDE, 9.3, 12.4, COT_WHITE, 230),
    'רובע י"א': ((BLOCK_WIDE, BLOCK_TAN, BLOCK_BOW), BLOCK_WIDE, 12.4, 24.8, COT_TILE, 450),
    'רובע י"ב': ((STONE_SHAFT,), STONE_SHAFT, 18.6, 27.9, COT_STONE, 230),
    'רובע י"ג': ((TOWER_WHITE,), TOWER_WHITE, 21.7, 34.1, COT_WHITE, 450),
    'רובע י"ד': ((TOWER_WHITE,), TOWER_WHITE, 18.6, 31, COT_WHITE, 800),
    'רובע ט"ו': ((BLOCK_WIDE, TOWER_WHITE), TOWER_WHITE, 9.3, 24.8, VILLA, 1200),
    'רובע ט"ז': ((TOWER_SAND,), TOWER_SAND, 24.8, 58.9, COT_WHITE, 130),
    'רובע הקריה': ((PODIUM, STONE_SHAFT, PODIUM), PODIUM, 24.8, 43.4, COT_WHITE, 130),
    'אזור המרינה': ((BLOCK_WIDE, MARINA), MARINA, 12.4, 90, COT_WHITE, 130),
    'מע"ר צפון': ((BLOCK_WIDE,), 14, 21.7, 40, COT_WHITE, 100),
    'מע"ר דרום': ((BLOCK_WIDE, BLOCK_BOW, BLOCK_TAN), BLOCK_WIDE, 21.7, 40, COT_WHITE, 100),
}
CAT9 = P({'lat': 31.7842, 'lon': 34.6608})      # the park of quarter 9, ringed by high blocks; cottages all around
hood_ = [h for h in hoods if h[0]]
shops_ = [outline(e) for e in E + EXTRA if e['type'] == 'way' and 'building' not in e.get('tags', {}) and e.get('tags', {}).get('landuse') in ('retail', 'commercial')]
shops_ = [p[:-1] for p in shops_ if len(p) > 3]
done_, moved_ = {}, 0
trade_ = {}   # real businesses, to find the small shopping centre of each quarter
for f in json.load(open(CACHE + '/overture_place.geojson', encoding='utf-8'))['features']:
    if f['properties'].get('confidence', 0) < .75 or not any(w in (f['properties'].get('basic_category') or '') for w in ('restaurant', 'food', 'store', 'shop', 'cafe', 'bakery', 'pharmacy', 'bank', 'salon', 'supermarket')): continue
    q = P(dict(zip(('lon', 'lat'), f['geometry']['coordinates']))); trade_.setdefault((int(q[0] // 60), int(q[1] // 60)), []).append(q)
def shops_in(b): return sum(inside(*q, b['p']) for i in (-1, 0, 1) for j in (-1, 0, 1) for q in trade_.get((int(b['c'][0] // 60) + i, int(b['c'][1] // 60) + j), []))
ids_done = set(MAAR) | {b['id'] for b in HOTEL}   # styled one by one in places.py and beach.py
for b in blds:
    t, c, a_ = b['t'], b['c'], area_of(b['p'])
    if b['cat'] not in (0, 1, 4, 14) or b['id'] in ids_done: continue
    if in_(c) or rabin_d(c) < 45: continue                                   # quarter 17 and Rabin boulevard have their own look
    hood = min(hood_, key=lambda h: math.dist(h[1:3], c))[0]
    if 'מרינה' in hood: hood = 'אזור המרינה'
    r = int(hashlib.md5(str(b['id']).encode()).hexdigest()[4:9], 16)
    est = not (t.get('height') or t.get('building:levels'))
    h0 = b['h']
    if t.get('building') == 'roof': b['cat'] = SHED; b['h'] = min(b['h'], 4.5)
    elif 'איתנים' in hood or 'חלוצים' in hood or hood == 'מטרופול' or b['cat'] == 4:
        k = r % 10
        south = 'איתנים' not in hood
        b['cat'] = SHED if a_ < 130 or k < 2 else HALL if a_ > 2500 and k < 8 else WORKSHOP if k < (7 if south else 5) else HALL
        if est: b['h'] = 3.2 if a_ < 45 else 4 + r % 3 * .5 if a_ < 130 else {SHED: 6.5 + r % 4, HALL: 8 + r % 5, WORKSHOP: 6.2 + r % 3 * 3.1}[b['cat']]
    elif hood in LOOK:
        kinds, high, lo_, hi_, house, big = LOOK[hood]
        if b['h'] < 24 and a_ > 200 and (any(inside(*c, p) for p in shops_) or est and shops_in(b) > (3 if a_ < 900 else 4)):
            b['cat'] = CENTRE
            if est: b['h'] = 4.6 if a_ < 500 else 7.8
        elif est and a_ < 45: b['cat'], b['h'] = 1, 3.0
        else:
            small = a_ < big
            if hood == "רובע ט'": small = a_ < (130 if math.dist(c, CAT9) < 230 else 900)
            if hood == "רובע י'" and c[0] > 60: small = a_ < 600; house = COT_TILE       # the eastern half is tiled cottages
            if small and (est or b['h'] < 10):
                b['cat'] = house
                if est: b['h'] = 3.4 if a_ < 70 else (6.2, 6.2, 6.4, 8.9)[r % 4]
            else:
                if est: b['h'] = round(max(lo_, min(hi_, b['h'])) / 3.1) * 3.1
                b['cat'] = high if b['h'] > (28 if hood == 'אזור המרינה' else (hi_ + lo_) / 2 + 3) else kinds[r % len(kinds)]
                if b['h'] < 8: b['cat'] = house
    else: continue
    b['h'] = round(b['h'], 1); moved_ += b['h'] != round(h0, 1)
    done_.setdefault(hood, {}); done_[hood][b['cat']] = done_[hood].get(b['cat'], 0) + 1
print('city: restyled', sum(sum(v.values()) for v in done_.values()), 'heights changed', moved_)
for k_, v_ in done_.items(): print('  ', k_[::-1], dict(sorted(v_.items())))
