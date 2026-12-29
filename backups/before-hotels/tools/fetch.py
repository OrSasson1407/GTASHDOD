"""Downloads the raw data once: OpenStreetMap (Overpass) and terrain tiles. Free, no keys.
usage: python fetch.py <cache-folder>"""
import json, math, os, sys, time, urllib.parse, urllib.request

CACHE = sys.argv[1]
UA = {'User-Agent': 'ashdod-hobby-game/1.0'}
AREA = 'area["boundary"="administrative"]["name:en"="Ashdod"]["admin_level"="8"]->.a;'
QUERY = '[out:json][timeout:240];' + AREA + '''
(
 way["highway"](area.a); way["building"](area.a); way["railway"](area.a);
 way["leisure"](area.a); way["landuse"](area.a); way["natural"](area.a);
 way["man_made"~"breakwater|pier|groyne|bridge"](area.a); way["amenity"](area.a); way["waterway"](area.a);
 way["area:highway"](area.a); way["place"="square"](area.a);
 rel["type"="multipolygon"](area.a);
 node["highway"~"traffic_signals|crossing|bus_stop|street_lamp"](area.a);
 node["natural"="tree"](area.a); node["railway"="station"](area.a);
 node["place"~"suburb|neighbourhood|quarter"](area.a);
 nwr["name"]["amenity"](area.a); nwr["name"]["tourism"](area.a); nwr["name"]["shop"="mall"](area.a); nwr["name"]["leisure"](area.a);
 way(31.73,34.57,31.90,34.72)["natural"="coastline"];
 way(31.73,34.57,31.90,34.72)["man_made"~"breakwater|pier|groyne"];
 rel["boundary"="administrative"]["name:en"="Ashdod"]["admin_level"="8"];
);
out body geom;'''

def get(url, data=None):
    return urllib.request.urlopen(urllib.request.Request(url, data=data, headers=UA), timeout=300).read()

os.makedirs(CACHE + '/dem', exist_ok=True)
raw = get('https://overpass-api.de/api/interpreter', urllib.parse.urlencode({'data': QUERY}).encode())
json.loads(raw)
open(CACHE + '/osm.json', 'wb').write(raw)
print('osm MB', round(len(raw) / 1e6, 1))

routes = '[out:json][timeout:180];' + AREA + 'way["highway"](area.a)->.w;rel(bw.w)["route"="bus"];out body geom;'
raw = get('https://overpass-api.de/api/interpreter', urllib.parse.urlencode({'data': routes}).encode())
json.loads(raw)
open(CACHE + '/routes.json', 'wb').write(raw)

extra = '[out:json][timeout:180];' + AREA + '(way["barrier"~"fence|wall|retaining_wall|hedge|city_wall"](area.a);nwr["historic"](area.a);nwr["tourism"~"attraction|artwork|museum|viewpoint"](area.a);nwr["man_made"~"chimney|lighthouse|crane|water_tower|tower|storage_tank|silo"](area.a);nwr["amenity"~"townhall|arts_centre|theatre"](area.a);nwr["shop"="mall"](area.a);node["addr:housenumber"](area.a););out body geom;'
raw = get('https://overpass-api.de/api/interpreter', urllib.parse.urlencode({'data': extra}).encode())
json.loads(raw)
open(CACHE + '/extra.json', 'wb').write(raw)
# Overture Maps (free, no key), with its own tool: pip install overturemaps
#   overturemaps download --bbox=34.57,31.73,34.72,31.90 -f geojson --type=building -o <cache>/overture_building.geojson
#   overturemaps download --bbox=34.57,31.73,34.72,31.90 -f geojson --type=place -o <cache>/overture_place.geojson

# Terrarium elevation tiles (AWS open data)
Z = 13
def tile(lat, lon):
    n = 2 ** Z
    return int((lon + 180) / 360 * n), int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)
x0, y0 = tile(31.91, 34.55)
x1, y1 = tile(31.72, 34.74)
count = 0
for x in range(x0, x1 + 1):
    for y in range(y0, y1 + 1):
        open(f'{CACHE}/dem/{x}_{y}.png', 'wb').write(get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png'))
        count += 1
json.dump({'z': Z}, open(CACHE + '/dem/meta.json', 'w'))
print('dem tiles', count)
