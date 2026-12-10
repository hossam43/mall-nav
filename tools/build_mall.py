"""
MallNav — indoor network builder
================================

Turns the QGIS layers in assets/ into one routable dataset for the web app:

    assets/photo-2D/mall_boundary.shp        building outline (WGS 84)
    assets/geojson/mall_units.geojson        shop polygons (id, name, floor, category)
                     │
                     ▼
    data/mall.json   units (+ door cell), walkable grid per floor,
                     vertical connectors, entrances, coordinate transform

Pipeline
  1. Project WGS 84 → local metres (equirectangular around the building
     centroid), then rotate so the building is axis-aligned. A rotated grid
     wastes no cells and makes corridors straight rows/columns.
  2. Clean units: split multipart features. The largest part keeps the shop
     name, parts touching it are merged back, detached parts become
     "Available unit" (leasable space, a real feature for mall operators).
  3. Walkable space per floor = building (minus a wall margin) − units
     (plus clearance), rasterised to a 0.5 m grid, keeping the largest
     connected component only.
  4. Doors: the walkable cell closest to each unit's outline.
  5. Vertical cores: cells walkable on every floor, placed in the widest part
     of the corridor and spread out (greedy farthest-point): 2 escalators +
     1 elevator.
  6. Entrances: ground-floor walkable cells that touch the facade.

Run:  python tools/build_mall.py      (needs: shapely, pyshp)
"""
import base64
import json
import math
from collections import deque
from pathlib import Path

import shapefile
from shapely import affinity
from shapely.geometry import Point, Polygon, mapping, shape
from shapely.ops import unary_union
from shapely.prepared import prep

ROOT = Path(__file__).resolve().parent.parent
CELL = 0.5            # metres per grid cell
WALL_MARGIN = 0.4     # keep paths this far from the facade
UNIT_CLEARANCE = 0.3  # keep paths this far from shop fronts
FLOORS = [0, 1, 2]
FLOOR_NAMES = {0: "Ground floor", 1: "Floor 1", 2: "Floor 2"}

CATEGORY_GROUPS = {
    "food": ["Restaurant", "Resturant", "Cafe", "Fast Food", "Dessert", "Food", "Drinks", "Sweets"],
    "fashion": ["Fashion", "Sportswear", "Footwear", "Shoes", "Sneakers", "Kids Clothing",
                "Accessories", "Bags", "Jewelry", "Eyewear", "Watches"],
    "tech": ["Electronics", "Telecom", "Photography"],
    "fun": ["Entertainment", "Cinema", "Gaming", "Media"],
    "beauty": ["Beauty", "Cosmetics", "Health", "Wellness", "Pharmacy", "Fitness"],
    "home": ["Furniture", "Home Decor", "Toys", "Baby Products", "Books", "Stationery", "Gifts"],
    "services": ["Services", "Service", "Administration", "Office"],
}
GROUP_OF = {c: g for g, cats in CATEGORY_GROUPS.items() for c in cats}
CATEGORY_FIX = {"Resturant": "Restaurant", "Service": "Services"}


# ── 1. Coordinate transform ──────────────────────────────────────────────
boundary_ll = Polygon(shapefile.Reader(str(ROOT / "assets/photo-2D/mall_boundary")).shapes()[0].points)
LON0, LAT0 = boundary_ll.centroid.x, boundary_ll.centroid.y
KX = 111320 * math.cos(math.radians(LAT0))   # metres per degree of longitude
KY = 110574                                  # metres per degree of latitude


def to_local(geom):
    return affinity.affine_transform(geom, [KX, 0, 0, KY, -LON0 * KX, -LAT0 * KY])


b_local = to_local(boundary_ll)
rect = b_local.minimum_rotated_rectangle
pts = list(rect.exterior.coords)
edges = [(pts[i], pts[i + 1]) for i in range(4)]
(a, b) = max(edges, key=lambda e: math.dist(*e))
ANGLE = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))  # long axis angle
if ANGLE > 90:
    ANGLE -= 180          # keep +x pointing roughly east
elif ANGLE < -90:
    ANGLE += 180


def to_grid_space(geom):
    """local metres → rotated metres (long axis along +x)"""
    return affinity.rotate(to_local(geom), -ANGLE, origin=(0, 0))


building = to_grid_space(boundary_ll)
minx, miny, maxx, maxy = building.bounds
COLS = int(math.ceil((maxx - minx) / CELL))
ROWS = int(math.ceil((maxy - miny) / CELL))


def cell_center(i, j):
    return (minx + (i + 0.5) * CELL, miny + (j + 0.5) * CELL)


