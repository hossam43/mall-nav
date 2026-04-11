// ═══════════════════════════════════════════════════════════════
//  MallNav Phase 3 — User Marker
//  Renders the live user position as a 3D pulsing beacon inside
//  the mall scene.  Fully self-contained; no Phase 1/2 edits.
//
//  Public API:
//    UserMarker.init()           — build Three.js objects once
//    UserMarker.setPosition(x,y,z,floor) — move the marker
//    UserMarker.getPosition()    — { x,y,z,floor }
//    UserMarker.tick(dt)         — call each animation frame
//    UserMarker.setVisible(bool)
// ═══════════════════════════════════════════════════════════════

window.MallApp = window.MallApp || {};

window.MallApp.UserMarker = (() => {

  let _group   = null;   // Three.Group holding all objects
  let _ring     = null;   // outer pulse ring mesh
  let _dot      = null;   // centre dot mesh
  let _beam     = null;   // vertical beam mesh
  let _label    = null;   // sprite
  let _accAmt   = null;   // accuracy circle mesh
  let _t        = 0;
  let _pos      = { x: 0, y: 0.4, z: 0, floor: 0 };
  let _visible  = false;

  // ── Init ─────────────────────────────────────────────────────
  function init() {
    const scene = _scene();
    if (!scene || _group) return;

    _group = new THREE.Group();

    // Accuracy shadow circle (flat on corridor)
    const accGeo = new THREE.CircleGeometry(3.5, 32);
    const accMat = new THREE.MeshStandardMaterial({
      color: 0x4ade80, transparent: true, opacity: 0.08,
      side: THREE.DoubleSide, depthWrite: false,
    });
    _accAmt = new THREE.Mesh(accGeo, accMat);
    _accAmt.rotation.x = -Math.PI / 2;
    _accAmt.position.y = 0.02;
    _group.add(_accAmt);

    // Outer pulsing ring (flat on corridor)
    const ringGeo = new THREE.RingGeometry(0.65, 1.0, 36);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x4ade80, emissive: 0x4ade80, emissiveIntensity: 1.2,
      transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false,
    });
    _ring = new THREE.Mesh(ringGeo, ringMat);
    _ring.rotation.x = -Math.PI / 2;
    _ring.position.y = 0.04;
    _group.add(_ring);

    // Centre dot (solid)
    const dotGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.18, 20);
    const dotMat = new THREE.MeshStandardMaterial({
      color: 0x4ade80, emissive: 0x4ade80, emissiveIntensity: 1.5,
    });
    _dot = new THREE.Mesh(dotGeo, dotMat);
    _dot.position.y = 0.09;
    _group.add(_dot);

    // Vertical beam (thin column going up — like a GPS tower)
    const beamGeo = new THREE.CylinderGeometry(0.05, 0.05, 6, 8);
    const beamMat = new THREE.MeshStandardMaterial({
      color: 0x4ade80, emissive: 0x4ade80, emissiveIntensity: 0.8,
      transparent: true, opacity: 0.45,
    });
    _beam = new THREE.Mesh(beamGeo, beamMat);
    _beam.position.y = 3.1;
    _group.add(_beam);

    // Top cone
    const tipGeo = new THREE.ConeGeometry(0.18, 0.5, 8);
    const tipMat = new THREE.MeshStandardMaterial({
      color: 0x4ade80, emissive: 0x4ade80, emissiveIntensity: 1.8,
    });
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.y = 6.25;
    _group.add(tip);

    // Label sprite
    _label = _makeSprite('YOU', '#4ade80');
    _label.position.y = 7.4;
    _label.scale.set(4, 1.1, 1);
    _group.add(_label);

    _group.visible = false;
    scene.add(_group);
  }

  // ── Move marker ───────────────────────────────────────────────
  function setPosition(x, y, z, floor) {
    _pos = { x, y, z, floor };
    if (!_group) return;
    _group.position.set(x, y, z);
    _group.visible = _visible;
  }

  function getPosition() { return { ..._pos }; }

  function setVisible(v) {
    _visible = v;
    if (_group) _group.visible = v;
  }

  // ── Animate ───────────────────────────────────────────────────
  function tick(dt) {
    if (!_group || !_visible) return;
    _t += dt;

    // Pulse outer ring — scale + opacity
    const pulse = 0.5 + 0.5 * Math.sin(_t * 2.8);
    const ringScale = 1 + 0.35 * pulse;
    _ring.scale.set(ringScale, ringScale, 1);
    _ring.material.opacity = 0.3 + 0.55 * (1 - pulse);

    // Accuracy circle breathe
    _accAmt.scale.set(1 + 0.12 * Math.sin(_t * 1.2), 1 + 0.12 * Math.sin(_t * 1.2), 1);

    // Beam flicker
    _beam.material.opacity = 0.3 + 0.2 * Math.sin(_t * 4.5);

    // Dot bob
    _dot.position.y = 0.09 + 0.04 * Math.sin(_t * 3.5);
  }

  // ── Helpers ───────────────────────────────────────────────────
  function _makeSprite(text, color) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 40;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 40);
    ctx.font = '700 18px Space Grotesk, sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 64, 20);
    return new THREE.Sprite(
      new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false })
    );
  }

  function _scene() {
    return window.MallApp.Scene && window.MallApp.Scene._scene
      ? window.MallApp.Scene._scene
      : null;
  }

  return { init, setPosition, getPosition, setVisible, tick };
})();