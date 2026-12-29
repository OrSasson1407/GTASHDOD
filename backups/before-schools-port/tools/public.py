# Public buildings all over the city: BIG Fashion, schools, community centres, synagogues, services. Executed by places.py after
# promenade.py; drawn by public.js. Floors: OpenStreetMap when it has them, photos for the named ones, otherwise an estimate by type.
built(0, 0)                      # fill the lookup first, so trees and benches still avoid the outlines taken out below
MAAR_IDS = {96648420, 101976162, 189740365, 98483724, 189732282, 98483628, 98483002, 98483024, 189731596, 361968158}   # have their own heights in places.py
PUB = {'court': 546214721, 'fire': 238920067, 'police': 357842696, 'mda': 478476610, 'library': 236834265, 'monart': 101976178, 'museum': 236735359,
       'goldi': 101970230, 'amshalom': 553358841, 'uziel': 543568800, 'avraham': 553337033, 'orot': 546214649, 'shazarA': 331188486, 'shazarB': 331188468,
       'makifD': 547505351, 'sceA': 242363325, 'sceB': 242363323, 'sceC': 242363324, 'kivunim': 709884931, 'advice': 1009234980, 'canada': 236834134,
       'oldPolice': 235184816, 'star': 120796761, 'tet': 547646780, 'station': 96001248, 'stationRoof': 1502665382, 'mall': 100621790, 'kalaniyot': 119760065, 'heroism': 547745318, 'yodAlef': 553358732, 'vav': 235487212, 'bneiBrit': 101267837, 'yodGimel': 119911304, 'nitzanim': 239196738, 'topaz': 237415068, 'mulHair': 236678154}
places['pub'] = {}
def grab(b): blds.remove(b); return flatp(b['p'])
for k_, i_ in PUB.items():
    b = next((b for b in blds if b['id'] == i_), None)
    if not b: print('MISSING public', k_, i_); continue
    flats.append((b['p'], 18))         # the ground grid is 25 m, a smaller margin leaves a slope under the walls
    places['pub'][k_] = grab(b)

BIG_ = {677145419: 1, 677145420: 1, 677145421: 1, 677145423: 2, 677654164: 1, 677654165: 0, 700497509: 1, 700497510: 2, 700497511: 1, 700497512: 2, 1305226202: 1, 1305226204: 1}
big_ = way(634134015)
if big_:
    poly_ = [P(g) for g in big_['geometry']][:-1]; out_ = []
    for b in [b for b in blds if inside(*b['c'], poly_)]:
        if b['id'] in BIG_: out_.append([BIG_[b['id']], grab(b)])
        elif area_of(b['p']) < 400: grab(b)
    places['big'] = {'b': out_, 'shops': [[names_of(e['tags']), *map(r1, P(e))] for e in ALL if e['type'] == 'node' and names_of(e.get('tags', {})) and any(k in e['tags'] for k in ('shop', 'amenity')) and inside(*P(e), poly_)]}
    places['big']['shops'] = [list(q) for q in dict.fromkeys(map(tuple, places['big']['shops']))]
    flats.append((poly_, 14))
    areas.append(['plaza', [(1343, 2309), (1379, 2250), (1481, 2312), (1508, 2342), (1496, 2478), (1452, 2454), (1387, 2415), (1339, 2370), (1308, 2367)], []])
    print('BIG pieces', len(out_), 'shops', len(places['big']['shops']))

def ground_name(b, kind):
    for gk, poly, gname in grounds:
        if gk == kind and gname and inside(*b['c'], poly): return gname
    return ''
gen_, titled = [], {}
# places from the open Overture Maps data that stand alone in a building OpenStreetMap leaves unnamed; floors are an estimate
MORE = [('s', 3, 'בית ספר צפרירים', -1739, 1405), ('s', 2, 'בית ספר חזון יעקב', 144, 7), ('s', 2, 'בית ספר רננים', -306, 251), ('s', 3, 'מדרשת אמית שחרי', 869, -899),
        ('s', 3, 'עמל מחט אשדוד', 1512, -1234), ('w', 2, 'בית כנסת מגן יוסף', 1010, 1750), ('w', 2, 'בית הכנסת בני הנביאים', -786, 1041), ('w', 2, 'בית כנסת ויזרע יצחק', -1882, 3346),
        ('w', 2, 'בית הכנסת אור מנחם', -2387, 3351), ('c', 3, 'רבנות ראשית אשדוד', 326, -794), ('c', 2, 'מרכז ויצו אשדוד', -381, -1670), ('c', 2, 'המרכז למשפחה', -200, 485),
        ('c', 2, 'מרכז המבקרים – נמל אשדוד', -158, -3093), ('c', 3, 'בית הדר – דיור לגיל השלישי', 22, -1761), ('c', 3, 'מוזיאון הילדים הצוללת הירוקה', -1191, 576), ('c', 1, 'מרכז קהילתי דקל', -1520, 3027)]
picked = {}
for k_, f_, n_, x, z in MORE:
    b = next((b for b in blds if inside(x, z, b['p'])), None)
    if not b or b['id'] in picked: print('MISSING extra', n_); continue
    picked[b['id']] = (k_, f_, n_)
    print('extra', n_[::-1], b['h'], b['t'].get('building:levels'))
