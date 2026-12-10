// MallNav — MapLibre map
//   2D: floor plan, Google-Maps-style route (casing + blue line + arrows), floor-change callouts
//   3D: extruded shops, modelled stairs / escalators / elevator shaft, route ribbon
//   Stack: all floors with openings in the slabs, flights between floors, glass elevator shaft
/* global maplibregl */

export const GROUPS = {
  food:      { label: 'Food & Drink', icon: '🍽', color: '#f5c542' },
  fashion:   { label: 'Fashion',      icon: '👗', color: '#4f9eff' },
  tech:      { label: 'Tech',         icon: '📱', color: '#9b7bff' },
  fun:       { label: 'Entertainment',icon: '🎬', color: '#ff6b6b' },
  beauty:    { label: 'Beauty & Health', icon: '💄', color: '#ff8fc7' },
  home:      { label: 'Home, Kids & Books', icon: '🧸', color: '#2dd4bf' },
  services:  { label: 'Services',     icon: '🛎', color: '#a3acc6' },
  available: { label: 'Available',    icon: '▢', color: '#2a3142' },
};
export const CORE_STYLE = {
  stairs:    { icon: '🪜', label: 'Stairs',    color: '#ffb347' },
  escalator: { icon: '⇅',  label: 'Escalator', color: '#c084fc' },
  elevator:  { icon: '🛗', label: 'Elevator',  color: '#34d399' },
};

const FH = 4.5;              // storey height in single-floor 3D (m)
const STACK_GAP = 22;        // storey spacing in the all-floors view (exaggerated)
const ROUTE_BLUE = '#3b82f6';

