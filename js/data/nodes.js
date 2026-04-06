// ═══════════════════════════════════════════════════════════════
//  MallNav Phase 2 — Graph Nodes
//  Each node has a world-space position matching Phase 1 coords.
//  Types: shop | intersection | escalator | elevator | entrance
// ═══════════════════════════════════════════════════════════════

const MallGraph = window.MallGraph || {};

MallGraph.Nodes = (() => {
  const FH = 5; // FLOOR_HEIGHT — must match Phase 1

  // Helper: build a node object
  const N = (id, type, x, y, z, floor, label) => ({ id, type, x, y, z, floor, label });

  const nodes = [
    // ── GROUND FLOOR (floor: 0) ───────────────────────────────

    // Corridor intersections
    N('GF-INT-CENTER',  'intersection', 0,   0, 0,   0, 'GF Centre'),
    N('GF-INT-NORTH',   'intersection', 0,   0, -20, 0, 'GF North corridor'),
    N('GF-INT-SOUTH',   'intersection', 0,   0,  20, 0, 'GF South corridor'),
    N('GF-INT-WEST',    'intersection', -14, 0,  0,  0, 'GF West junction'),
    N('GF-INT-EAST',    'intersection',  14, 0,  0,  0, 'GF East junction'),

    // Entrance nodes
    N('GF-ENT-A', 'entrance', 0,  0, -28, 0, 'Main Entrance A'),
    N('GF-ENT-B', 'entrance', 0,  0,  28, 0, 'Main Entrance B'),

    // Shop entrance nodes (in front of each shop, opening onto corridor)
    N('GF-SHP-003', 'shop', -14, 0, -18, 0, 'FashionZone'),
    N('GF-SHP-004', 'shop',  14, 0, -18, 0, 'TechWorld'),
    N('GF-SHP-005', 'shop', -14, 0,   0, 0, 'BookCorner'),
    N('GF-SHP-006', 'shop',  14, 0,   0, 0, 'SportPlus'),
    N('GF-SHP-007', 'shop', -14, 0,  18, 0, 'CosmeticHouse'),
    N('GF-SHP-008', 'shop',  14, 0,  18, 0, 'JewelryBox'),
    N('GF-SHP-009', 'shop',  -6, 0, -22, 0, "Barista's"),
    N('GF-SHP-010', 'shop',   6, 0, -22, 0, 'Quick Bites'),
    N('GF-SHP-011', 'shop',   0, 0,  -8, 0, 'Information Desk'),
    N('GF-SHP-012', 'shop',  -4, 0,  10, 0, 'ATM Zone'),
    N('GF-SHP-013', 'shop',   4, 0,  10, 0, 'Restroom GF'),

    // Vertical transport (ground level)
    N('GF-ESC',  'escalator', -20, 0,   0, 0, 'Escalator (up)'),
    N('GF-ELV',  'elevator',   20, 0,   0, 0, 'Elevator GF'),

    // ── FLOOR 1 (floor: 1) ────────────────────────────────────

    N('F1-INT-CENTER',  'intersection',  0,   FH,  0,  1, 'F1 Centre'),
    N('F1-INT-NORTH',   'intersection',  0,   FH, -20, 1, 'F1 North corridor'),
    N('F1-INT-SOUTH',   'intersection',  0,   FH,  20, 1, 'F1 South corridor'),
    N('F1-INT-WEST',    'intersection', -14,  FH,  0,  1, 'F1 West junction'),
    N('F1-INT-EAST',    'intersection',  14,  FH,  0,  1, 'F1 East junction'),

    N('F1-ENT-C', 'entrance', -28, FH, 0, 1, 'Side Entrance C'),

    N('F1-SHP-002', 'shop', -14, FH, -18, 1, 'HomeDecor+'),
    N('F1-SHP-003', 'shop',  14, FH, -18, 1, 'KidZone'),
    N('F1-SHP-004', 'shop', -14, FH,   0, 1, 'GameStop'),
    N('F1-SHP-005', 'shop',  14, FH,   0, 1, 'PhoneHub'),
    N('F1-SHP-006', 'shop', -14, FH,  18, 1, 'SneakerVault'),
    N('F1-SHP-007', 'shop',  14, FH,  18, 1, 'GourmetCorner'),
    N('F1-SHP-008', 'shop',  -6, FH,  22, 1, 'Pizza Palace'),
    N('F1-SHP-009', 'shop',   6, FH,  22, 1, 'Sushi Express'),
    N('F1-SHP-010', 'shop',   0, FH,  -8, 1, 'Pharmacy'),
    N('F1-SHP-011', 'shop',  -4, FH,  10, 1, 'Currency Exchange'),
    N('F1-SHP-012', 'shop',   4, FH,  10, 1, 'Restroom F1'),

    N('F1-ESC-D', 'escalator', -20, FH, 0, 1, 'Escalator (down)'),
    N('F1-ESC-U', 'escalator', -22, FH, 0, 1, 'Escalator (up)'),
    N('F1-ELV',   'elevator',   20, FH, 0, 1, 'Elevator F1'),

    // ── FLOOR 2 (floor: 2) ────────────────────────────────────

    N('F2-INT-CENTER',  'intersection',  0,   FH*2,  0,  2, 'F2 Centre'),
    N('F2-INT-NORTH',   'intersection',  0,   FH*2, -20, 2, 'F2 North corridor'),
    N('F2-INT-SOUTH',   'intersection',  0,   FH*2,  20, 2, 'F2 South corridor'),
    N('F2-INT-WEST',    'intersection', -14,  FH*2,  0,  2, 'F2 West junction'),
    N('F2-INT-EAST',    'intersection',  14,  FH*2,  0,  2, 'F2 East junction'),

    N('F2-ENT-SKY', 'entrance', 28, FH*2, 0, 2, 'Sky Entrance'),

    N('F2-SHP-002', 'shop',  0,  FH*2,  6,  2, 'Food Court'),
    N('F2-SHP-003', 'shop', -14, FH*2, -14, 2, 'Burger Junction'),
    N('F2-SHP-004', 'shop',  14, FH*2, -14, 2, 'Noodle House'),
    N('F2-SHP-005', 'shop', -14, FH*2,  20, 2, 'Dessert World'),
    N('F2-SHP-006', 'shop',  14, FH*2,  20, 2, 'Juice Bar'),
    N('F2-SHP-007', 'shop',  -8, FH*2, -20, 2, 'CineMax 7'),
    N('F2-SHP-008', 'shop',   8, FH*2, -20, 2, 'Arcade Zone'),
    N('F2-SHP-009', 'shop',  -4, FH*2,  24, 2, 'Prayer Room'),
    N('F2-SHP-010', 'shop',   4, FH*2,  24, 2, 'Kids Play Area'),
    N('F2-SHP-011', 'shop',   4, FH*2,  10, 2, 'Restroom F2'),
    N('F2-SHP-012', 'shop',  -4, FH*2,  10, 2, 'Customer Service'),

    N('F2-ESC', 'escalator', -20, FH*2, 0, 2, 'Escalator (down)'),
    N('F2-ELV', 'elevator',   20, FH*2, 0, 2, 'Elevator F2'),
  ];

  // Index by id for fast lookup
  const byId = {};
  nodes.forEach(n => { byId[n.id] = n; });

  return { nodes, byId };
})();

window.MallGraph = MallGraph;