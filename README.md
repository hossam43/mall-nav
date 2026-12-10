# ◈ MallNav — indoor wayfinding from a QGIS survey to every phone

**Scan a QR code on a pillar → search “sushi” → follow the route across floors.**
No app to install, no Bluetooth beacons, no kiosk hardware. Just a web page, built on real GIS data.

![MallNav — 3D route on Floor 2](docs/route-3d.jpg)

---

## The problem it solves

Large malls lose visitors to confusion: people can’t find the shop they came for, don’t know a floor exists, or give up looking for the pharmacy. Classic solutions are expensive — touch-screen kiosks, native apps nobody downloads, beacon networks that need batteries and maintenance.

**MallNav replaces all of that with printed QR stickers and a link.**

| For shoppers | For the mall operator |
|---|---|
| “You are here” from the QR they just scanned | Deploy with stickers — print them from the app’s own menu |
| Search any shop; categories sorted by **real walking time** | No beacons, no app store, works on every phone |
| Turn-by-turn steps with landmarks: *“Turn right at Coffee Lounge”* | **Step-free routing** (elevators only) for wheelchairs, strollers, trolleys |
| Floor changes explained: *“Take the escalators up to Floor 2”* | Empty units are shown as **“For lease”**, with a route to Customer Service |
| Share a route link with a friend | **Kiosk mode** (`?kiosk=1`) resets itself after 90 s of inactivity |

---

## Features

- **Search & discover** — instant search, category chips, results ranked nearest-first (walking time across floors, not straight-line distance)
- **Turn-by-turn navigation** — big “current step” card, Next/Back, the map follows each step and switches floor automatically
- **Multi-floor routing** — tries every escalator/elevator core and picks the fastest; step-free mode uses the elevator only
- **Three views** — clean 2D plan, 3D extruded shops, and an **all-floors stack** showing the route rising through the building
- **QR start points** — `?from=entrance-1`, `?from=core-2`, `?from=<shop id>` or `?from=lng,lat,floor`
- **Shareable routes** — `?from=…&to=…&sf=1`
- **Responsive** — bottom-sheet UI on phones, side panel on desktop; keyboard shortcuts (`/` to search, `Esc`)

<p>
<img src="docs/mobile-route.jpg" width="260" alt="Phone: step 5 of 6" />
<img src="docs/all-floors.jpg" width="560" alt="All floors stacked with the route" />
</p>

---

## How it works — the GIS pipeline

```
Floor plan images ──► QGIS: georeference (GCPs) ──► floor0_modified.tif
                              │
                              ├──► mall_boundary.shp      building outline
                              └──► mall_units.geojson     110 shop polygons (name, floor, category)
                                          │
                  tools/build_mall.py  (Python · shapely)
                  ├─ WGS 84 → local metres → rotated to the building axis
                  ├─ clean multipart digitising (detached parts → leasable units)
                  ├─ walkable space = building − shops, rasterised at 0.5 m per floor
                  ├─ a door cell for every shop
                  ├─ 2 escalator cores + 1 elevator placed in the widest corridor
                  └─ entrances where corridors meet the façade
                                          │
                                   data/mall.json (300 KB)
                                          │
                  Browser
                  ├─ A* on the grid (8-connected, wall-avoiding) ≈ 10–30 ms per route
                  ├─ line-of-sight smoothing → instructions with landmarks
                  ├─ Dijkstra flood → walking time to every shop (“nearest first”)
                  └─ MapLibre GL: fill-extrusion floors, route ribbons, animated route
```

Rebuild the network after editing the QGIS layers:

```bash
pip install shapely pyshp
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
│   ├── map.js            # MapLibre: extruded floors, route ribbons, markers
│   ├── router.js         # A*, smoothing, instructions, travel times
│   └── geo.js            # lng/lat ⇄ metres ⇄ grid transform
├── data/mall.json        # generated routable dataset
├── tools/build_mall.py   # QGIS layers → data/mall.json
├── assets/               # QGIS project, georeferenced floor plans, GeoJSON, shapefile
├── viewer.html, app.js, style.css, js/   # Three.js digital twin (lab)
└── gis.html, js/map.js                   # Leaflet + Cesium overview
```

## Tech

QGIS · Python (shapely, pyshp) · MapLibre GL JS · vanilla JavaScript (ES modules) · Three.js · Leaflet · CesiumJS

## Roadmap

- Digitise the remaining ground-floor shops and real escalator/elevator positions
- Restrooms, ATMs and exits as their own points of interest
- Opening hours and offers per shop (a JSON the mall can edit)
- Anonymous search analytics for the operator (“what do visitors look for and not find?”)

---

## 👤 Author

**Hossam Ayman** — GIS & front-end developer
[Portfolio](https://master--hossam-ayman.netlify.app/) · [GitHub](https://github.com/hossam43)
