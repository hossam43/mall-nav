// MallNav — indoor router
//
//   • A* on the 0.5 m walkable grid of each floor (8-connected, no corner
//     cutting, small penalty near walls so routes stay in the corridor middle)
//   • multi-floor routes try every allowed vertical core and keep the fastest
//   • line-of-sight smoothing turns the cell path into a few straight legs
//   • legs become human instructions with landmarks ("Turn left at Zara")

const WALK_SPEED = 1.2;                    // m/s, average shopper
const CORE_COST = {                        // seconds per floor (incl. waiting)
  escalator: 25,
  elevator: 45,
};

class MinHeap {
  constructor() { this.k = []; this.p = []; }
  get size() { return this.k.length; }
  push(key, pri) {
    const k = this.k, p = this.p;
    let i = k.length; k.push(key); p.push(pri);
    while (i > 0) {
      const par = (i - 1) >> 1;
      if (p[par] <= pri) break;
      k[i] = k[par]; p[i] = p[par]; i = par;
    }
    k[i] = key; p[i] = pri;
  }
  pop() {
    const k = this.k, p = this.p, top = k[0];
    const lk = k.pop(), lp = p.pop();
    if (k.length) {
      let i = 0;
      const n = k.length;
      while (true) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && p[c + 1] < p[c]) c++;
        if (p[c] >= lp) break;
        k[i] = k[c]; p[i] = p[c]; i = c;
      }
      k[i] = lk; p[i] = lp;
    }
    return top;
  }
}

