// MallNav — network router
//
// The mall is three floor networks (corridor centre-lines, built in
// tools/build_mall.py) joined by vertical edges at the stairs, escalators
// and elevator. Routing is Dijkstra on that graph with time as cost, so
// the route always follows corridors and changes floor only at a core.

const WALK = 1.2;                         // m/s
export const MODES = {
  fastest:   { label: 'Fastest',   icon: '⚡', allow: ['stairs', 'escalator', 'elevator'] },
  escalator: { label: 'Escalator', icon: '⇅', allow: ['escalator'] },
  stairs:    { label: 'Stairs',    icon: '🪜', allow: ['stairs'] },
  elevator:  { label: 'Elevator',  icon: '🛗', allow: ['elevator'] },
};
// seconds for one vertical edge
const VERTICAL_TIME = {
  stairs: (floors, up) => floors * (up ? 18 : 13),
  escalator: (floors) => floors * 22,
  elevator: (floors) => 35 + floors * 6,   // waiting + travel
};

class Heap {
  constructor() { this.k = []; this.p = []; }
  get size() { return this.k.length; }
  push(key, pri) {
    const k = this.k, p = this.p; let i = k.length; k.push(key); p.push(pri);
    while (i > 0) { const q = (i - 1) >> 1; if (p[q] <= pri) break; k[i] = k[q]; p[i] = p[q]; i = q; }
    k[i] = key; p[i] = pri;
  }
  pop() {
    const k = this.k, p = this.p, top = k[0], lk = k.pop(), lp = p.pop();
    if (k.length) {
      let i = 0; const n = k.length;
      for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && p[c + 1] < p[c]) c++; if (p[c] >= lp) break; k[i] = k[c]; p[i] = p[c]; i = c; }
      k[i] = lk; p[i] = lp;
    }
    return top;
  }
}

