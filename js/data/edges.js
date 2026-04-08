// ═══════════════════════════════════════════════════════════════
//  MallNav — Graph Edges (v3, corridor-first)
//
//  EDGE RULES:
//  • Every edge follows a corridor segment exactly
//  • No diagonal edges — only along x=const or z=const lines
//  • Shop access edges connect the shop node to the nearest
//    corridor spine node (short spur, not a full corridor)
//  • Vertical edges (escalator/elevator) carry a travel penalty
// ═══════════════════════════════════════════════════════════════

window.MallGraph = window.MallGraph || {};

window.MallGraph.Edges = (() => {
  const E = (from, to, type = 'walk') => ({ from, to, type });

  const edges = [

    // ═══════════════════════════════════════════════════════
    // GROUND FLOOR — corridor network
    // ═══════════════════════════════════════════════════════

    // N-S spine (x=0), north to south
    E('GF-ENT-N',      'GF-NS-N2'),
    E('GF-NS-N2',      'GF-NS-N1'),
    E('GF-NS-N1',      'GF-INT-CENTER'),
    E('GF-INT-CENTER', 'GF-NS-S1'),
    E('GF-NS-S1',      'GF-NS-S2'),
    E('GF-NS-S2',      'GF-ENT-S'),

    // E-W spine (z=0), west to east
    E('GF-EW-W2',      'GF-INT-CENTER'),
    E('GF-INT-CENTER', 'GF-EW-E2'),

    // West perimeter ring (x=-22), north to south
    E('GF-INT-NW',     'GF-ESC'),           // NW corner → escalator
    E('GF-ESC',        'GF-EW-W2'),         // escalator → EW junction
    E('GF-EW-W2',      'GF-INT-SW'),        // EW junction → SW corner

    // East perimeter ring (x=+22), north to south
    E('GF-INT-NE',     'GF-ELV'),           // NE corner → elevator
    E('GF-ELV',        'GF-EW-E2'),         // elevator → EW junction
    E('GF-EW-E2',      'GF-INT-SE'),        // EW junction → SE corner

    // North perimeter ring (z=-22), west to east
    E('GF-INT-NW',     'GF-NS-N2'),         // NW corner → N spine crossing
    E('GF-NS-N2',      'GF-INT-NE'),        // N spine crossing → NE corner

    // South perimeter ring (z=+22), west to east
    E('GF-INT-SW',     'GF-NS-S2'),         // SW corner → S spine crossing
    E('GF-NS-S2',      'GF-INT-SE'),        // S spine crossing → SE corner

    // Shop access spurs (corridor → shop, short perpendicular spur)
    E('GF-NS-N1',      'GF-NW'),            // N spine → FashionZone spur
    E('GF-NS-N1',      'GF-NE'),            // N spine → TechWorld spur
    E('GF-NS-S1',      'GF-SW'),            // S spine → CosmeticHouse spur
    E('GF-NS-S1',      'GF-SE'),            // S spine → JewelryBox spur
    E('GF-INT-NW',     'GF-NW-CAFE'),       // NW corner → Barista's
    E('GF-INT-NE',     'GF-NE-FOOD'),       // NE corner → Quick Bites
    E('GF-INT-CENTER', 'GF-INFO'),          // Centre → Info Desk
    E('GF-INT-SW',     'GF-SW-SVC'),        // SW corner → ATM Zone
    E('GF-INT-SE',     'GF-SE-AMN'),        // SE corner → Restroom

    // ═══════════════════════════════════════════════════════
    // FLOOR 1 — corridor network
    // ═══════════════════════════════════════════════════════

    // N-S spine
    E('F1-NS-N2',      'F1-NS-N1'),
    E('F1-NS-N1',      'F1-INT-CENTER'),
    E('F1-INT-CENTER', 'F1-NS-S1'),
    E('F1-NS-S1',      'F1-NS-S2'),

    // E-W spine
    E('F1-EW-W2',      'F1-INT-CENTER'),
    E('F1-INT-CENTER', 'F1-EW-E2'),

    // West ring
    E('F1-INT-NW',     'F1-ESC-U'),
    E('F1-ESC-U',      'F1-ESC-D'),
    E('F1-ESC-D',      'F1-EW-W2'),
    E('F1-EW-W2',      'F1-INT-SW'),

    // East ring
    E('F1-INT-NE',     'F1-ELV'),
    E('F1-ELV',        'F1-EW-E2'),
    E('F1-EW-E2',      'F1-INT-SE'),

    // North ring
    E('F1-INT-NW',     'F1-NS-N2'),
    E('F1-NS-N2',      'F1-INT-NE'),

    // South ring
    E('F1-INT-SW',     'F1-NS-S2'),
    E('F1-NS-S2',      'F1-INT-SE'),

    // Entrance west
    E('F1-ENT-W',      'F1-EW-W2'),

    // Shop spurs
    E('F1-NS-N1',      'F1-NW'),
    E('F1-NS-N1',      'F1-NE'),
    E('F1-NS-S1',      'F1-SW'),
    E('F1-NS-S1',      'F1-SE'),
    E('F1-NS-N2',      'F1-NW-N'),
    E('F1-NS-N2',      'F1-NE-N'),
    E('F1-NS-S2',      'F1-SW-S'),
    E('F1-NS-S2',      'F1-SE-S'),
    E('F1-INT-CENTER', 'F1-PHARMACY'),    // Pharmacy spur
    E('F1-INT-SW',     'F1-SW-AMN'),
    E('F1-INT-SE',     'F1-SE-AMN'),

    // ═══════════════════════════════════════════════════════
    // FLOOR 2 — corridor network
    // ═══════════════════════════════════════════════════════

    // N-S spine
    E('F2-NS-N2',      'F2-NS-N1'),
    E('F2-NS-N1',      'F2-INT-CENTER'),
    E('F2-INT-CENTER', 'F2-NS-S1'),
    E('F2-NS-S1',      'F2-NS-S2'),

    // E-W spine
    E('F2-EW-W2',      'F2-INT-CENTER'),
    E('F2-INT-CENTER', 'F2-EW-E2'),

    // West ring
    E('F2-INT-NW',     'F2-ESC'),
    E('F2-ESC',        'F2-EW-W2'),
    E('F2-EW-W2',      'F2-INT-SW'),

    // East ring
    E('F2-INT-NE',     'F2-ELV'),
    E('F2-ELV',        'F2-EW-E2'),
    E('F2-EW-E2',      'F2-INT-SE'),
    E('F2-ENT-E',      'F2-EW-E2'),

    // North ring
    E('F2-INT-NW',     'F2-NS-N2'),
    E('F2-NS-N2',      'F2-INT-NE'),

    // South ring
    E('F2-INT-SW',     'F2-NS-S2'),
    E('F2-NS-S2',      'F2-INT-SE'),

    // Shop spurs
    E('F2-NS-N1',      'F2-NW'),
    E('F2-NS-N1',      'F2-NE'),
    E('F2-NS-S1',      'F2-SW'),
    E('F2-NS-S1',      'F2-SE'),
    E('F2-NS-N2',      'F2-NW-N'),
    E('F2-NS-N2',      'F2-NE-N'),
    E('F2-INT-SW',     'F2-SW-AMN'),
    E('F2-INT-SE',     'F2-SE-AMN'),
    E('F2-NS-N1',      'F2-SVC-ACCESS'),

    // ═══════════════════════════════════════════════════════
    // VERTICAL LINKS
    // ═══════════════════════════════════════════════════════

    // Escalators (west ring, x=-22)
    E('GF-ESC',    'F1-ESC-D',  'escalator'),
    E('F1-ESC-U',  'F2-ESC',    'escalator'),

    // Elevator (east ring, x=+22)
    E('GF-ELV',    'F1-ELV',    'elevator'),
    E('F1-ELV',    'F2-ELV',    'elevator'),
  ];

  const PENALTIES = { walk:0, escalator:12, elevator:18 };

  return { edges, PENALTIES };
})();