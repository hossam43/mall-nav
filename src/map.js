// MallNav — MapLibre map: extruded floors, route ribbons, markers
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

const STACK_GAP = 12;          // metres between floors in "all floors" view
const ROUTE_WIDTH = 1.3;       // metres

export function createMap(container, data, geo) {
  const floors = data.floors.map((f) => f.level);
  const state = { floor: 0, view: '2d', selected: null, route: null, routeFloors: new Set(), usedCore: null };
  const handlers = { unit: () => {}, map: () => {} };
  // rotate the map so the building's long axis runs left → right (or top → bottom on phones)
  const bearing = -geo.angle;
  const padding = () => {
    const wide = container.clientWidth >= 900;
    if (wide) return { top: 120, bottom: 40, left: 440, right: 90 };
    const sheet = document.getElementById('sheet');
    const sheetH = sheet && !sheet.classList.contains('collapsed') ? sheet.offsetHeight : 64;
    return { top: 175, bottom: sheetH + 12, left: 14, right: 66 };
  };

  // Turn the building upright only when the free map area is taller than wide
  const portrait = () => {
    const p = padding();
    return container.clientHeight - p.top - p.bottom > (container.clientWidth - p.left - p.right) * 1.1;
  };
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
        { id: 'osm', type: 'raster', source: 'osm', paint: { 'raster-opacity': 0.22, 'raster-saturation': -1, 'raster-brightness-max': 0.55 } },
      ],
    },
    center: data.units[0].center,
    zoom: 17.5,
    maxZoom: 22,
    minZoom: 15,
    bearing: baseBearing(),
    attributionControl: { compact: true },
    dragRotate: true,
    pitchWithRotate: true,
  });

  map.on('error', (e) => console.error('[map]', e.error?.message || e));

  // ── data builders ─────────────────────────────────────────────────────
  const base = (floor) => (state.view === 'stack' ? floor * STACK_GAP : 0);
  const unitHeight = (u) => {
    if (state.view === '2d') return 0.2;
    if (u.group === 'available') return 0.4;
    return state.view === 'stack' ? 2.6 : 3.6;
  };

  function unitsFC() {
    return {
      type: 'FeatureCollection',
      features: data.units.map((u) => ({
        type: 'Feature',
        id: Number(u.id.slice(1)),
        properties: {
          id: u.id, floor: u.floor, name: u.name,
          color: u.id === state.selected ? '#ffffff' : GROUPS[u.group].color,
          base: base(u.floor) + 0.25,
          top: base(u.floor) + 0.25 + (u.id === state.selected && state.view !== '2d' ? 5 : unitHeight(u)),
        },
        geometry: { type: 'Polygon', coordinates: u.polygon },
      })),
    };
  }

  function platesFC() {
    return {
      type: 'FeatureCollection',
      features: floors.map((f) => ({
        type: 'Feature',
        properties: { floor: f, base: base(f), top: base(f) + 0.25 },
        geometry: { type: 'Polygon', coordinates: [data.boundary] },
      })),
    };
  }

  // ribbons in rotated metres → lng/lat polygons (fill-extrusion can float at a floor height)
  function ribbon(cells, floor, width, z0, z1) {
    const feats = [];
    const pts = cells.map(([i, j]) => geo.cellToXY(i, j));
    const hw = width / 2;
    const ring = (arr) => [...arr.map(([x, y]) => geo.toLngLat(x, y)), geo.toLngLat(...arr[0])];
    for (let k = 1; k < pts.length; k++) {
      const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
      const len = Math.hypot(x1 - x0, y1 - y0) || 1;
      const nx = (-(y1 - y0) / len) * hw, ny = ((x1 - x0) / len) * hw;
      feats.push(poly(ring([[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]])));
    }
    for (const [x, y] of pts) {   // round joints
      const oct = [];
      for (let a = 0; a < 8; a++) oct.push([x + Math.cos((a * Math.PI) / 4) * hw, y + Math.sin((a * Math.PI) / 4) * hw]);
      feats.push(poly(ring(oct)));
    }
    function poly(coords) {
      return { type: 'Feature', properties: { floor, base: z0, top: z1 }, geometry: { type: 'Polygon', coordinates: [coords] } };
    }
    return feats;
  }

  function column(x, y, r, floor, z0, z1, color) {
    const ring = [];
    for (let a = 0; a <= 12; a++) ring.push(geo.toLngLat(x + Math.cos((a * Math.PI) / 6) * r, y + Math.sin((a * Math.PI) / 6) * r));
    return { type: 'Feature', properties: { floor, base: z0, top: z1, color }, geometry: { type: 'Polygon', coordinates: [ring] } };
  }

  // origin / destination "beacons" (all-floors view, where DOM markers can't float)
  const beaconPos = { here: null, dest: null };
  function beaconsFC() {
    if (state.view !== 'stack') return { type: 'FeatureCollection', features: [] };
    const feats = [];
    for (const [key, color] of [['here', '#4f9eff'], ['dest', '#ff6b6b']]) {
      const p = beaconPos[key];
      if (!p) continue;
      const [x, y] = geo.toXY(p.lngLat);
      feats.push(column(x, y, 1.6, p.floor, base(p.floor) + 0.3, base(p.floor) + 6, color));
    }
    return { type: 'FeatureCollection', features: feats };
  }

  function routeFC() {
    if (!state.route) return { type: 'FeatureCollection', features: [] };
    const feats = [];
    for (const leg of state.route.legs) {
      const b = base(leg.floor) + 0.3;
      feats.push(...ribbon(leg.cells, leg.floor, ROUTE_WIDTH, b, b + 0.25));
    }
    // all-floors view: a vertical "riser" where the route changes floor
    if (state.view === 'stack' && state.route.core) {
      const [a, b] = state.route.legs;
      const lo = Math.min(a.floor, b.floor);
      const [x, y] = geo.cellToXY(...state.route.core.cell);
      feats.push(column(x, y, 1.1, lo, base(lo) + 0.3, base(Math.max(a.floor, b.floor)) + 0.55));
    }
    return { type: 'FeatureCollection', features: feats };
  }

  // ── layers ────────────────────────────────────────────────────────────
  // Build our layers as soon as the style is ready. We deliberately do not wait
  // for 'load': that event also waits for basemap tiles, and a slow or
  // rate-limited tile server would otherwise keep the whole app from starting.
  let initialised = false;
  const init = () => {
    if (initialised || !map.isStyleLoaded()) return;
    initialised = true;
    map.addSource('plates', { type: 'geojson', data: platesFC() });
    map.addSource('units', { type: 'geojson', data: unitsFC() });
    map.addSource('route', { type: 'geojson', data: routeFC() });
    map.addSource('comet', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addSource('beacons', { type: 'geojson', data: beaconsFC() });
    for (const f of floors) {
      map.addLayer({
        id: `plate-${f}`, type: 'fill-extrusion', source: 'plates', filter: ['==', ['get', 'floor'], f],
        paint: { 'fill-extrusion-color': '#151a26', 'fill-extrusion-base': ['get', 'base'], 'fill-extrusion-height': ['get', 'top'], 'fill-extrusion-opacity': 0.95 },
      });
      map.addLayer({
        id: `units-${f}`, type: 'fill-extrusion', source: 'units', filter: ['==', ['get', 'floor'], f],
        paint: {
          'fill-extrusion-color': ['get', 'color'], 'fill-extrusion-base': ['get', 'base'], 'fill-extrusion-height': ['get', 'top'],
          'fill-extrusion-opacity': 0.92, 'fill-extrusion-vertical-gradient': true,
        },
      });
      map.addLayer({
        id: `route-${f}`, type: 'fill-extrusion', source: 'route', filter: ['==', ['get', 'floor'], f],
        paint: { 'fill-extrusion-color': '#2dd4bf', 'fill-extrusion-base': ['get', 'base'], 'fill-extrusion-height': ['get', 'top'], 'fill-extrusion-opacity': 0.95 },
      });
      map.addLayer({
        id: `comet-${f}`, type: 'fill-extrusion', source: 'comet', filter: ['==', ['get', 'floor'], f],
        paint: { 'fill-extrusion-color': '#ffffff', 'fill-extrusion-base': ['get', 'base'], 'fill-extrusion-height': ['get', 'top'], 'fill-extrusion-opacity': 1 },
      });
    }
    map.addLayer({
      id: 'beacons', type: 'fill-extrusion', source: 'beacons',
      paint: { 'fill-extrusion-color': ['get', 'color'], 'fill-extrusion-base': ['get', 'base'], 'fill-extrusion-height': ['get', 'top'], 'fill-extrusion-opacity': 0.95 },
    });
    map.addLayer({
      id: 'outline', type: 'line', source: 'plates', filter: ['==', ['get', 'floor'], 0],
      paint: { 'line-color': '#4f9eff', 'line-opacity': 0.55, 'line-width': 1.5 },
    });
    buildMarkers();
    applyVisibility();
    fitMall(false);
    requestAnimationFrame(animate);
    map.triggerRepaint();
    readyResolve();
  };
  let readyResolve;
  const ready = new Promise((r) => (readyResolve = r));
  map.on('styledata', init);
  map.on('load', init);
  const poll = setInterval(() => { init(); if (initialised) clearInterval(poll); }, 100);

  // ── markers ───────────────────────────────────────────────────────────
  const labelMarkers = [];
  const coreMarkers = [];
  const entranceMarkers = [];
  let hereMarker = null, destMarker = null, hereFloor = null, destFloor = null;

  function buildMarkers() {
    for (const u of data.units) {
      if (u.group === 'available') continue;
      const g = GROUPS[u.group];
      const el = document.createElement('button');
      el.className = 'mk-label';
      el.innerHTML = `<i style="background:${g.color}22;color:${g.color}">${g.icon}</i><span></span>`;
      el.querySelector('span').textContent = u.name;
      el.setAttribute('aria-label', `${u.name}, ${GROUPS[u.group].label}`);
      el.addEventListener('click', (e) => { e.stopPropagation(); handlers.unit(u.id); });
      labelMarkers.push({ u, el, m: new maplibregl.Marker({ element: el }).setLngLat(u.center) });
    }
    for (const c of data.connectors) {
      const el = document.createElement('div');
      el.className = 'mk-core';
      el.textContent = `${c.type === 'elevator' ? '🛗 Elevator' : '⇅ Escalators'}`;
      el.title = c.name;
      coreMarkers.push({ c, el, m: new maplibregl.Marker({ element: el }).setLngLat(c.lngLat) });
    }
    for (const e of data.entrances) {
      const el = document.createElement('div');
      el.className = 'mk-entrance';
      el.textContent = '⇲ ' + e.name.replace(' Entrance', '');
      el.title = e.name;
      entranceMarkers.push({ e, el, m: new maplibregl.Marker({ element: el }).setLngLat(e.lngLat) });
    }
    map.on('zoom', updateLabelDensity);
  }

  function updateLabelDensity() {
    const z = map.getZoom();
    for (const { el, u } of labelMarkers) {
      el.classList.toggle('compact', z < 19.2 && u.id !== state.selected);
    }
  }

  const show = (marker, visible) => {
    if (visible && !marker._map) marker.addTo(map);
    if (!visible && marker._map) marker.remove();
  };

  function applyVisibility() {
    const stack = state.view === 'stack';
    for (const f of floors) {
      const visible = stack || f === state.floor;
      const op = stack && f !== state.floor ? 0.28 : 0.92;
      for (const id of [`plate-${f}`, `units-${f}`, `route-${f}`, `comet-${f}`]) {
        map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
      }
      map.setPaintProperty(`units-${f}`, 'fill-extrusion-opacity', op);
      map.setPaintProperty(`plate-${f}`, 'fill-extrusion-opacity', stack && f !== state.floor ? 0.35 : 0.95);
    }
    for (const { u, m } of labelMarkers) show(m, !stack && u.floor === state.floor);
    for (const { c, el, m } of coreMarkers) { show(m, !stack); el.classList.toggle('used', state.usedCore === c.id); }
    for (const { m } of entranceMarkers) show(m, !stack && state.floor === 0);
    if (hereMarker) show(hereMarker, !stack && hereFloor === state.floor);
    if (destMarker) show(destMarker, !stack && destFloor === state.floor);
    for (const { el, u } of labelMarkers) {
      el.classList.toggle('selected', u.id === state.selected);
      el.classList.toggle('dim', !!state.route && u.id !== state.selected && !state.highlightIds?.has(u.id));
    }
    updateLabelDensity();
  }

  function refreshData() {
    if (!map.getSource('units')) return;
    map.getSource('units').setData(unitsFC());
    map.getSource('plates').setData(platesFC());
    map.getSource('route').setData(routeFC());
    map.getSource('beacons').setData(beaconsFC());
  }

  // ── route animation: a bright "comet" runs along the route ───────────
  let cometT = 0, last = 0;
  function animate(ts) {
    const dt = Math.min(64, ts - (last || ts)); last = ts;
    if (state.route && map.getSource('comet') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const legs = state.route.legs;
      const total = legs.reduce((s, l) => s + l.len, 0);
      cometT = (cometT + (dt / 1000) * 14) % (total + 10);   // 14 m/s, short pause at the end
      let t = cometT, feats = [];
      for (const leg of legs) {
        if (t <= leg.len) {
          const seg = slice(leg.xy, Math.max(0, t - 4), t);
          if (seg.length > 1) {
            const b = base(leg.floor) + 0.55;
            feats = ribbonXY(seg, leg.floor, ROUTE_WIDTH * 0.7, b, b + 0.15);
          }
          break;
        }
        t -= leg.len;
      }
      map.getSource('comet').setData({ type: 'FeatureCollection', features: feats });
    }
    requestAnimationFrame(animate);
  }

  function ribbonXY(pts, floor, width, z0, z1) {
    const hw = width / 2, feats = [];
    for (let k = 1; k < pts.length; k++) {
      const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
      const len = Math.hypot(x1 - x0, y1 - y0) || 1;
      const nx = (-(y1 - y0) / len) * hw, ny = ((x1 - x0) / len) * hw;
      const ring = [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny], [x0 + nx, y0 + ny]].map(([x, y]) => geo.toLngLat(x, y));
      feats.push({ type: 'Feature', properties: { floor, base: z0, top: z1 }, geometry: { type: 'Polygon', coordinates: [ring] } });
    }
    return feats;
  }

  function slice(xy, a, b) {
    const out = [];
    let acc = 0;
    for (let k = 1; k < xy.length; k++) {
      const [x0, y0] = xy[k - 1], [x1, y1] = xy[k];
      const len = Math.hypot(x1 - x0, y1 - y0);
      const s0 = Math.max(a, acc), s1 = Math.min(b, acc + len);
      if (s1 > s0) {
        const p = (s) => [x0 + ((x1 - x0) * (s - acc)) / len, y0 + ((y1 - y0) * (s - acc)) / len];
        if (!out.length) out.push(p(s0));
        out.push(p(s1));
      }
      acc += len;
      if (acc > b) break;
    }
    return out;
  }

  // ── camera ────────────────────────────────────────────────────────────

  // Fit the building exactly: we know its size in metres along its own axes,
  // so compute the zoom directly instead of fitting a lat/lng bounding box
  // (which is much larger than the building once the map is rotated).
  const gridCenter = geo.toLngLat(...geo.cellToXY(geo.cols / 2 - 0.5, geo.rows / 2 - 0.5));
  const lenX = geo.cols * geo.cell, lenY = geo.rows * geo.cell;
  function zoomToFit(widthM, heightM, pad, rotated) {
    const w = container.clientWidth - pad.left - pad.right;
    const h = container.clientHeight - pad.top - pad.bottom;
    const [sx, sy] = rotated ? [heightM, widthM] : [widthM, heightM];
    const mpp = Math.max(sx / w, sy / h);                         // metres per pixel needed
    const lat = (gridCenter[1] * Math.PI) / 180;
    return Math.log2((78271.517 * Math.cos(lat)) / mpp);          // 512-px tiles
  }

  function fitMall(animate = true) {
    const pitch = state.view === '2d' ? 0 : state.view === '3d' ? 50 : 58;
    const pad = padding();
    let zoom = zoomToFit(lenX, lenY, pad, portrait());
    if (state.view === '3d') zoom -= 0.15;
    if (state.view === 'stack') zoom -= 0.4;
    map.easeTo({ center: gridCenter, zoom, bearing: baseBearing(), pitch, padding: pad, duration: animate ? 900 : 0 });
  }

  function boundsOf(coords) {
    const b = new maplibregl.LngLatBounds(coords[0], coords[0]);
    coords.forEach((c) => b.extend(c));
    return b;
  }

  function fitCoords(coords, extra = {}) {
    if (!coords.length) return;
    // extent of the coordinates along the building axes (metres)
    const xy = coords.map((c) => geo.toXY(c));
    const xs = xy.map((p) => p[0]), ys = xy.map((p) => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const pad = padding();
    const zoom = Math.min(19.6, zoomToFit(Math.max(30, Math.max(...xs) - Math.min(...xs)) + 24, Math.max(20, Math.max(...ys) - Math.min(...ys)) + 24, pad, portrait()));
    map.easeTo({ center: geo.toLngLat(cx, cy), zoom, bearing: baseBearing(), padding: pad, duration: 800, ...extra });
  }

  // ── interaction ───────────────────────────────────────────────────────
  map.on('click', (e) => {
    const layers = state.view === 'stack' ? floors.map((f) => `units-${f}`) : [`units-${state.floor}`];
    const hit = map.queryRenderedFeatures(e.point, { layers });
    if (hit.length) handlers.unit(hit[0].properties.id);
    else handlers.map(e.lngLat.toArray());
  });
  map.on('mousemove', (e) => {
    const hit = map.queryRenderedFeatures(e.point, { layers: [`units-${state.floor}`] });
    map.getCanvas().style.cursor = hit.length ? 'pointer' : '';
  });

  function pinEl() {
    const el = document.createElement('div');
    el.className = 'mk-dest';
    el.innerHTML = '<svg width="34" height="44" viewBox="0 0 34 44"><path d="M17 0C7.6 0 0 7.6 0 17c0 12.7 17 27 17 27s17-14.3 17-27C34 7.6 26.4 0 17 0z" fill="#ff6b6b"/><circle cx="17" cy="17" r="6.5" fill="#fff"/></svg>';
    return el;
  }

  // ── public API ────────────────────────────────────────────────────────
  return {
    ready,
    map,
    onUnitClick(fn) { handlers.unit = fn; },
    onMapClick(fn) { handlers.map = fn; },
    get floor() { return state.floor; },
    get view() { return state.view; },

    setFloor(f, { fly = false } = {}) {
      state.floor = f;
      if (!map.getSource('units')) return;
      applyVisibility();
      if (state.view === 'stack') refreshData();
      if (fly) fitMall();
    },

    setView(v) {
      state.view = v;
      if (!map.getSource('units')) return;
      refreshData();
      applyVisibility();
      if (state.route) this.fitRoute(); else fitMall();
    },

    select(unitId) {
      state.selected = unitId;
      refreshData();
      applyVisibility();
    },

    setHere(lngLat, floor, label) {
      hereMarker?.remove();
      const el = document.createElement('div');
      el.style.position = 'relative';
      el.innerHTML = '<div class="mk-here"></div><div class="mk-here-label"></div>';
      el.querySelector('.mk-here-label').textContent = label || 'You are here';
      hereMarker = new maplibregl.Marker({ element: el }).setLngLat(lngLat);
      hereFloor = floor;
      beaconPos.here = { lngLat, floor };
      refreshData();
      applyVisibility();
    },

    setDest(lngLat, floor) {
      destMarker?.remove();
      destMarker = null;
      beaconPos.dest = lngLat ? { lngLat, floor } : null;
      if (lngLat) {
        destMarker = new maplibregl.Marker({ element: pinEl(), anchor: 'bottom' }).setLngLat(lngLat);
        destFloor = floor;
      }
      refreshData();
      applyVisibility();
    },

    showRoute(route, highlightIds = []) {
      if (route) {
        for (const leg of route.legs) {
          leg.xy = leg.cells.map(([i, j]) => geo.cellToXY(i, j));
          leg.len = leg.xy.reduce((s, p, k) => (k ? s + Math.hypot(p[0] - leg.xy[k - 1][0], p[1] - leg.xy[k - 1][1]) : 0), 0);
        }
      }
      state.route = route;
      state.usedCore = route?.core?.id ?? null;
      state.highlightIds = new Set(highlightIds);
      cometT = 0;
      if (!route) map.getSource('comet')?.setData({ type: 'FeatureCollection', features: [] });
      refreshData();
      applyVisibility();
    },

    fitRoute(floorOnly) {
      if (!state.route) return;
      const legs = state.route.legs.filter((l) => floorOnly == null || l.floor === floorOnly);
      const coords = legs.flatMap((l) => l.cells.map(([i, j]) => geo.cellToLngLat(i, j)));
      const pitch = state.view === '2d' ? 0 : state.view === '3d' ? 50 : 58;
      if (state.view === 'stack') fitMall(); else fitCoords(coords, { pitch });
    },

    focus(lngLat, zoom = 20) {
      map.easeTo({ center: lngLat, zoom, padding: padding(), duration: 700 });
    },

    fitPoints(lngLats) { fitCoords(lngLats); },

    fitMall,
  };
}
