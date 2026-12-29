# The seafront from the Lachish mouth to the "Igulim" (tet-vav beach). Executed by places.py after hotels.py.
places.pop('promenade', None)          # promenade.js draws the whole route now
places['seafront'] = [1]
for i_ in (545876363, 543861466, 100621803, 102252740): take(i_)      # modelled in promenade.js
# heights read from photos (floor counts, and the skyline photo scaled by the 8-floor Brown hotel); estimates
for i_, h_, c_ in ((543861465, 9.0, 2), (543861469, 40.0, 0), (1547302091, 36.0, 0), (100621787, 30.0, 0), (100621776, 6.5, 2)):
    b = next((b for b in blds if b['id'] == i_), None)
    if b: b['h'], b['cat'] = h_, c_
LOTS = [[(-1130, -1189), (-1159, -1120), (-1195, -1135), (-1167, -1204)], [(-1210, -1003), (-1237, -941), (-1271, -955), (-1275, -963), (-1249, -1020)],
        [(-1027, -1295), (-1095, -1324), (-1144, -1217), (-1105, -1202), (-1059, -1155)], [(-851, -1737), (-807, -1827), (-864, -1853), (-892, -1806), (-911, -1766)],
        [(-1010, -1430), (-1078, -1430), (-1100, -1325), (-1020, -1295)]]
gone_ = 0
for l_ in LOTS:
    for b in [b for b in blds if inside(*centre(b['p']), l_)]: blds.remove(b); gone_ += 1
    keep_ = [k for k in kiosks if not inside(sum(k[1][::2]) / (len(k[1]) // 2), sum(k[1][1::2]) / (len(k[1]) // 2), l_)]
    gone_ += len(kiosks) - len(keep_); kiosks[:] = keep_
    flats.append((l_, 4))
flats += [([(-792, -1640), (-758, -1708), (-742, -1719), (-710, -1671), (-733, -1627), (-791, -1623)], 4), ([(-993, -1453), (-970, -1509), (-1007, -1524), (-1027, -1464)], 4)]
print('promenade: removed pieces', gone_)
for n_, x, z in (('טיילת שפך הלכיש', -779, -1938), ('פארק הפיראטים', -868, -1800), ('מסעדת האונייה (בבנייה)', -1122, -1231), ('הילטון גארדן אין (בבנייה)', -1162, -1162),
                 ('מלון SWELL (בבנייה)', -1242, -981), ('טיילת הקשתות', -1575, -285), ('טיילת חוף גיל', -2070, 612), ('העיגולדים', -3040, 2750)):
    pois[n_] = [n_, x, z]

# Ground heights by the sea. The radar grid used for the city is wrong there (5-11 m on the sand), so the first 260 m from the
# water follow Copernicus GLO-90 (read through open-meteo.com), and fade into the city grid by 460 m.
COP_D = (0, 50, 100, 150, 200, 250, 300, 400)
COP = [(0,0,3,3,4,4,4,5),(0,0,0,2,2,3,2,2),(0,0,0,2,2,4,5,6),(0,0,0,1,3,3,3,6),(0,0,2,2,4,4,4,10),(0,1,1,4,4,5,6,13),(0,0,0,3,5,5,7,7),(0,0,4,4,4,4,4,6),(0,0,3,3,3,5,5,9),
       (0,0,1,4,4,4,6,9),(0,0,1,4,4,4,7,13),(0,0,0,3,3,4,6,12),(0,1,1,5,5,9,7,8),(0,0,1,5,5,9,9,12),(0,0,0,0,3,5,5,6),(0,2,2,3,5,5,8,7),(0,0,3,4,4,13,9,11),(0,0,1,1,1,1,2,5),
       (0,3,3,4,4,4,6,4),(0,0,0,1,1,4,3,5),(0,0,2,2,3,3,4,6),(0,0,2,2,3,4,4,10),(0,0,1,3,3,5,5,8),(0,1,1,3,3,4,4,7),(0,0,0,2,4,4,4,5),(0,0,0,3,5,5,6,7),(0,1,1,4,6,6,6,9),
       (0,0,4,4,8,8,7,8),(0,0,8,8,11,9,9,9),(0,0,9,9,13,13,13,15),(0,0,4,4,17,18,18,13),(0,0,4,11,11,14,14,19),(0,0,1,9,9,19,21,19),(0,1,1,5,5,7,9,12),(0,2,2,6,9,9,10,10),(0,1,1,7,12,12,12,11),(0,1,1,5,7,7,8,9)]
FLOOR_ = (.4, 1.4, 2.3, 3.0, 3.3, 3.6, 3.9, 4.2)
def fix_coast(H, main):
    med = lambda r, k: sorted(COP[max(0, min(len(COP) - 1, r + a))][k] for a in (-1, 0, 1))[1]
    prof = [[max(FLOOR_[k], med(r, k)) for k in range(8)] for r in range(len(COP))]
    for p in prof:
        for k in range(1, 8): p[k] = max(p[k], p[k - 1] - 1)      # no deep ditches from single noisy pixels
    n = 0; worst = 0
    for j in range(nz):
        z = z0 + j * STEP
        if not -2250 < z < 3450: continue
        xs = [a[0] + (c[0] - a[0]) * (z - a[1]) / (c[1] - a[1]) for a, c in zip(main, main[1:]) if (a[1] - z) * (c[1] - z) <= 0 and a[1] != c[1]]
        if not xs: continue
        sx = max(xs); r = max(0, min(len(prof) - 1.001, (z + 2100) / 150)); r0 = int(r); u = r - r0
        ends = min(1, (z + 2250) / 150, (3450 - z) / 150)
        for i in range(nx):
            d = x0 + i * STEP - sx
            if not -400 < d < 460: continue
            e = max(0, d); k = max(q for q in range(8) if COP_D[q] <= min(e, 399)); v = (min(e, 400) - COP_D[k]) / (COP_D[k + 1] - COP_D[k])
            h = sum(w * (prof[a][k] * (1 - v) + prof[a][k + 1] * v) for a, w in ((r0, 1 - u), (r0 + 1, u)))
            t = ends * max(0, min(1, (460 - e) / 200)); new = H[j][i] * (1 - t) + h * t
            worst = max(worst, abs(new - H[j][i])); H[j][i] = new; n += 1
    print('coast heights corrected at', n, 'grid points, largest change %.1f m' % worst)