def to_lonlat(x, y):
    """rotated metres → lon/lat (same maths as the browser's toLngLat)"""
    r = math.radians(ANGLE)
    lx = x * math.cos(r) - y * math.sin(r)
    ly = x * math.sin(r) + y * math.cos(r)
    return [round(LON0 + lx / KX, 8), round(LAT0 + ly / KY, 8)]


def ring_lonlat(poly):
    return [to_lonlat(x, y) for x, y in poly.exterior.coords]


# ── 2. Units ──────────────────────────────────────────────────────────────
raw = json.loads((ROOT / "assets/geojson/mall_units.geojson").read_text())["features"]
units = []
available_counter = {f: 0 for f in FLOORS}
for f in raw:
    floor = int(f["properties"]["floor"])
    geom = to_grid_space(shape(f["geometry"]))
    parts = sorted(geom.geoms, key=lambda p: p.area, reverse=True)
    main = parts[0]
    detached = []
    for p in parts[1:]:
        if p.area < 6:
            continue
        if p.distance(main) < 0.3:
            main = unary_union([main, p.buffer(0.15)]).buffer(-0.15)
        else:
            detached.append(p)
    if main.geom_type != "Polygon":
        main = max(main.geoms, key=lambda p: p.area)
    category = CATEGORY_FIX.get(f["properties"]["category"], f["properties"]["category"])
    units.append(dict(name=f["properties"]["name"], category=category,
                      group=GROUP_OF.get(category, "services"), floor=floor, poly=main))
    for p in detached:
        available_counter[floor] += 1
        units.append(dict(name=f"Unit {'G' if floor == 0 else floor}-{available_counter[floor]:02d}",
                          category="Available", group="available", floor=floor, poly=p))

# ── 3. Walkable grid ─────────────────────────────────────────────────────
inner = prep(building.buffer(-WALL_MARGIN))
grids = {}
for floor in FLOORS:
    blocked = prep(unary_union([u["poly"].buffer(UNIT_CLEARANCE) for u in units if u["floor"] == floor]))
    g = bytearray(COLS * ROWS)
    for j in range(ROWS):
        for i in range(COLS):
            p = Point(cell_center(i, j))
            if inner.contains(p) and not blocked.contains(p):
                g[j * COLS + i] = 1
    # keep the largest connected component (drops slivers between shops)
    seen = bytearray(COLS * ROWS)
    best = []
    for start in range(COLS * ROWS):
        if not g[start] or seen[start]:
            continue
        comp, q = [], deque([start])
        seen[start] = 1
        while q:
            k = q.popleft()
            comp.append(k)
            i, j = k % COLS, k // COLS
            for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ni, nj = i + di, j + dj
                if 0 <= ni < COLS and 0 <= nj < ROWS:
                    nk = nj * COLS + ni
                    if g[nk] and not seen[nk]:
                        seen[nk] = 1
                        q.append(nk)
        if len(comp) > len(best):
            best = comp
    clean = bytearray(COLS * ROWS)
    for k in best:
        clean[k] = 1
    grids[floor] = clean


def walkable(floor, i, j):
    return 0 <= i < COLS and 0 <= j < ROWS and grids[floor][j * COLS + i]


# distance (in cells) to the nearest blocked cell — "how central in the corridor"
def clearance_map(floor):
    INF = 10 ** 9
    d = [INF] * (COLS * ROWS)
    q = deque()
    for k in range(COLS * ROWS):
        if not grids[floor][k]:
            d[k] = 0
            q.append(k)
    while q:
        k = q.popleft()
        i, j = k % COLS, k // COLS
        for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ni, nj = i + di, j + dj
            if 0 <= ni < COLS and 0 <= nj < ROWS:
                nk = nj * COLS + ni
                if d[nk] > d[k] + 1:
                    d[nk] = d[k] + 1
                    q.append(nk)
    return d


clear = {f: clearance_map(f) for f in FLOORS}

# ── 4. Doors ─────────────────────────────────────────────────────────────
for u in units:
    poly = u["poly"]
    x0, y0, x1, y1 = poly.bounds
    i0, i1 = int((x0 - minx) / CELL) - 8, int((x1 - minx) / CELL) + 8
    j0, j1 = int((y0 - miny) / CELL) - 8, int((y1 - miny) / CELL) + 8
    best = None
    for j in range(max(j0, 0), min(j1, ROWS)):
        for i in range(max(i0, 0), min(i1, COLS)):
            if walkable(u["floor"], i, j):
                dist = poly.exterior.distance(Point(cell_center(i, j)))
                score = dist - 0.05 * min(clear[u["floor"]][j * COLS + i], 6)  # prefer the open corridor
                if best is None or score < best[0]:
                    best = (score, i, j)
    u["door"] = [best[1], best[2]] if best else None

