// ═══════════════════════════════════════════════════════════════
//  MallNav — app.js  (Phase 1 + Phase 2, v3)
//  CORRIDOR-FIRST LAYOUT
//
//  The mall is 60×60 per floor. Corridors are 8-unit wide visible
//  strips forming a clear + cross and perimeter ring. Shops live
//  in the 4 quadrant blocks well AWAY from corridor centerlines.
//  Graph nodes sit ON corridor centerlines so routes always follow
//  visible walkways and never cut through stores.
// ═══════════════════════════════════════════════════════════════

window.MallApp = window.MallApp || {};

// ── DATA MODULE ────────────────────────────────────────────────
window.MallApp.Data = (() => {
  const FH = 5;

  const shops = [
    // ── GROUND FLOOR (y=0) ───────────────────────────────────
    // NW block  (-x, -z)
    { id:'GF-001', name:'FashionZone',     category:'retail',  x:-16, y:0,    z:-16, floor:0, color:'#4f9eff', icon:'👗', area:120, w:9, h:3.5, d:9 },
    { id:'GF-002', name:"Barista's",       category:'food',    x:-16, y:0,    z:-24, floor:0, color:'#f5c542', icon:'☕', area:55,  w:9, h:3.5, d:5 },
    // NE block  (+x, -z)
    { id:'GF-003', name:'TechWorld',       category:'retail',  x: 16, y:0,    z:-16, floor:0, color:'#4f9eff', icon:'💻', area:95,  w:9, h:3.5, d:9 },
    { id:'GF-004', name:'Quick Bites',     category:'food',    x: 16, y:0,    z:-24, floor:0, color:'#f5c542', icon:'🍔', area:65,  w:9, h:3.5, d:5 },
    // SW block  (-x, +z)
    { id:'GF-005', name:'CosmeticHouse',   category:'retail',  x:-16, y:0,    z: 16, floor:0, color:'#4f9eff', icon:'💄', area:75,  w:9, h:3.5, d:9 },
    { id:'GF-006', name:'ATM Zone',        category:'service', x:-22, y:0,    z: 22, floor:0, color:'#7c5cfc', icon:'🏧', area:10,  w:5, h:3.5, d:5 },
    // SE block  (+x, +z)
    { id:'GF-007', name:'JewelryBox',      category:'retail',  x: 16, y:0,    z: 16, floor:0, color:'#4f9eff', icon:'💎', area:60,  w:9, h:3.5, d:9 },
    { id:'GF-008', name:'Restroom GF',     category:'amenity', x: 22, y:0,    z: 22, floor:0, color:'#2dd4bf', icon:'🚻', area:30,  w:5, h:3.5, d:5 },
    // Centre spine
    { id:'GF-009', name:'Info Desk',       category:'service', x:  0, y:0,    z: -8, floor:0, color:'#7c5cfc', icon:'ℹ️', area:20,  w:5, h:3.5, d:3 },
    // Vertical transport
    { id:'GF-ESC', name:'Escalator Up',    category:'amenity', x:-22, y:0,    z:  0, floor:0, color:'#ff6b6b', icon:'⬆️', area:15,  w:4, h:3.5, d:5 },
    { id:'GF-ELV', name:'Elevator',        category:'amenity', x: 22, y:0,    z:  0, floor:0, color:'#2dd4bf', icon:'🔲', area:6,   w:3, h:3.5, d:3 },
    // Entrances
    { id:'GF-ENT-N',name:'Entrance North', category:'amenity', x:  0, y:0,    z:-29, floor:0, color:'#2dd4bf', icon:'🚪', area:0,   w:8, h:0.2, d:1 },
    { id:'GF-ENT-S',name:'Entrance South', category:'amenity', x:  0, y:0,    z: 29, floor:0, color:'#2dd4bf', icon:'🚪', area:0,   w:8, h:0.2, d:1 },

    // ── FLOOR 1 (y=FH) ───────────────────────────────────────
    { id:'F1-001', name:'HomeDecor+',      category:'retail',  x:-16, y:FH,   z:-16, floor:1, color:'#4f9eff', icon:'🛋️', area:130, w:9, h:3.5, d:9 },
    { id:'F1-002', name:'KidZone',         category:'retail',  x: 16, y:FH,   z:-16, floor:1, color:'#4f9eff', icon:'🧸', area:90,  w:9, h:3.5, d:9 },
    { id:'F1-003', name:'SneakerVault',    category:'retail',  x:-16, y:FH,   z: 16, floor:1, color:'#4f9eff', icon:'👟', area:110, w:9, h:3.5, d:9 },
    { id:'F1-004', name:'GourmetCorner',   category:'food',    x: 16, y:FH,   z: 16, floor:1, color:'#f5c542', icon:'🍱', area:140, w:9, h:3.5, d:9 },
    { id:'F1-005', name:'GameStop',        category:'retail',  x:-16, y:FH,   z:-24, floor:1, color:'#4f9eff', icon:'🎮', area:100, w:9, h:3.5, d:5 },
    { id:'F1-006', name:'PhoneHub',        category:'retail',  x: 16, y:FH,   z:-24, floor:1, color:'#4f9eff', icon:'📱', area:85,  w:9, h:3.5, d:5 },
    { id:'F1-007', name:'Pizza Palace',    category:'food',    x:-16, y:FH,   z: 24, floor:1, color:'#f5c542', icon:'🍕', area:95,  w:9, h:3.5, d:5 },
    { id:'F1-008', name:'Sushi Express',   category:'food',    x: 16, y:FH,   z: 24, floor:1, color:'#f5c542', icon:'🍣', area:85,  w:9, h:3.5, d:5 },
    { id:'F1-009', name:'Pharmacy',        category:'service', x:  0, y:FH,   z: -8, floor:1, color:'#7c5cfc', icon:'💊', area:70,  w:5, h:3.5, d:3 },
    { id:'F1-010', name:'Currency Exch.',  category:'service', x:-22, y:FH,   z: 22, floor:1, color:'#7c5cfc', icon:'💱', area:25,  w:5, h:3.5, d:5 },
    { id:'F1-011', name:'Restroom F1',     category:'amenity', x: 22, y:FH,   z: 22, floor:1, color:'#2dd4bf', icon:'🚻', area:30,  w:5, h:3.5, d:5 },
    { id:'F1-ESC-D',name:'Escalator Down', category:'amenity', x:-22, y:FH,   z:  0, floor:1, color:'#ff6b6b', icon:'⬇️', area:15,  w:4, h:3.5, d:5 },
    { id:'F1-ESC-U',name:'Escalator Up',   category:'amenity', x:-22, y:FH,   z: -4, floor:1, color:'#ff6b6b', icon:'⬆️', area:15,  w:4, h:3.5, d:5 },
    { id:'F1-ELV',  name:'Elevator F1',    category:'amenity', x: 22, y:FH,   z:  0, floor:1, color:'#2dd4bf', icon:'🔲', area:6,   w:3, h:3.5, d:3 },
    { id:'F1-ENT-W',name:'Entrance West',  category:'amenity', x:-29, y:FH,   z:  0, floor:1, color:'#2dd4bf', icon:'🚪', area:0,   w:1, h:0.2, d:8 },

    // ── FLOOR 2 (y=FH*2) ─────────────────────────────────────
    { id:'F2-001', name:'Food Court',      category:'food',    x:  0, y:FH*2, z:  0, floor:2, color:'#f5c542', icon:'🍽️', area:350, w:12, h:3.5, d:12},
    { id:'F2-002', name:'Burger Junction', category:'food',    x:-16, y:FH*2, z:-16, floor:2, color:'#f5c542', icon:'🍔', area:100, w:9, h:3.5, d:9 },
    { id:'F2-003', name:'Noodle House',    category:'food',    x: 16, y:FH*2, z:-16, floor:2, color:'#f5c542', icon:'🍜', area:90,  w:9, h:3.5, d:9 },
    { id:'F2-004', name:'Dessert World',   category:'food',    x:-16, y:FH*2, z: 16, floor:2, color:'#f5c542', icon:'🍰', area:75,  w:9, h:3.5, d:9 },
    { id:'F2-005', name:'Juice Bar',       category:'food',    x: 16, y:FH*2, z: 16, floor:2, color:'#f5c542', icon:'🥤', area:45,  w:9, h:3.5, d:9 },
    { id:'F2-006', name:'CineMax 7',       category:'amenity', x:-16, y:FH*2, z:-24, floor:2, color:'#2dd4bf', icon:'🎬', area:200, w:9, h:3.5, d:5 },
    { id:'F2-007', name:'Arcade Zone',     category:'amenity', x: 16, y:FH*2, z:-24, floor:2, color:'#2dd4bf', icon:'🎯', area:200, w:9, h:3.5, d:5 },
    { id:'F2-008', name:'Prayer Room',     category:'amenity', x:-22, y:FH*2, z: 22, floor:2, color:'#2dd4bf', icon:'🕌', area:60,  w:5, h:3.5, d:5 },
    { id:'F2-009', name:'Kids Play Area',  category:'amenity', x: 22, y:FH*2, z: 22, floor:2, color:'#2dd4bf', icon:'🎠', area:180, w:5, h:3.5, d:5 },
    { id:'F2-010', name:'Customer Service',category:'service', x:  0, y:FH*2, z: -8, floor:2, color:'#7c5cfc', icon:'🎧', area:40,  w:5, h:3.5, d:3 },
    { id:'F2-011', name:'Restroom F2',     category:'amenity', x: 22, y:FH*2, z:  0, floor:2, color:'#2dd4bf', icon:'🚻', area:30,  w:3, h:3.5, d:5 },
    { id:'F2-ESC', name:'Escalator Down',  category:'amenity', x:-22, y:FH*2, z:  0, floor:2, color:'#ff6b6b', icon:'⬇️', area:15,  w:4, h:3.5, d:5 },
    { id:'F2-ELV', name:'Elevator F2',     category:'amenity', x: 22, y:FH*2, z:  0, floor:2, color:'#2dd4bf', icon:'🔲', area:6,   w:3, h:3.5, d:3 },
    { id:'F2-ENT-E',name:'Sky Entrance',   category:'amenity', x: 29, y:FH*2, z:  0, floor:2, color:'#2dd4bf', icon:'🚪', area:0,   w:1, h:0.2, d:8 },
  ];

  // ── CORRIDOR GEOMETRY ───────────────────────────────────────
  // 8-unit wide walkable strips, clearly distinct from floor plate.
  // Cross spine (NS + EW) + west/east perimeter rings.
  const cH = 0.24; // corridor slab height above floor
  const corridors = [];
  for (let f = 0; f < 3; f++) {
    const y = f * FH + cH / 2;
    corridors.push({ id:`C${f}-NS`,  floor:f, x:  0, y, z:  0, w: 8, h:cH, d:58 }); // N-S spine
    corridors.push({ id:`C${f}-EW`,  floor:f, x:  0, y, z:  0, w:58, h:cH, d: 8 }); // E-W spine
    corridors.push({ id:`C${f}-WR`,  floor:f, x:-22, y, z:  0, w: 8, h:cH, d:58 }); // west ring
    corridors.push({ id:`C${f}-ER`,  floor:f, x: 22, y, z:  0, w: 8, h:cH, d:58 }); // east ring
    corridors.push({ id:`C${f}-NR`,  floor:f, x:  0, y, z:-22, w:58, h:cH, d: 8 }); // north ring
    corridors.push({ id:`C${f}-SR`,  floor:f, x:  0, y, z: 22, w:58, h:cH, d: 8 }); // south ring
  }

  return { shops, corridors, FLOOR_HEIGHT: FH };
})();

