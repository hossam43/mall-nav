// ═══════════════════════════════════════════════════════════════
//  MallNav Phase 2 — Route Path (Three.js 3D visualisation)
//  Draws: glowing tube line · direction arrows · pulsing dest sphere
//  Fully cleans up on clear().
// ═══════════════════════════════════════════════════════════════

window.MallApp = window.MallApp || {};

window.MallApp.RoutePath = (() => {
  const objects = []; // all THREE objects added to scene

  // ── Draw the full route ─────────────────────────────────────
  function draw(path) {
    clear();

    if (!path || path.length < 2) return;

    const scene = _getScene();
    if (!scene) return;

    const pts = path.map(n => new THREE.Vector3(n.x, n.y + 0.9, n.z));

    // Smooth spline through waypoints
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
    const tubePoints = curve.getPoints(pts.length * 20);

    // ── Glowing route tube ──
    const tubeGeo = new THREE.TubeGeometry(curve, pts.length * 20, 0.4, 10, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0xf5c542,
      emissive: 0xf5c542,
      emissiveIntensity: 2.0,
      transparent: false,
      opacity: 1.0,
    });
    const tube = new THREE.Mesh(tubeGeo, tubeMat);
    scene.add(tube);
    objects.push(tube);

    // Outer glow (slightly larger, more transparent)
    const glowGeo = new THREE.TubeGeometry(curve, pts.length * 20, 0.85, 8, false);
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xf5c542,
      emissive: 0xf5c542,
      emissiveIntensity: 1.0,
      transparent: true,
      opacity: 0.35,
      side: THREE.BackSide,
    });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    scene.add(glow);
    objects.push(glow);

    // ── Direction arrows along path ──
    _addDirectionArrows(scene, tubePoints);

    // ── Origin marker ──
    _addOriginMarker(scene, pts[0]);

    // ── Destination pin ──
    _addDestinationPin(scene, pts[pts.length - 1]);

    // ── Animate (pulse glow intensity) ──
    _startPulse(tubeMat, glowMat);
  }

  // ── Direction arrows ────────────────────────────────────────
  function _addDirectionArrows(scene, points) {
    const step = Math.max(1, Math.floor(points.length / 8));
    const arrowMat = new THREE.MeshStandardMaterial({
      color: 0xf5c542,
      emissive: 0xf5c542,
      emissiveIntensity: 1.5,
      transparent: false,
      opacity: 1.0,
    });

    for (let i = step; i < points.length - step; i += step) {
      const pt = points[i];
      const forward = points[Math.min(i + 3, points.length - 1)].clone().sub(pt).normalize();
      const arrowGeo = new THREE.ConeGeometry(0.25, 0.7, 6);
      const arrow = new THREE.Mesh(arrowGeo, arrowMat);

      arrow.position.copy(pt);
      arrow.position.y += 0.6;
      arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), forward);
      scene.add(arrow);
      objects.push(arrow);
    }
  }

  // ── Origin marker (flat ring) ────────────────────────────────
  function _addOriginMarker(scene, pos) {
    const ringGeo = new THREE.RingGeometry(0.5, 0.9, 24);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x4ade80,
      emissive: 0x4ade80,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(pos);
    ring.position.y = pos.y - 0.3;
    scene.add(ring);
    objects.push(ring);

    // Label text (always faces camera — handled as a sprite)
    const sp = _makeSprite('START', '#4ade80');
    sp.position.copy(pos);
    sp.position.y += 2.2;
    sp.scale.set(4, 1.2, 1);
    scene.add(sp);
    objects.push(sp);
  }

  // ── Destination pin ─────────────────────────────────────────
  function _addDestinationPin(scene, pos) {
    // Pulsing sphere
    const sphGeo = new THREE.SphereGeometry(0.55, 16, 16);
    const sphMat = new THREE.MeshStandardMaterial({
      color: 0xff6b6b,
      emissive: 0xff6b6b,
      emissiveIntensity: 1.0,
      transparent: true,
      opacity: 0.9,
    });
    const sph = new THREE.Mesh(sphGeo, sphMat);
    sph.position.copy(pos);
    sph.position.y += 1.2;
    sph.userData.pulse = true;
    scene.add(sph);
    objects.push(sph);

    // Vertical pin stem
    const stemGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.5, 8);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0xff6b6b, emissive: 0xff6b6b, emissiveIntensity: 0.4 });
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.copy(pos);
    stem.position.y += 0.2;
    scene.add(stem);
    objects.push(stem);

    // Shadow ring at base
    const shadowGeo = new THREE.CircleGeometry(0.7, 20);
    const shadowMat = new THREE.MeshStandardMaterial({ color: 0xff6b6b, transparent: true, opacity: 0.25, side: THREE.DoubleSide });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.copy(pos);
    shadow.position.y -= 0.3;
    scene.add(shadow);
    objects.push(shadow);

    // Sprite label
    const sp = _makeSprite('DESTINATION', '#ff6b6b');
    sp.position.copy(pos);
    sp.position.y += 2.8;
    sp.scale.set(6, 1.4, 1);
    scene.add(sp);
    objects.push(sp);
  }

  // ── Pulse animation (called from window.MallApp.Scene.animate) ─────
  let _pulseObjs = [];
  let _t = 0;

  function _startPulse(tubeMat, glowMat) {
    _pulseObjs = [{ mat: glowMat, base: 0.35, amp: 0.2 }];
  }

  // Called each animation frame from window.MallApp.Scene
  function tick(dt) {
    _t += dt || 0.016;
    _pulseObjs.forEach(({ mat, base, amp }) => {
      if (mat.transparent) mat.opacity = Math.max(0.15, base + Math.sin(_t * 2.5) * amp);
    });
    // Pulse destination spheres
    objects.forEach(obj => {
      if (obj.userData && obj.userData.pulse) {
        obj.scale.setScalar(1 + 0.12 * Math.sin(_t * 3));
      }
    });
  }

  // ── Text sprite helper ───────────────────────────────────────
  function _makeSprite(text, color) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 48;
    const ctx = c.getContext('2d');
    ctx.font = '500 20px Space Grotesk, sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 24);
    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    return new THREE.Sprite(mat);
  }

  // ── Clean up all route objects ───────────────────────────────
  function clear() {
    _pulseObjs = [];
    const scene = _getScene();
    if (!scene) return;
    objects.forEach(obj => {
      scene.remove(obj);
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
        else obj.material.dispose();
      }
    });
    objects.length = 0;
  }

  // ── Access Phase 1 scene (it stores the scene internally) ───
  function _getScene() {
    return window.MallApp.Scene && window.MallApp.Scene._scene ? window.MallApp.Scene._scene : null;
  }

  return { draw, clear, tick };
})();