for b in sorted(blds, key=lambda b: -area_of(b['p'])):
    t, a_ = b['t'], area_of(b['p']); am = t.get('amenity'); lv = t.get('building:levels') or t.get('height'); c_ = b['cat']; kind = None
    if c_ == 7 and a_ >= 140: kind = 's'
    elif c_ == 8 and a_ >= 60: kind = 'k'
    elif c_ in (6, 9) and a_ >= 60: kind = 'w'
    elif am in ('community_centre', 'library', 'arts_centre'): kind = 'c'
    elif am == 'clinic' and a_ >= 60: kind = 'm'
    if t.get('leisure') == 'sports_centre' and c_ in (0, 1, 5, 7) and a_ >= 250: kind = 'h'
    if b['id'] in picked: kind = picked[b['id']][0]
    if not kind or b.get('holes'): continue
    name = picked[b['id']][2] if b['id'] in picked else names_of(t)
    if not name and kind in 'sk':
        g_ = ground_name(b, c_)
        if g_ and g_ not in titled: name = g_; titled[g_] = 1       # the sign goes on the largest building of the grounds
    high = any(w in (name or ground_name(b, 7)) for w in ('מקיף', 'תיכון', 'ישיב', 'אורט', 'אמית', 'יגל'))
    fl = round(b['h'] / 3.1) if lv else {'s': 3 if high and a_ > 350 else 2 if a_ > 260 else 1, 'k': 1, 'w': 2, 'c': 2 if a_ > 350 else 1, 'm': 3 if a_ > 500 else 2 if 'טיפת' not in name else 1, 'h': 1}[kind]
    if b['id'] in picked and not lv: fl = picked[b['id']][1]
    flats.append((b['p'], 12))
    gen_.append([kind, max(1, fl), name, grab(b), b['id'] % 9973])
places['gen'] = gen_
import collections
print('public generic', dict(collections.Counter(g[0] for g in gen_)), 'with signs', sum(bool(g[2]) for g in gen_))
# ball court and shaded playground in every school yard that has room for them (places are an estimate, the yards are mapped)
def fits(x, z, ry, w, d, poly):
    ux, uz = math.cos(ry), -math.sin(ry)
    return all(inside(x + ux * a * w / 4 - uz * c * d / 4, z + uz * a * w / 4 + ux * c * d / 4, poly) and not on_road(x + ux * a * w / 4 - uz * c * d / 4, z + uz * a * w / 4 + ux * c * d / 4, 1)
               and not built(x + ux * a * w / 4 - uz * c * d / 4, z + uz * a * w / 4 + ux * c * d / 4, 1.5) for a in (-2, -1, 0, 1, 2) for c in (-2, -1, 0, 1, 2))
courts_, shades_ = [], []
pitches_ = [centre(a[1]) for a in areas if a[0] == 'pitch']
for gk, poly, gname in grounds:
    if gk != 7 or len(poly) < 4: continue
    xs, zs = [p[0] for p in poly], [p[1] for p in poly]
    e_ = max(zip(poly, poly[1:] + poly[:1]), key=lambda s: math.dist(*s)); ry0 = -math.atan2(e_[1][1] - e_[0][1], e_[1][0] - e_[0][0])
    grid_pts = [(x, z) for x in range(int(min(xs)) + 6, int(max(xs)), 5) for z in range(int(min(zs)) + 6, int(max(zs)), 5) if inside(x, z, poly)]
    spot_ = None
    if not any(inside(*q, poly) for q in pitches_):
        spot_ = next(((x, z, ry) for x, z in grid_pts for ry in (ry0, ry0 + math.pi / 2) if fits(x, z, ry, 27, 16, poly)), None)
        if spot_: courts_.append([r1(spot_[0]), r1(spot_[1]), round(spot_[2], 3)]); flats.append(([(spot_[0] + a, spot_[1] + b_) for a, b_ in ((-12, -12), (12, -12), (12, 12), (-12, 12))], 4))
    s_ = next(((x, z) for x, z in reversed(grid_pts) if (not spot_ or math.dist((x, z), spot_[:2]) > 25) and not any(math.dist((x, z), q) < 30 for q in pitches_) and fits(x, z, ry0, 11, 9, poly)), None)
    if s_: shades_.append([r1(s_[0]), r1(s_[1]), round(ry0, 3)])
places['courts'], places['playSails'] = courts_, shades_
places['noTrees'] = [[x, z, 16] for x, z, _ in courts_] + [[x, z, 7] for x, z, _ in shades_]
print('school courts', len(courts_), 'shaded playgrounds', len(shades_))
# wide shops and halls that got the height of the towers next to them: nobody mapped their floors, so keep them low
low_ = 0
for b in blds:
    t, a_ = b['t'], area_of(b['p'])
    if t.get('height') or t.get('building:levels') or b['id'] in MAAR_IDS: continue
    lim = 9.0 if t.get('building') in ('retail', 'commercial', 'supermarket') and a_ > 1500 else 12.4 if a_ > 4500 and b['c'][1] < -1000 and b['cat'] in (0, 2, 3, 14) else None   # northern industry and port
    if lim and b['h'] > lim: print('lowered', b['id'], names_of(t)[::-1], b['h'], '->', lim, round(a_)); b['h'] = lim; low_ += 1; b['cat'] = 2 if b['cat'] in (3, 14) else b['cat']
print('wide buildings lowered', low_)