// ── SCENE ──────────────────────────────────────────────────────
window.MallApp.Scene = (() => {
  let scene, camera, renderer, raycaster, mouse;
  let shopMeshes=[], corridorMeshes=[], labelSprites=[], networkLines=[];
  let floorPlates=[];
  let selectedMesh=null, hoveredMesh=null;
  let autoRotate=false, lastTime=0, currentFloorFilter='all';
  const ORIGINAL_Y={};

  function init(canvas) {
    scene = new THREE.Scene();
    window.MallApp.Scene._scene = scene;
    scene.background = new THREE.Color(0x070910);
    scene.fog = new THREE.FogExp2(0x070910, 0.007);

    const w=canvas.clientWidth, h=canvas.clientHeight;
    camera = new THREE.PerspectiveCamera(45, w/h, 0.1, 500);
    camera.position.set(60, 50, 70);
    camera.lookAt(0, 5, 0);

    renderer = new THREE.WebGLRenderer({ canvas, antialias:true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();

    setupLighting();
    buildFloorPlates();
    buildCorridors();
    buildShops();
    buildVerticalTransport();
    buildAtrium();
    buildNetworkOverlay();
    setupOrbitControls();
    setupEvents(canvas);
    animate();
    updateUI();
  }

  // ── Lighting ─────────────────────────────────────────────────
  function setupLighting() {
    scene.add(new THREE.AmbientLight(0xffffff, 0.38));
    const sun = new THREE.DirectionalLight(0xfff4d0, 1.3);
    sun.position.set(45, 65, 40);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048,2048);
    sun.shadow.camera.left=-65; sun.shadow.camera.right=65;
    sun.shadow.camera.top=65;   sun.shadow.camera.bottom=-65;
    sun.shadow.camera.far=200;
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0x5080ff, 0.22);
    fill.position.set(-35,20,-35); scene.add(fill);
    scene.add(new THREE.HemisphereLight(0x223355, 0x050810, 0.45));
    const FH = window.MallApp.Data.FLOOR_HEIGHT;
    [[0,0x2dd4bf],[FH,0x4f9eff],[FH*2,0x7c5cfc]].forEach(([y,c])=>{
      const p=new THREE.PointLight(c,0.55,55); p.position.set(0,y+3,0); scene.add(p);
    });
  }

  // ── Floor plates ──────────────────────────────────────────────
  function buildFloorPlates() {
    const FH=window.MallApp.Data.FLOOR_HEIGHT;
    const fCols=[0x0d1018,0x0b0e16,0x090c14];
    const bCols=[0x2dd4bf,0x4f9eff,0x7c5cfc];
    const lbls=['Ground Floor','Floor 1','Floor 2'];
    for(let f=0;f<3;f++){
      const geo=new THREE.BoxGeometry(64,0.28,64);
      const mat=new THREE.MeshStandardMaterial({color:fCols[f],roughness:0.97,metalness:0.03,transparent:true,opacity:0.98});
      const mesh=new THREE.Mesh(geo,mat);
      mesh.position.set(0,f*FH-0.14,0);
      mesh.receiveShadow=true;
      mesh.userData={type:'floor',floor:f};
      scene.add(mesh); floorPlates.push(mesh);
      // border ring
      const ring=new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({color:bCols[f],transparent:true,opacity:0.35})
      );
      ring.position.set(0,f*FH-0.14,0); scene.add(ring);
      // label
      const sp=makeTextSprite(lbls[f],{fontSize:26,color:'#'+bCols[f].toString(16).padStart(6,'0')});
      sp.position.set(-28,f*FH+2,-31); sp.scale.set(14,3.5,1);
      sp.userData={type:'floor-label',floor:f}; scene.add(sp); labelSprites.push(sp);
    }
  }

  // ── Corridors (the actual visible walkable surface) ───────────
  function buildCorridors() {
    // Two materials: walkway surface and edge highlight
    const walkCol  = 0x1e2840;  // blue-tinted dark, clearly different from black floor
    const edgeCol  = 0x2d3d5c;

    window.MallApp.Data.corridors.forEach(c => {
      const FH=window.MallApp.Data.FLOOR_HEIGHT;
      const geo=new THREE.BoxGeometry(c.w,c.h,c.d);

      // Main walkway slab
      const mat=new THREE.MeshStandardMaterial({
        color:walkCol, roughness:0.75, metalness:0.18, transparent:false
      });
      const mesh=new THREE.Mesh(geo,mat);
      mesh.position.set(c.x,c.y,c.z);
      mesh.receiveShadow=true;
      mesh.userData={type:'corridor',floor:c.floor};
      scene.add(mesh); corridorMeshes.push(mesh);

      // Surface sheen line (thin bright strip down centre)
      const isNS = c.d > c.w;
      const sheenGeo = new THREE.BoxGeometry(
        isNS ? 0.6 : c.w,
        0.015,
        isNS ? c.d : 0.6
      );
      const sheenMat = new THREE.MeshStandardMaterial({
        color:0x3a4f70, emissive:0x3a4f70, emissiveIntensity:0.4, roughness:0.5
      });
      const sheen=new THREE.Mesh(sheenGeo,sheenMat);
      sheen.position.set(c.x, c.y+c.h/2+0.008, c.z);
      scene.add(sheen);

      // Edge border lines (make corridor perimeter pop)
      const edgeMat=new THREE.LineBasicMaterial({color:edgeCol,transparent:true,opacity:0.6});
      const edgeLine=new THREE.LineSegments(new THREE.EdgesGeometry(geo),edgeMat);
      edgeLine.position.set(c.x,c.y,c.z); scene.add(edgeLine);
    });
  }

  // ── Network graph overlay ────────────────────────────────────
  // Draw graph edges as thin translucent lines ON the corridor surface.
  // This makes the routing logic VISIBLE to the user.
  function buildNetworkOverlay() {
    setTimeout(()=>{
      if(!window.MallGraph||!window.MallGraph.Nodes||!window.MallGraph.Edges) return;
      const {byId}=window.MallGraph.Nodes;
      const {edges}=window.MallGraph.Edges;

      edges.forEach(({from,to,type})=>{
        const a=byId[from], b=byId[to];
        if(!a||!b||type!=='walk') return;
        const pts=[
          new THREE.Vector3(a.x,a.y+0.38,a.z),
          new THREE.Vector3(b.x,b.y+0.38,b.z),
        ];
        const col=[0x2dd4bf,0x4f9eff,0x7c5cfc][a.floor]||0x4f9eff;
        const line=new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(pts),
          new THREE.LineBasicMaterial({color:col,transparent:true,opacity:0.3})
        );
        line.userData={type:'network-line',floor:a.floor};
        scene.add(line); networkLines.push(line);
      });

      // Junction dots
      const dotGeo=new THREE.SphereGeometry(0.22,7,7);
      Object.values(byId).forEach(n=>{
        if(n.type!=='intersection') return;
        const col=[0x2dd4bf,0x4f9eff,0x7c5cfc][n.floor]||0x4f9eff;
        const dot=new THREE.Mesh(dotGeo,
          new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:0.7})
        );
        dot.position.set(n.x,n.y+0.4,n.z);
        dot.userData={type:'network-dot',floor:n.floor};
        scene.add(dot); networkLines.push(dot);
      });
    },120);
  }

  // ── Shops ────────────────────────────────────────────────────
  function buildShops() {
    window.MallApp.Data.shops.forEach(shop=>{
      const grp=new THREE.Group();
      grp.position.set(shop.x,shop.y,shop.z);
      ORIGINAL_Y[shop.id]=shop.y;

      const sw=shop.w||8, sh=shop.h||3.5, sd=shop.d||8;
      const col=new THREE.Color(shop.color);

      // Main block
      const geo=new THREE.BoxGeometry(sw,sh,sd);
      const mat=new THREE.MeshStandardMaterial({
        color:col, roughness:0.52, metalness:0.22,
        transparent:true, opacity:shop.area===0?0.35:0.9,
        emissive:col, emissiveIntensity:0.07
      });
      const mesh=new THREE.Mesh(geo,mat);
      mesh.position.y=sh/2;
      mesh.castShadow=true; mesh.receiveShadow=true;

      // Fascia (bright band at shop front)
      const fascia=new THREE.Mesh(
        new THREE.BoxGeometry(sw,0.45,0.06),
        new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:0.55})
      );
      fascia.position.set(0,0.22,sd/2+0.04);
      grp.add(fascia);

      // Edge lines
      const edgeMesh=new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({color:col,transparent:true,opacity:0.55})
      );
      edgeMesh.position.y=sh/2;

      // Roof glow cap
      const roofMesh=new THREE.Mesh(
        new THREE.BoxGeometry(sw,0.1,sd),
        new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:0.4})
      );
      roofMesh.position.y=sh+0.05;

      grp.add(mesh); grp.add(edgeMesh); grp.add(roofMesh);

      // Label
      if(shop.area>0){
        const sp=makeTextSprite(shop.icon+' '+shop.name,{fontSize:20,color:'#ffffff'});
        sp.position.set(0,sh+1.1,0); sp.scale.set(9,2.2,1);
        sp.userData={type:'label'}; grp.add(sp); labelSprites.push(sp);
      }

      grp.userData={
        type:'shop',id:shop.id,name:shop.name,category:shop.category,
        floor:shop.floor,x:shop.x,y:shop.y,z:shop.z,
        color:shop.color,icon:shop.icon,area:shop.area,mainMesh:mesh
      };
      scene.add(grp); shopMeshes.push(grp);
    });
  }

  // ── Escalators & Elevator ────────────────────────────────────
  function buildVerticalTransport() {
    const FH=window.MallApp.Data.FLOOR_HEIGHT;
    for(let f=0;f<2;f++){
      const g=new THREE.Group();
      g.add(new THREE.Mesh(
        new THREE.BoxGeometry(4,0.25,FH*1.18),
        new THREE.MeshStandardMaterial({color:0x232d45,metalness:0.7,roughness:0.25})
      ));
      [-1.7,1.7].forEach(s=>{
        const h=new THREE.Mesh(
          new THREE.BoxGeometry(0.12,0.12,FH*1.18),
          new THREE.MeshStandardMaterial({color:0x4f9eff,metalness:0.9})
        );
        h.position.x=s; g.add(h);
      });
      for(let i=0;i<9;i++){
        const step=new THREE.Mesh(
          new THREE.BoxGeometry(3.6,0.06,0.06),
          new THREE.MeshStandardMaterial({color:0x3a4a6a})
        );
        step.position.z=-FH*0.56+i*(FH*1.12/9); g.add(step);
      }
      g.rotation.x=-Math.atan2(FH,FH*0.96);
      g.position.set(-22,f*FH+FH/2,0);
      scene.add(g);
    }

    // Elevator shaft (east)
    const shaft=new THREE.Mesh(
      new THREE.BoxGeometry(3.5,FH*3+1.2,3.5),
      new THREE.MeshStandardMaterial({color:0x111826,metalness:0.6,roughness:0.35,transparent:true,opacity:0.75})
    );
    shaft.position.set(22,FH*1.5-0.6,0); scene.add(shaft);
    const shaftEdge=new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(3.5,FH*3+1.2,3.5)),
      new THREE.LineBasicMaterial({color:0x2dd4bf,transparent:true,opacity:0.6})
    );
    shaftEdge.position.set(22,FH*1.5-0.6,0); scene.add(shaftEdge);

    const car=new THREE.Mesh(
      new THREE.BoxGeometry(2.8,2.8,2.8),
      new THREE.MeshStandardMaterial({color:0x2dd4bf,metalness:0.7,roughness:0.3,emissive:0x2dd4bf,emissiveIntensity:0.14})
    );
    car.position.set(22,1.4,0);
    car.userData={type:'elevator-car',animDir:1};
    scene.add(car);
    window.MallApp.Scene._elevatorCar=car;
  }

  // ── Atrium ───────────────────────────────────────────────────
  function buildAtrium() {
    const FH=window.MallApp.Data.FLOOR_HEIGHT;
    [[-29,-29],[29,-29],[-29,29],[29,29]].forEach(([px,pz])=>{
      const p=new THREE.Mesh(
        new THREE.CylinderGeometry(0.55,0.55,FH*3,10),
        new THREE.MeshStandardMaterial({color:0x233048,metalness:0.85,roughness:0.15,transparent:true,opacity:0.7})
      );
      p.position.set(px,FH*1.5,pz); p.castShadow=true; scene.add(p);
    });
    // const roof=new THREE.Mesh(
    //   new THREE.BoxGeometry(68,0.12,68),
    //   new THREE.MeshStandardMaterial({color:0x1a2540,metalness:0.4,roughness:0.08,transparent:true,opacity:0.2})
    // );
    // roof.position.y=FH*3+0.06; scene.add(roof);
    // const sky=new THREE.Mesh(
    //   new THREE.BoxGeometry(20,0.04,20),
    //   new THREE.MeshStandardMaterial({color:0x4f9eff,emissive:0x4f9eff,emissiveIntensity:0.22,transparent:true,opacity:0.12})
    // );
    // sky.position.set(0,FH*3+0.08,0); scene.add(sky);
  }

  // ── Sprite helper ────────────────────────────────────────────
  function makeTextSprite(text,opts={}){
    const fs=opts.fontSize||22, col=opts.color||'#ffffff';
    const c=document.createElement('canvas'); c.width=320; c.height=64;
    const ctx=c.getContext('2d');
    ctx.clearRect(0,0,320,64);
    ctx.font=`500 ${fs}px Space Grotesk, sans-serif`;
    ctx.fillStyle=col; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(text,160,32);
    return new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));
  }

  // ── Orbit controls ───────────────────────────────────────────
  function setupOrbitControls(){
    let drag=false,right=false,lx=0,ly=0;
    let sph={r:85,theta:Math.PI/4.5,phi:Math.PI/4};
    let tgt=new THREE.Vector3(0,5,0);
    const cv=renderer.domElement;
    function upd(){
      const {r,theta,phi}=sph;
      camera.position.set(tgt.x+r*Math.sin(phi)*Math.sin(theta),tgt.y+r*Math.cos(phi),tgt.z+r*Math.sin(phi)*Math.cos(theta));
      camera.lookAt(tgt);
      const n=document.getElementById('compass-needle');
      if(n) n.style.transform=`rotate(${-theta}rad)`;
    }
    cv.addEventListener('mousedown',e=>{drag=true;right=e.button===2;lx=e.clientX;ly=e.clientY;});
    cv.addEventListener('contextmenu',e=>e.preventDefault());
    window.addEventListener('mouseup',()=>{drag=false;});
    window.addEventListener('mousemove',e=>{
      if(!drag) return;
      const dx=e.clientX-lx,dy=e.clientY-ly; lx=e.clientX;ly=e.clientY;
      if(right){
        const r=new THREE.Vector3(),fwd=new THREE.Vector3();
        camera.getWorldDirection(fwd); r.crossVectors(fwd,camera.up).normalize();
        tgt.addScaledVector(r,-dx*0.05); tgt.y+=dy*0.05;
      } else {
        sph.theta-=dx*0.007;
        sph.phi=Math.max(0.08,Math.min(Math.PI*0.47,sph.phi+dy*0.007));
      }
      upd();
    });
    cv.addEventListener('wheel',e=>{sph.r=Math.max(12,Math.min(130,sph.r+e.deltaY*0.06));upd();e.preventDefault();},{passive:false});
    let lt=null;
    cv.addEventListener('touchstart',e=>{if(e.touches.length===1)lt={x:e.touches[0].clientX,y:e.touches[0].clientY};},{passive:true});
    cv.addEventListener('touchmove',e=>{
      if(e.touches.length===1&&lt){
        const dx=e.touches[0].clientX-lt.x,dy=e.touches[0].clientY-lt.y;
        sph.theta-=dx*0.01; sph.phi=Math.max(0.08,Math.min(Math.PI*0.47,sph.phi+dy*0.01));
        lt={x:e.touches[0].clientX,y:e.touches[0].clientY}; upd();
      }
    },{passive:true});
    window.MallApp.Scene._updateCamera=upd;
    window.MallApp.Scene._spherical=sph;
    window.MallApp.Scene._target=tgt;
    upd();
  }

  // ── Events ───────────────────────────────────────────────────
  function setupEvents(canvas){
    const tt=document.getElementById('tooltip');
    const ttN=document.getElementById('tt-name'),ttF=document.getElementById('tt-floor');
    canvas.addEventListener('mousemove',e=>{
      const rect=canvas.getBoundingClientRect();
      mouse.x=((e.clientX-rect.left)/rect.width)*2-1;
      mouse.y=-((e.clientY-rect.top)/rect.height)*2+1;
      raycaster.setFromCamera(mouse,camera);
      const hits=raycaster.intersectObjects(shopMeshes,true).filter(h=>h.object.parent&&h.object.parent.userData.type==='shop');
      if(hits.length>0){
        const grp=hits[0].object.parent;
        if(hoveredMesh!==grp){
          if(hoveredMesh&&hoveredMesh!==selectedMesh) unhighlightMesh(hoveredMesh);
          hoveredMesh=grp;
          if(grp!==selectedMesh) highlightMesh(grp,'hover');
          canvas.style.cursor='pointer';
        }
        tt.style.left=(e.clientX-rect.left+14)+'px'; tt.style.top=(e.clientY-rect.top-10)+'px';
        ttN.textContent=grp.userData.icon+' '+grp.userData.name;
        ttF.textContent=['Ground Floor','Floor 1','Floor 2'][grp.userData.floor]+' · '+grp.userData.id;
        tt.classList.add('visible');
      } else {
        if(hoveredMesh&&hoveredMesh!==selectedMesh){unhighlightMesh(hoveredMesh);hoveredMesh=null;}
        canvas.style.cursor='default'; tt.classList.remove('visible');
      }
    });
    canvas.addEventListener('click',()=>{
      raycaster.setFromCamera(mouse,camera);
      const hits=raycaster.intersectObjects(shopMeshes,true).filter(h=>h.object.parent&&h.object.parent.userData.type==='shop');
      if(hits.length>0) selectShop(hits[0].object.parent);
    });
  }

  function highlightMesh(grp,mode){
    const m=grp.userData.mainMesh; if(!m) return;
    if(mode==='selected'){m.material.emissiveIntensity=0.42;m.material.opacity=1;m.scale.set(1,1.06,1);}
    else{m.material.emissiveIntensity=0.24;}
  }
  function unhighlightMesh(grp){
    const m=grp.userData.mainMesh; if(!m) return;
    m.material.emissiveIntensity=0.07;m.material.opacity=0.9;m.scale.set(1,1,1);
  }
  function selectShop(grp){
    if(selectedMesh&&selectedMesh!==grp) unhighlightMesh(selectedMesh);
    selectedMesh=grp; highlightMesh(grp,'selected');
    window.MallApp.Info.show(grp.userData);
    document.querySelectorAll('.poi-item').forEach(el=>el.classList.toggle('selected',el.dataset.id===grp.userData.id));
    document.getElementById('stat-floor').textContent=['G','1','2'][grp.userData.floor];
    window.MallApp.RouteUI&&window.MallApp.RouteUI.onShopSelect(grp.userData);
  }

  // ── Animate ──────────────────────────────────────────────────
  function animate(now=0){
    requestAnimationFrame(animate);
    const dt=Math.min((now-lastTime)/1000,0.05); lastTime=now;
    if(autoRotate&&window.MallApp.Scene._spherical){window.MallApp.Scene._spherical.theta+=0.003;window.MallApp.Scene._updateCamera();}
    if(window.MallApp.Scene._elevatorCar){
      const car=window.MallApp.Scene._elevatorCar,FH=window.MallApp.Data.FLOOR_HEIGHT;
      car.position.y+=car.userData.animDir*0.025;
      if(car.position.y>=FH*3-1.5) car.userData.animDir=-1;
      if(car.position.y<=1.4)      car.userData.animDir= 1;
    }
    if(window.MallApp.RoutePath) window.MallApp.RoutePath.tick(dt);
    renderer.render(scene,camera);
    drawMinimap();
  }

  // ── Minimap ──────────────────────────────────────────────────
  function drawMinimap(){
    const cv=document.getElementById('minimap-canvas'); if(!cv) return;
    const ctx=cv.getContext('2d'),W=140,H=110;
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle='#070910'; ctx.fillRect(0,0,W,H);
    const sc=1.75,cx=W/2,cy=H/2;
    ctx.fillStyle='#111520'; ctx.fillRect(cx-30*sc,cy-30*sc,60*sc,60*sc);
    // corridors
    ctx.fillStyle='#1e2840';
    ctx.fillRect(cx-4*sc,cy-30*sc,8*sc,60*sc);  // NS
    ctx.fillRect(cx-30*sc,cy-4*sc,60*sc,8*sc);  // EW
    ctx.fillRect(cx-26*sc,cy-30*sc,8*sc,60*sc); // west ring
    ctx.fillRect(cx+18*sc,cy-30*sc,8*sc,60*sc); // east ring
    ctx.fillRect(cx-30*sc,cy-26*sc,60*sc,8*sc); // north ring
    ctx.fillRect(cx-30*sc,cy+18*sc,60*sc,8*sc); // south ring
    // shops
    window.MallApp.Data.shops.forEach(s=>{
      if(currentFloorFilter!=='all'&&s.floor!==currentFloorFilter) return;
      if(s.area===0) return;
      ctx.fillStyle=s.color+'cc';
      ctx.fillRect(cx+s.x*sc-(s.w||8)*sc/2,cy+s.z*sc-(s.d||8)*sc/2,(s.w||8)*sc,(s.d||8)*sc);
    });
    if(window.MallApp.Scene._spherical){
      const t=window.MallApp.Scene._spherical.theta;
      ctx.strokeStyle='#4f9effaa'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(cx,cy);
      ctx.lineTo(cx+Math.sin(t+0.4)*20,cy+Math.cos(t+0.4)*20);
      ctx.lineTo(cx+Math.sin(t-0.4)*20,cy+Math.cos(t-0.4)*20);
      ctx.closePath(); ctx.stroke();
    }
  }

  // ── UI ───────────────────────────────────────────────────────
  function updateUI(){
    const counts={0:0,1:0,2:0},cats={retail:0,food:0,service:0,amenity:0};
    window.MallApp.Data.shops.forEach(s=>{if(s.area>0){counts[s.floor]++;cats[s.category]++;}});
    ['0','1','2'].forEach(f=>document.getElementById('fc-'+f).textContent=counts[f]);
    document.getElementById('lc-retail').textContent  =cats.retail;
    document.getElementById('lc-food').textContent    =cats.food;
    document.getElementById('lc-service').textContent =cats.service;
    document.getElementById('lc-amenity').textContent =cats.amenity;
    document.getElementById('lc-corridor').textContent=window.MallApp.Data.corridors.length;
    const tot=Object.values(counts).reduce((a,b)=>a+b,0);
    document.getElementById('stat-shops').textContent=tot;
    document.getElementById('stat-pois').textContent =tot;
    buildPOIList();
  }

  function buildPOIList(){
    const c=document.getElementById('poi-list'),nm={2:'Floor 2',1:'Floor 1',0:'Ground Floor'};
    let html='';
    [2,1,0].forEach(f=>{
      html+=`<div class="poi-group-header">${nm[f]}</div>`;
      window.MallApp.Data.shops.filter(s=>s.floor===f&&s.area>0).forEach(s=>{
        html+=`<div class="poi-item" data-id="${s.id}" onclick="window.MallApp.Scene.focusById('${s.id}')">
          <div class="poi-icon" style="background:${s.color}22;color:${s.color}">${s.icon}</div>
          <span>${s.name}</span><span class="poi-floor">${s.id}</span></div>`;
      });
    });
    c.innerHTML=html;
  }

  function focusById(id){
    const grp=shopMeshes.find(m=>m.userData.id===id); if(!grp) return;
    window.MallApp.Scene._target.set(grp.userData.x,grp.userData.y+3,grp.userData.z);
    window.MallApp.Scene._spherical.r=30;
    window.MallApp.Scene._updateCamera(); selectShop(grp);
  }

  function setFloorFilter(floor){
    currentFloorFilter=floor;
    shopMeshes.forEach(m=>{m.visible=floor==='all'||m.userData.floor===floor;});
    corridorMeshes.forEach(m=>{m.visible=floor==='all'||m.userData.floor===floor;});
    networkLines.forEach(m=>{m.visible=floor==='all'||m.userData.floor===floor;});
    floorPlates.forEach((m,i)=>{
      m.visible=floor==='all'||i<=floor;
      m.material.opacity=(floor==='all'||i===floor)?0.98:0.22;
    });
    document.querySelectorAll('.floor-btn').forEach(b=>b.classList.toggle('active',String(b.dataset.floor)===String(floor)));
    document.getElementById('minimap-floor').textContent=floor==='all'?'ALL':floor===0?'GF':'F'+floor;
  }

  function setLabelsVisible(v)   {labelSprites.forEach(s=>{s.visible=v;});}
  function setCorridorsVisible(v){corridorMeshes.forEach(m=>{m.visible=v;});}
  function setNetworkVisible(v)  {networkLines.forEach(m=>{m.visible=v;});}
  function setWireframe(v)       {shopMeshes.forEach(g=>{if(g.userData.mainMesh)g.userData.mainMesh.material.wireframe=v;});}
  function setExploded(v){
    const FH=window.MallApp.Data.FLOOR_HEIGHT,off=v?FH*0.65:0;
    shopMeshes.forEach(m=>{m.position.y=(ORIGINAL_Y[m.userData.id]||0)+m.userData.floor*off;});
    floorPlates.forEach((m,i)=>{m.position.y=i*FH+(v?i*off:0)-0.14;});
  }
  function toggleAutoRotate(){autoRotate=!autoRotate;document.getElementById('btn-animate').classList.toggle('active',autoRotate);}

  window.addEventListener('resize',()=>{
    const c=renderer.domElement;
    camera.aspect=c.clientWidth/c.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(c.clientWidth,c.clientHeight);
  });

  return {
    init,focusById,setFloorFilter,setLabelsVisible,setCorridorsVisible,
    setNetworkVisible,setWireframe,setExploded,toggleAutoRotate,
    getCamera:()=>camera,
    getSpherical:()=>window.MallApp.Scene._spherical,
    getTarget:()=>window.MallApp.Scene._target,
    updateCam:()=>window.MallApp.Scene._updateCamera(),
  };
})();