export function createMap(container, data, geo) {
  const floors = data.floors.map((f) => f.level);
  const top = Math.max(...floors);
  const state = { floor: 0, view: '2d', selected: null, route: null, network: false, highlight: new Set() };
  const handlers = { unit: () => {}, map: () => {}, floor: () => {} };

  // building frame in metres (axis-aligned after rotation)
  const bxy = data.boundary.map((c) => geo.toXY(c));
  const bx0 = Math.min(...bxy.map((p) => p[0])), bx1 = Math.max(...bxy.map((p) => p[0]));
  const by0 = Math.min(...bxy.map((p) => p[1])), by1 = Math.max(...bxy.map((p) => p[1]));
  const centerLL = geo.toLngLat((bx0 + bx1) / 2, (by0 + by1) / 2);
  const lenX = bx1 - bx0, lenY = by1 - by0;

  const padding = () => {
    if (container.clientWidth >= 900) return { top: 120, bottom: 40, left: 440, right: 96 };
    const sheet = document.getElementById('sheet');
    const h = sheet && !sheet.classList.contains('collapsed') ? sheet.offsetHeight : 64;
    return { top: 175, bottom: h + 12, left: 14, right: 66 };
  };
  const portrait = () => {
    const p = padding();
    return container.clientHeight - p.top - p.bottom > (container.clientWidth - p.left - p.right) * 1.1;
  };
  const bearing = -geo.angle;
  const baseBearing = () => (portrait() ? bearing - 90 : bearing);

  const map = new maplibregl.Map({
    container,
    style: {
      version: 8,
      sources: {
        osm: {
          type: 'raster', tileSize: 256, maxzoom: 19,
          tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
          attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Indoor data: own QGIS survey',
        },
      },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': '#070910' } },
        { id: 'osm', type: 'raster', source: 'osm', paint: { 'raster-opacity': 0.2, 'raster-saturation': -1, 'raster-brightness-max': 0.5 } },
      ],
    },
    center: centerLL, zoom: 17.5, maxZoom: 22, minZoom: 15,
    bearing: baseBearing(), attributionControl: { compact: true },
  });
  map.on('error', (e) => console.error('[map]', e.error?.message || e));

  // ── geometry helpers (metres in the building frame) ──────────────────
  const ring = (pts) => [...pts.map(([x, y]) => geo.toLngLat(x, y)), geo.toLngLat(...pts[0])];
  const feat = (props, coordinates, type = 'Polygon') => ({ type: 'Feature', properties: props, geometry: { type, coordinates } });
  const FC = (features) => ({ type: 'FeatureCollection', features });
  const base = (f) => (state.view === 'stack' ? f * STACK_GAP : 0);

  // core frames: rectangle + travel axis (A → B) in metres
  const cores = data.connectors.map((c) => {
    const pts = c.footprint.map((p) => geo.toXY(p));
    const x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0]));
    const y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1]));
    return { ...c, x0, x1, y0, y1, a: geo.toXY(c.axis[0]), b: geo.toXY(c.axis[1]) };
  });

  /** split a core footprint into n slices along its axis (towards `toB`) */
  function slices(c, n, toB) {
    const out = [];
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n;
      let q;
      if (c.horizontal) {
        const [s0, s1] = toB === (c.b[0] > c.a[0]) ? [c.x0 + (c.x1 - c.x0) * t0, c.x0 + (c.x1 - c.x0) * t1] : [c.x1 - (c.x1 - c.x0) * t1, c.x1 - (c.x1 - c.x0) * t0];
        q = [[s0, c.y0], [s1, c.y0], [s1, c.y1], [s0, c.y1]];
      } else {
        const [s0, s1] = toB === (c.b[1] > c.a[1]) ? [c.y0 + (c.y1 - c.y0) * t0, c.y0 + (c.y1 - c.y0) * t1] : [c.y1 - (c.y1 - c.y0) * t1, c.y1 - (c.y1 - c.y0) * t0];
        q = [[c.x0, s0], [c.x1, s0], [c.x1, s1], [c.x0, s1]];
      }
      out.push(q);
    }
    return out;
  }

  // ── sources ───────────────────────────────────────────────────────────
  function platesFC() {
    const holes = cores.map((c) => ring([[c.x0, c.y0], [c.x0, c.y1], [c.x1, c.y1], [c.x1, c.y0]]));
    return FC(floors.map((f) => feat({ floor: f, base: base(f) - (state.view === 'stack' ? 0.8 : 0), top: base(f) + 0.25 }, [data.boundary, ...holes])));
  }

  const unitHeight = (u) => {
    if (state.view === '2d') return 0.2;
    if (u.group === 'available') return 0.4;
    return state.view === 'stack' ? 1.4 : 3.6;
  };
  function unitsFC() {
    return FC(data.units.map((u) => {
      const sel = u.id === state.selected;
      return feat({
        id: u.id, floor: u.floor,
        color: sel ? '#ffffff' : GROUPS[u.group].color,
        base: base(u.floor) + 0.25,
        top: base(u.floor) + 0.25 + (sel && state.view !== '2d' ? 5 : unitHeight(u)),
      }, u.polygon);
    }));
  }

  // 2D symbols for the cores: footprint + treads / cross
  function cores2dFC() {
    const fills = [], lines = [];
    for (const c of cores) {
      for (const f of floors) {
        fills.push(feat({ floor: f, type: c.type, color: CORE_STYLE[c.type].color }, [ring([[c.x0, c.y0], [c.x1, c.y0], [c.x1, c.y1], [c.x0, c.y1]])]));
        if (c.type === 'elevator') {
          lines.push(feat({ floor: f }, [geo.toLngLat(c.x0, c.y0), geo.toLngLat(c.x1, c.y1)], 'LineString'));
          lines.push(feat({ floor: f }, [geo.toLngLat(c.x0, c.y1), geo.toLngLat(c.x1, c.y0)], 'LineString'));
        } else {
          const n = c.type === 'stairs' ? 14 : 18;
          for (const q of slices(c, n, true)) lines.push(feat({ floor: f }, [geo.toLngLat(...q[1]), geo.toLngLat(...q[2])], 'LineString'));
          // arrow showing the "up" direction on this floor
          const up = f % 2 === 0 ? [c.a, c.b] : [c.b, c.a];
          if (f < top) lines.push(feat({ floor: f, arrow: 1 }, [geo.toLngLat(...up[0]), geo.toLngLat(...up[1])], 'LineString'));
        }
      }
    }
    return { fills: FC(fills), lines: FC(lines) };
  }

  // 3D models of the cores
  function cores3dFC() {
    const out = [];
    const stack = state.view === 'stack';
    if (state.view === '2d') return FC(out);
    for (const c of cores) {
      const color = CORE_STYLE[c.type].color;
      if (c.type === 'elevator') {
        const z0 = stack ? 0 : 0.25, z1 = stack ? base(top) + 3.5 : FH;
        const inset = 0.25;
        out.push(feat({ floor: stack ? -1 : 'all', color, base: z0, top: z1, glass: 1 },
          [ring([[c.x0 + inset, c.y0 + inset], [c.x1 - inset, c.y0 + inset], [c.x1 - inset, c.y1 - inset], [c.x0 + inset, c.y1 - inset]])]));
        // the car, parked at the active floor
        const cz = stack ? base(state.floor) + 0.3 : 0.3;
        out.push(feat({ floor: stack ? -1 : 'all', color: '#d1fae5', base: cz, top: cz + 2.4, glass: 0 },
          [ring([[c.x0 + 0.6, c.y0 + 0.6], [c.x1 - 0.6, c.y0 + 0.6], [c.x1 - 0.6, c.y1 - 0.6], [c.x0 + 0.6, c.y1 - 0.6]])]));
        continue;
      }
      const n = c.type === 'stairs' ? 14 : 18;
      const flights = stack ? floors.slice(0, -1) : [state.floor < top ? state.floor : null];
      for (const f of flights) {
        if (f == null) continue;
        const rise = stack ? STACK_GAP : FH;
        const z0 = stack ? base(f) : 0;
        const towardB = f % 2 === 0;       // switch-back: direction alternates every floor
        slices(c, n, towardB).forEach((q, k) => {
          const h = z0 + ((k + 1) / n) * rise;
          const lo = c.type === 'escalator' ? Math.max(z0, h - 0.6) : z0;   // escalator = thin inclined band
          out.push(feat({ floor: stack ? -1 : 'all', color, base: lo, top: h, glass: 0 }, [ring(q)]));
        });
      }
      if (!stack && state.floor === top) {
        // top floor: the opening with a low balustrade
        const w = 0.15;
        for (const q of [[[c.x0, c.y0], [c.x1, c.y0], [c.x1, c.y0 + w], [c.x0, c.y0 + w]], [[c.x0, c.y1 - w], [c.x1, c.y1 - w], [c.x1, c.y1], [c.x0, c.y1]]]) {
          out.push(feat({ floor: 'all', color: '#cbd5e1', base: 0.25, top: 1.3, glass: 0 }, [ring(q)]));
        }
      }
    }
    return FC(out);
  }

  function networkFC() {
    const lines = [], points = [];
    for (const e of data.network.edges) {
      if (e.kind !== 'corridor' && e.kind !== 'spur') continue;
      lines.push(feat({ floor: data.network.nodes[e.a].floor, kind: e.kind }, e.coords, 'LineString'));
    }
    for (const n of data.network.nodes) {
      if (n.kind === 'junction' || n.kind === 'landing' || n.kind === 'entrance') points.push(feat({ floor: n.floor, kind: n.kind }, n.lngLat, 'Point'));
    }
    return { lines: FC(lines), points: FC(points) };
  }

  // Chaikin smoothing (display only) — rounded corners like a nav app
  function smooth(coords, rounds = 2) {
    let pts = coords.map((c) => geo.toXY(c));
    for (let r = 0; r < rounds; r++) {
      if (pts.length < 3) break;
      const out = [pts[0]];
      for (let k = 0; k < pts.length - 1; k++) {
        const [ax, ay] = pts[k], [bx, by] = pts[k + 1];
        if (k > 0) out.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25]);
        if (k < pts.length - 2) out.push([ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
      }
      out.push(pts[pts.length - 1]);
      pts = out;
    }
    return pts.map(([x, y]) => geo.toLngLat(x, y));
  }

  function routeLinesFC() {
    if (!state.route) return FC([]);
    return FC(state.route.legs.map((l) => feat({ floor: l.floor }, l.smooth, 'LineString')));
  }

  function ribbon(coords, floor, width, z0, z1) {
    const xy = coords.map((c) => geo.toXY(c)), hw = width / 2, out = [];
    for (let k = 1; k < xy.length; k++) {
      const [x0, y0] = xy[k - 1], [x1, y1] = xy[k];
      const L = Math.hypot(x1 - x0, y1 - y0) || 1;
      const nx = (-(y1 - y0) / L) * hw, ny = ((x1 - x0) / L) * hw;
      out.push(feat({ floor, base: z0, top: z1 }, [ring([[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]])]));
    }
    return out;
  }

  function route3dFC() {
    if (!state.route || state.view === '2d') return FC([]);
    const out = [];
    for (const l of state.route.legs) {
      const z = base(l.floor) + 0.3;
      out.push(...ribbon(l.smooth, l.floor, 1.3, z, z + 0.25));
    }
    if (state.view === 'stack') {
      // follow the route up the stairs / escalator / elevator
      for (const t of state.route.transfers) {
        const c = cores.find((k) => k.id === t.core.id);
        const lo = Math.min(t.fromFloor, t.toFloor), hi = Math.max(t.fromFloor, t.toFloor);
        if (c.type === 'elevator') {
          const cx = (c.x0 + c.x1) / 2, cy = (c.y0 + c.y1) / 2;
          out.push(feat({ floor: -1, base: base(lo) + 0.3, top: base(hi) + 0.55 }, [ring([[cx - 0.5, cy - 0.5], [cx + 0.5, cy - 0.5], [cx + 0.5, cy + 0.5], [cx - 0.5, cy + 0.5]])]));
          continue;
        }
        for (let f = lo; f < hi; f++) {
          const n = 14;
          slices(c, n, f % 2 === 0).forEach((q, k) => {
            // a narrow strip down the middle of each step
            const mid = c.horizontal
              ? [[q[0][0], (c.y0 + c.y1) / 2 - 0.35], [q[1][0], (c.y0 + c.y1) / 2 - 0.35], [q[1][0], (c.y0 + c.y1) / 2 + 0.35], [q[0][0], (c.y0 + c.y1) / 2 + 0.35]]
              : [[(c.x0 + c.x1) / 2 - 0.35, q[0][1]], [(c.x0 + c.x1) / 2 + 0.35, q[0][1]], [(c.x0 + c.x1) / 2 + 0.35, q[2][1]], [(c.x0 + c.x1) / 2 - 0.35, q[2][1]]];
            const h = base(f) + ((k + 1) / n) * STACK_GAP;
            out.push(feat({ floor: -1, base: h + 0.02, top: h + 0.3 }, [ring(mid)]));
          });
        }
      }
    }
    return FC(out);
  }

  // ── layers ────────────────────────────────────────────────────────────
  let initialised = false, readyResolve;
  const ready = new Promise((r) => (readyResolve = r));

  function arrowImage() {
    const s = 40, cv = document.createElement('canvas');
    cv.width = cv.height = s;
    const g = cv.getContext('2d');
    g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(13, 9); g.lineTo(26, 20); g.lineTo(13, 31); g.stroke();
    return g.getImageData(0, 0, s, s);
  }

  function init() {
    if (initialised || !map.isStyleLoaded()) return;
    initialised = true;
    map.addImage('route-arrow', arrowImage(), { pixelRatio: 2 });
    const c2 = cores2dFC(), net = networkFC();
    map.addSource('plates', { type: 'geojson', data: platesFC() });
    map.addSource('units', { type: 'geojson', data: unitsFC() });
    map.addSource('cores2d-fill', { type: 'geojson', data: c2.fills });
    map.addSource('cores2d-line', { type: 'geojson', data: c2.lines });
    map.addSource('cores3d', { type: 'geojson', data: cores3dFC() });
    map.addSource('net-lines', { type: 'geojson', data: net.lines });
    map.addSource('net-points', { type: 'geojson', data: net.points });
    map.addSource('route-lines', { type: 'geojson', data: routeLinesFC() });
    map.addSource('route3d', { type: 'geojson', data: route3dFC() });
    map.addSource('walker', { type: 'geojson', data: FC([]) });

    const ext = (id, source, filter, paint) => map.addLayer({ id, type: 'fill-extrusion', source, ...(filter ? { filter } : {}), paint: { 'fill-extrusion-base': ['get', 'base'], 'fill-extrusion-height': ['get', 'top'], ...paint } });
    for (const f of floors) {
      const onFloor = ['==', ['get', 'floor'], f];
      ext(`plate-${f}`, 'plates', onFloor, { 'fill-extrusion-color': ['#1c2436', '#1f2840', '#222c48'][f] || '#1a2030', 'fill-extrusion-opacity': 0.96 });
      ext(`units-${f}`, 'units', onFloor, { 'fill-extrusion-color': ['get', 'color'], 'fill-extrusion-opacity': 0.92, 'fill-extrusion-vertical-gradient': true });
      map.addLayer({ id: `unit-line-${f}`, type: 'line', source: 'units', filter: onFloor, paint: { 'line-color': '#070910', 'line-width': 1.2, 'line-opacity': 0.8 } });
      map.addLayer({ id: `core-fill-${f}`, type: 'fill', source: 'cores2d-fill', filter: onFloor, paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.28, 'fill-outline-color': ['get', 'color'] } });
      map.addLayer({ id: `core-line-${f}`, type: 'line', source: 'cores2d-line', filter: ['all', onFloor, ['!', ['has', 'arrow']]], paint: { 'line-color': '#e2e8f0', 'line-width': 1, 'line-opacity': 0.75 } });
      map.addLayer({ id: `core-arrow-${f}`, type: 'symbol', source: 'cores2d-line', filter: ['all', onFloor, ['has', 'arrow']], layout: { 'symbol-placement': 'line-center', 'icon-image': 'route-arrow', 'icon-size': 0.9, 'icon-rotation-alignment': 'map', 'icon-allow-overlap': true } });
      map.addLayer({ id: `net-line-${f}`, type: 'line', source: 'net-lines', filter: onFloor, paint: { 'line-color': ['match', ['get', 'kind'], 'corridor', '#2dd4bf', '#64748b'], 'line-width': ['match', ['get', 'kind'], 'corridor', 2, 1], 'line-dasharray': [2, 1.5], 'line-opacity': 0.85 } });
      map.addLayer({ id: `net-point-${f}`, type: 'circle', source: 'net-points', filter: onFloor, paint: { 'circle-radius': ['match', ['get', 'kind'], 'junction', 3.5, 5], 'circle-color': ['match', ['get', 'kind'], 'junction', '#2dd4bf', 'landing', '#f5c542', '#22c55e'], 'circle-stroke-color': '#070910', 'circle-stroke-width': 1.5 } });
      map.addLayer({ id: `route-casing-${f}`, type: 'line', source: 'route-lines', filter: onFloor, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': ['interpolate', ['linear'], ['zoom'], 17, 7, 20, 16] } });
      map.addLayer({ id: `route-line-${f}`, type: 'line', source: 'route-lines', filter: onFloor, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ROUTE_BLUE, 'line-width': ['interpolate', ['linear'], ['zoom'], 17, 4.5, 20, 11] } });
      map.addLayer({ id: `route-arrows-${f}`, type: 'symbol', source: 'route-lines', filter: onFloor, layout: { 'symbol-placement': 'line', 'symbol-spacing': 60, 'icon-image': 'route-arrow', 'icon-size': ['interpolate', ['linear'], ['zoom'], 17, 0.45, 20, 0.9], 'icon-rotation-alignment': 'map', 'icon-allow-overlap': true, 'icon-ignore-placement': true } });
    }
    ext('cores3d', 'cores3d', null, { 'fill-extrusion-color': ['get', 'color'], 'fill-extrusion-opacity': 0.85 });
    ext('route3d', 'route3d', null, { 'fill-extrusion-color': ROUTE_BLUE, 'fill-extrusion-opacity': 0.95 });
    map.addLayer({ id: 'walker', type: 'circle', source: 'walker', paint: { 'circle-radius': 6, 'circle-color': '#ffffff', 'circle-stroke-color': ROUTE_BLUE, 'circle-stroke-width': 3 } });
    map.addLayer({ id: 'outline', type: 'line', source: 'plates', filter: ['==', ['get', 'floor'], 0], paint: { 'line-color': '#4f9eff', 'line-opacity': 0.5, 'line-width': 1.5 } });

    buildMarkers();
    applyVisibility();
    fitMall(false);
    requestAnimationFrame(animate);
    map.triggerRepaint();
    readyResolve();
  }
  map.on('styledata', init);
  map.on('load', init);
  const poll = setInterval(() => { init(); if (initialised) clearInterval(poll); }, 100);

  // ── markers ───────────────────────────────────────────────────────────
  const labels = [], coreMarkers = [], entranceMarkers = [];
  let hereMarker = null, destMarker = null, hereFloor = null, destFloor = null;
  let transferMarkers = [];

  function buildMarkers() {
    for (const u of data.units) {
      if (u.group === 'available') continue;
      const g = GROUPS[u.group];
      const el = document.createElement('button');
      el.className = 'mk-label';
      el.innerHTML = `<i style="background:${g.color}22;color:${g.color}">${g.icon}</i><span></span>`;
      el.querySelector('span').textContent = u.name;
      el.setAttribute('aria-label', u.name);
      el.addEventListener('click', (e) => { e.stopPropagation(); handlers.unit(u.id); });
      labels.push({ u, el, m: new maplibregl.Marker({ element: el }).setLngLat(u.center) });
    }
    for (const c of cores) {
      const el = document.createElement('div');
      el.className = `mk-core ${c.type}`;
      el.textContent = `${CORE_STYLE[c.type].icon} ${CORE_STYLE[c.type].label}`;
      el.title = c.name;
      coreMarkers.push({ c, el, m: new maplibregl.Marker({ element: el, offset: [0, -16] }).setLngLat(c.center) });
    }
    for (const e of data.entrances) {
      const el = document.createElement('div');
      el.className = 'mk-entrance';
      el.textContent = `⇲ ${e.name.replace(' Entrance', '')}`;
      entranceMarkers.push({ m: new maplibregl.Marker({ element: el }).setLngLat(e.lngLat) });
    }
    map.on('zoom', density);
  }

  function density() {
    const z = map.getZoom();
    for (const { el, u } of labels) el.classList.toggle('compact', z < 19.2 && u.id !== state.selected);
    for (const { el } of coreMarkers) el.classList.toggle('compact', z < 18.6);
  }

  const show = (m, v) => { if (v && !m._map) m.addTo(map); if (!v && m._map) m.remove(); };

  function applyVisibility() {
    const stack = state.view === 'stack', flat = state.view === '2d';
    const vis = (id, v) => map.getLayer(id) && map.setLayoutProperty(id, 'visibility', v ? 'visible' : 'none');
    for (const f of floors) {
      const on = stack || f === state.floor;
      vis(`plate-${f}`, on); vis(`units-${f}`, on);
      vis(`unit-line-${f}`, flat && on);
      vis(`core-fill-${f}`, flat && on); vis(`core-line-${f}`, flat && on); vis(`core-arrow-${f}`, flat && on);
      vis(`net-line-${f}`, state.network && !stack && on); vis(`net-point-${f}`, state.network && !stack && on);
      vis(`route-casing-${f}`, flat && on); vis(`route-line-${f}`, flat && on); vis(`route-arrows-${f}`, flat && on);
      map.setPaintProperty(`units-${f}`, 'fill-extrusion-opacity', stack && f !== state.floor ? 0.55 : 0.92);
      map.setPaintProperty(`plate-${f}`, 'fill-extrusion-opacity', stack ? 0.88 : 0.96);
    }
    vis('cores3d', !flat); vis('route3d', !flat); vis('walker', !stack);
    vis('outline', !stack);
    for (const { u, m } of labels) show(m, !stack && u.floor === state.floor);
    for (const { m } of coreMarkers) show(m, !stack);
    for (const { m } of entranceMarkers) show(m, !stack && state.floor === 0);
    if (hereMarker) show(hereMarker, !stack && hereFloor === state.floor);
    if (destMarker) show(destMarker, !stack && destFloor === state.floor);
    for (const t of transferMarkers) show(t.m, !stack && t.floor === state.floor);
    for (const { el, u } of labels) {
      el.classList.toggle('selected', u.id === state.selected);
      el.classList.toggle('dim', !!state.route && u.id !== state.selected && !state.highlight.has(u.id));
    }
    density();
  }

  function refresh() {
    if (!initialised) return;
    map.getSource('units').setData(unitsFC());
    map.getSource('plates').setData(platesFC());
    map.getSource('cores3d').setData(cores3dFC());
    map.getSource('route-lines').setData(routeLinesFC());
    map.getSource('route3d').setData(route3dFC());
  }

  // floor-change callouts at the ends of each leg (tap → go to that floor)
  function buildTransferMarkers() {
    transferMarkers.forEach((t) => t.m.remove());
    transferMarkers = [];
    if (!state.route) return;
    const fname = (f) => data.floors.find((x) => x.level === f)?.name;
    state.route.transfers.forEach((t, i) => {
      const style = CORE_STYLE[t.type];
      const up = t.toFloor > t.fromFloor;
      const out = document.createElement('button');
      out.className = 'mk-transfer';
      out.innerHTML = `<b>${style.icon}</b><span>${up ? '↑' : '↓'} ${fname(t.toFloor)}</span><em>${t.core.name}</em>`;
      out.addEventListener('click', (e) => { e.stopPropagation(); handlers.floor(t.toFloor, i + 1); });
      const legEnd = state.route.legs[i].coords.at(-1);
      transferMarkers.push({ floor: t.fromFloor, m: new maplibregl.Marker({ element: out, anchor: 'bottom', offset: [0, -10] }).setLngLat(legEnd) });
      const inn = document.createElement('button');
      inn.className = 'mk-transfer arrive';
      inn.innerHTML = `<b>${style.icon}</b><span>From ${fname(t.fromFloor)}</span>`;
      inn.addEventListener('click', (e) => { e.stopPropagation(); handlers.floor(t.fromFloor, i); });
      transferMarkers.push({ floor: t.toFloor, m: new maplibregl.Marker({ element: inn, anchor: 'bottom', offset: [0, -10] }).setLngLat(state.route.legs[i + 1].coords[0]) });
    });
  }

  // ── walker animation along the current floor's leg ───────────────────
  let walkS = 0, last = 0;
  function animate(ts) {
    const dt = Math.min(64, ts - (last || ts)); last = ts;
    if (initialised && state.route && state.view !== 'stack' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const leg = state.route.legs.find((l) => l.floor === state.floor);
      if (leg && leg.len > 0) {
        walkS = (walkS + (dt / 1000) * 9) % (leg.len + 6);
        map.getSource('walker').setData(FC([feat({}, along(leg, Math.min(walkS, leg.len)), 'Point')]));
      } else map.getSource('walker').setData(FC([]));
    }
    requestAnimationFrame(animate);
  }
  function along(leg, s) {
    let acc = 0;
    for (let k = 1; k < leg.xy.length; k++) {
      const L = geo.dist(leg.xy[k - 1], leg.xy[k]);
      if (acc + L >= s) {
        const t = (s - acc) / (L || 1);
        return geo.toLngLat(leg.xy[k - 1][0] + (leg.xy[k][0] - leg.xy[k - 1][0]) * t, leg.xy[k - 1][1] + (leg.xy[k][1] - leg.xy[k - 1][1]) * t);
      }
      acc += L;
    }
    return leg.smooth.at(-1);
  }

  // ── camera ────────────────────────────────────────────────────────────
  function zoomFor(wM, hM) {
    const p = padding();
    const w = container.clientWidth - p.left - p.right, h = container.clientHeight - p.top - p.bottom;
    const [sx, sy] = portrait() ? [hM, wM] : [wM, hM];
    const mpp = Math.max(sx / w, sy / h);
    return Math.log2((78271.517 * Math.cos((centerLL[1] * Math.PI) / 180)) / mpp);
  }
  const pitchFor = () => (state.view === '2d' ? 0 : state.view === '3d' ? 52 : 64);

  function fitMall(animate = true) {
    let zoom = zoomFor(lenX, lenY);
    if (state.view === '3d') zoom -= 0.15;
    if (state.view === 'stack') zoom -= 0.5;
    map.easeTo({ center: centerLL, zoom, bearing: baseBearing(), pitch: pitchFor(), padding: padding(), duration: animate ? 900 : 0 });
  }

  function fitCoords(coords) {
    if (!coords.length) return;
    const xy = coords.map((c) => geo.toXY(c));
    const xs = xy.map((p) => p[0]), ys = xy.map((p) => p[1]);
    const w = Math.max(55, Math.max(...xs) - Math.min(...xs)) + 24, h = Math.max(35, Math.max(...ys) - Math.min(...ys)) + 24;
    map.easeTo({
      center: geo.toLngLat((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2),
      zoom: Math.min(19.8, zoomFor(w, h)), bearing: baseBearing(), pitch: pitchFor(), padding: padding(), duration: 800,
    });
  }

  // ── interaction ───────────────────────────────────────────────────────
  map.on('click', (e) => {
    const layers = state.view === 'stack' ? floors.map((f) => `units-${f}`) : [`units-${state.floor}`];
    const hit = map.queryRenderedFeatures(e.point, { layers });
    if (hit.length) handlers.unit(hit[0].properties.id);
    else handlers.map(e.lngLat.toArray());
  });
  map.on('mousemove', (e) => {
    if (!initialised) return;
    const hit = map.queryRenderedFeatures(e.point, { layers: [`units-${state.floor}`] });
    map.getCanvas().style.cursor = hit.length ? 'pointer' : '';
  });

  function pinEl() {
    const el = document.createElement('div');
    el.className = 'mk-dest';
    el.innerHTML = '<svg width="34" height="44" viewBox="0 0 34 44"><path d="M17 0C7.6 0 0 7.6 0 17c0 12.7 17 27 17 27s17-14.3 17-27C34 7.6 26.4 0 17 0z" fill="#ef4444"/><circle cx="17" cy="17" r="6.5" fill="#fff"/></svg>';
    return el;
  }

  // ── public API ────────────────────────────────────────────────────────
  return {
    ready, map,
    onUnitClick(fn) { handlers.unit = fn; },
    onMapClick(fn) { handlers.map = fn; },
    onFloorRequest(fn) { handlers.floor = fn; },
    get floor() { return state.floor; },
    get view() { return state.view; },
    get network() { return state.network; },

    setFloor(f) { state.floor = f; walkS = 0; if (!initialised) return; refresh(); applyVisibility(); },
    setView(v) { state.view = v; if (!initialised) return; refresh(); applyVisibility(); state.route ? this.fitLeg(state.floor) : fitMall(); },
    toggleNetwork(on = !state.network) { state.network = on; applyVisibility(); return on; },
    select(id) { state.selected = id; refresh(); applyVisibility(); },

    setHere(lngLat, floor, label) {
      hereMarker?.remove();
      const el = document.createElement('div');
      el.style.position = 'relative';
      el.innerHTML = '<div class="mk-here"></div><div class="mk-here-label"></div>';
      el.querySelector('.mk-here-label').textContent = label;
      hereMarker = new maplibregl.Marker({ element: el }).setLngLat(lngLat);
      hereFloor = floor;
      applyVisibility();
    },
    setDest(lngLat, floor) {
      destMarker?.remove(); destMarker = null;
      if (lngLat) { destMarker = new maplibregl.Marker({ element: pinEl(), anchor: 'bottom' }).setLngLat(lngLat); destFloor = floor; }
      applyVisibility();
    },
    showRoute(route, highlight = []) {
      if (route) for (const l of route.legs) { l.smooth = smooth(l.coords); l.xy = l.smooth.map((c) => geo.toXY(c)); l.len = l.xy.reduce((s, p, k) => (k ? s + geo.dist(l.xy[k - 1], p) : 0), 0); }
      state.route = route;
      state.highlight = new Set(highlight);
      walkS = 0;
      if (!route && initialised) map.getSource('walker').setData(FC([]));
      buildTransferMarkers();
      refresh(); applyVisibility();
    },
    fitLeg(floor) {
      if (!state.route) return fitMall();
      if (state.view === 'stack') return fitMall();
      const coords = state.route.legs.filter((l) => l.floor === floor).flatMap((l) => l.coords);
      coords.length ? fitCoords(coords) : fitMall();
    },
    fitPoints: fitCoords,
    fitMall,
  };
}
