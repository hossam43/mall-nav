// ═══════════════════════════════════════════════════════════════
//  MallNav Phase 1 — 3D Mall Foundation
//  Architecture: Modular components, Phase-2-ready coordinates
// ═══════════════════════════════════════════════════════════════

const MallApp = {};

// ── DATA MODULE ────────────────────────────────────────────────
MallApp.Data = (() => {
  const FLOOR_HEIGHT = 5;

  const shops = [
    // Ground Floor (floor: 0, y: 0)
    { id: 'GF-001', name: 'Main Entrance A',   category: 'amenity',  x: 0,    y: 0,  z: -28, floor: 0, color: '#2dd4bf', icon: '🚪', area: 0,  w:6, h:0.2, d:2 },
    { id: 'GF-002', name: 'Main Entrance B',   category: 'amenity',  x: 0,    y: 0,  z: 28,  floor: 0, color: '#2dd4bf', icon: '🚪', area: 0,  w:6, h:0.2, d:2 },
    { id: 'GF-003', name: 'FashionZone',       category: 'retail',   x: -14,  y: 0,  z: -18, floor: 0, color: '#4f9eff', icon: '👗', area: 120, w:7, h:3.5, d:6 },
    { id: 'GF-004', name: 'TechWorld',         category: 'retail',   x: 14,   y: 0,  z: -18, floor: 0, color: '#4f9eff', icon: '💻', area: 95,  w:7, h:3.5, d:6 },
    { id: 'GF-005', name: 'BookCorner',        category: 'retail',   x: -14,  y: 0,  z: 0,   floor: 0, color: '#4f9eff', icon: '📚', area: 80,  w:7, h:3.5, d:6 },
    { id: 'GF-006', name: 'SportPlus',         category: 'retail',   x: 14,   y: 0,  z: 0,   floor: 0, color: '#4f9eff', icon: '⚽', area: 110, w:7, h:3.5, d:6 },
    { id: 'GF-007', name: 'CosmeticHouse',     category: 'retail',   x: -14,  y: 0,  z: 18,  floor: 0, color: '#4f9eff', icon: '💄', area: 75,  w:7, h:3.5, d:6 },
    { id: 'GF-008', name: 'JewelryBox',        category: 'retail',   x: 14,   y: 0,  z: 18,  floor: 0, color: '#4f9eff', icon: '💎', area: 60,  w:7, h:3.5, d:6 },
    { id: 'GF-009', name: "Barista's",         category: 'food',     x: -6,   y: 0,  z: -22, floor: 0, color: '#f5c542', icon: '☕', area: 55,  w:5, h:3.5, d:5 },
    { id: 'GF-010', name: 'Quick Bites',       category: 'food',     x: 6,    y: 0,  z: -22, floor: 0, color: '#f5c542', icon: '🍔', area: 65,  w:5, h:3.5, d:5 },
    { id: 'GF-011', name: 'Information Desk',  category: 'service',  x: 0,    y: 0,  z: -8,  floor: 0, color: '#7c5cfc', icon: 'ℹ️', area: 20,  w:4, h:3.5, d:3 },
    { id: 'GF-012', name: 'ATM Zone',          category: 'service',  x: -4,   y: 0,  z: 10,  floor: 0, color: '#7c5cfc', icon: '🏧', area: 10,  w:2, h:3.5, d:2 },
    { id: 'GF-013', name: 'Restroom (GF)',     category: 'amenity',  x: 4,    y: 0,  z: 10,  floor: 0, color: '#2dd4bf', icon: '🚻', area: 30,  w:3, h:3.5, d:3 },
    { id: 'GF-ESC', name: 'Escalator Up',      category: 'amenity',  x: -20,  y: 0,  z: 0,   floor: 0, color: '#ff6b6b', icon: '⬆️', area: 15,  w:3, h:3.5, d:5 },
    { id: 'GF-ELV', name: 'Elevator',          category: 'amenity',  x: 20,   y: 0,  z: 0,   floor: 0, color: '#2dd4bf', icon: '🔲', area: 6,   w:2, h:3.5, d:2 },

    // Floor 1 (floor: 1, y: FLOOR_HEIGHT)
    { id: 'F1-001', name: 'Side Entrance C',   category: 'amenity',  x: -28,  y: FLOOR_HEIGHT, z: 0,   floor: 1, color: '#2dd4bf', icon: '🚪', area: 0,  w:2, h:0.2, d:6 },
    { id: 'F1-002', name: 'HomeDecor+',        category: 'retail',   x: -14,  y: FLOOR_HEIGHT, z: -18, floor: 1, color: '#4f9eff', icon: '🛋️', area: 130, w:7, h:3.5, d:6 },
    { id: 'F1-003', name: 'KidZone',           category: 'retail',   x: 14,   y: FLOOR_HEIGHT, z: -18, floor: 1, color: '#4f9eff', icon: '🧸', area: 90,  w:7, h:3.5, d:6 },
    { id: 'F1-004', name: 'GameStop',          category: 'retail',   x: -14,  y: FLOOR_HEIGHT, z: 0,   floor: 1, color: '#4f9eff', icon: '🎮', area: 100, w:7, h:3.5, d:6 },
    { id: 'F1-005', name: 'PhoneHub',          category: 'retail',   x: 14,   y: FLOOR_HEIGHT, z: 0,   floor: 1, color: '#4f9eff', icon: '📱', area: 85,  w:7, h:3.5, d:6 },
    { id: 'F1-006', name: 'SneakerVault',      category: 'retail',   x: -14,  y: FLOOR_HEIGHT, z: 18,  floor: 1, color: '#4f9eff', icon: '👟', area: 110, w:7, h:3.5, d:6 },
    { id: 'F1-007', name: 'GourmetCorner',     category: 'food',     x: 14,   y: FLOOR_HEIGHT, z: 18,  floor: 1, color: '#f5c542', icon: '🍱', area: 140, w:7, h:3.5, d:6 },
    { id: 'F1-008', name: 'Pizza Palace',      category: 'food',     x: -6,   y: FLOOR_HEIGHT, z: 22,  floor: 1, color: '#f5c542', icon: '🍕', area: 95,  w:5, h:3.5, d:5 },
    { id: 'F1-009', name: 'Sushi Express',     category: 'food',     x: 6,    y: FLOOR_HEIGHT, z: 22,  floor: 1, color: '#f5c542', icon: '🍣', area: 85,  w:5, h:3.5, d:5 },
    { id: 'F1-010', name: 'Pharmacy',          category: 'service',  x: 0,    y: FLOOR_HEIGHT, z: -8,  floor: 1, color: '#7c5cfc', icon: '💊', area: 70,  w:4, h:3.5, d:3 },
    { id: 'F1-011', name: 'Currency Exchange', category: 'service',  x: -4,   y: FLOOR_HEIGHT, z: 10,  floor: 1, color: '#7c5cfc', icon: '💱', area: 25,  w:3, h:3.5, d:2 },
    { id: 'F1-012', name: 'Restroom (F1)',     category: 'amenity',  x: 4,    y: FLOOR_HEIGHT, z: 10,  floor: 1, color: '#2dd4bf', icon: '🚻', area: 30,  w:3, h:3.5, d:3 },
    { id: 'F1-ESC-D', name: 'Escalator Down', category: 'amenity',  x: -20,  y: FLOOR_HEIGHT, z: 0,   floor: 1, color: '#ff6b6b', icon: '⬇️', area: 15,  w:3, h:3.5, d:5 },
    { id: 'F1-ESC-U', name: 'Escalator Up',   category: 'amenity',  x: -22,  y: FLOOR_HEIGHT, z: 0,   floor: 1, color: '#ff6b6b', icon: '⬆️', area: 15,  w:3, h:3.5, d:5 },
    { id: 'F1-ELV',  name: 'Elevator',        category: 'amenity',  x: 20,   y: FLOOR_HEIGHT, z: 0,   floor: 1, color: '#2dd4bf', icon: '🔲', area: 6,   w:2, h:3.5, d:2 },

    // Floor 2 (floor: 2, y: FLOOR_HEIGHT*2)
    { id: 'F2-001', name: 'Sky Entrance',      category: 'amenity',  x: 28,   y: FLOOR_HEIGHT*2, z: 0,   floor: 2, color: '#2dd4bf', icon: '🚪', area: 0,  w:2, h:0.2, d:6 },
    { id: 'F2-002', name: 'Food Court',        category: 'food',     x: 0,    y: FLOOR_HEIGHT*2, z: 6,   floor: 2, color: '#f5c542', icon: '🍽️', area: 350, w:14, h:3.5, d:12 },
    { id: 'F2-003', name: 'Burger Junction',   category: 'food',     x: -14,  y: FLOOR_HEIGHT*2, z: -14, floor: 2, color: '#f5c542', icon: '🍔', area: 100, w:7, h:3.5, d:6 },
    { id: 'F2-004', name: 'Noodle House',      category: 'food',     x: 14,   y: FLOOR_HEIGHT*2, z: -14, floor: 2, color: '#f5c542', icon: '🍜', area: 90,  w:7, h:3.5, d:6 },
    { id: 'F2-005', name: 'Dessert World',     category: 'food',     x: -14,  y: FLOOR_HEIGHT*2, z: 20,  floor: 2, color: '#f5c542', icon: '🍰', area: 75,  w:7, h:3.5, d:6 },
    { id: 'F2-006', name: 'Juice Bar',         category: 'food',     x: 14,   y: FLOOR_HEIGHT*2, z: 20,  floor: 2, color: '#f5c542', icon: '🥤', area: 45,  w:5, h:3.5, d:4 },
    { id: 'F2-007', name: 'CineMax 7',         category: 'amenity',  x: -8,   y: FLOOR_HEIGHT*2, z: -20, floor: 2, color: '#2dd4bf', icon: '🎬', area: 600, w:12, h:3.5, d:8 },
    { id: 'F2-008', name: 'Arcade Zone',       category: 'amenity',  x: 8,    y: FLOOR_HEIGHT*2, z: -20, floor: 2, color: '#2dd4bf', icon: '🎯', area: 200, w:8, h:3.5, d:8 },
    { id: 'F2-009', name: 'Prayer Room',       category: 'amenity',  x: -4,   y: FLOOR_HEIGHT*2, z: 24,  floor: 2, color: '#2dd4bf', icon: '🕌', area: 60,  w:4, h:3.5, d:4 },
    { id: 'F2-010', name: 'Kids Play Area',    category: 'amenity',  x: 4,    y: FLOOR_HEIGHT*2, z: 24,  floor: 2, color: '#2dd4bf', icon: '🎠', area: 180, w:5, h:3.5, d:5 },
    { id: 'F2-011', name: 'Restroom (F2)',     category: 'amenity',  x: 4,    y: FLOOR_HEIGHT*2, z: 10,  floor: 2, color: '#2dd4bf', icon: '🚻', area: 30,  w:3, h:3.5, d:3 },
    { id: 'F2-012', name: 'Customer Service',  category: 'service',  x: -4,   y: FLOOR_HEIGHT*2, z: 10,  floor: 2, color: '#7c5cfc', icon: '🎧', area: 40,  w:3, h:3.5, d:3 },
    { id: 'F2-ESC', name: 'Escalator Down',   category: 'amenity',  x: -20,  y: FLOOR_HEIGHT*2, z: 0,   floor: 2, color: '#ff6b6b', icon: '⬇️', area: 15,  w:3, h:3.5, d:5 },
    { id: 'F2-ELV', name: 'Elevator',         category: 'amenity',  x: 20,   y: FLOOR_HEIGHT*2, z: 0,   floor: 2, color: '#2dd4bf', icon: '🔲', area: 6,   w:2, h:3.5, d:2 },
  ];

  const corridors = [
    // Ground floor corridors
    { id: 'C-GF-H', floor: 0, x: 0, y: 0.15, z: 0,   w: 8, h: 0.3, d: 52, color: 0x2a2f42 },
    { id: 'C-GF-V', floor: 0, x: 0, y: 0.15, z: 0,   w: 32, h: 0.3, d: 8, color: 0x2a2f42 },
    // Floor 1 corridors
    { id: 'C-F1-H', floor: 1, x: 0, y: FLOOR_HEIGHT+0.15, z: 0, w: 8, h: 0.3, d: 52, color: 0x2a2f42 },
    { id: 'C-F1-V', floor: 1, x: 0, y: FLOOR_HEIGHT+0.15, z: 0, w: 32, h: 0.3, d: 8, color: 0x2a2f42 },
    // Floor 2 corridors
    { id: 'C-F2-H', floor: 2, x: 0, y: FLOOR_HEIGHT*2+0.15, z: 0, w: 8, h: 0.3, d: 52, color: 0x2a2f42 },
    { id: 'C-F2-V', floor: 2, x: 0, y: FLOOR_HEIGHT*2+0.15, z: 0, w: 32, h: 0.3, d: 8, color: 0x2a2f42 },
  ];

  return { shops, corridors, FLOOR_HEIGHT };
})();

