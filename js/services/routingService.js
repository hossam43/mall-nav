// ═══════════════════════════════════════════════════════════════
//  MallNav Phase 2 — Routing Service
//  Orchestrates pathfinding + instruction generation.
//  Bridges graph engine → 3D visualiser → UI panel.
// ═══════════════════════════════════════════════════════════════

window.MallApp = window.MallApp || {};
window.MallGraph = window.MallGraph || {};

window.MallApp.RoutingService = (() => {
  let activeRoute = null;

  // ── Public: compute and display a route ────────────────────
  /**
   * route(originId, destId)
   * Returns the route result or null.
   */
  function route(originId, destId) {
    clearRoute();

    const result = window.MallGraph.PathFinder.findShortestPath(originId, destId);
    if (!result) {
      showRoutingError('No path found between these locations.');
      return null;
    }

    const instructions = buildInstructions(result);
    activeRoute = { ...result, instructions, originId, destId };

    // Draw in 3D
    window.MallApp.RoutePath.draw(result.path);

    // Populate UI
    window.MallApp.RouteUI.showRoute(activeRoute);

    return activeRoute;
  }

  // ── Instruction builder ─────────────────────────────────────
  function buildInstructions(result) {
    const { path, edgeTypes } = result;
    const steps = [];

    for (let i = 0; i < path.length - 1; i++) {
      const from = path[i];
      const to   = path[i + 1];
      const type = edgeTypes[i];
      const dist = Math.round(window.MallGraph.PathFinder.euclidean(from, to));

      if (type === 'escalator') {
        const goingUp = to.floor > from.floor;
        steps.push({
          icon: goingUp ? '⬆️' : '⬇️',
          text: `Take the escalator ${goingUp ? 'up' : 'down'} to ${_floorName(to.floor)}`,
          detail: `At ${from.label}`,
          type: 'vertical',
        });
      } else if (type === 'elevator') {
        steps.push({
          icon: '🔲',
          text: `Take the elevator to ${_floorName(to.floor)}`,
          detail: `At ${from.label}`,
          type: 'vertical',
        });
      } else {
        // Walking step — group consecutive walks into one instruction
        if (steps.length > 0 && steps[steps.length - 1].type === 'walk') {
          steps[steps.length - 1].dist += dist;
          steps[steps.length - 1].detail = `Towards ${to.label}`;
        } else {
          const dir = _cardinalDir(from, to);
          steps.push({
            icon: _dirIcon(dir),
            text: `Walk ${dir} ~${dist}m`,
            detail: `Towards ${to.label}`,
            dist,
            type: 'walk',
          });
        }
      }
    }

    // Final step: arrival
    const dest = path[path.length - 1];
    steps.push({
      icon: '📍',
      text: `Arrive at ${dest.label}`,
      detail: _floorName(dest.floor),
      type: 'arrival',
    });

    return steps;
  }

  // ── Clear current route ─────────────────────────────────────
  function clearRoute() {
    activeRoute = null;
    if (window.MallApp.RoutePath) window.MallApp.RoutePath.clear();
    if (window.MallApp.RouteUI)   window.MallApp.RouteUI.hide();
  }

  function showRoutingError(msg) {
    const panel = document.getElementById('route-error');
    if (panel) { panel.textContent = msg; panel.style.display = 'block'; setTimeout(() => panel.style.display = 'none', 3000); }
  }

  // ── Helpers ─────────────────────────────────────────────────
  function _floorName(f) { return ['Ground Floor', 'Floor 1', 'Floor 2'][f] || `Floor ${f}`; }

  function _cardinalDir(a, b) {
    const dx = b.x - a.x, dz = b.z - a.z;
    if (Math.abs(dx) > Math.abs(dz)) return dx > 0 ? 'East' : 'West';
    return dz < 0 ? 'North' : 'South';
  }

  function _dirIcon(dir) {
    return { North: '↑', South: '↓', East: '→', West: '←' }[dir] || '→';
  }

  return { route, clearRoute, getActive: () => activeRoute };
})();