// ── INFO PANEL ─────────────────────────────────────────────────
window.MallApp.Info=(()=>{
  let cur=null;
  const FN=['Ground Floor','Floor 1','Floor 2'];
  const TN={retail:'🛍️ Retail',food:'🍽️ Food & Dining',service:'⚙️ Service',amenity:'🏛️ Amenity'};
  function show(d){
    cur=d;
    document.getElementById('right-panel').classList.remove('hidden');
    document.getElementById('info-type').textContent=TN[d.category]||d.category;
    document.getElementById('info-type').style.color=d.color;
    document.getElementById('info-name').textContent=d.icon+' '+d.name;
    document.getElementById('info-floor').textContent=FN[d.floor];
    document.getElementById('meta-cat').textContent=d.category;
    document.getElementById('meta-floor').textContent=FN[d.floor];
    document.getElementById('meta-id').textContent=d.id;
    document.getElementById('meta-area').textContent=d.area>0?d.area:'N/A';
    document.getElementById('coord-x').textContent=d.x.toFixed(1);
    document.getElementById('coord-y').textContent=d.y.toFixed(1);
    document.getElementById('coord-z').textContent=d.z.toFixed(1);
    const nearby=window.MallApp.Data.shops
      .filter(s=>s.id!==d.id&&s.floor===d.floor&&s.area>0)
      .map(s=>({...s,dist:Math.sqrt((s.x-d.x)**2+(s.z-d.z)**2)}))
      .sort((a,b)=>a.dist-b.dist).slice(0,5);
    document.getElementById('nearby-list').innerHTML=nearby.map(s=>`
      <div class="poi-item" onclick="window.MallApp.Scene.focusById('${s.id}')">
        <div class="poi-icon" style="background:${s.color}22;color:${s.color}">${s.icon}</div>
        <span>${s.name}</span><span class="poi-floor">${s.dist.toFixed(0)}m</span></div>`).join('');
  }
  function close(){document.getElementById('right-panel').classList.add('hidden');cur=null;}
  function focusSelected(){if(cur)window.MallApp.Scene.focusById(cur.id);}
  function copyCoords(){
    if(!cur) return;
    navigator.clipboard.writeText(`{id:"${cur.id}",x:${cur.x},y:${cur.y},z:${cur.z},floor:${cur.floor}}`).then(()=>{
      const b=document.querySelector('.action-btn:nth-child(3)'),o=b.textContent;
      b.textContent='✅ Copied!';setTimeout(()=>b.textContent=o,1500);
    });
  }
  return{show,close,focusSelected,copyCoords};
})();