# ── 5. Vertical cores ────────────────────────────────────────────────────
common = [k for k in range(COLS * ROWS) if all(grids[f][k] for f in FLOORS)]
min_clear = {k: min(clear[f][k] for f in FLOORS) for k in common}
wide = [k for k in common if min_clear[k] >= max(min_clear.values()) - 1] or common


def kxy(k):
    return cell_center(k % COLS, k // COLS)


chosen = [max(wide, key=lambda k: kxy(k)[0])]          # east end first
while len(chosen) < 3:
    chosen.append(max(wide, key=lambda k: min(math.dist(kxy(k), kxy(c)) for c in chosen)))
chosen.sort(key=lambda k: kxy(k)[0])
def compass(ll):
    bearing = (math.degrees(math.atan2((ll[0] - LON0) * KX, (ll[1] - LAT0) * KY)) + 360) % 360
    return ["North", "North-East", "East", "South-East", "South", "South-West", "West", "North-West"][
        int((bearing + 22.5) // 45) % 8]


connectors = []
for idx, (k, kind) in enumerate(zip(chosen, ["escalator", "elevator", "escalator"])):
    ll = to_lonlat(*kxy(k))
    label = "Elevator" if kind == "elevator" else f"{compass(ll)} Escalators"
    connectors.append(dict(id=f"core-{idx + 1}", type=kind, name=label,
                           cell=[k % COLS, k // COLS], lngLat=ll))

# ── 6. Entrances ─────────────────────────────────────────────────────────
facade = building.exterior
edge_cells = [(i, j) for j in range(ROWS) for i in range(COLS)
              if walkable(0, i, j) and facade.distance(Point(cell_center(i, j))) < WALL_MARGIN + CELL * 1.2]
clusters = []
for c in edge_cells:
    for cl in clusters:
        if any(abs(c[0] - o[0]) + abs(c[1] - o[1]) <= 2 for o in cl):
            cl.append(c)
            break
    else:
        clusters.append([c])
clusters = sorted([cl for cl in clusters if len(cl) >= 4], key=len, reverse=True)[:3]
entrances = []
cx, cy = building.centroid.x, building.centroid.y
for n, cl in enumerate(clusters):
    mid = sorted(cl)[len(cl) // 2]
    x, y = cell_center(*mid)
    ll = to_lonlat(x, y)
    entrances.append(dict(id=f"entrance-{n + 1}", name=f"{compass(ll)} Entrance", cell=list(mid), lngLat=ll))

# ── Output ───────────────────────────────────────────────────────────────
out_units = []
for n, u in enumerate(sorted(units, key=lambda u: (u["floor"], u["name"]))):
    c = u["poly"].representative_point()
    out_units.append(dict(
        id=f"u{n + 1}", name=u["name"], category=u["category"], group=u["group"], floor=u["floor"],
        area=round(u["poly"].area), door=u["door"], center=to_lonlat(c.x, c.y),
        polygon=[ring_lonlat(u["poly"])],
    ))

data = dict(
    name="MallNav Demo Mall",
    generated_by="tools/build_mall.py",
    floors=[dict(level=f, name=FLOOR_NAMES[f]) for f in FLOORS],
    transform=dict(lon0=LON0, lat0=LAT0, kx=KX, ky=KY, angle=ANGLE, minx=minx, miny=miny, cell=CELL),
    grid=dict(cols=COLS, rows=ROWS,
              floors={str(f): base64.b64encode(bytes(grids[f])).decode() for f in FLOORS}),
    boundary=[to_lonlat(*p) for p in building.exterior.coords],
    units=out_units,
    connectors=connectors,
    entrances=entrances,
)
(ROOT / "data").mkdir(exist_ok=True)
(ROOT / "data/mall.json").write_text(json.dumps(data, separators=(",", ":")))
print(f"grid {COLS}×{ROWS} @ {CELL} m, angle {ANGLE:.1f}°")
for f in FLOORS:
    print(f"  floor {f}: {sum(grids[f])} walkable cells, "
          f"{sum(1 for u in units if u['floor'] == f)} units "
          f"({sum(1 for u in units if u['floor'] == f and u['group'] == 'available')} available)")
print("  connectors:", [(c["name"], c["cell"]) for c in connectors])
print("  entrances:", [(e["name"], e["cell"]) for e in entrances])
print("  units without door:", [u["name"] for u in units if not u["door"]])
print(f"  data/mall.json: {(ROOT / 'data/mall.json').stat().st_size // 1024} KB")
