// ═══════════════════════════════════════════════════════════════
//  MallNav Phase 3 — Location Service
//
//  Manages user position through two modes:
//    • 'browser' — real Geolocation API (lat/lng → indoor X/Z via
//                  an affine transform calibrated to the mall grid)
//    • 'manual'  — user types X/Z + picks floor in the UI
//    • 'simulate'— setInterval walk-path that moves the marker
//                  along the current route nodes
//
//  Snapping: every raw position is snapped to the nearest graph
//  node on the active floor using euclidean distance.
//
//  Public API:
//    LocationService.startManual(x, z, floor)
//    LocationService.startBrowser()
//    LocationService.startSimulation(pathNodes)
//    LocationService.stopSimulation()
//    LocationService.getPosition()          → { x,y,z,floor, nodeId }
//    LocationService.getNearestNodeId()     → string
//    LocationService.onPositionChange(cb)   → unsubscribe fn
// ═══════════════════════════════════════════════════════════════

window.MallApp = window.MallApp || {};

window.MallApp.LocationService = (() => {

  const FH = 5; // floor height — must match Data.FLOOR_HEIGHT

  let _pos        = null;   // { x, y, z, floor, nodeId }
  let _simTimer   = null;
  let _geoWatch   = null;
  let _callbacks  = [];
  let _simStep    = 0;
  let _simPath    = [];

  // ── Calibration: browser lat/lng → mall X/Z ──────────────────
  // The mall sits at roughly 50.0564°N, 20.0278°E.
  // 1 degree lat ≈ 111 000 m,  1 degree lng ≈ 74 000 m at this latitude.
  // Mall grid spans ±29 units (58 m across).
  // These constants map geo coords to the Three.js coordinate system.
  const GEO_ORIGIN = { lat: 50.056375, lng: 20.027750 };
  const SCALE_X    = 74000;   // m per degree lng  (east → +X)
  const SCALE_Z    = 111000;  // m per degree lat  (north → -Z)

  function _geoToXZ(lat, lng) {
    const dlng = lng - GEO_ORIGIN.lng;
    const dlat = lat - GEO_ORIGIN.lat;
    return {
      x: dlng * SCALE_X,
      z: -dlat * SCALE_Z, // north = -Z in Three.js
    };
  }

  // ── Snap raw X/Z/floor to nearest graph node ──────────────────
  function _snap(x, z, floor) {
    const { nodes } = window.MallGraph.Nodes;
    let best = null, bestDist = Infinity;
    nodes.forEach(n => {
      if (n.floor !== floor) return;
      const d = Math.sqrt((n.x - x) ** 2 + (n.z - z) ** 2);
      if (d < bestDist) { bestDist = d; best = n; }
    });
    return best;
  }

  // ── Notify all subscribers ────────────────────────────────────
  function _emit() {
    _callbacks.forEach(cb => { try { cb(_pos); } catch(e){} });
  }

  // ── Commit a raw X/Z/floor position ──────────────────────────
  function _commit(x, z, floor) {
    const node = _snap(x, z, floor);
    const y    = floor * FH + 0.4;
    _pos = {
      x: node ? node.x : x,
      y,
      z: node ? node.z : z,
      floor,
      nodeId: node ? node.id : null,
      rawX: x, rawZ: z,
    };
    // Update 3D marker
    if (window.MallApp.UserMarker) {
      window.MallApp.UserMarker.setPosition(_pos.x, _pos.y, _pos.z, floor);
      window.MallApp.UserMarker.setVisible(true);
    }
    _emit();
  }

  // ── Manual mode ───────────────────────────────────────────────
  function startManual(x, z, floor) {
    _stopAll();
    _commit(parseFloat(x) || 0, parseFloat(z) || 0, parseInt(floor) || 0);
  }

  // ── Browser GPS mode ─────────────────────────────────────────
  function startBrowser(floor) {
    _stopAll();
    if (!navigator.geolocation) {
      _emitError('Geolocation not supported by this browser.');
      return;
    }
    floor = parseInt(floor) || 0;
    _geoWatch = navigator.geolocation.watchPosition(
      pos => {
        const { x, z } = _geoToXZ(pos.coords.latitude, pos.coords.longitude);
        _commit(x, z, floor);
      },
      err => _emitError('GPS error: ' + err.message),
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 10000 }
    );
  }

  // ── Simulation mode ───────────────────────────────────────────
  // Walks along an array of graph nodes, stepping every STEP_MS ms.
  // When it reaches the end it stops (arrival).
  const STEP_MS = 1800; // ms per node hop

  function startSimulation(pathNodes) {
    _stopSimulation();
    if (!pathNodes || pathNodes.length < 2) return;
    _simPath = pathNodes;
    _simStep = 0;

    function step() {
      if (_simStep >= _simPath.length) {
        _stopSimulation();
        if (window.MallApp.LiveNav) window.MallApp.LiveNav.onArrival();
        return;
      }
      const n = _simPath[_simStep];
      _commit(n.x, n.z, n.floor);
      _simStep++;
      _simTimer = setTimeout(step, STEP_MS);
    }
    step();
  }

  function _stopSimulation() {
    if (_simTimer) { clearTimeout(_simTimer); _simTimer = null; }
  }

  function _stopAll() {
    _stopSimulation();
    if (_geoWatch !== null) {
      navigator.geolocation.clearWatch(_geoWatch);
      _geoWatch = null;
    }
  }

  // ── Public getters ────────────────────────────────────────────
  function getPosition() { return _pos ? { ..._pos } : null; }
  function getNearestNodeId() { return _pos ? _pos.nodeId : null; }

  // ── Subscription ──────────────────────────────────────────────
  function onPositionChange(cb) {
    _callbacks.push(cb);
    return () => { _callbacks = _callbacks.filter(c => c !== cb); };
  }

  function _emitError(msg) {
    console.warn('[LocationService]', msg);
    const el = document.getElementById('p3-error');
    if (el) { el.textContent = msg; el.style.display = 'block'; setTimeout(() => el.style.display = 'none', 4000); }
  }

  return {
    startManual,
    startBrowser,
    startSimulation,
    stopSimulation: _stopSimulation,
    getPosition,
    getNearestNodeId,
    onPositionChange,
  };
})();