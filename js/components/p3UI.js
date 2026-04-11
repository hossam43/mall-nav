// ═══════════════════════════════════════════════════════════════
//  MallNav Phase 3 — P3UI
//  UI controller for the Live Navigation panel.
//  Wires DOM → LocationService → LiveNav → UserMarker.
//  Also patches MallApp.Scene.animate via a post-tick hook so
//  UserMarker.tick() and LiveNav follow-camera run every frame.
// ═══════════════════════════════════════════════════════════════

window.MallApp = window.MallApp || {};

window.MallApp.P3UI = (() => {

  let _followActive = false;
  let _currentTab   = 'manual';

  // ── Panel open/close ──────────────────────────────────────────
  function openPanel() {
    const p = document.getElementById('p3-nav-panel');
    if (p) p.classList.remove('hidden');
    populateDestinations();
  }

  function closePanel() {
    const p = document.getElementById('p3-nav-panel');
    if (p) p.classList.add('hidden');
    window.MallApp.LiveNav.stop();
    window.MallApp.UserMarker.setVisible(false);
    if (_followActive) toggleFollow();
  }

  // ── Tab switching ─────────────────────────────────────────────
  function switchTab(tab, btn) {
    _currentTab = tab;
    ['manual', 'browser', 'simulate'].forEach(t => {
      const body = document.getElementById('p3-tab-' + t);
      if (body) body.classList.toggle('hidden', t !== tab);
    });
    document.querySelectorAll('.p3-tab').forEach(b =>
      b.classList.toggle('active', b.dataset.tab === tab)
    );
  }

  // ── Manual placement ──────────────────────────────────────────
  function placeManual() {
    const x     = parseFloat(document.getElementById('p3-x').value) || 0;
    const z     = parseFloat(document.getElementById('p3-z').value) || 0;
    const floor = parseInt(document.getElementById('p3-floor').value) || 0;
    window.MallApp.LocationService.startManual(x, z, floor);

    // Switch floor view to user's floor
    window.MallApp.Scene.setFloorFilter(floor);

    // Focus camera on marker
    const tgt = window.MallApp.Scene.getTarget();
    if (tgt) { tgt.x = x; tgt.y = floor * 5 + 4; tgt.z = z; }
    const sph = window.MallApp.Scene.getSpherical();
    if (sph) sph.r = 30;
    window.MallApp.Scene.updateCam();

    _showStatus('Position set — choose a destination and press Go');
  }

  // ── GPS placement ─────────────────────────────────────────────
  function startGPS() {
    const floor = parseInt(document.getElementById('p3-gps-floor').value) || 0;
    window.MallApp.LocationService.startBrowser(floor);
    _showStatus('Waiting for GPS signal…');
  }

  // ── Simulation ────────────────────────────────────────────────
  function startSimulate() {
    const route = window.MallApp.RoutingService.getActive
      ? window.MallApp.RoutingService.getActive()
      : window.MallApp.LiveNav.getActiveRoute();

    if (!route || !route.path || route.path.length < 2) {
      _showStatus('Set a destination first using Navigate, then Simulate.');
      return;
    }
    // Place user at route start
    const first = route.path[0];
    window.MallApp.LocationService.startManual(first.x, first.z, first.floor);
    // Then simulate walking the route
    setTimeout(() => {
      window.MallApp.LocationService.startSimulation(route.path);
      _showStatus('Simulating walk…');
    }, 300);
  }

  function stopSimulate() {
    window.MallApp.LocationService.stopSimulation();
    _showStatus('Simulation stopped.');
  }

  // ── Destination picker ────────────────────────────────────────
  function populateDestinations() {
    const sel = document.getElementById('p3-dest-select');
    if (!sel || sel.options.length > 1) return; // already populated

    const { nodes } = window.MallGraph.Nodes;
    const floorNames = ['Ground Floor', 'Floor 1', 'Floor 2'];

    // Group by floor
    [0, 1, 2].forEach(f => {
      const group = document.createElement('optgroup');
      group.label = floorNames[f];
      nodes.filter(n => n.floor === f && n.type !== 'intersection').forEach(n => {
        const opt = document.createElement('option');
        opt.value = n.id;
        opt.textContent = n.label || n.id;
        group.appendChild(opt);
      });
      sel.appendChild(group);
    });
  }

  // ── Start live navigation ─────────────────────────────────────
  function startNav() {
    const sel     = document.getElementById('p3-dest-select');
    const destId  = sel ? sel.value : '';
    if (!destId) { _showStatus('Please choose a destination.'); return; }

    const currentId = window.MallApp.LocationService.getNearestNodeId();
    if (!currentId) {
      _showStatus('Place yourself on the map first (Manual or GPS tab).');
      return;
    }

    window.MallApp.LiveNav.startNavTo(destId);
    _showStatus('Navigating to ' + destId + '…');
  }

  // ── Follow Me toggle ──────────────────────────────────────────
  function toggleFollow() {
    _followActive = !_followActive;
    window.MallApp.LiveNav.setFollowMe(_followActive);
    const btn = document.getElementById('p3-follow-btn');
    if (btn) btn.classList.toggle('active', _followActive);
  }

  // ── Status helper ─────────────────────────────────────────────
  function _showStatus(msg) {
    const el = document.getElementById('p3-error');
    if (!el) return;
    el.textContent = msg;
    el.style.color  = '#8b92a8';
    el.style.display = 'block';
    setTimeout(() => { el.style.display = 'none'; }, 3500);
  }

  // ── Hook UserMarker.tick into the animation loop ──────────────
  // We patch this after boot so Scene is already running.
  // MallApp.Scene.animate calls MallApp.RoutePath.tick(dt) — we
  // piggyback via RoutePath which is already in the loop.
  function _patchAnimLoop() {
    const origTick = window.MallApp.RoutePath.tick.bind(window.MallApp.RoutePath);
    window.MallApp.RoutePath.tick = function(dt) {
      origTick(dt);
      window.MallApp.UserMarker.tick(dt);
    };
  }

  // Called from boot after scene init
  function init() {
    _patchAnimLoop();
  }

  return {
    init,
    openPanel,
    closePanel,
    switchTab,
    placeManual,
    startGPS,
    startSimulate,
    stopSimulate,
    populateDestinations,
    startNav,
    toggleFollow,
  };
})();