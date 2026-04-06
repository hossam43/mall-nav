// ═══════════════════════════════════════════════════════════════
//  MallNav Phase 2 — Graph Edges
//  Bidirectional walkable connections + vertical transitions.
//  Cost = euclidean distance (metres). Vertical links carry a
//  fixed penalty to reflect real-world usage friction.
// ═══════════════════════════════════════════════════════════════

const MallGraph = window.MallGraph || {};

MallGraph.Edges = (() => {
  // Edge factory. All edges are bidirectional; the pathfinder
  // will add both directions when building the adjacency list.
  const E = (from, to, type = 'walk') => ({ from, to, type });

  const edges = [
    // ── GROUND FLOOR CORRIDORS ────────────────────────────────

    // Main N-S spine
    E('GF-ENT-A',      'GF-INT-NORTH'),
    E('GF-INT-NORTH',  'GF-SHP-009'),
    E('GF-INT-NORTH',  'GF-SHP-010'),
    E('GF-INT-NORTH',  'GF-SHP-003'),
    E('GF-INT-NORTH',  'GF-SHP-004'),
    E('GF-INT-NORTH',  'GF-INT-CENTER'),
    E('GF-INT-CENTER', 'GF-SHP-011'),
    E('GF-INT-CENTER', 'GF-INT-WEST'),
    E('GF-INT-CENTER', 'GF-INT-EAST'),
    E('GF-INT-CENTER', 'GF-INT-SOUTH'),
    E('GF-INT-WEST',   'GF-SHP-005'),
    E('GF-INT-WEST',   'GF-ESC'),
    E('GF-INT-EAST',   'GF-SHP-006'),
    E('GF-INT-EAST',   'GF-ELV'),
    E('GF-INT-SOUTH',  'GF-SHP-012'),
    E('GF-INT-SOUTH',  'GF-SHP-013'),
    E('GF-INT-SOUTH',  'GF-SHP-007'),
    E('GF-INT-SOUTH',  'GF-SHP-008'),
    E('GF-INT-SOUTH',  'GF-ENT-B'),

    // ── FLOOR 1 CORRIDORS ─────────────────────────────────────

    E('F1-ENT-C',      'F1-INT-WEST'),
    E('F1-INT-NORTH',  'F1-SHP-002'),
    E('F1-INT-NORTH',  'F1-SHP-003'),
    E('F1-INT-NORTH',  'F1-SHP-010'),
    E('F1-INT-NORTH',  'F1-INT-CENTER'),
    E('F1-INT-CENTER', 'F1-INT-WEST'),
    E('F1-INT-CENTER', 'F1-INT-EAST'),
    E('F1-INT-CENTER', 'F1-INT-SOUTH'),
    E('F1-INT-WEST',   'F1-SHP-004'),
    E('F1-INT-WEST',   'F1-ESC-D'),
    E('F1-INT-WEST',   'F1-ESC-U'),
    E('F1-INT-EAST',   'F1-SHP-005'),
    E('F1-INT-EAST',   'F1-ELV'),
    E('F1-INT-SOUTH',  'F1-SHP-011'),
    E('F1-INT-SOUTH',  'F1-SHP-012'),
    E('F1-INT-SOUTH',  'F1-SHP-006'),
    E('F1-INT-SOUTH',  'F1-SHP-007'),
    E('F1-INT-SOUTH',  'F1-SHP-008'),
    E('F1-INT-SOUTH',  'F1-SHP-009'),

    // ── FLOOR 2 CORRIDORS ─────────────────────────────────────

    E('F2-ENT-SKY',    'F2-INT-EAST'),
    E('F2-INT-NORTH',  'F2-SHP-007'),
    E('F2-INT-NORTH',  'F2-SHP-008'),
    E('F2-INT-NORTH',  'F2-SHP-003'),
    E('F2-INT-NORTH',  'F2-SHP-004'),
    E('F2-INT-NORTH',  'F2-INT-CENTER'),
    E('F2-INT-CENTER', 'F2-SHP-002'),
    E('F2-INT-CENTER', 'F2-SHP-012'),
    E('F2-INT-CENTER', 'F2-SHP-011'),
    E('F2-INT-CENTER', 'F2-INT-WEST'),
    E('F2-INT-CENTER', 'F2-INT-EAST'),
    E('F2-INT-CENTER', 'F2-INT-SOUTH'),
    E('F2-INT-WEST',   'F2-ESC'),
    E('F2-INT-EAST',   'F2-ELV'),
    E('F2-INT-SOUTH',  'F2-SHP-005'),
    E('F2-INT-SOUTH',  'F2-SHP-006'),
    E('F2-INT-SOUTH',  'F2-SHP-009'),
    E('F2-INT-SOUTH',  'F2-SHP-010'),

    // ── VERTICAL LINKS: ESCALATORS ────────────────────────────
    // Type 'escalator' — pathfinder applies a 10-unit penalty
    E('GF-ESC',   'F1-ESC-D', 'escalator'),
    E('F1-ESC-U', 'F2-ESC',   'escalator'),

    // ── VERTICAL LINKS: ELEVATOR ──────────────────────────────
    // Type 'elevator' — pathfinder applies a 15-unit penalty
    E('GF-ELV', 'F1-ELV', 'elevator'),
    E('F1-ELV', 'F2-ELV', 'elevator'),
  ];

  // Vertical-link penalty constants (extra cost in "metres")
  const PENALTIES = {
    walk:      0,
    escalator: 10,
    elevator:  15,
  };

  return { edges, PENALTIES };
})();

window.MallGraph = MallGraph;