// ── GLOBAL HELPERS ─────────────────────────────────────────────
window.MallApp.FloorSelector={select:f=>window.MallApp.Scene.setFloorFilter(f==='all'?'all':parseInt(f))};
window.MallApp.Legend={filter:()=>{}};
window.MallApp.Visibility={
  toggle(key,el){
    el.classList.toggle('on');const on=el.classList.contains('on');
    if(key==='labels')    window.MallApp.Scene.setLabelsVisible(on);
    if(key==='corridors') window.MallApp.Scene.setCorridorsVisible(on);
    if(key==='network')   window.MallApp.Scene.setNetworkVisible(on);
    if(key==='wireframe') window.MallApp.Scene.setWireframe(on);
  }
};
window.MallApp.Camera={
  zoomIn() {const s=window.MallApp.Scene.getSpherical();if(s){s.r=Math.max(12,s.r-10);window.MallApp.Scene.updateCam();}},
  zoomOut(){const s=window.MallApp.Scene.getSpherical();if(s){s.r=Math.min(130,s.r+10);window.MallApp.Scene.updateCam();}},
  resetView(){const s=window.MallApp.Scene.getSpherical(),t=window.MallApp.Scene.getTarget();if(s){s.r=85;s.theta=Math.PI/4.5;s.phi=Math.PI/4;}if(t)t.set(0,5,0);window.MallApp.Scene.updateCam();},
  topView() {const s=window.MallApp.Scene.getSpherical(),t=window.MallApp.Scene.getTarget();if(s){s.r=98;s.theta=0;s.phi=0.05;}if(t)t.set(0,5,0);window.MallApp.Scene.updateCam();},
  perspView(){const s=window.MallApp.Scene.getSpherical();if(s){s.theta=Math.PI/5;s.phi=Math.PI/5;s.r=62;}window.MallApp.Scene.updateCam();},
  resetNorth(){const s=window.MallApp.Scene.getSpherical();if(s){s.theta=0;}window.MallApp.Scene.updateCam();},
  explodeView(){window.MallApp.Scene.setExploded(document.getElementById('btn-explode').classList.toggle('active'));},
  toggleAnimation(){window.MallApp.Scene.toggleAutoRotate();},
};