export function createRouter(data, geo) {
  const nodes = data.network.nodes;
  const edges = data.network.edges;
  const cores = data.connectors;
  const floorOf = (n) => nodes[n].floor;
  const floorName = (f) => data.floors.find((x) => x.level === f)?.name ?? `Floor ${f}`;

  const adj = nodes.map(() => []);
  edges.forEach((e, idx) => {
    adj[e.a].push({ to: e.b, edge: idx });
    adj[e.b].push({ to: e.a, edge: idx });
  });

  // a "decision point" is where at least three corridors meet
  const corridorDeg = nodes.map(() => 0);
  edges.forEach((e) => { if (e.kind === 'corridor') { corridorDeg[e.a]++; corridorDeg[e.b]++; } });

  function edgeCost(e, from, to, allow) {
    if (e.kind === 'corridor' || e.kind === 'spur') return e.length / WALK;
    if (!allow.includes(e.kind)) return Infinity;
    const df = floorOf(to) - floorOf(from);
    return VERTICAL_TIME[e.kind](Math.abs(df), df > 0);
  }

  // shop doors and entrances are dead ends: never route *through* a shop
  const isLeaf = (n) => nodes[n].kind === 'door' || nodes[n].kind === 'entrance';

  function dijkstra(sources, mode, target = null) {
    const allow = MODES[mode].allow;
    const N = nodes.length;
    const time = new Float64Array(N).fill(Infinity);
    const via = new Int32Array(N).fill(-1);
    const heap = new Heap();
    const src = new Set();
    for (const { node, cost } of sources) { time[node] = cost; heap.push(node, cost); src.add(node); }
    const done = new Uint8Array(N);
    while (heap.size) {
      const n = heap.pop();
      if (done[n]) continue;
      done[n] = 1;
      if (n === target) break;
      if (isLeaf(n) && !src.has(n)) continue;
      for (const { to, edge } of adj[n]) {
        const c = time[n] + edgeCost(edges[edge], n, to, allow);
        if (c < time[to]) { time[to] = c; via[to] = edge; heap.push(to, c); }
      }
    }
    return { time, via };
  }

  // ── start anywhere: project a tapped point onto the nearest corridor ───
  function nearestOnFloor(floor, lngLat) {
    const p = geo.toXY(lngLat);
    let best = null;
    edges.forEach((e, idx) => {
      if (e.kind !== 'corridor' || floorOf(e.a) !== floor) return;
      const xy = e.coords.map((c) => geo.toXY(c));
      let along = 0;
      for (let k = 1; k < xy.length; k++) {
        const [ax, ay] = xy[k - 1], [bx, by] = xy[k];
        const L = Math.hypot(bx - ax, by - ay) || 1e-9;
        const t = Math.max(0, Math.min(1, ((p[0] - ax) * (bx - ax) + (p[1] - ay) * (by - ay)) / (L * L)));
        const q = [ax + (bx - ax) * t, ay + (by - ay) * t];
        const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
        if (!best || d < best.d) best = { d, edge: idx, along: along + L * t, point: q, seg: k };
        along += L;
      }
    });
    return best;
  }

  /** place → Dijkstra sources (its node, or both ends of the nearest corridor) */
  function sourcesFor(place) {
    if (place.node != null) return { sources: [{ node: place.node, cost: 0 }], head: null };
    const hit = nearestOnFloor(place.floor, place.lngLat);
    const e = edges[hit.edge];
    const pt = geo.toLngLat(...hit.point);
    return {
      sources: [{ node: e.a, cost: hit.along / WALK }, { node: e.b, cost: (e.length - hit.along) / WALK }],
      head: {                                   // geometry from the point to each end
        [e.a]: [pt, ...e.coords.slice(0, hit.seg).reverse()],
        [e.b]: [pt, ...e.coords.slice(hit.seg)],
      },
    };
  }

  // ── route ─────────────────────────────────────────────────────────────
  function route(origin, dest, mode = 'fastest') {
    const { sources, head } = sourcesFor(origin);
    const { time, via } = dijkstra(sources, mode, dest.node);
    if (!Number.isFinite(time[dest.node])) return null;

    const seq = [];
    let n = dest.node;
    while (via[n] !== -1) {
      const e = edges[via[n]];
      const from = e.a === n ? e.b : e.a;
      seq.push({ edge: e, from, to: n });
      n = from;
    }
    seq.reverse();
    const startNode = n;

    // stitch into floor legs + vertical transfers
    const legs = [], transfers = [];
    let cur = head
      ? { floor: origin.floor, coords: [...head[startNode]], dist: time[startNode] * WALK, decisions: [] }
      : { floor: origin.floor, coords: [nodes[startNode].lngLat], dist: 0, decisions: [] };
    for (const { edge, from, to } of seq) {
      if (edge.kind === 'corridor' || edge.kind === 'spur') {
        if (corridorDeg[from] >= 3) cur.decisions.push(nodes[from].lngLat);
        const c = edge.a === from ? edge.coords : [...edge.coords].reverse();
        cur.coords.push(...c.slice(1));
        cur.dist += edge.length;
        continue;
      }
      const core = cores[edge.core];
      const last = transfers[transfers.length - 1];
      if (last && last.core === core && last.toNode === from && cur.coords.length <= 1) {
        last.toFloor = floorOf(to); last.toNode = to;            // keep riding the same core
      } else {
        legs.push(cur);
        transfers.push({ core, type: edge.kind, fromFloor: floorOf(from), toFloor: floorOf(to), fromNode: from, toNode: to });
      }
      cur = { floor: floorOf(to), coords: [nodes[to].lngLat], dist: 0, decisions: [] };
    }
    legs.push(cur);

    const seconds = time[dest.node];
    const distance = legs.reduce((s, l) => s + l.dist, 0);
    const steps = buildSteps(legs, transfers, origin, dest);
    return { legs, transfers, seconds, distance, steps, origin, dest, mode };
  }

  /** walking time from the origin to every shop door → (unit) => { seconds } */
  function travelTimes(origin, mode = 'fastest') {
    const { sources } = sourcesFor(origin);
    const { time } = dijkstra(sources, mode);
    return (u) => (Number.isFinite(time[u.node]) ? { seconds: time[u.node] } : null);
  }

  // ── turn-by-turn instructions ─────────────────────────────────────────
  const named = data.units.filter((u) => u.group !== 'available');

  function landmark(floor, ll, excludeId) {
    let best = null;
    for (const u of named) {
      if (u.floor !== floor || u.id === excludeId) continue;
      const d = geo.distLL(nodes[u.node].lngLat, ll);
      if (d < 9 && (!best || d < best.d)) best = { name: u.name, d };
    }
    for (const c of cores) {
      const d = geo.distLL(c.center, ll);
      if (d < 9 && (!best || d < best.d - 2)) best = { name: `the ${c.name}`, d };
    }
    return best?.name;
  }

  // Instructions are only given where a walker has to decide: at junctions
  // where corridors meet (≥ 30° change), or at a sharp corner (≥ 70°).
  function turnsOf(xy, decisionsXY) {
    const cum = [0];
    for (let k = 1; k < xy.length; k++) cum.push(cum[k - 1] + geo.dist(xy[k - 1], xy[k]));
    const total = cum[cum.length - 1];
    const at = (s) => {
      s = Math.max(0, Math.min(total, s));
      let k = 1; while (k < cum.length - 1 && cum[k] < s) k++;
      const t = (s - cum[k - 1]) / ((cum[k] - cum[k - 1]) || 1);
      return [xy[k - 1][0] + (xy[k][0] - xy[k - 1][0]) * t, xy[k - 1][1] + (xy[k][1] - xy[k - 1][1]) * t];
    };
    const angleAt = (s, span) => {
      const a = at(s - span), b = at(s), c = at(s + span);
      const v1 = [b[0] - a[0], b[1] - a[1]], v2 = [c[0] - b[0], c[1] - b[1]];
      return (Math.atan2(v1[0] * v2[1] - v1[1] * v2[0], v1[0] * v2[0] + v1[1] * v2[1]) * 180) / Math.PI;
    };
    const cand = [];
    for (let k = 1; k < xy.length - 1; k++) {
      const s = cum[k];
      if (s < 3 || total - s < 3) continue;
      const nearDecision = decisionsXY.some((d) => geo.dist(d, xy[k]) < 3.5);
      const ang = angleAt(s, 6);                 // measured over ±6 m: ignores small wiggles
      if (Math.abs(ang) >= 70 || (nearDecision && Math.abs(ang) >= 30)) cand.push({ s, ang, xy: xy[k] });
    }
    const keep = [];
    for (const t of cand) {
      const prev = keep[keep.length - 1];
      if (prev && t.s - prev.s < 8) {
        if (Math.sign(t.ang) === Math.sign(prev.ang)) { prev.ang = Math.max(-180, Math.min(180, prev.ang + t.ang * 0.0)); if (Math.abs(t.ang) > Math.abs(prev.ang)) Object.assign(prev, t); }
        else keep.push(t);
      } else keep.push(t);
    }
    return { turns: keep, length: total };
  }

  function turnText(ang) {
    const side = ang > 0 ? 'left' : 'right';
    if (Math.abs(ang) > 150) return { icon: '↩', text: 'Turn around' };
    if (Math.abs(ang) < 55) return { icon: ang > 0 ? '↖' : '↗', text: `Keep ${side}` };
    return { icon: ang > 0 ? '⬅' : '➡', text: `Turn ${side}` };
  }

  function legSteps(leg, isLast, dest) {
    const xy = leg.coords.map((c) => geo.toXY(c));
    const { turns, length } = turnsOf(xy, (leg.decisions || []).map((d) => geo.toXY(d)));
    const steps = [];
    let last = 0;
    for (const t of turns) {
      const ll = geo.toLngLat(...t.xy);
      const lm = landmark(leg.floor, ll, dest.unit?.id);
      const tt = turnText(t.ang);
      steps.push({ icon: tt.icon, text: `${tt.text}${lm ? ` at ${lm}` : ''}`, detail: `in ${Math.max(1, Math.round(t.s - last))} m`, floor: leg.floor, at: ll });
      last = t.s;
    }
    if (isLast) {
      let side = '';
      if (dest.unit && xy.length >= 2) {
        const a = xy[xy.length - 2], b = xy[xy.length - 1];
        const u = geo.toXY(dest.unit.center);
        const cross = (b[0] - a[0]) * (u[1] - b[1]) - (b[1] - a[1]) * (u[0] - b[0]);
        side = cross > 0 ? ' — on your left' : ' — on your right';
      }
      steps.push({ icon: '📍', text: `Arrive at ${dest.name}${side}`, detail: `in ${Math.max(1, Math.round(length - last))} m`, floor: leg.floor, at: leg.coords[leg.coords.length - 1], arrive: true });
    }
    return { steps, remaining: Math.max(1, Math.round(length - last)) };
  }

  function buildSteps(legs, transfers, origin, dest) {
    const steps = [{ icon: '●', text: `Start at ${origin.name}`, detail: floorName(origin.floor), floor: origin.floor, at: legs[0].coords[0], start: true, leg: 0 }];
    legs.forEach((leg, i) => {
      const isLast = i === legs.length - 1;
      const { steps: ls, remaining } = legSteps(leg, isLast, dest);
      ls.forEach((s) => { s.leg = i; });
      if (!isLast) {
        const tr = transfers[i];
        ls.push({ icon: '🚶', text: `Walk to the ${tr.core.name}`, detail: `${remaining} m`, floor: leg.floor, at: leg.coords[leg.coords.length - 1], leg: i });
      }
      steps.push(...ls);
      if (!isLast) {
        const tr = transfers[i];
        const up = tr.toFloor > tr.fromFloor;
        const floors = Math.abs(tr.toFloor - tr.fromFloor);
        const text = tr.type === 'elevator' ? `Take the ${tr.core.name} to ${floorName(tr.toFloor)}`
          : tr.type === 'stairs' ? `Take the ${tr.core.name} ${up ? 'up' : 'down'} to ${floorName(tr.toFloor)}`
            : `Ride the ${tr.core.name} ${up ? 'up' : 'down'} to ${floorName(tr.toFloor)}`;
        steps.push({
          icon: tr.type === 'elevator' ? '🛗' : tr.type === 'stairs' ? '🪜' : up ? '⬆' : '⬇',
          text, detail: `${floors} floor${floors > 1 ? 's' : ''} ${up ? 'up' : 'down'} · arrive on ${floorName(tr.toFloor)}`,
          floor: tr.toFloor, at: legs[i + 1].coords[0], vertical: true, leg: i + 1, transfer: tr,
        });
      }
    });
    return steps;
  }

  return { route, travelTimes, nearestOnFloor };
}
