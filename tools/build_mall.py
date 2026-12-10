"""
MallNav — indoor network builder (v3: graph network + vertical cores)
=====================================================================

Turns the QGIS layers in assets/ into a routable indoor network:

    assets/photo-2D/mall_boundary.shp      building outline (WGS 84)
    assets/geojson/mall_units.geojson      shop polygons (id, name, floor, category)
                     │
                     ▼
    data/mall.json
      ├─ units          cleaned shop polygons + their door node
      ├─ connectors     stairs, escalators, elevator: footprint, landings
      └─ network        3 floor networks (corridor centre-lines) joined by vertical edges
                        nodes: junction | bend | door | landing | entrance
                        edges: corridor | spur | stairs | escalator | elevator

Pipeline
  1. WGS 84 → local metres → rotated so the building is axis-aligned.
  2. Clean units (split multipart digitising; detached parts = leasable units).
  3. Walkable space per floor on a 0.5 m raster (building − shops − clearance).
  4. Vertical cores: find footprints that fit with free space around them on
     ALL floors (prefix sums over the raster), spread them out, and cut them
     out of the walkable space — they become openings in every floor slab.
  5. Corridor network per floor: skeletonise the walkable raster (medial
     axis), prune dead-end whiskers, contract to a graph of junctions and
     corridor segments, simplify the geometry.
  6. Attach every shop door, entrance and core landing to the nearest corridor
     segment with a short "spur" edge (the segment is split at that point).
  7. Join the three floor networks: stairs and escalators link consecutive
     floors (alternating ends, like a real switch-back), the elevator links
     every pair of floors.

Run:  python tools/build_mall.py
Needs: shapely, pyshp, scikit-image, networkx, numpy
"""
import json
import math
from collections import defaultdict, deque
from pathlib import Path

import networkx as nx
import numpy as np
import shapefile
from shapely import affinity
from shapely.geometry import LineString, Point, Polygon, box, shape
from shapely.ops import substring, unary_union
from shapely.prepared import prep
from shapely.strtree import STRtree
from skimage.morphology import skeletonize

ROOT = Path(__file__).resolve().parent.parent
CELL = 0.5
WALL_MARGIN = 0.4
UNIT_CLEARANCE = 0.35
FLOORS = [0, 1, 2]
FLOOR_NAMES = {0: "Ground floor", 1: "Floor 1", 2: "Floor 2"}
SPUR_PRUNE_M = 5.0          # remove skeleton whiskers shorter than this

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

# vertical cores: (type, name, width m, length m)
CORE_SPECS = [
    ("elevator", "Elevator", 3.0, 3.0),
    ("stairs", "West Stairs", 2.5, 7.0),
    ("stairs", "East Stairs", 2.5, 7.0),
    ("escalator", "Escalators", 2.2, 9.0),
    ("escalator", "Escalators", 2.2, 9.0),
]

# ── 1. Transform ─────────────────────────────────────────────────────────
boundary_ll = Polygon(shapefile.Reader(str(ROOT / "assets/photo-2D/mall_boundary")).shapes()[0].points)
LON0, LAT0 = boundary_ll.centroid.x, boundary_ll.centroid.y
KX = 111320 * math.cos(math.radians(LAT0))
KY = 110574


def to_local(geom):
    return affinity.affine_transform(geom, [KX, 0, 0, KY, -LON0 * KX, -LAT0 * KY])


_pts = list(to_local(boundary_ll).minimum_rotated_rectangle.exterior.coords)
_a, _b = max(((_pts[i], _pts[i + 1]) for i in range(4)), key=lambda e: math.dist(*e))
ANGLE = math.degrees(math.atan2(_b[1] - _a[1], _b[0] - _a[0]))
if ANGLE > 90:
    ANGLE -= 180
elif ANGLE < -90:
    ANGLE += 180


def to_grid_space(geom):
    return affinity.rotate(to_local(geom), -ANGLE, origin=(0, 0))


building = to_grid_space(boundary_ll)
minx, miny, maxx, maxy = building.bounds
COLS = int(math.ceil((maxx - minx) / CELL))
ROWS = int(math.ceil((maxy - miny) / CELL))


def cxy(i, j):
    return (minx + (i + 0.5) * CELL, miny + (j + 0.5) * CELL)


def ll(x, y):
    r = math.radians(ANGLE)
    lx = x * math.cos(r) - y * math.sin(r)
    ly = x * math.sin(r) + y * math.cos(r)
    return [round(LON0 + lx / KX, 8), round(LAT0 + ly / KY, 8)]