// ── ROUTE UI ───────────────────────────────────────────────────
window.MallApp.RouteUI=(()=>{
  let activeMode='origin';
  // New shop IDs → graph node IDs (updated for new layout)
  const S2N={
    'GF-001':'GF-NW','GF-002':'GF-NW-CAFE','GF-003':'GF-NE','GF-004':'GF-NE-FOOD',
    'GF-005':'GF-SW','GF-006':'GF-SW-SVC', 'GF-007':'GF-SE','GF-008':'GF-SE-AMN',
    'GF-009':'GF-INT-CENTER','GF-ESC':'GF-ESC','GF-ELV':'GF-ELV',
    'F1-001':'F1-NW','F1-002':'F1-NE','F1-003':'F1-SW','F1-004':'F1-SE',
    'F1-005':'F1-NW-N','F1-006':'F1-NE-N','F1-007':'F1-SW-S','F1-008':'F1-SE-S',
    'F1-009':'F1-PHARMACY','F1-010':'F1-SW-AMN','F1-011':'F1-SE-AMN',
    'F1-ESC-D':'F1-ESC-D','F1-ESC-U':'F1-ESC-U','F1-ELV':'F1-ELV',
    'F2-001':'F2-INT-CENTER','F2-002':'F2-NW','F2-003':'F2-NE',
    'F2-004':'F2-SW','F2-005':'F2-SE','F2-006':'F2-NW-N','F2-007':'F2-NE-N',
    'F2-008':'F2-SW-AMN','F2-009':'F2-SE-AMN','F2-010':'F2-SVC-ACCESS',
    'F2-011':'F2-ELV','F2-ESC':'F2-ESC','F2-ELV':'F2-ELV',
  };
  const nf=id=>S2N[id]||id;

  function _hint(t){const e=document.getElementById('route-hint-text');if(e)e.innerHTML=t;}
  function _btns(){
    document.querySelectorAll('.route-set-btn').forEach(b=>b.classList.toggle('active',b.dataset.mode===activeMode));
    _hint(activeMode==='origin'
      ?'① Click a shop on the map, then press <strong>From</strong>'
      :'② Click a shop on the map, then press <strong>To</strong>');
  }

  function onShopSelect(d){
    const rp=document.getElementById('route-panel');
    if(!rp||rp.classList.contains('hidden')) return;
    const el=document.getElementById(activeMode==='origin'?'route-from':'route-to');
    el.textContent=d.icon+' '+d.name; el.dataset.nodeId=nf(d.id);
    if(activeMode==='origin'){activeMode='dest';_btns();}
    _try();
  }

  function _try(){
    const f=document.getElementById('route-from'),t=document.getElementById('route-to');
    if(f.dataset.nodeId&&t.dataset.nodeId) window.MallApp.RoutingService.route(f.dataset.nodeId,t.dataset.nodeId);
  }

  function openPanel(){document.getElementById('route-panel').classList.remove('hidden');document.getElementById('route-instructions').classList.add('hidden');activeMode='origin';_btns();}
  function closePanel(){document.getElementById('route-panel').classList.add('hidden');window.MallApp.RoutingService.clearRoute();_reset();}
  function clearRoute(){window.MallApp.RoutingService.clearRoute();_reset();activeMode='origin';_btns();}
  function _reset(){
    ['route-from','route-to'].forEach(id=>{const e=document.getElementById(id);e.textContent='Not set';e.dataset.nodeId='';});
    document.getElementById('route-instructions').classList.add('hidden');
  }
  function setMode(mode){activeMode=mode;_btns();}

  function showRoute(r){
    document.getElementById('route-instructions').classList.remove('hidden');
    const d=Math.round(r.totalCost),st=r.instructions.length-1;
    document.getElementById('route-summary').innerHTML=`<span class="route-dist">${d}m</span> · ${st} steps · ~${Math.max(1,Math.ceil(d/80))} min`;
    document.getElementById('route-steps').innerHTML=r.instructions.map(s=>`
      <div class="route-step ${s.type}">
        <div class="step-icon">${s.icon}</div>
        <div class="step-body"><div class="step-text">${s.text}</div><div class="step-detail">${s.detail}</div></div>
      </div>`).join('');
    _hint('✅ Follow the gold path on the map');
    const byId=window.MallGraph&&window.MallGraph.Nodes&&window.MallGraph.Nodes.byId;
    const o=byId?byId[r.originId]:null,dst=byId?byId[r.destId]:null;
    window.MallApp.Scene.setFloorFilter((o&&dst&&o.floor===dst.floor)?o.floor:'all');
  }

  function hide(){document.getElementById('route-instructions').classList.add('hidden');}
  return{onShopSelect,openPanel,closePanel,clearRoute,setMode,showRoute,hide};
})();