// js/data/shops.js
// ─────────────────────────────────────────────────────────────────────────────
// CANONICAL shop / POI data for MallNav.
// Coordinate system:
//   x, z  → horizontal position in the Three.js scene (metres from centre)
//   y     → vertical (0 = ground floor slab)
//   floor → 0 | 1 | 2
//   w, h, d → box dimensions in metres
//
// GEOREFERENCE ANCHOR (applied in cesiumBridge.js):
//   Centre of scene (0,0,0) maps to WGS 84: 50.056375°N, 20.027750°E
//   Heading offset: 0° (north-up)
//   Scale: 1 Three.js unit = 1 metre
//
// This file is the single source of truth.  The database seed (database/seed.sql)
// and the nav-graph builder (js/utils/graphUtils.js) both derive from this array.
// ─────────────────────────────────────────────────────────────────────────────

export const FLOOR_HEIGHT = 5; // metres between floor slabs
const FH = FLOOR_HEIGHT;

export const shops = [

  // ══════════════════════════════════════════════════════════════════
  //  GROUND FLOOR  (y = 0)
  // ══════════════════════════════════════════════════════════════════

  // NW block  (-x, -z)
  { id:'GF-001', name:'FashionZone',      category:'retail',   x:-16, y:0,    z:-16, floor:0, color:'#4f9eff', icon:'👗', area:120, w:9,  h:3.5, d:9 },
  { id:'GF-002', name:"Barista's",        category:'food',     x:-16, y:0,    z:-24, floor:0, color:'#f5c542', icon:'☕', area:55,  w:9,  h:3.5, d:5 },

  // NE block  (+x, -z)
  { id:'GF-003', name:'TechWorld',        category:'retail',   x: 16, y:0,    z:-16, floor:0, color:'#4f9eff', icon:'💻', area:95,  w:9,  h:3.5, d:9 },
  { id:'GF-004', name:'Quick Bites',      category:'food',     x: 16, y:0,    z:-24, floor:0, color:'#f5c542', icon:'🍔', area:65,  w:9,  h:3.5, d:5 },

  // SW block  (-x, +z)
  { id:'GF-005', name:'CosmeticHouse',    category:'retail',   x:-16, y:0,    z: 16, floor:0, color:'#4f9eff', icon:'💄', area:75,  w:9,  h:3.5, d:9 },
  { id:'GF-006', name:'ATM Zone',         category:'service',  x:-22, y:0,    z: 22, floor:0, color:'#7c5cfc', icon:'🏧', area:10,  w:5,  h:3.5, d:5 },

  // SE block  (+x, +z)
  { id:'GF-007', name:'JewelryBox',       category:'retail',   x: 16, y:0,    z: 16, floor:0, color:'#4f9eff', icon:'💎', area:60,  w:9,  h:3.5, d:9 },
  { id:'GF-008', name:'Restroom GF',      category:'amenity',  x: 22, y:0,    z: 22, floor:0, color:'#2dd4bf', icon:'🚻', area:30,  w:5,  h:3.5, d:5 },

  // Centre spine
  { id:'GF-009', name:'Info Desk',        category:'service',  x:  0, y:0,    z: -8, floor:0, color:'#7c5cfc', icon:'ℹ️', area:20,  w:5,  h:3.5, d:3 },

  // Vertical transport
  { id:'GF-ESC', name:'Escalator Up',     category:'amenity',  x:-22, y:0,    z:  0, floor:0, color:'#ff6b6b', icon:'⬆️', area:15,  w:4,  h:3.5, d:5 },
  { id:'GF-ELV', name:'Elevator',         category:'amenity',  x: 22, y:0,    z:  0, floor:0, color:'#2dd4bf', icon:'🔲', area:6,   w:3,  h:3.5, d:3 },

  // Entrances (h:0.2 = flat threshold marker, not a real wall)
  { id:'GF-ENT-N', name:'Entrance North', category:'amenity',  x:  0, y:0,    z:-29, floor:0, color:'#2dd4bf', icon:'🚪', area:0,   w:8,  h:0.2, d:1 },
  { id:'GF-ENT-S', name:'Entrance South', category:'amenity',  x:  0, y:0,    z: 29, floor:0, color:'#2dd4bf', icon:'🚪', area:0,   w:8,  h:0.2, d:1 },


  // ══════════════════════════════════════════════════════════════════
  //  FLOOR 1  (y = FH = 5)
  // ══════════════════════════════════════════════════════════════════

  { id:'F1-001',   name:'HomeDecor+',     category:'retail',   x:-16, y:FH,   z:-16, floor:1, color:'#4f9eff', icon:'🛋️', area:130, w:9,  h:3.5, d:9 },
  { id:'F1-002',   name:'KidZone',        category:'retail',   x: 16, y:FH,   z:-16, floor:1, color:'#4f9eff', icon:'🧸', area:90,  w:9,  h:3.5, d:9 },
  { id:'F1-003',   name:'SneakerVault',   category:'retail',   x:-16, y:FH,   z: 16, floor:1, color:'#4f9eff', icon:'👟', area:110, w:9,  h:3.5, d:9 },
  { id:'F1-004',   name:'GourmetCorner',  category:'food',     x: 16, y:FH,   z: 16, floor:1, color:'#f5c542', icon:'🍱', area:140, w:9,  h:3.5, d:9 },
  { id:'F1-005',   name:'GameStop',       category:'retail',   x:-16, y:FH,   z:-24, floor:1, color:'#4f9eff', icon:'🎮', area:100, w:9,  h:3.5, d:5 },
  { id:'F1-006',   name:'PhoneHub',       category:'retail',   x: 16, y:FH,   z:-24, floor:1, color:'#4f9eff', icon:'📱', area:85,  w:9,  h:3.5, d:5 },
  { id:'F1-007',   name:'Pizza Palace',   category:'food',     x:-16, y:FH,   z: 24, floor:1, color:'#f5c542', icon:'🍕', area:95,  w:9,  h:3.5, d:5 },
  { id:'F1-008',   name:'Sushi Express',  category:'food',     x: 16, y:FH,   z: 24, floor:1, color:'#f5c542', icon:'🍣', area:85,  w:9,  h:3.5, d:5 },
  { id:'F1-009',   name:'Pharmacy',       category:'service',  x:  0, y:FH,   z: -8, floor:1, color:'#7c5cfc', icon:'💊', area:70,  w:5,  h:3.5, d:3 },
  { id:'F1-010',   name:'Currency Exch.', category:'service',  x:-22, y:FH,   z: 22, floor:1, color:'#7c5cfc', icon:'💱', area:25,  w:5,  h:3.5, d:5 },
  { id:'F1-011',   name:'Restroom F1',    category:'amenity',  x: 22, y:FH,   z: 22, floor:1, color:'#2dd4bf', icon:'🚻', area:30,  w:5,  h:3.5, d:5 },
  { id:'F1-ESC-D', name:'Escalator Down', category:'amenity',  x:-22, y:FH,   z:  0, floor:1, color:'#ff6b6b', icon:'⬇️', area:15,  w:4,  h:3.5, d:5 },
  { id:'F1-ESC-U', name:'Escalator Up',   category:'amenity',  x:-22, y:FH,   z: -4, floor:1, color:'#ff6b6b', icon:'⬆️', area:15,  w:4,  h:3.5, d:5 },
  { id:'F1-ELV',   name:'Elevator F1',    category:'amenity',  x: 22, y:FH,   z:  0, floor:1, color:'#2dd4bf', icon:'🔲', area:6,   w:3,  h:3.5, d:3 },
  { id:'F1-ENT-W', name:'Entrance West',  category:'amenity',  x:-29, y:FH,   z:  0, floor:1, color:'#2dd4bf', icon:'🚪', area:0,   w:1,  h:0.2, d:8 },


  // ══════════════════════════════════════════════════════════════════
  //  FLOOR 2  (y = FH*2 = 10)
  // ══════════════════════════════════════════════════════════════════

  { id:'F2-001',   name:'Food Court',     category:'food',     x:  0, y:FH*2, z:  0, floor:2, color:'#f5c542', icon:'🍽️', area:350, w:12, h:3.5, d:12 },
  { id:'F2-002',   name:'Burger Junction',category:'food',     x:-16, y:FH*2, z:-16, floor:2, color:'#f5c542', icon:'🍔', area:100, w:9,  h:3.5, d:9 },
  { id:'F2-003',   name:'Noodle House',   category:'food',     x: 16, y:FH*2, z:-16, floor:2, color:'#f5c542', icon:'🍜', area:90,  w:9,  h:3.5, d:9 },
  { id:'F2-004',   name:'Dessert World',  category:'food',     x:-16, y:FH*2, z: 16, floor:2, color:'#f5c542', icon:'🍰', area:75,  w:9,  h:3.5, d:9 },
  { id:'F2-005',   name:'Juice Bar',      category:'food',     x: 16, y:FH*2, z: 16, floor:2, color:'#f5c542', icon:'🥤', area:45,  w:9,  h:3.5, d:9 },
  { id:'F2-006',   name:'CineMax 7',      category:'amenity',  x:-16, y:FH*2, z:-24, floor:2, color:'#2dd4bf', icon:'🎬', area:200, w:9,  h:3.5, d:5 },
  { id:'F2-007',   name:'Arcade Zone',    category:'amenity',  x: 16, y:FH*2, z:-24, floor:2, color:'#2dd4bf', icon:'🎯', area:200, w:9,  h:3.5, d:5 },
  { id:'F2-008',   name:'Prayer Room',    category:'amenity',  x:-22, y:FH*2, z: 22, floor:2, color:'#2dd4bf', icon:'🕌', area:60,  w:5,  h:3.5, d:5 },
  { id:'F2-009',   name:'Kids Play Area', category:'amenity',  x: 22, y:FH*2, z: 22, floor:2, color:'#2dd4bf', icon:'🎠', area:180, w:5,  h:3.5, d:5 },
  { id:'F2-010',   name:'Customer Service',category:'service', x:  0, y:FH*2, z: -8, floor:2, color:'#7c5cfc', icon:'🎧', area:40,  w:5,  h:3.5, d:3 },
  { id:'F2-011',   name:'Restroom F2',    category:'amenity',  x: 22, y:FH*2, z:  0, floor:2, color:'#2dd4bf', icon:'🚻', area:30,  w:3,  h:3.5, d:5 },
  { id:'F2-ESC',   name:'Escalator Down', category:'amenity',  x:-22, y:FH*2, z:  0, floor:2, color:'#ff6b6b', icon:'⬇️', area:15,  w:4,  h:3.5, d:5 },
  { id:'F2-ELV',   name:'Elevator F2',    category:'amenity',  x: 22, y:FH*2, z:  0, floor:2, color:'#2dd4bf', icon:'🔲', area:6,   w:3,  h:3.5, d:3 },
  { id:'F2-ENT-E', name:'Sky Entrance',   category:'amenity',  x: 29, y:FH*2, z:  0, floor:2, color:'#2dd4bf', icon:'🚪', area:0,   w:1,  h:0.2, d:8 },
];

// ─────────────────────────────────────────────────────────────────────────────
//  Helpers used by mallScene.js, graphUtils.js, seed generation, etc.
// ─────────────────────────────────────────────────────────────────────────────

/** All shops on a given floor number */
export const shopsByFloor = (floor) => shops.filter(s => s.floor === floor);

/** All shops in a given category */
export const shopsByCategory = (cat) => shops.filter(s => s.category === cat);

/** Lookup by id */
export const shopById = (id) => shops.find(s => s.id === id);

/** Centre-of-mass of a shop (useful for graph node placement) */
export const shopCentre = (s) => ({ x: s.x, y: s.y + s.h / 2, z: s.z });

/**
 * WGS 84 georeference anchor.
 * Used by cesiumBridge.js to place the Three.js scene on the globe.
 * 1 Three.js unit  = 1 metre.
 * The scene's +X axis points East, +Z axis points South (right-hand).
 */
export const GEO_ANCHOR = {
  lat:     50.056375,   // °N
  lon:     20.027750,   // °E
  altBase: 210,         // metres above sea level (Kraków avg)
  heading: 0,           // scene north-up, no rotation needed
  metersPerUnit: 1,
};