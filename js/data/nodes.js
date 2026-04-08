// ═══════════════════════════════════════════════════════════════
//  MallNav — Graph Nodes (v3, corridor-first layout)
//
//  NODE PLACEMENT RULES:
//  • Every node lies on a corridor centerline (x=0, x=±22, z=0, z=±22)
//  • Shop nodes are at the corridor-facing edge of each block
//  • Intersection nodes are at corridor crossing points
//  • All y values sit 0.4 units above the floor plate (on corridor surface)
//
//  CORRIDOR CENTERLINES PER FLOOR:
//    x=0  (N-S spine)    z=0  (E-W spine)
//    x=-22 (west ring)   x=+22 (east ring)
//    z=-22 (north ring)  z=+22 (south ring)
// ═══════════════════════════════════════════════════════════════

window.MallGraph = window.MallGraph || {};

window.MallGraph.Nodes = (() => {
  const FH = 5;
  const N = (id, type, x, y, z, floor, label) => ({ id, type, x, y, z, floor, label });

  // y offsets: nodes sit on corridor surface (0.4 above floor plate)
  const Y0 = 0.4;
  const Y1 = FH + 0.4;
  const Y2 = FH * 2 + 0.4;

  const nodes = [

    // ═══════════════════════════════════════════════════════
    // GROUND FLOOR
    // ═══════════════════════════════════════════════════════

    // ── Main intersections (spine crossings) ──
    N('GF-INT-CENTER',  'intersection',  0,  Y0,  0,  0, 'GF Centre'),
    N('GF-INT-NW',      'intersection',-22,  Y0,-22,  0, 'GF NW corner'),
    N('GF-INT-NE',      'intersection', 22,  Y0,-22,  0, 'GF NE corner'),
    N('GF-INT-SW',      'intersection',-22,  Y0, 22,  0, 'GF SW corner'),
    N('GF-INT-SE',      'intersection', 22,  Y0, 22,  0, 'GF SE corner'),

    // ── Spine nodes along N-S corridor (x=0) ──
    N('GF-NS-N2',       'intersection',  0,  Y0,-22,  0, 'GF N spine @ north ring'),
    N('GF-NS-N1',       'intersection',  0,  Y0,-12,  0, 'GF N spine mid'),
    N('GF-NS-S1',       'intersection',  0,  Y0, 12,  0, 'GF S spine mid'),
    N('GF-NS-S2',       'intersection',  0,  Y0, 22,  0, 'GF N spine @ south ring'),

    // ── Spine nodes along E-W corridor (z=0) ──
    N('GF-EW-W2',       'intersection',-22,  Y0,  0,  0, 'GF W spine @ west ring'),
    N('GF-EW-E2',       'intersection', 22,  Y0,  0,  0, 'GF E spine @ east ring'),

    // ── Entrances ──
    N('GF-ENT-N',       'entrance',     0,  Y0,-29,  0, 'Entrance North'),
    N('GF-ENT-S',       'entrance',     0,  Y0, 29,  0, 'Entrance South'),

    // ── Shop access nodes (at corridor edge, directly facing shop) ──
    // These are on the corridor at the closest point to each shop block.
    N('GF-NW',          'shop',        -11, Y0,-16,  0, 'FashionZone access'),
    N('GF-NW-CAFE',     'shop',        -11, Y0,-24,  0, "Barista's access"),
    N('GF-NE',          'shop',         11, Y0,-16,  0, 'TechWorld access'),
    N('GF-NE-FOOD',     'shop',         11, Y0,-24,  0, 'Quick Bites access'),
    N('GF-SW',          'shop',        -11, Y0, 16,  0, 'CosmeticHouse access'),
    N('GF-SW-SVC',      'shop',        -22, Y0, 22,  0, 'ATM Zone (on west ring)'),
    N('GF-SE',          'shop',         11, Y0, 16,  0, 'JewelryBox access'),
    N('GF-SE-AMN',      'shop',         22, Y0, 22,  0, 'Restroom GF (on east ring)'),
    N('GF-INFO',        'shop',          0, Y0, -8,  0, 'Info Desk (on N-S spine)'),

    // ── Vertical transport ──
    N('GF-ESC',         'escalator',  -22,  Y0,  0,  0, 'Escalator GF (on west ring)'),
    N('GF-ELV',         'elevator',    22,  Y0,  0,  0, 'Elevator GF (on east ring)'),

    // ═══════════════════════════════════════════════════════
    // FLOOR 1
    // ═══════════════════════════════════════════════════════

    N('F1-INT-CENTER',  'intersection',  0,  Y1,  0,  1, 'F1 Centre'),
    N('F1-INT-NW',      'intersection',-22,  Y1,-22,  1, 'F1 NW corner'),
    N('F1-INT-NE',      'intersection', 22,  Y1,-22,  1, 'F1 NE corner'),
    N('F1-INT-SW',      'intersection',-22,  Y1, 22,  1, 'F1 SW corner'),
    N('F1-INT-SE',      'intersection', 22,  Y1, 22,  1, 'F1 SE corner'),

    N('F1-NS-N2',       'intersection',  0,  Y1,-22,  1, 'F1 N spine @ north ring'),
    N('F1-NS-N1',       'intersection',  0,  Y1,-12,  1, 'F1 N spine mid'),
    N('F1-NS-S1',       'intersection',  0,  Y1, 12,  1, 'F1 S spine mid'),
    N('F1-NS-S2',       'intersection',  0,  Y1, 22,  1, 'F1 S spine @ south ring'),
    N('F1-EW-W2',       'intersection',-22,  Y1,  0,  1, 'F1 W spine @ west ring'),
    N('F1-EW-E2',       'intersection', 22,  Y1,  0,  1, 'F1 E spine @ east ring'),

    N('F1-ENT-W',       'entrance',    -29,  Y1,  0,  1, 'Entrance West'),

    N('F1-NW',          'shop',        -11,  Y1,-16,  1, 'HomeDecor+ access'),
    N('F1-NE',          'shop',         11,  Y1,-16,  1, 'KidZone access'),
    N('F1-SW',          'shop',        -11,  Y1, 16,  1, 'SneakerVault access'),
    N('F1-SE',          'shop',         11,  Y1, 16,  1, 'GourmetCorner access'),
    N('F1-NW-N',        'shop',        -16,  Y1,-22,  1, 'GameStop access (on north ring)'),
    N('F1-NE-N',        'shop',         16,  Y1,-22,  1, 'PhoneHub access (on north ring)'),
    N('F1-SW-S',        'shop',        -16,  Y1, 22,  1, 'Pizza Palace access (on south ring)'),
    N('F1-SE-S',        'shop',         16,  Y1, 22,  1, 'Sushi Express access (on south ring)'),
    N('F1-PHARMACY',    'shop',          0,  Y1, -8,  1, 'Pharmacy (on N-S spine)'),
    N('F1-SW-AMN',      'shop',        -22,  Y1, 22,  1, 'Currency Exch. (on SW corner)'),
    N('F1-SE-AMN',      'shop',         22,  Y1, 22,  1, 'Restroom F1 (on SE corner)'),

    N('F1-ESC-D',       'escalator',  -22,  Y1,  0,  1, 'Escalator Down F1 (west ring)'),
    N('F1-ESC-U',       'escalator',  -22,  Y1, -4,  1, 'Escalator Up F1 (west ring)'),
    N('F1-ELV',         'elevator',    22,  Y1,  0,  1, 'Elevator F1 (east ring)'),

    // ═══════════════════════════════════════════════════════
    // FLOOR 2
    // ═══════════════════════════════════════════════════════

    N('F2-INT-CENTER',  'intersection',  0,  Y2,  0,  2, 'F2 Centre'),
    N('F2-SVC-ACCESS',  'shop',          0,  Y2, -8,  2, 'Customer Service access'),
    N('F2-INT-NW',      'intersection',-22,  Y2,-22,  2, 'F2 NW corner'),
    N('F2-INT-NE',      'intersection', 22,  Y2,-22,  2, 'F2 NE corner'),
    N('F2-INT-SW',      'intersection',-22,  Y2, 22,  2, 'F2 SW corner'),
    N('F2-INT-SE',      'intersection', 22,  Y2, 22,  2, 'F2 SE corner'),

    N('F2-NS-N2',       'intersection',  0,  Y2,-22,  2, 'F2 N spine @ north ring'),
    N('F2-NS-N1',       'intersection',  0,  Y2,-12,  2, 'F2 N spine mid'),
    N('F2-NS-S1',       'intersection',  0,  Y2, 12,  2, 'F2 S spine mid'),
    N('F2-NS-S2',       'intersection',  0,  Y2, 22,  2, 'F2 S spine @ south ring'),
    N('F2-EW-W2',       'intersection',-22,  Y2,  0,  2, 'F2 W spine @ west ring'),
    N('F2-EW-E2',       'intersection', 22,  Y2,  0,  2, 'F2 E spine @ east ring'),

    N('F2-ENT-E',       'entrance',     29,  Y2,  0,  2, 'Sky Entrance East'),

    // F2 Food Court sits on the centre intersection
    N('F2-NW',          'shop',        -11,  Y2,-16,  2, 'Burger Junction access'),
    N('F2-NE',          'shop',         11,  Y2,-16,  2, 'Noodle House access'),
    N('F2-SW',          'shop',        -11,  Y2, 16,  2, 'Dessert World access'),
    N('F2-SE',          'shop',         11,  Y2, 16,  2, 'Juice Bar access'),
    N('F2-NW-N',        'shop',        -16,  Y2,-22,  2, 'CineMax access (north ring)'),
    N('F2-NE-N',        'shop',         16,  Y2,-22,  2, 'Arcade Zone access (north ring)'),
    N('F2-SW-AMN',      'shop',        -22,  Y2, 22,  2, 'Prayer Room (SW corner)'),
    N('F2-SE-AMN',      'shop',         22,  Y2, 22,  2, 'Kids Play (SE corner)'),

    N('F2-ESC',         'escalator',  -22,  Y2,  0,  2, 'Escalator F2 (west ring)'),
    N('F2-ELV',         'elevator',    22,  Y2,  0,  2, 'Elevator F2 (east ring)'),
  ];

  const byId = {};
  nodes.forEach(n => { byId[n.id] = n; });
  return { nodes, byId };
})();