def ring_ll(poly):
    return [ll(x, y) for x, y in poly.exterior.coords]


def compass(x, y):
    lon, lat = ll(x, y)
    bearing = (math.degrees(math.atan2((lon - LON0) * KX, (lat - LAT0) * KY)) + 360) % 360
    return ["North", "North-East", "East", "South-East", "South", "South-West", "West", "North-West"][
        int((bearing + 22.5) // 45) % 8]


# ── 2. Units ─────────────────────────────────────────────────────────────
raw = json.loads((ROOT / "assets/geojson/mall_units.geojson").read_text())["features"]
units = []
avail_n = defaultdict(int)
for f in raw:
    floor = int(f["properties"]["floor"])
    geom = to_grid_space(shape(f["geometry"]))
    parts = sorted(geom.geoms, key=lambda p: p.area, reverse=True)
    main, detached = parts[0], []
    for p in parts[1:]:
        if p.area < 6:
            continue
        if p.distance(main) < 0.3:
            main = unary_union([main, p.buffer(0.15)]).buffer(-0.15)
        else:
            detached.append(p)
    if main.geom_type != "Polygon":
        main = max(main.geoms, key=lambda p: p.area)
    cat = CATEGORY_FIX.get(f["properties"]["category"], f["properties"]["category"])
    units.append(dict(name=f["properties"]["name"], category=cat, group=GROUP_OF.get(cat, "services"),
                      floor=floor, poly=main))
    for p in detached:
        avail_n[floor] += 1
        units.append(dict(name=f"Unit {'G' if floor == 0 else floor}-{avail_n[floor]:02d}", category="Available",
                          group="available", floor=floor, poly=p))


# ── 3. Walkable raster ───────────────────────────────────────────────────
def rasterise(ok):
    g = np.zeros((ROWS, COLS), dtype=bool)
    for j in range(ROWS):
        for i in range(COLS):
            g[j, i] = ok(Point(cxy(i, j)))
    return g


def largest_component(g):
    lab = np.zeros(g.shape, dtype=np.int32)
    best, best_n, n = 0, 0, 0
    for j0, i0 in zip(*np.nonzero(g)):
        if lab[j0, i0]:
            continue
        n += 1
        cnt, q = 0, deque([(j0, i0)])
        lab[j0, i0] = n
        while q:
            j, i = q.popleft()
            cnt += 1
            for dj, di in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nj, ni = j + dj, i + di
                if 0 <= nj < ROWS and 0 <= ni < COLS and g[nj, ni] and not lab[nj, ni]:
                    lab[nj, ni] = n
                    q.append((nj, ni))
        if cnt > best_n:
            best, best_n = n, cnt
    return lab == best


inner = prep(building.buffer(-WALL_MARGIN))
base_grid = {}
for fl in FLOORS:
    blocked = prep(unary_union([u["poly"].buffer(UNIT_CLEARANCE) for u in units if u["floor"] == fl]))
    base_grid[fl] = largest_component(rasterise(lambda p: inner.contains(p) and not blocked.contains(p)))

# ── 4. Vertical cores ────────────────────────────────────────────────────
common = np.logical_and.reduce([base_grid[f] for f in FLOORS])
ps = np.pad(common.astype(np.int32), ((1, 0), (1, 0))).cumsum(0).cumsum(1)


def all_free(i0, j0, i1, j1):
    """cells [i0,i1) × [j0,j1) all walkable on every floor"""
    if i0 < 0 or j0 < 0 or i1 > COLS or j1 > ROWS:
        return False
    return ps[j1, i1] - ps[j0, i1] - ps[j1, i0] + ps[j0, i0] == (i1 - i0) * (j1 - j0)


def candidates(w_m, l_m, margin_m):
    out = []
    w, l, m = round(w_m / CELL), round(l_m / CELL), round(margin_m / CELL)
    for horizontal in (True, False):
        dx, dy = (l, w) if horizontal else (w, l)
        for j in range(0, ROWS - dy, 2):
            for i in range(0, COLS - dx, 2):
                if all_free(i - m, j - m, i + dx + m, j + dy + m):
                    out.append((i, j, dx, dy, horizontal))
    return out


def rect_xy(c):
    i, j, dx, dy, _ = c
    x0, y0 = minx + i * CELL, miny + j * CELL
    return box(x0, y0, x0 + dx * CELL, y0 + dy * CELL)


bc = building.centroid
placed = []
for kind, name, w, l in CORE_SPECS:
    cands = []
    for margin in (1.6, 1.2, 0.9):
        cands = [c for c in candidates(w, l, margin) if all(rect_xy(c).distance(p["rect"]) > 8 for p in placed)]
        if cands:
            break
    if not cands:
        raise SystemExit(f"no space found for {name}")
    centre = lambda c: rect_xy(c).centroid
    if kind == "elevator":
        pick = min(cands, key=lambda c: centre(c).distance(bc))
    elif name == "West Stairs":
        pick = min(cands, key=lambda c: centre(c).x)
    elif name == "East Stairs":
        pick = max(cands, key=lambda c: centre(c).x)
    else:
        pick = max(cands, key=lambda c: min(centre(c).distance(p["rect"].centroid) for p in placed))
    placed.append(dict(kind=kind, name=name, cand=pick, rect=rect_xy(pick)))

# cut the cores out of every floor slab
core_block = prep(unary_union([p["rect"].buffer(0.3) for p in placed]))
grid = {}
for fl in FLOORS:
    g = base_grid[fl].copy()
    for j, i in zip(*np.nonzero(g)):
        if core_block.contains(Point(cxy(i, j))):
            g[j, i] = False
    grid[fl] = largest_component(g)

# ── 5. Corridor network per floor ────────────────────────────────────────
N8 = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


def floor_network(g):
    sk = skeletonize(g)
    for _ in range(int(SPUR_PRUNE_M / CELL)):            # peel whiskers
        ends = [(j, i) for j, i in zip(*np.nonzero(sk))
                if sum(1 for dj, di in N8 if 0 <= j + dj < ROWS and 0 <= i + di < COLS and sk[j + dj, i + di]) <= 1]
        if not ends:
            break
        for j, i in ends:
            sk[j, i] = False
    sk = skeletonize(sk)
    P = nx.Graph()
    for j, i in zip(*np.nonzero(sk)):
        P.add_node((j, i))
        for dj, di in N8:
            nj, ni = j + dj, i + di
            if 0 <= nj < ROWS and 0 <= ni < COLS and sk[nj, ni]:
                P.add_edge((j, i), (nj, ni))
    for comp in list(nx.connected_components(P)):
        if len(comp) < 20:
            P.remove_nodes_from(comp)
    key = {p for p in P if P.degree(p) != 2}
    for comp in nx.connected_components(P):              # pure loops have no key pixel
        if not key & comp:
            key.add(next(iter(comp)))
    cluster, junctions = {}, []
    for n, comp in enumerate(nx.connected_components(P.subgraph(key))):
        ys = [p[0] for p in comp]
        xs = [p[1] for p in comp]
        junctions.append(cxy(sum(xs) / len(xs), sum(ys) / len(ys)))
        for p in comp:
            cluster[p] = n
    out, seen = [], set()
    for k in key:
        for nb in P.neighbors(k):
            if nb in key and cluster[nb] == cluster[k]:
                continue
            path, prev, cur = [k], k, nb
            while cur not in key:
                path.append(cur)
                nxt = [q for q in P.neighbors(cur) if q != prev]
                if not nxt:
                    break
                prev, cur = cur, nxt[0]
            path.append(cur)
            if cur not in key:
                continue
            sig = (min(path[0], path[-1]), max(path[0], path[-1]), len(path), path[len(path) // 2])
            if sig in seen:
                continue
            seen.add(sig)
            a, b = cluster[path[0]], cluster[path[-1]]
            coords = [junctions[a]] + [cxy(p[1], p[0]) for p in path[1:-1]] + [junctions[b]]
            line = LineString(coords).simplify(0.6)
            if a == b and line.length < 3:
                continue
            out.append((a, b, list(line.coords)))
    return junctions, out


# ── 6. Network: nodes, corridor edges, attachments ──────────────────────
nodes, edges = [], []


def add_node(floor, x, y, kind):
    nodes.append(dict(id=len(nodes), floor=floor, x=x, y=y, kind=kind))
    return len(nodes) - 1


corridor_edges = {f: [] for f in FLOORS}
for fl in FLOORS:
    junctions, fedges = floor_network(grid[fl])
    jid = [add_node(fl, x, y, "junction") for x, y in junctions]
    for a, b, coords in fedges:
        edges.append(dict(a=jid[a], b=jid[b], kind="corridor", coords=coords, floor=fl))
        corridor_edges[fl].append(len(edges) - 1)

corridor_tree = {}
for fl in FLOORS:
    lines = [LineString(edges[e]["coords"]) for e in corridor_edges[fl]]
    corridor_tree[fl] = (STRtree(lines), lines)

attach = []   # (floor, (x, y), node id)

# shop doors: the point of the shop outline closest to a corridor centre-line
for u in units:
    fl, poly = u["floor"], u["poly"]
    tree, lines = corridor_tree[fl]
    best = None
    for k in range(80):
        pt = poly.exterior.interpolate(k / 80, normalized=True)
        d = lines[tree.nearest(pt)].distance(pt)
        if best is None or d < best[0]:
            best = (d, pt)
    door = best[1]
    u["door_node"] = add_node(fl, door.x, door.y, "door")
    attach.append((fl, (door.x, door.y), u["door_node"]))

# cores: landings (stairs/escalators alternate ends between floors = switch-back)
connectors = []
for idx, p in enumerate(placed):
    rect = p["rect"]
    x0, y0, x1, y1 = rect.bounds
    horizontal = p["cand"][4]
    cxm, cym = rect.centroid.x, rect.centroid.y
    if p["kind"] == "elevator":
        options = [(x0 - 1.0, cym), (x1 + 1.0, cym), (cxm, y0 - 1.0), (cxm, y1 + 1.0)]

        def openness(pt):
            i, j = int((pt[0] - minx) / CELL), int((pt[1] - miny) / CELL)
            return sum(int(grid[f][jj, ii]) for f in FLOORS for jj in range(j - 4, j + 5)
                       for ii in range(i - 4, i + 5) if 0 <= jj < ROWS and 0 <= ii < COLS)

        door_pt = max(options, key=openness)
        ends = {f: door_pt for f in FLOORS}
        axis = [(cxm, cym), door_pt]
    else:
        endA = (x0 - 0.9, cym) if horizontal else (cxm, y0 - 0.9)
        endB = (x1 + 0.9, cym) if horizontal else (cxm, y1 + 0.9)
        ends = {f: (endA if f % 2 == 0 else endB) for f in FLOORS}
        axis = [endA, endB]
    p["landing"] = {}
    for f in FLOORS:
        nid = add_node(f, *ends[f], "landing")
        attach.append((f, ends[f], nid))
        p["landing"][f] = nid
    nm = p["name"] if p["kind"] != "escalator" else f"{compass(cxm, cym)} Escalators"
    connectors.append(dict(
        id=f"core-{idx + 1}", type=p["kind"], name=nm,
        footprint=ring_ll(rect), center=ll(cxm, cym),
        axis=[ll(*axis[0]), ll(*axis[1])], horizontal=horizontal,
        landings={str(f): p["landing"][f] for f in FLOORS},
    ))
dupes = defaultdict(int)
for c in connectors:
    dupes[c["name"]] += 1
for c in connectors:
    if dupes[c["name"]] > 1:
        c["name"] += f" {c['id'][-1]}"

# entrances
facade = building.exterior
edge_cells = [(i, j) for j, i in zip(*np.nonzero(grid[0]))
              if facade.distance(Point(cxy(i, j))) < WALL_MARGIN + CELL * 1.2]
clusters = []
for c in sorted(edge_cells):
    for cl in clusters:
        if any(abs(c[0] - o[0]) + abs(c[1] - o[1]) <= 2 for o in cl):
            cl.append(c)
            break
    else:
        clusters.append([c])
clusters = sorted([cl for cl in clusters if len(cl) >= 4], key=len, reverse=True)[:3]
entrances = []
for n, cl in enumerate(clusters):
    x, y = cxy(*sorted(cl)[len(cl) // 2])
    nid = add_node(0, x, y, "entrance")
    attach.append((0, (x, y), nid))
    entrances.append(dict(id=f"entrance-{n + 1}", name=f"{compass(x, y)} Entrance", node=nid, lngLat=ll(x, y)))

# split corridor edges at each attachment's projection and add spur edges
splits = defaultdict(list)
for fl, (x, y), nid in attach:
    tree, lines = corridor_tree[fl]
    k = tree.nearest(Point(x, y))
    splits[corridor_edges[fl][k]].append((lines[k].project(Point(x, y)), nid))

final_edges = []
for e_idx, e in enumerate(edges):
    if e_idx not in splits:
        final_edges.append(e)
        continue
    line = LineString(e["coords"])
    chain = [(0.0, e["a"]), (line.length, e["b"])]
    for d, nid in sorted(splits[e_idx]):
        if d < 0.8:
            anchor = e["a"]
        elif d > line.length - 0.8:
            anchor = e["b"]
        else:
            near = [c for c in chain if abs(c[0] - d) < 0.8]
            if near:
                anchor = near[0][1]
            else:
                pt = line.interpolate(d)
                anchor = add_node(e["floor"], pt.x, pt.y, "bend")
                chain.append((d, anchor))
        nd, na = nodes[nid], nodes[anchor]
        final_edges.append(dict(a=anchor, b=nid, kind="spur", floor=e["floor"],
                                coords=[(na["x"], na["y"]), (nd["x"], nd["y"])]))
    chain.sort()
    for (d0, n0), (d1, n1) in zip(chain, chain[1:]):
        if n0 == n1:
            continue
        seg = substring(line, d0, d1)
        coords = list(seg.coords) if seg.length > 0 else []
        coords = [(nodes[n0]["x"], nodes[n0]["y"])] + coords[1:-1] + [(nodes[n1]["x"], nodes[n1]["y"])]
        final_edges.append(dict(a=n0, b=n1, kind="corridor", floor=e["floor"], coords=coords))
edges = final_edges

# ── 7. Vertical edges join the floor networks ──────────────────────────
for idx, p in enumerate(placed):
    L = p["landing"]
    pairs = [(f, g) for f in FLOORS for g in FLOORS if f < g] if p["kind"] == "elevator" \
        else [(f, f + 1) for f in FLOORS[:-1]]
    for f, g in pairs:
        edges.append(dict(a=L[f], b=L[g], kind=p["kind"], core=idx,
                          coords=[(nodes[L[f]]["x"], nodes[L[f]]["y"]), (nodes[L[g]]["x"], nodes[L[g]]["y"])]))

G = nx.Graph()
G.add_nodes_from(n["id"] for n in nodes)
for e in edges:
    G.add_edge(e["a"], e["b"])
comps = sorted(nx.connected_components(G), key=len, reverse=True)
assert len(comps) == 1, f"network split into {len(comps)} parts: {[len(c) for c in comps][:6]}"

# ── Output ───────────────────────────────────────────────────────────────
out_units = []
for n, u in enumerate(sorted(units, key=lambda u: (u["floor"], u["name"]))):
    c = u["poly"].representative_point()
    out_units.append(dict(id=f"u{n + 1}", name=u["name"], category=u["category"], group=u["group"],
                          floor=u["floor"], area=round(u["poly"].area), node=u["door_node"],
                          center=ll(c.x, c.y), polygon=[ring_ll(u["poly"])]))
for e in edges:
    e["length"] = round(sum(math.dist(p, q) for p, q in zip(e["coords"], e["coords"][1:])), 2)
    e["coords"] = [ll(*p) for p in e["coords"]]

data = dict(
    name="MallNav Demo Mall",
    generated_by="tools/build_mall.py",
    floors=[dict(level=f, name=FLOOR_NAMES[f]) for f in FLOORS],
    transform=dict(lon0=LON0, lat0=LAT0, kx=KX, ky=KY, angle=ANGLE, minx=minx, miny=miny,
                   cols=COLS, rows=ROWS, cell=CELL),
    boundary=ring_ll(building),
    units=out_units,
    connectors=connectors,
    entrances=entrances,
    network=dict(
        nodes=[dict(id=n["id"], floor=n["floor"], kind=n["kind"], lngLat=ll(n["x"], n["y"])) for n in nodes],
        edges=[dict(a=e["a"], b=e["b"], kind=e["kind"], length=e["length"], coords=e["coords"],
                    **({"core": e["core"]} if "core" in e else {})) for e in edges],
    ),
)
(ROOT / "data").mkdir(exist_ok=True)
(ROOT / "data/mall.json").write_text(json.dumps(data, separators=(",", ":")))

print(f"angle {ANGLE:.1f}°, raster {COLS}×{ROWS} @ {CELL} m")
for f in FLOORS:
    fe = [e for e in edges if e["kind"] in ("corridor", "spur") and nodes[e["a"]]["floor"] == f]
    print(f"  floor {f}: {sum(1 for n in nodes if n['floor'] == f)} nodes, "
          f"{sum(1 for e in fe if e['kind'] == 'corridor')} corridor + {sum(1 for e in fe if e['kind'] == 'spur')} spur edges")
print("  cores:", [c["name"] for c in connectors])
print("  entrances:", [e["name"] for e in entrances])
print(f"  data/mall.json: {(ROOT / 'data/mall.json').stat().st_size // 1024} KB")