export function createRouter(data, geo) {
  const { cols, rows, cell } = geo;
  const N = cols * rows;

  // distance-to-wall per floor (in cells), used to keep paths centred
  const clearance = {};
  for (const floor of Object.keys(geo.grids)) {
    const g = geo.grids[floor];
    const d = new Uint8Array(N).fill(255);
    const q = new Int32Array(N);
    let head = 0, tail = 0;
    for (let k = 0; k < N; k++) if (!g[k]) { d[k] = 0; q[tail++] = k; }
    while (head < tail) {
      const k = q[head++], i = k % cols, j = (k / cols) | 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) continue;
        const nk = nj * cols + ni;
        if (d[nk] > d[k] + 1) { d[nk] = d[k] + 1; q[tail++] = nk; }
      }
    }
    clearance[floor] = d;
  }

  const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];

  /** A* between two cells on one floor → array of [i, j] or null */
  function astar(floor, [si, sj], [ti, tj]) {
    const g = geo.grids[floor], clr = clearance[floor];
    const start = sj * cols + si, goal = tj * cols + ti;
    const cost = new Float32Array(N).fill(Infinity);
    const from = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    const h = (i, j) => {
      const dx = Math.abs(i - ti), dy = Math.abs(j - tj);
      return (dx + dy) + (Math.SQRT2 - 2) * Math.min(dx, dy);
    };
    const open = new MinHeap();
    cost[start] = 0;
    open.push(start, h(si, sj));
    while (open.size) {
      const k = open.pop();
      if (k === goal) break;
      if (closed[k]) continue;
      closed[k] = 1;
      const i = k % cols, j = (k / cols) | 0;
      for (const [di, dj, w] of DIRS) {
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) continue;
        const nk = nj * cols + ni;
        if (!g[nk] || closed[nk]) continue;
        if (di && dj && (!g[j * cols + ni] || !g[nj * cols + i])) continue; // no corner cutting
        const wallPenalty = clr[nk] < 3 ? (3 - clr[nk]) * 0.35 : 0;
        const c = cost[k] + w + wallPenalty;
        if (c < cost[nk]) {
          cost[nk] = c;
          from[nk] = k;
          open.push(nk, c + h(ni, nj));
        }
      }
    }
    if (from[goal] === -1 && goal !== start) return null;
    const path = [];
    for (let k = goal; k !== -1; k = from[k]) path.push([k % cols, (k / cols) | 0]);
    return path.reverse();
  }

  /** straight walkable line between two cells? (supercover walk) */
  function lineOfSight(floor, [x0, y0], [x1, y1]) {
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
    for (let s = 0; s <= steps; s++) {
      const t = s / (steps || 1);
      const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
      if (!geo.isWalkable(floor, Math.round(x), Math.round(y))) return false;
      // stay at least one cell away from shop fronts on diagonal shortcuts
      if (clearance[floor][Math.round(y) * cols + Math.round(x)] < 2 && s > 1 && s < steps - 1) return false;
    }
    return true;
  }

  function smooth(floor, path) {
    if (path.length < 3) return path;
    const out = [path[0]];
    let anchor = 0;
    while (anchor < path.length - 1) {
      let next = anchor + 1;
      for (let k = path.length - 1; k > anchor + 1; k--) {
        if (lineOfSight(floor, path[anchor], path[k])) { next = k; break; }
      }
      out.push(path[next]);
      anchor = next;
    }
    return out;
  }

  const lengthM = (cells) => {
    let d = 0;
    for (let k = 1; k < cells.length; k++) d += Math.hypot(cells[k][0] - cells[k - 1][0], cells[k][1] - cells[k - 1][1]);
    return d * cell;
  };

  /**
   * Route between two places.
   * place = { floor, cell:[i,j], name }
   * options = { stepFree }
   */
  function route(origin, dest, { stepFree = false } = {}) {
    if (origin.floor === dest.floor) {
      const raw = astar(String(origin.floor), origin.cell, dest.cell);
      if (!raw) return null;
      const pts = smooth(String(origin.floor), raw);
      const dist = lengthM(raw);
      return finish([{ floor: origin.floor, cells: pts, dist }], dist / WALK_SPEED, origin, dest, null);
    }
    const floors = Math.abs(dest.floor - origin.floor);
    const cores = data.connectors.filter((c) => !stepFree || c.type === 'elevator');
    let best = null;
    for (const core of cores) {
      const a = astar(String(origin.floor), origin.cell, core.cell);
      const b = a && astar(String(dest.floor), core.cell, dest.cell);
      if (!a || !b) continue;
      const dA = lengthM(a), dB = lengthM(b);
      const time = (dA + dB) / WALK_SPEED + CORE_COST[core.type] * floors;
      if (!best || time < best.time) best = { core, a, b, dA, dB, time };
    }
    if (!best) return null;
    const legs = [
      { floor: origin.floor, cells: smooth(String(origin.floor), best.a), dist: best.dA },
      { floor: dest.floor, cells: smooth(String(dest.floor), best.b), dist: best.dB },
    ];
    return finish(legs, best.time, origin, dest, best.core);
  }

  // ── Instructions ──────────────────────────────────────────────────────
  const namedUnits = data.units.filter((u) => u.group !== 'available' && u.door);

  function landmarkNear(floor, [i, j], exclude) {
    let best = null;
    for (const u of namedUnits) {
      if (u.floor !== floor || u.id === exclude) continue;
      const d = Math.hypot(u.door[0] - i, u.door[1] - j) * cell;
      if (d < 7 && (!best || d < best.d)) best = { u, d };
    }
    return best && best.u.name;
  }

  function turnWord(a, b, c) {
    // geo y grows "up" in rotated metres; screen-independent left/right
    const v1 = [b[0] - a[0], b[1] - a[1]], v2 = [c[0] - b[0], c[1] - b[1]];
    const ang = (Math.atan2(v1[0] * v2[1] - v1[1] * v2[0], v1[0] * v2[0] + v1[1] * v2[1]) * 180) / Math.PI;
    if (Math.abs(ang) < 25) return null;
    const side = ang > 0 ? 'left' : 'right';
    if (Math.abs(ang) < 55) return { icon: ang > 0 ? '↖' : '↗', text: `Bear ${side}` };
    if (Math.abs(ang) > 150) return { icon: '↩', text: 'Turn around' };
    return { icon: ang > 0 ? '⬅' : '➡', text: `Turn ${side}` };
  }

  // drop vertices that create tiny zig-zags (< 3 m) — instructions only
  function simplifyForSteps(pts) {
    if (pts.length < 3) return pts;
    const minCells = 3 / cell;
    const out = [pts[0]];
    for (let k = 1; k < pts.length - 1; k++) {
      const prev = out[out.length - 1];
      if (Math.hypot(pts[k][0] - prev[0], pts[k][1] - prev[1]) >= minCells) out.push(pts[k]);
    }
    const last = pts[pts.length - 1], prev = out[out.length - 1];
    if (out.length > 1 && Math.hypot(last[0] - prev[0], last[1] - prev[1]) < minCells) out.pop();
    out.push(last);
    return out;
  }

  function legSteps(leg, startName, endName, destUnitId, isLast, dest) {
    const steps = [];
    const pts = simplifyForSteps(leg.cells);
    let run = 0;
    for (let k = 1; k < pts.length; k++) {
      run += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]) * cell;
      const turn = k < pts.length - 1 ? turnWord(pts[k - 1], pts[k], pts[k + 1]) : null;
      if (turn) {
        const lm = landmarkNear(leg.floor, pts[k], destUnitId);
        steps.push({
          icon: turn.icon,
          text: `${turn.text}${lm ? ` at ${lm}` : ''}`,
          detail: `after ${Math.max(1, Math.round(run))} m`,
          floor: leg.floor, at: pts[k],
        });
        run = 0;
      } else if (k === pts.length - 1) {
        if (isLast) {
          let sideText = '';
          if (dest.unit && pts.length >= 2) {
            const a = pts[k - 1], b = pts[k];
            const [ux, uy] = geo.xyToCell(...geo.toXY(dest.unit.center));
            const cross = (b[0] - a[0]) * (uy - b[1]) - (b[1] - a[1]) * (ux - b[0]);
            sideText = cross > 0 ? ' — it’s on your left' : ' — it’s on your right';
          }
          steps.push({ icon: '📍', text: `Arrive at ${endName}${sideText}`, detail: `in ${Math.max(1, Math.round(run))} m`, floor: leg.floor, at: pts[k], arrive: true });
        } else {
          steps.push({ icon: '🚶', text: `Continue to ${endName}`, detail: `${Math.max(1, Math.round(run))} m`, floor: leg.floor, at: pts[k] });
        }
      }
    }
    if (steps.length) steps[0].first = true;
    return steps;
  }

  const floorName = (f) => data.floors.find((x) => x.level === f)?.name ?? `Floor ${f}`;

  function finish(legs, seconds, origin, dest, core) {
    const steps = [{ icon: '🟦', text: `Start at ${origin.name}`, detail: floorName(origin.floor), floor: origin.floor, at: origin.cell, start: true }];
    if (!core) {
      steps.push(...legSteps(legs[0], origin.name, dest.name, dest.unit?.id, true, dest));
    } else {
      steps.push(...legSteps(legs[0], origin.name, core.name, dest.unit?.id, false, dest));
      const up = dest.floor > origin.floor;
      steps.push({
        icon: core.type === 'elevator' ? '🛗' : up ? '⬆' : '⬇',
        text: core.type === 'elevator'
          ? `Take the Elevator to ${floorName(dest.floor)}`
          : `Take the ${core.name} ${up ? 'up' : 'down'} to ${floorName(dest.floor)}`,
        detail: `${Math.abs(dest.floor - origin.floor)} floor${Math.abs(dest.floor - origin.floor) > 1 ? 's' : ''}`,
        floor: dest.floor, at: core.cell, vertical: true,
      });
      steps.push(...legSteps(legs[1], core.name, dest.name, dest.unit?.id, true, dest));
    }
    const distance = legs.reduce((s, l) => s + l.dist, 0);
    return { legs, steps, distance, seconds, core, origin, dest };
  }

  // ── Walking time from one place to every shop (for "nearest first") ──
  /** Dijkstra flood → metres to every cell of a floor */
  function flood(floor, [si, sj]) {
    const g = geo.grids[floor];
    const dist = new Float32Array(N).fill(Infinity);
    const open = new MinHeap();
    const start = sj * cols + si;
    dist[start] = 0;
    open.push(start, 0);
    while (open.size) {
      const k = open.pop();
      const i = k % cols, j = (k / cols) | 0, dk = dist[k];
      for (const [di, dj, w] of DIRS) {
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) continue;
        const nk = nj * cols + ni;
        if (!g[nk]) continue;
        if (di && dj && (!g[j * cols + ni] || !g[nj * cols + i])) continue;
        const d = dk + w * cell;
        if (d < dist[nk]) { dist[nk] = d; open.push(nk, d); }
      }
    }
    return dist;
  }

  const coreFloodCache = {};
  const coreFlood = (core, floor) =>
    (coreFloodCache[`${core.id}:${floor}`] ??= flood(String(floor), core.cell));

  /**
   * Returns (unit) => { seconds, metres } from the origin, through the
   * best vertical core when the unit is on another floor.
   */
  function travelTimes(origin, { stepFree = false } = {}) {
    const here = flood(String(origin.floor), origin.cell);
    const cores = data.connectors.filter((c) => !stepFree || c.type === 'elevator');
    return (unit) => {
      if (!unit.door) return null;
      const k = unit.door[1] * cols + unit.door[0];
      if (unit.floor === origin.floor) {
        const m = here[k];
        return Number.isFinite(m) ? { metres: m, seconds: m / WALK_SPEED } : null;
      }
      let best = null;
      for (const core of cores) {
        const toCore = here[core.cell[1] * cols + core.cell[0]];
        const fromCore = coreFlood(core, unit.floor)[k];
        if (!Number.isFinite(toCore) || !Number.isFinite(fromCore)) continue;
        const metres = toCore + fromCore;
        const seconds = metres / WALK_SPEED + CORE_COST[core.type] * Math.abs(unit.floor - origin.floor);
        if (!best || seconds < best.seconds) best = { metres, seconds };
      }
      return best;
    };
  }

  return { route, astar, smooth, travelTimes };
}
