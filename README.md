# ◈ MallNav — indoor wayfinding from a QGIS survey to every phone

**Scan a QR code on a pillar → search “sushi” → follow the route across floors.**
No app to install, no Bluetooth beacons, no kiosk hardware. Just a web page, built on real GIS data.

![MallNav — floor-by-floor route on Floor 2](docs/route-2d.jpg)

---

## The problem it solves

Large malls lose visitors to confusion: people can’t find the shop they came for, don’t know a floor exists, or give up looking for the pharmacy. Classic solutions are expensive — touch-screen kiosks, native apps nobody downloads, beacon networks that need batteries and maintenance.

**MallNav replaces all of that with printed QR stickers and a link.**

| For shoppers | For the mall operator |
|---|---|
| “You are here” from the QR they just scanned | Deploy with stickers — print them from the app’s own menu |
| Search any shop; categories sorted by **real walking time** | No beacons, no app store, works on every phone |
| Turn-by-turn steps with landmarks: *“Turn right at VR World”* | **Elevator-only routing** for wheelchairs, strollers, trolleys |
| Floor changes explained: *“Take the escalators up to Floor 2”* | Empty units are shown as **“For lease”**, with a route to Customer Service |
| Share a route link with a friend | **Kiosk mode** (`?kiosk=1`) resets itself after 90 s of inactivity |

---

## Features

- **Search & discover** — instant search, category chips, results ranked nearest-first (walking time across floors, not straight-line distance)
- **Turn-by-turn navigation** — big “current step” card, Next/Back, the map follows each step and switches floor automatically
- **Real indoor network** — one corridor network per floor, connected only through modelled stairs, escalators and an elevator
- **Choose how to change floors** — Fastest, Escalator, Stairs or Elevator (step-free), each with its time estimate
- **Google-Maps-style route** — floor by floor, with direction arrows and a tappable “↑ Floor 2 · West Stairs” callout where you change floor
- **Three views** — clean 2D plan, 3D extruded shops, and an **all-floors stack** showing the route rising through the building
- **QR start points** — `?from=entrance-1`, `?from=core-2`, `?from=<shop id>` or `?from=lng,lat,floor`
- **Shareable routes** — `?from=…&to=…&sf=1`
- **Responsive** — bottom-sheet UI on phones, side panel on desktop; keyboard shortcuts (`/` to search, `Esc`)

<p>
<img src="docs/mobile-route.jpg" width="260" alt="Phone: step 5 of 6" />
<img src="docs/all-floors.jpg" width="560" alt="All floors stacked with the route" />
</p>
<p>
<img src="docs/network.jpg" width="410" alt="Corridor network overlay, elevator route" />
<img src="docs/route-3d.jpg" width="410" alt="3D view with modelled stairs and escalator" />
</p>

---

## How it works — three floor networks joined by real connectors

```
Floor plan images ──► QGIS: georeference (GCPs) ──► floor0_modified.tif
                              │
                              ├──► mall_boundary.shp      building outline
                              └──► mall_units.geojson     110 shop polygons (name, floor, category)
                                          │
                  tools/build_mall.py  (Python · shapely · scikit-image · networkx)
                  ├─ WGS 84 → local metres → rotated to the building axis
                  ├─ walkable space per floor (building − shops), 0.5 m raster
                  ├─ VERTICAL CORES: 2 staircases, 2 escalators, 1 elevator placed where
                  │    their footprint fits on all floors → cut out of every slab
                  ├─ FLOOR NETWORKS: medial axis of the corridors → junctions + corridor edges
                  ├─ every shop door, entrance and core landing linked by a "spur" edge
                  └─ floors joined only through the cores:
                       stairs / escalators: floor ↔ next floor, switch-back (ends alternate)
                       elevator: every floor ↔ every floor
                                          │
                                   data/mall.json — 312 nodes · 3 floor networks · 5 cores
                                          │
                  Browser
                  ├─ Dijkstra on the network, cost = time (walk 1.2 m/s, stairs 18 s/floor up,
                  │    escalator 22 s, elevator 35 s wait + 6 s/floor) — < 1 ms per route
                  ├─ choose how to change floors: Fastest · Escalator · Stairs · Elevator
                  ├─ instructions only at decision points (junctions) or sharp corners
                  └─ MapLibre GL: floor-by-floor 2D route (casing + arrows + floor-change
                     callouts), 3D stairs/escalator/elevator models, all-floors stack
```

Toggle **⌗** in the app to see each floor's corridor network (junctions, corridors, door spurs, core landings).

Rebuild the network after editing the QGIS layers:

```bash
pip install shapely pyshp scikit-image networkx numpy
python tools/build_mall.py
```

---

## Run it

```bash
git clone https://github.com/hossam43/mall-nav.git
cd mall-nav
npx serve .            # or: python -m http.server
```

Open `http://localhost:3000`. Try `?from=entrance-2` to simulate scanning a QR code at the North-East entrance.

| Page | What it is |
|---|---|
| `index.html` | **MallNav** — the wayfinding app |
| `viewer.html` | The original Three.js indoor digital-twin prototype |
| `gis.html` | Leaflet + CesiumJS overview of the surveyed units on the globe |

---

## Project structure

```
mall-nav/
├── index.html            # the app
├── css/app.css
├── src/
│   ├── main.js           # UI: search, sheet, steps, QR, share, kiosk mode
│   ├── map.js            # MapLibre: floor plans, route, stairs/escalator/elevator models
│   ├── router.js         # Dijkstra on the floor networks, instructions, travel times
│   └── geo.js            # lng/lat ⇄ metres transform
├── data/mall.json        # generated routable dataset
├── tools/build_mall.py   # QGIS layers → data/mall.json
├── assets/               # QGIS project, georeferenced floor plans, GeoJSON, shapefile
├── viewer.html, app.js, style.css, js/   # Three.js digital twin (lab)
└── gis.html, js/map.js                   # Leaflet + Cesium overview
```

## Tech

QGIS · Python (shapely, pyshp) · MapLibre GL JS · vanilla JavaScript (ES modules) · Three.js · Leaflet · CesiumJS

## Roadmap

- Digitise the remaining ground-floor shops and the real stair / escalator / elevator positions (the build script accepts them as input instead of placing them)
- Restrooms, ATMs and exits as their own points of interest
- Opening hours and offers per shop (a JSON the mall can edit)
- Anonymous search analytics for the operator (“what do visitors look for and not find?”)

---

## 👤 Author

**Hossam Ayman** — GIS & front-end developer
[Portfolio](https://master--hossam-ayman.netlify.app/) · [GitHub](https://github.com/hossam43)
