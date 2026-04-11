// ═══════════════════════════════════════════════════════════════
//  MallNav Phase 3 — LiveNav
//
//  Orchestrates everything real-time:
//    • Subscribes to LocationService position updates
//    • Re-routes from current node to active destination whenever
//      the user moves off-route (deviation > REROUTE_THRESHOLD)
//    • Keeps ETA live (walk speed 1.2 m/s)
//    • "Follow Me" mode: camera tracks the user marker each frame
//    • Nearest-POI suggestions (restroom, exit, elevator)
//
//  Does NOT touch Phase 1/2 files — calls their public APIs only:
//    MallGraph.PathFinder.findShortestPath()
//    MallApp.RoutingService.route() / .clearRoute()
//    MallApp.RoutePath.draw() / .clear()
//    MallApp.Scene.setFloorFilter() / .getSpherical() / ._target
// ═══════════════════════════════════════════════════════════════

window.MallApp = window.MallApp || {};

window.MallApp.LiveNav = (() => {

  // ── Constants ─────────────────────────────────────────────────
  const WALK_SPEED_MS  = 1.2;          // m per second (average mall walk)
  const REROUTE_THRESH = 8;            // units off-route before re-routing
  const ETA_UPDATE_MS  = 1000;         // how often ETA label refreshes
  const FOLLOW_LERP    = 0.07;         // camera follow smoothing factor
  const FH             = 5;            // floor height

  // ── State ─────────────────────────────────────────────────────
  let _destNodeId    = null;
  let _activeRoute   = null;   // { path, totalCost, edgeTypes, instructions }
  let _followMe      = false;
  let _etaTimer      = null;
  let _posUnsub      = null;
  let _remainingCost = 0;

  // ── POI catalogue (nodeId → category tags) ───────────────────
  // Used to resolve "nearest X" queries without modifying nodes.js
  const POI_TAGS = {
    // Restrooms
    'GF-SE-AMN':  ['restroom'], 'F1-SE-AMN': ['restroom'], 'F2-ELV': [], // elevator on east ring
    // Elevators
    'GF-ELV':     ['elevator'], 'F1-ELV': ['elevator'],    'F2-ELV': ['elevator'],
    // Escalators
    'GF-ESC':     ['escalator','exit_vertical'],
    'F1-ESC-D':   ['escalator','exit_vertical'],
    'F1-ESC-U':   ['escalator','exit_vertical'],
    'F2-ESC':     ['escalator','exit_vertical'],
    // Exits (entrances)
    'GF-ENT-N':   ['exit'], 'GF-ENT-S': ['exit'],
    'F1-ENT-W':   ['exit'], 'F2-ENT-E': ['exit'],
    // Restrooms (labelled in nodes)
    'GF-SE-AMN':  ['restroom','amenity'],
    'F1-SE-AMN':  ['restroom','amenity'],
  };

  // Augment from node labels (any node whose label contains 'Restroom')
  function _buildPoiIndex() {
    const { nodes } = window.MallGraph.Nodes;
    nodes.forEach(n => {
      if (!POI_TAGS[n.id]) POI_TAGS[n.id] = [];
      const lbl = (n.label || '').toLowerCase();
      if (lbl.includes('restroom'))  POI_TAGS[n.id].push('restroom');
      if (lbl.includes('exit') || lbl.includes('entrance')) POI_TAGS[n.id].push('exit');
      if (n.type === 'elevator')    POI_TAGS[n.id].push('elevator');
      if (n.type === 'escalator')   POI_TAGS[n.id].push('escalator');
    });
  }

  // ── Start live navigation to a destination ────────────────────
  function startNavTo(destNodeId) {
    _destNodeId = destNodeId;
    _stopEtaTimer();
    _subscribeToLocation();
    _reroute();
    _startEtaTimer();
    _updateNearestPOIs();
    _updateNavPanel(true);
  }

  // ── Stop all live nav ─────────────────────────────────────────
  function stop() {
    _destNodeId = null;
    _activeRoute = null;
    _remainingCost = 0;
    _stopEtaTimer();
    if (_posUnsub) { _posUnsub(); _posUnsub = null; }
    window.MallApp.RoutingService.clearRoute();
    window.MallApp.LocationService.stopSimulation();
    _updateNavPanel(false);
  }

  // ── Subscribe to position updates ─────────────────────────────
  function _subscribeToLocation() {
    if (_posUnsub) _posUnsub();
    _posUnsub = window.MallApp.LocationService.onPositionChange(pos => {
      _onPositionUpdate(pos);
    });
  }

  // ── Called whenever user position changes ─────────────────────
  function _onPositionUpdate(pos) {
    if (!_destNodeId || !_activeRoute) return;

    // Check deviation from route
    const deviated = _isOffRoute(pos);
    if (deviated) {
      console.log('[LiveNav] Off-route — rerouting from', pos.nodeId);
      _reroute(pos.nodeId);
    }

    // Update remaining cost estimate
    _updateRemainingCost(pos);

    // Floor filter: show current floor
    const destNode = window.MallGraph.Nodes.byId[_destNodeId];
    const sameFl   = destNode && destNode.floor === pos.floor;
    window.MallApp.Scene.setFloorFilter(sameFl ? pos.floor : 'all');

    // Update ETA display
    _refreshEtaDisplay();
    _updateNearestPOIs();
  }

  // ── Check if position has deviated from the active route ──────
  function _isOffRoute(pos) {
    if (!_activeRoute || !_activeRoute.path) return false;
    const minDist = Math.min(..._activeRoute.path.map(n =>
      Math.sqrt((n.x - pos.x) ** 2 + (n.z - pos.z) ** 2)
    ));
    return minDist > REROUTE_THRESH;
  }

  // ── Recompute route from current node to destination ──────────
  function _reroute(fromNodeId) {
    const currentNodeId = fromNodeId
      || window.MallApp.LocationService.getNearestNodeId();
    if (!currentNodeId || !_destNodeId) return;
    if (currentNodeId === _destNodeId) { onArrival(); return; }

    const result = window.MallGraph.PathFinder.findShortestPath(currentNodeId, _destNodeId);
    if (!result) {
      console.warn('[LiveNav] No path found — destination unreachable from', currentNodeId);
      return;
    }

    // Build instructions via RoutingService's private logic
    // We call route() which also draws + shows instructions
    const rendered = window.MallApp.RoutingService.route(currentNodeId, _destNodeId);
    if (rendered) {
      _activeRoute = rendered;
      _remainingCost = rendered.totalCost;
    }
  }

  // ── Update remaining distance estimate ────────────────────────
  function _updateRemainingCost(pos) {
    if (!_activeRoute || !_activeRoute.path) return;
    // Find furthest consumed node
    let bestIdx = 0, bestDist = Infinity;
    _activeRoute.path.forEach((n, i) => {
      const d = Math.sqrt((n.x - pos.x) ** 2 + (n.z - pos.z) ** 2);
      if (d < bestDist) { bestDist = d; bestIdx = i; }
    });
    // Sum remaining path from bestIdx onward
    let rem = 0;
    for (let i = bestIdx; i < _activeRoute.path.length - 1; i++) {
      rem += window.MallGraph.PathFinder.euclidean(_activeRoute.path[i], _activeRoute.path[i+1]);
    }
    _remainingCost = rem;
  }

  // ── ETA timer ─────────────────────────────────────────────────
  function _startEtaTimer() {
    _stopEtaTimer();
    _etaTimer = setInterval(_refreshEtaDisplay, ETA_UPDATE_MS);
  }
  function _stopEtaTimer() {
    if (_etaTimer) { clearInterval(_etaTimer); _etaTimer = null; }
  }
  function _refreshEtaDisplay() {
    const secs = _remainingCost / WALK_SPEED_MS;
    const mins = Math.ceil(secs / 60);
    const mStr = mins < 1 ? '< 1' : String(mins);
    const distM = Math.round(_remainingCost);

    const etaEl    = document.getElementById('p3-eta');
    const distEl   = document.getElementById('p3-dist');
    const speedEl  = document.getElementById('p3-speed');
    if (etaEl)   etaEl.textContent   = `${mStr} min`;
    if (distEl)  distEl.textContent  = `${distM} m`;
    if (speedEl) speedEl.textContent = `${WALK_SPEED_MS} m/s`;
  }

  // ── Nearest POI suggestions ───────────────────────────────────
  function _updateNearestPOIs() {
    const pos = window.MallApp.LocationService.getPosition();
    if (!pos) return;

    const { nodes } = window.MallGraph.Nodes;
    const onFloor = nodes.filter(n => n.floor === pos.floor);

    function findNearest(tag) {
      let best = null, bestD = Infinity;
      onFloor.forEach(n => {
        const tags = POI_TAGS[n.id] || [];
        if (!tags.includes(tag)) return;
        const d = Math.sqrt((n.x - pos.x) ** 2 + (n.z - pos.z) ** 2);
        if (d < bestD) { bestD = d; best = { node: n, dist: d }; }
      });
      return best;
    }

    const restroom  = findNearest('restroom');
    const exit      = findNearest('exit');
    const elevator  = findNearest('elevator');
    const escalator = findNearest('escalator');

    _renderPOISuggestion('p3-poi-restroom', '🚻', 'Nearest Restroom',  restroom);
    _renderPOISuggestion('p3-poi-exit',     '🚪', 'Nearest Exit',      exit);
    _renderPOISuggestion('p3-poi-elevator', '🔲', 'Nearest Elevator',  elevator);
    _renderPOISuggestion('p3-poi-escalator','⬆️', 'Nearest Escalator', escalator);
  }

  function _renderPOISuggestion(elId, icon, label, result) {
    const el = document.getElementById(elId);
    if (!el) return;
    if (!result) {
      el.innerHTML = `<span class="p3-poi-icon">${icon}</span><div><div class="p3-poi-lbl">${label}</div><div class="p3-poi-val">—</div></div>`;
      return;
    }
    const d = Math.round(result.dist);
    el.innerHTML = `
      <span class="p3-poi-icon">${icon}</span>
      <div style="flex:1">
        <div class="p3-poi-lbl">${label}</div>
        <div class="p3-poi-val">${result.node.label || result.node.id} · ${d}m</div>
      </div>
      <button class="p3-poi-go" onclick="window.MallApp.LiveNav.navigateTo('${result.node.id}')">Go</button>
    `;
  }

  // ── "Navigate to nearest POI" shortcut ───────────────────────
  function navigateTo(nodeId) {
    const currentId = window.MallApp.LocationService.getNearestNodeId();
    if (!currentId) return;
    _destNodeId = nodeId;
    _updateNavPanel(true);
    const result = window.MallApp.RoutingService.route(currentId, nodeId);
    if (result) {
      _activeRoute = result;
      _remainingCost = result.totalCost;
      _startEtaTimer();
      _refreshEtaDisplay();

      // Auto-simulate walking the new route
      window.MallApp.LocationService.startSimulation(result.path);
    }
  }

  // ── Arrival ───────────────────────────────────────────────────
  function onArrival() {
    _stopEtaTimer();
    const el = document.getElementById('p3-eta');
    if (el) el.textContent = 'Arrived!';
    const distEl = document.getElementById('p3-dist');
    if (distEl) distEl.textContent = '0 m';
    // Flash the panel
    const panel = document.getElementById('p3-nav-panel');
    if (panel) {
      panel.classList.add('arrived');
      setTimeout(() => panel.classList.remove('arrived'), 2500);
    }
  }

  // ── Follow-me camera ──────────────────────────────────────────
  let _followInterval = null;

  function setFollowMe(enabled) {
    _followMe = enabled;
    const btn = document.getElementById('p3-follow-btn');
    if (btn) btn.classList.toggle('active', enabled);

    if (enabled) {
      _followInterval = setInterval(_followCamera, 50);
    } else {
      if (_followInterval) { clearInterval(_followInterval); _followInterval = null; }
    }
  }

  function _followCamera() {
    const pos = window.MallApp.LocationService.getPosition();
    if (!pos) return;
    const tgt = window.MallApp.Scene.getTarget();
    if (!tgt) return;
    // Smooth lerp toward user marker
    tgt.x += (pos.x - tgt.x) * FOLLOW_LERP;
    tgt.y += (pos.y + 4 - tgt.y) * FOLLOW_LERP;
    tgt.z += (pos.z - tgt.z) * FOLLOW_LERP;
    const sph = window.MallApp.Scene.getSpherical();
    if (sph) sph.r += (28 - sph.r) * 0.05; // zoom in to ~28
    window.MallApp.Scene.updateCam();
  }

  // ── Nav panel visibility ──────────────────────────────────────
  function _updateNavPanel(show) {
    const panel = document.getElementById('p3-nav-panel');
    if (panel) panel.classList.toggle('hidden', !show);
    if (!show) {
      const el = document.getElementById('p3-eta');
      if (el) el.textContent = '—';
    }
  }

  // ── Init (called once after scene is ready) ───────────────────
  function init() {
    _buildPoiIndex();
  }

  return {
    init,
    startNavTo,
    stop,
    onArrival,
    navigateTo,
    setFollowMe,
    getActiveRoute: () => _activeRoute,
  };
})();