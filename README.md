# 🏬 MallNav — Indoor GIS Digital Twin

MallNav is a browser-based indoor navigation prototype for a three-floor shopping mall. It starts from GIS work done in QGIS (a georeferenced floor plan, digitised shop units and the building outline) and goes all the way to a 3D Three.js twin with A* routing and live, turn-by-turn navigation.

No framework and no build step. It is plain HTML, CSS and JavaScript on top of Leaflet, CesiumJS and Three.js.

---

## ✨ Features

### 🗺️ GIS landing page — `index.html`
- **Leaflet 2D map** on OpenStreetMap showing the real shop-unit polygons digitised in QGIS (`assets/geojson/mall_units.geojson`, 110 units, CRS84)
- **Floor filter** (Ground / Floor 1 / Floor 2) and **category colour coding** with a legend
- **Unit popups** showing name, floor, unit ID and category, with a link to the indoor viewer
- **Live cursor coordinates** in WGS 84
- **CesiumJS 3D globe**: the shop blocks are placed on the WGS 84 ellipsoid using scene-to-geographic transforms (1 scene unit = 1 m)

### 🧭 Indoor 3D viewer — `viewer.html`
- **Three-floor 3D model** with 35+ shop blocks, a corridor network, escalators, elevators and entrances
- **A\* routing** on a walkable graph whose nodes sit on corridor centrelines, so routes never cut through shops
- **Turn-by-turn instructions** including floor changes ("Take the escalator down to Floor 1")
- **Step-free routing**: one toggle avoids escalators and routes through elevators only, for wheelchairs, strollers and trolleys. The setting is remembered.
- **Live navigation**: browser Geolocation is mapped to indoor X/Z with an affine transform, or you can enter a manual position or simulate a walk. It snaps to the nearest graph node, re-routes when you go off-route, shows a live ETA (1.2 m/s walking speed) and has a "Follow me" camera.
- **Search** with keyboard support: press `/` to focus, use ↑ ↓ to move and Enter to fly to the shop
- Floor isolation, minimap, labels, wireframe and network overlays

---

## 🛰️ GIS workflow

```
Floor plan image ──► Georeference in QGIS (GCPs: floor0.png.points)
                         │
                         ▼
             floor0_modified.tif  (georeferenced raster)
                         │
          Digitise ──────┼──────► mall_boundary.shp   (building outline)
                         └──────► mall_units.geojson  (shop polygons: id, name, floor, category)
                                          │
                                          ▼
                        Leaflet (2D)  ·  CesiumJS (3D globe)  ·  Three.js (indoor twin)
```

The QGIS project (`assets/photo-2D/Q-Map-2D.qgz`) and every intermediate layer are in the repo, so the data can be rebuilt or extended.

**Georeference anchor:** the scene origin `(0, 0, 0)` is at 50.056375° N, 20.027750° E, 210 m ASL (Kraków, Poland). +X points east, +Z points south, and 1 unit equals 1 metre.

---

## 🛠️ Tech Stack

| Area | Tools |
|---|---|
| Desktop GIS | QGIS (georeferencing, digitising, GeoJSON / Shapefile export) |
| Web mapping | Leaflet 1.9, OpenStreetMap tiles |
| 3D globe | CesiumJS 1.114 |
| Indoor 3D | Three.js r128 |
| Routing | Custom A\* with a binary-heap priority queue |
| Positioning | Geolocation API with an affine transform to indoor coordinates |
| UI | Vanilla JavaScript, CSS custom properties |

---

## 📁 Project Structure

```
mall-nav/
├── index.html              # GIS landing page (Leaflet + Cesium)
├── viewer.html             # Indoor 3D viewer + navigation
├── app.js                  # Three.js scene, shop data, floor/visibility controls
├── style.css
├── js/
│   ├── map.js              # Leaflet + Cesium logic for index.html
│   ├── data/               # nodes.js, edges.js, shops.js (routing graph + POIs)
│   ├── utils/pathFinder.js # A* search (+ step-free mode)
│   ├── services/           # routing, location, live navigation, GeoJSON loader
│   └── components/         # route line, user marker, Phase 3 UI, GeoJSON extruder
└── assets/
    ├── geojson/mall_units.geojson
    └── photo-2D/           # floor plans, georeferenced raster, QGIS project, boundary shapefile
```

---

## 🚀 Getting Started

The pages load `fetch()` data, so serve the folder rather than opening the files directly:

```bash
git clone https://github.com/hossam43/mall-nav.git
cd mall-nav
npx serve .        # or: python -m http.server 8000
```

Then open `http://localhost:3000` (or `:8000`). `viewer.html` is the indoor 3D twin.

> The Cesium globe uses a Cesium ion token set in `js/map.js`. For your own deployment, create a free token at [ion.cesium.com](https://ion.cesium.com/) and replace it.

---

## 🧠 Design Notes

- **Corridor-first layout:** graph nodes are placed on corridor centrelines first, and shops are attached with short spur edges. Any shortest path is therefore a walkable path.
- **Vertical edges carry a penalty** (escalator +12, elevator +18), so the router prefers staying on the same floor unless a floor change is really needed.
- **Snapping:** raw positions (GPS or manual) are snapped to the nearest node on the active floor before routing.

---

## 🗺️ Roadmap

- [ ] Extrude the QGIS `mall_units.geojson` polygons directly into the 3D viewer (`geoExtruder.js` and `geoLoader.js` already handle the projection)
- [ ] Build the routing graph from digitised corridor centrelines instead of hand-written nodes
- [ ] Emergency-exit overlay and live occupancy heatmap
- [ ] Deep links between a Leaflet unit popup and the same shop in the 3D viewer

---

## 👤 Author

**Hossam Ayman**, GIS & front-end developer
[Portfolio](https://master--hossam-ayman.netlify.app/) · [GitHub](https://github.com/hossam43)