// ── SCENE MODULE (MallScene) ───────────────────────────────────
MallApp.Scene = (() => {
  let scene, camera, renderer, controls, raycaster, mouse;
  let shopMeshes = [], corridorMeshes = [], labelSprites = [];
  let floorPlates = [], gridHelper;
  let selectedMesh = null;
  let hoveredMesh = null;
  let autoRotate = false;
  let exploded = false;
  let animFrameId;
  let currentFloorFilter = 2;

  const ORIGINAL_Y = {};

  function hexToVec(hex) {
    const r = ((hex >> 16) & 255) / 255;
    const g = ((hex >> 8) & 255) / 255;
    const b = (hex & 255) / 255;
    return new THREE.Color(r, g, b);
  }

  function cssToHex(css) {
    const c = new THREE.Color(css);
    return c;
  }

  function init(canvas) {
    // Scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0c12);
    scene.fog = new THREE.Fog(0x0a0c12, 80, 140);

    // Camera
    const w = canvas.clientWidth, h = canvas.clientHeight;
    camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 500);
    camera.position.set(40, 30, 50);
    camera.lookAt(0, 5, 0);

    // Renderer
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Raycaster
    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();

    setupLighting();
    buildFloorPlates();
    buildCorridors();
    buildShops();
    buildEscalators();
    buildElevators();
    buildGridHelper();
    buildAtrium();

    setupOrbitControls();
    setupEvents(canvas);
    animate();

    updateUI();
  }

  function setupLighting() {
    const ambient = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambient);

    const sunLight = new THREE.DirectionalLight(0xffeedd, 1.2);
    sunLight.position.set(30, 50, 30);
    sunLight.castShadow = true;
    sunLight.shadow.camera.near = 0.1;
    sunLight.shadow.camera.far = 200;
    sunLight.shadow.camera.left = -50;
    sunLight.shadow.camera.right = 50;
    sunLight.shadow.camera.top = 50;
    sunLight.shadow.camera.bottom = -50;
    sunLight.shadow.mapSize.set(2048, 2048);
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0x4f9eff, 0.3);
    fillLight.position.set(-20, 10, -20);
    scene.add(fillLight);

    const hemi = new THREE.HemisphereLight(0x2a3a5c, 0x0a0c12, 0.5);
    scene.add(hemi);

    // Point lights per floor
    [0, 5, 10].forEach((y, i) => {
      const cols = [0x4f9eff, 0x7c5cfc, 0xf5c542];
      const p = new THREE.PointLight(cols[i], 0.4, 30);
      p.position.set(0, y + 2, 0);
      scene.add(p);
    });
  }

  function buildFloorPlates() {
    const FH = MallApp.Data.FLOOR_HEIGHT;
    const floorColors = [0x12151e, 0x0f1219, 0x0d1015];
    const borderColors = [0x2dd4bf, 0x4f9eff, 0x7c5cfc];

    for (let f = 0; f < 3; f++) {
      const geo = new THREE.BoxGeometry(62, 0.3, 62);
      const mat = new THREE.MeshStandardMaterial({
        color: floorColors[f], roughness: 0.9, metalness: 0.1,
        transparent: true, opacity: 0.95
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, f * FH - 0.15, 0);
      mesh.receiveShadow = true;
      mesh.userData = { type: 'floor', floor: f };
      scene.add(mesh);
      floorPlates.push(mesh);

      // Floor border glow line
      const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(62, 0.3, 62));
      const lineMat = new THREE.LineBasicMaterial({ color: borderColors[f], transparent: true, opacity: 0.3 });
      const line = new THREE.LineSegments(edges, lineMat);
      line.position.set(0, f * FH - 0.15, 0);
      scene.add(line);

      // Floor label (floating)
      const labels = ['Ground Floor', 'Floor 1', 'Floor 2'];
      const sp = makeTextSprite(labels[f], { fontSize: 28, color: `#${borderColors[f].toString(16).padStart(6,'0')}` });
      sp.position.set(-28, f * FH + 1.5, -28);
      sp.scale.set(16, 4, 1);
      sp.userData = { type: 'floor-label', floor: f };
      scene.add(sp);
      labelSprites.push(sp);
    }
  }

  function buildCorridors() {
    MallApp.Data.corridors.forEach(c => {
      const geo = new THREE.BoxGeometry(c.w, c.h, c.d);
      const mat = new THREE.MeshStandardMaterial({
        color: c.color, roughness: 0.8, metalness: 0.2,
        transparent: true, opacity: 0.6
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(c.x, c.y, c.z);
      mesh.receiveShadow = true;
      mesh.userData = { type: 'corridor', id: c.id, floor: c.floor };
      scene.add(mesh);
      corridorMeshes.push(mesh);
    });
  }

  // ── ShopUnit component ──
  function buildShops() {
    const data = MallApp.Data.shops;
    data.forEach(shop => {
      const grp = new THREE.Group();
      grp.position.set(shop.x, shop.y, shop.z);
      ORIGINAL_Y[shop.id] = shop.y;

      // Main box
      const geo = new THREE.BoxGeometry(shop.w || 6, shop.h || 3.5, shop.d || 6);
      const col = new THREE.Color(shop.color);
      const mat = new THREE.MeshStandardMaterial({
        color: col, roughness: 0.6, metalness: 0.15,
        transparent: true, opacity: 0.85,
        emissive: col, emissiveIntensity: 0.05
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = (shop.h || 3.5) / 2;
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      // Edge highlight
      const edges = new THREE.EdgesGeometry(geo);
      const edgeMat = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.4 });
      const edgeMesh = new THREE.LineSegments(edges, edgeMat);
      edgeMesh.position.y = (shop.h || 3.5) / 2;

      // Rooftop accent
      const roofGeo = new THREE.BoxGeometry(shop.w || 6, 0.08, shop.d || 6);
      const roofMat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.3 });
      const roofMesh = new THREE.Mesh(roofGeo, roofMat);
      roofMesh.position.y = (shop.h || 3.5) + 0.04;

      grp.add(mesh);
      grp.add(edgeMesh);
      grp.add(roofMesh);

      // Label sprite
      const sp = makeTextSprite(shop.name, { fontSize: 22, color: '#ffffff' });
      sp.position.set(0, (shop.h || 3.5) + 1.2, 0);
      sp.scale.set(8, 2, 1);
      sp.userData = { type: 'label' };
      grp.add(sp);
      labelSprites.push(sp);

      grp.userData = {
        type: 'shop', id: shop.id, name: shop.name,
        category: shop.category, floor: shop.floor,
        x: shop.x, y: shop.y, z: shop.z,
        color: shop.color, icon: shop.icon,
        area: shop.area, mainMesh: mesh
      };

      scene.add(grp);
      shopMeshes.push(grp);
    });
  }

  function buildEscalators() {
    const FH = MallApp.Data.FLOOR_HEIGHT;
    // Visual escalator between floors
    for (let f = 0; f < 2; f++) {
      const stepsGrp = new THREE.Group();
      const rampGeo = new THREE.BoxGeometry(3.5, 0.2, FH * 1.1);
      const rampMat = new THREE.MeshStandardMaterial({ color: 0x333850, metalness: 0.6, roughness: 0.3 });
      const ramp = new THREE.Mesh(rampGeo, rampMat);
      stepsGrp.add(ramp);

      // Handrail
      [-.8, .8].forEach(side => {
        const hGeo = new THREE.BoxGeometry(0.08, 0.08, FH * 1.1);
        const hMat = new THREE.MeshStandardMaterial({ color: 0x4f9eff, metalness: 0.8 });
        const h = new THREE.Mesh(hGeo, hMat);
        h.position.x = side;
        stepsGrp.add(h);
      });

      stepsGrp.rotation.x = -Math.atan2(FH, FH * 0.9);
      stepsGrp.position.set(-21, f * FH + FH / 2, 0);
      stepsGrp.userData = { type: 'structural' };
      scene.add(stepsGrp);
    }
  }

  function buildElevators() {
    const FH = MallApp.Data.FLOOR_HEIGHT;
    // Elevator shaft
    const shaftGeo = new THREE.BoxGeometry(2.2, FH * 3 + 0.5, 2.2);
    const shaftMat = new THREE.MeshStandardMaterial({
      color: 0x1a2035, metalness: 0.5, roughness: 0.4,
      transparent: true, opacity: 0.7
    });
    const shaft = new THREE.Mesh(shaftGeo, shaftMat);
    shaft.position.set(20, FH * 1.5 - 0.25, 0);
    scene.add(shaft);

    const shaftEdges = new THREE.EdgesGeometry(shaftGeo);
    const shaftLine = new THREE.LineSegments(shaftEdges, new THREE.LineBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.5 }));
    shaftLine.position.set(20, FH * 1.5 - 0.25, 0);
    scene.add(shaftLine);

    // Elevator car
    const carGeo = new THREE.BoxGeometry(1.8, 2.8, 1.8);
    const carMat = new THREE.MeshStandardMaterial({ color: 0x2dd4bf, metalness: 0.7, roughness: 0.3, emissive: 0x2dd4bf, emissiveIntensity: 0.1 });
    const car = new THREE.Mesh(carGeo, carMat);
    car.position.set(20, 1.4, 0);
    car.userData = { type: 'elevator-car' };
    scene.add(car);

    // Animate elevator car
    car.userData.animY = 0;
    car.userData.animDir = 1;
    MallApp.Scene._elevatorCar = car;
  }

  function buildGridHelper() {
    gridHelper = new THREE.GridHelper(62, 31, 0x1a1f30, 0x141820);
    gridHelper.position.y = -0.01;
    gridHelper.visible = false;
    scene.add(gridHelper);
  }

  function buildAtrium() {
    // Central glass atrium pillars
    const FH = MallApp.Data.FLOOR_HEIGHT;
    const pillarPositions = [[-28,-28],[28,-28],[-28,28],[28,28]];
    pillarPositions.forEach(([px, pz]) => {
      const geo = new THREE.CylinderGeometry(0.4, 0.4, FH * 3, 8);
      const mat = new THREE.MeshStandardMaterial({ color: 0x334060, metalness: 0.8, roughness: 0.2, transparent: true, opacity: 0.6 });
      const pillar = new THREE.Mesh(geo, mat);
      pillar.position.set(px, FH * 1.5, pz);
      pillar.castShadow = true;
      scene.add(pillar);
    });

    // Glass ceiling / roof
    const roofGeo = new THREE.BoxGeometry(66, 0.15, 66);
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0x1a2540, metalness: 0.3, roughness: 0.1,
      transparent: true, opacity: 0.25
    });
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = FH * 3 + 0.08;
    scene.add(roof);

    // Skylight
    const skyGeo = new THREE.BoxGeometry(20, 0.05, 20);
    const skyMat = new THREE.MeshStandardMaterial({ color: 0x4f9eff, emissive: 0x4f9eff, emissiveIntensity: 0.15, transparent: true, opacity: 0.15 });
    const sky = new THREE.Mesh(skyGeo, skyMat);
    sky.position.set(0, FH * 3 + 0.1, 0);
    scene.add(sky);
  }

  // ── Simple text sprite ──
  function makeTextSprite(text, opts = {}) {
    const fontSize = opts.fontSize || 24;
    const color = opts.color || '#ffffff';
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 256, 64);
    ctx.font = `500 ${fontSize}px Space Grotesk, sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 32);
    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    return new THREE.Sprite(mat);
  }

  // ── OrbitControls (manual implementation) ──
  function setupOrbitControls() {
    let isDragging = false, isRightDrag = false;
    let lastX = 0, lastY = 0;
    let spherical = { r: 70, theta: Math.PI / 4, phi: Math.PI / 4 };
    let target = new THREE.Vector3(0, 5, 0);
    let targetSpherical = { ...spherical };

    const canvas = renderer.domElement;

    function updateCamera() {
      const r = spherical.r;
      const t = spherical.theta;
      const p = spherical.phi;
      camera.position.set(
        target.x + r * Math.sin(p) * Math.sin(t),
        target.y + r * Math.cos(p),
        target.z + r * Math.sin(p) * Math.cos(t)
      );
      camera.lookAt(target);
      // Update compass
      const needle = document.getElementById('compass-needle');
      if (needle) needle.style.transform = `rotate(${-t}rad)`;
    }

    canvas.addEventListener('mousedown', e => {
      isDragging = true;
      isRightDrag = e.button === 2;
      lastX = e.clientX; lastY = e.clientY;
    });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('mouseup', () => { isDragging = false; });
    window.addEventListener('mousemove', e => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;

      if (isRightDrag) {
        // Pan
        const right = new THREE.Vector3();
        const up = new THREE.Vector3();
        camera.getWorldDirection(up);
        right.crossVectors(up, camera.up).normalize();
        target.addScaledVector(right, -dx * 0.04);
        target.y += dy * 0.04;
      } else {
        spherical.theta -= dx * 0.008;
        spherical.phi = Math.max(0.1, Math.min(Math.PI * 0.48, spherical.phi + dy * 0.008));
      }
      updateCamera();
    });
    canvas.addEventListener('wheel', e => {
      spherical.r = Math.max(10, Math.min(120, spherical.r + e.deltaY * 0.05));
      updateCamera();
      e.preventDefault();
    }, { passive: false });

    // Touch support
    let lastTouch = null;
    canvas.addEventListener('touchstart', e => {
      if (e.touches.length === 1) { lastTouch = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }
    }, { passive: true });
    canvas.addEventListener('touchmove', e => {
      if (e.touches.length === 1 && lastTouch) {
        const dx = e.touches[0].clientX - lastTouch.x;
        const dy = e.touches[0].clientY - lastTouch.y;
        spherical.theta -= dx * 0.01;
        spherical.phi = Math.max(0.1, Math.min(Math.PI * 0.48, spherical.phi + dy * 0.01));
        lastTouch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        updateCamera();
      }
    }, { passive: true });

    MallApp.Scene._updateCamera = updateCamera;
    MallApp.Scene._spherical = spherical;
    MallApp.Scene._target = target;
    updateCamera();
  }

  function setupEvents(canvas) {
    const tooltip = document.getElementById('tooltip');
    const ttName = document.getElementById('tt-name');
    const ttFloor = document.getElementById('tt-floor');

    canvas.addEventListener('mousemove', e => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(shopMeshes, true).filter(h => h.object.parent && h.object.parent.userData.type === 'shop');

      if (hits.length > 0) {
        const grp = hits[0].object.parent;
        if (hoveredMesh !== grp) {
          if (hoveredMesh && hoveredMesh !== selectedMesh) unhighlightMesh(hoveredMesh);
          hoveredMesh = grp;
          if (grp !== selectedMesh) highlightMesh(grp, 'hover');
          canvas.style.cursor = 'pointer';
        }
        tooltip.style.left = (e.clientX - rect.left + 14) + 'px';
        tooltip.style.top = (e.clientY - rect.top - 10) + 'px';
        ttName.textContent = grp.userData.icon + ' ' + grp.userData.name;
        const floorNames = ['Ground Floor', 'Floor 1', 'Floor 2'];
        ttFloor.textContent = floorNames[grp.userData.floor] + ' · ' + grp.userData.id;
        tooltip.classList.add('visible');
      } else {
        if (hoveredMesh && hoveredMesh !== selectedMesh) { unhighlightMesh(hoveredMesh); hoveredMesh = null; }
        canvas.style.cursor = 'default';
        tooltip.classList.remove('visible');
      }
    });

    canvas.addEventListener('click', e => {
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(shopMeshes, true).filter(h => h.object.parent && h.object.parent.userData.type === 'shop');
      if (hits.length > 0) {
        const grp = hits[0].object.parent;
        selectShop(grp);
      }
    });
  }

  function highlightMesh(grp, mode) {
    const mesh = grp.userData.mainMesh;
    if (!mesh) return;
    if (mode === 'selected') {
      mesh.material.emissiveIntensity = 0.35;
      mesh.material.opacity = 1;
      mesh.scale.set(1, 1.06, 1);
    } else {
      mesh.material.emissiveIntensity = 0.2;
    }
  }

  function unhighlightMesh(grp) {
    const mesh = grp.userData.mainMesh;
    if (!mesh) return;
    mesh.material.emissiveIntensity = 0.05;
    mesh.material.opacity = 0.85;
    mesh.scale.set(1, 1, 1);
  }

  function selectShop(grp) {
    if (selectedMesh && selectedMesh !== grp) { unhighlightMesh(selectedMesh); }
    selectedMesh = grp;
    highlightMesh(grp, 'selected');

    // Update sidebar
    MallApp.Info.show(grp.userData);

    // Update POI list highlight
    document.querySelectorAll('.poi-item').forEach(el => {
      el.classList.toggle('selected', el.dataset.id === grp.userData.id);
    });

    document.getElementById('stat-floor').textContent = ['G','1','2'][grp.userData.floor];
  }

  function animate() {
    animFrameId = requestAnimationFrame(animate);

    // Auto rotate
    if (autoRotate && MallApp.Scene._spherical) {
      MallApp.Scene._spherical.theta += 0.003;
      MallApp.Scene._updateCamera();
    }

    // Animate elevator
    if (MallApp.Scene._elevatorCar) {
      const car = MallApp.Scene._elevatorCar;
      const FH = MallApp.Data.FLOOR_HEIGHT;
      car.position.y += car.userData.animDir * 0.02;
      if (car.position.y >= FH * 3 - 1.4) car.userData.animDir = -1;
      if (car.position.y <= 1.4) car.userData.animDir = 1;
    }

    renderer.render(scene, camera);
    drawMinimap();
  }

  function drawMinimap() {
    const canvas = document.getElementById('minimap-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = 140, H = 110;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0c12';
    ctx.fillRect(0, 0, W, H);

    const scale = 2.2;
    const cx = W / 2, cy = H / 2;

    // Draw floor
    ctx.fillStyle = '#1a1e2a';
    ctx.fillRect(cx - 31*scale/2, cy - 31*scale/2, 31*scale, 31*scale);

    // Corridors
    ctx.fillStyle = '#2a2f42';
    ctx.fillRect(cx - 4*scale, cy - 26*scale, 8*scale, 52*scale);
    ctx.fillRect(cx - 16*scale, cy - 4*scale, 32*scale, 8*scale);

    // Shops
    MallApp.Data.shops.forEach(s => {
      if (currentFloorFilter !== 'all' && s.floor !== currentFloorFilter) return;
      if (s.category === 'amenity' && s.area === 0) return;
      const mx = cx + s.x * scale / 3.5;
      const my = cy + s.z * scale / 3.5;
      const col = s.color;
      ctx.fillStyle = col + '99';
      ctx.fillRect(mx - 1.5, my - 1.5, 3, 3);
    });

    // Camera frustum indicator
    if (MallApp.Scene._spherical) {
      const t = MallApp.Scene._spherical.theta;
      ctx.strokeStyle = '#4f9eff88';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.sin(t + 0.5) * 20, cy + Math.cos(t + 0.5) * 20);
      ctx.lineTo(cx + Math.sin(t - 0.5) * 20, cy + Math.cos(t - 0.5) * 20);
      ctx.closePath();
      ctx.stroke();
    }
  }

  function updateUI() {
    const counts = { 0: 0, 1: 0, 2: 0 };
    const catCounts = { retail: 0, food: 0, service: 0, amenity: 0, corridor: 0 };

    MallApp.Data.shops.forEach(s => {
      if (s.area > 0) { counts[s.floor]++; catCounts[s.category]++; }
    });

    document.getElementById('fc-0').textContent = counts[0];
    document.getElementById('fc-1').textContent = counts[1];
    document.getElementById('fc-2').textContent = counts[2];
    document.getElementById('lc-retail').textContent = catCounts.retail;
    document.getElementById('lc-food').textContent = catCounts.food;
    document.getElementById('lc-service').textContent = catCounts.service;
    document.getElementById('lc-amenity').textContent = catCounts.amenity;
    document.getElementById('lc-corridor').textContent = MallApp.Data.corridors.length;

    const total = Object.values(counts).reduce((a,b)=>a+b,0);
    document.getElementById('stat-shops').textContent = total - 3; // exclude entrances
    document.getElementById('stat-pois').textContent = total;

    buildPOIList();
  }

  function buildPOIList() {
    const container = document.getElementById('poi-list');
    const byFloor = {
      2: MallApp.Data.shops.filter(s => s.floor === 2 && s.area > 0),
      1: MallApp.Data.shops.filter(s => s.floor === 1 && s.area > 0),
      0: MallApp.Data.shops.filter(s => s.floor === 0 && s.area > 0)
    };
    const floorNames = { 2: 'Floor 2', 1: 'Floor 1', 0: 'Ground Floor' };
    let html = '';
    [2, 1, 0].forEach(f => {
      html += `<div class="poi-group-header">${floorNames[f]}</div>`;
      byFloor[f].forEach(s => {
        html += `<div class="poi-item" data-id="${s.id}" onclick="MallApp.Scene.focusById('${s.id}')">
          <div class="poi-icon" style="background:${s.color}22;color:${s.color}">${s.icon}</div>
          <span>${s.name}</span>
          <span class="poi-floor">${s.id}</span>
        </div>`;
      });
    });
    container.innerHTML = html;
  }

  function focusById(id) {
    const grp = shopMeshes.find(m => m.userData.id === id);
    if (!grp) return;
    const sp = MallApp.Scene._spherical, tgt = MallApp.Scene._target;
    tgt.set(grp.userData.x, grp.userData.y + 2, grp.userData.z);
    sp.r = 25;
    MallApp.Scene._updateCamera();
    selectShop(grp);
  }

  function setFloorFilter(floor) {
    currentFloorFilter = floor;
    shopMeshes.forEach(m => {
      const f = m.userData.floor;
      if (floor === 'all') { m.visible = true; }
      else { m.visible = f === floor; }
    });
    corridorMeshes.forEach(m => {
      if (floor === 'all') { m.visible = true; }
      else { m.visible = m.userData.floor === floor; }
    });
    floorPlates.forEach((m, i) => {
      if (floor === 'all') { m.visible = true; m.material.opacity = 0.95; }
      else { m.visible = i <= floor; m.material.opacity = i === floor ? 0.95 : 0.3; }
    });
    labelSprites.filter(s => s.userData.type === 'floor-label').forEach(s => {
      s.visible = floor === 'all' || s.userData.floor === floor;
    });
    document.querySelectorAll('.floor-btn').forEach(b => {
      b.classList.toggle('active', String(b.dataset.floor) === String(floor));
    });
    document.getElementById('minimap-floor').textContent = floor === 'all' ? 'ALL' : floor === 0 ? 'GF' : 'F' + floor;
  }

  function setLabelsVisible(v) { labelSprites.forEach(s => { s.visible = v; }); }
  function setCorridorsVisible(v) { corridorMeshes.forEach(m => { m.visible = v; }); }
  function setWireframe(v) { shopMeshes.forEach(g => { if (g.userData.mainMesh) g.userData.mainMesh.material.wireframe = v; }); }

  function setExploded(v) {
    exploded = v;
    const FH = MallApp.Data.FLOOR_HEIGHT;
    const offset = v ? FH * 0.7 : 0;
    shopMeshes.forEach(m => {
      const base = ORIGINAL_Y[m.userData.id] || 0;
      m.position.y = base + m.userData.floor * offset;
    });
    floorPlates.forEach((mesh, i) => {
      mesh.position.y = i * FH + (v ? i * offset : 0) - 0.15;
    });
  }

  function toggleAutoRotate() {
    autoRotate = !autoRotate;
    document.getElementById('btn-animate').classList.toggle('active', autoRotate);
  }

  function resize() {
    const c = renderer.domElement;
    const w = c.clientWidth, h = c.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  window.addEventListener('resize', resize);

  return {
    init, focusById, setFloorFilter, setLabelsVisible, setCorridorsVisible,
    setWireframe, setExploded, toggleAutoRotate,
    getCamera: () => camera,
    getSpherical: () => MallApp.Scene._spherical,
    getTarget: () => MallApp.Scene._target,
    updateCam: () => MallApp.Scene._updateCamera()
  };
})();

// ── INFO PANEL ─────────────────────────────────────────────────
MallApp.Info = (() => {
  let current = null;

  function show(data) {
    current = data;
    const panel = document.getElementById('right-panel');
    panel.classList.remove('hidden');
    const floorNames = ['Ground Floor', 'Floor 1', 'Floor 2'];
    const typeNames = { retail: '🛍️ Retail', food: '🍽️ Food & Dining', service: '⚙️ Service', amenity: '🏛️ Amenity' };

    document.getElementById('info-type').textContent = typeNames[data.category] || data.category;
    document.getElementById('info-type').style.color = data.color;
    document.getElementById('info-name').textContent = data.icon + ' ' + data.name;
    document.getElementById('info-floor').textContent = floorNames[data.floor];
    document.getElementById('meta-cat').textContent = data.category;
    document.getElementById('meta-floor').textContent = floorNames[data.floor];
    document.getElementById('meta-id').textContent = data.id;
    document.getElementById('meta-area').textContent = data.area > 0 ? data.area : 'N/A';
    document.getElementById('coord-x').textContent = data.x.toFixed(1);
    document.getElementById('coord-y').textContent = data.y.toFixed(1);
    document.getElementById('coord-z').textContent = data.z.toFixed(1);
    buildNearby(data);
  }

  function buildNearby(data) {
    const nearby = MallApp.Data.shops
      .filter(s => s.id !== data.id && s.floor === data.floor && s.area > 0)
      .map(s => ({ ...s, dist: Math.sqrt((s.x-data.x)**2 + (s.z-data.z)**2) }))
      .sort((a,b) => a.dist - b.dist)
      .slice(0, 5);
    const html = nearby.map(s => `
      <div class="poi-item" onclick="MallApp.Scene.focusById('${s.id}')">
        <div class="poi-icon" style="background:${s.color}22;color:${s.color}">${s.icon}</div>
        <span>${s.name}</span>
        <span class="poi-floor">${s.dist.toFixed(0)}m</span>
      </div>`).join('');
    document.getElementById('nearby-list').innerHTML = html;
  }

  function close() {
    document.getElementById('right-panel').classList.add('hidden');
    current = null;
  }

  function focusSelected() {
    if (current) MallApp.Scene.focusById(current.id);
  }

  function copyCoords() {
    if (!current) return;
    const txt = `{ id: "${current.id}", x: ${current.x}, y: ${current.y}, z: ${current.z}, floor: ${current.floor} }`;
    navigator.clipboard.writeText(txt).then(() => {
      const btn = document.querySelector('.action-btn:nth-child(3)');
      const orig = btn.textContent;
      btn.textContent = '✅ Copied!';
      setTimeout(() => btn.textContent = orig, 1500);
    });
  }

  return { show, close, focusSelected, copyCoords };
})();

// ── FLOOR SELECTOR ─────────────────────────────────────────────
MallApp.FloorSelector = (() => {
  function select(floor) {
    const f = floor === 'all' ? 'all' : parseInt(floor);
    MallApp.Scene.setFloorFilter(f);
  }
  return { select };
})();

// ── LEGEND ────────────────────────────────────────────────────
MallApp.Legend = (() => {
  let current = null;
  function filter(cat) {
    if (current === cat) { current = null; MallApp.Scene.setFloorFilter('all'); return; }
    current = cat;
    // Future: filter by category
  }
  return { filter };
})();





// ── VISIBILITY ────────────────────────────────────────────────
MallApp.Visibility = (() => {
  function toggle(key, el) {
    el.classList.toggle('on');
    const on = el.classList.contains('on');
    if (key === 'labels') MallApp.Scene.setLabelsVisible(on);
    if (key === 'corridors') MallApp.Scene.setCorridorsVisible(on);
    if (key === 'grid') {
      // grid is handled inside scene, approximate via window call
    }
    if (key === 'wireframe') MallApp.Scene.setWireframe(on);
  }
  return { toggle };
})();

// ── CAMERA CONTROLS ───────────────────────────────────────────
MallApp.Camera = (() => {
  function zoomIn() {
    const sp = MallApp.Scene.getSpherical();
    if (sp) { sp.r = Math.max(10, sp.r - 8); MallApp.Scene.updateCam(); }
  }
  function zoomOut() {
    const sp = MallApp.Scene.getSpherical();
    if (sp) { sp.r = Math.min(120, sp.r + 8); MallApp.Scene.updateCam(); }
  }
  function resetView() {
    const sp = MallApp.Scene.getSpherical(), tgt = MallApp.Scene.getTarget();
    if (sp) { sp.r = 70; sp.theta = Math.PI/4; sp.phi = Math.PI/4; }
    if (tgt) { tgt.set(0, 5, 0); }
    MallApp.Scene.updateCam();
  }
  function topView() {
    const sp = MallApp.Scene.getSpherical(), tgt = MallApp.Scene.getTarget();
    if (sp) { sp.r = 90; sp.theta = 0; sp.phi = 0.05; }
    if (tgt) { tgt.set(0, 5, 0); }
    MallApp.Scene.updateCam();
  }
  function perspView() {
    const sp = MallApp.Scene.getSpherical();
    if (sp) { sp.theta = Math.PI/5; sp.phi = Math.PI/5; sp.r = 55; }
    MallApp.Scene.updateCam();
  }
  function resetNorth() {
    const sp = MallApp.Scene.getSpherical();
    if (sp) { sp.theta = 0; }
    MallApp.Scene.updateCam();
  }
  function explodeView() {
    const btn = document.getElementById('btn-explode');
    const exploded = btn.classList.toggle('active');
    MallApp.Scene.setExploded(exploded);
  }
  function toggleAnimation() {
    MallApp.Scene.toggleAutoRotate();
  }
  return { zoomIn, zoomOut, resetView, topView, perspView, resetNorth, explodeView, toggleAnimation };
})();



