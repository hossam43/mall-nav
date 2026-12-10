// ═══════════════════════════════════════════════════════════════
//  MallNav Phase 2 — A* Path Finder
//  Consumes window.MallGraph.Nodes and window.MallGraph.Edges.
//  Returns an ordered array of node objects forming the route.
// ═══════════════════════════════════════════════════════════════

window.MallGraph = window.MallGraph || {};

window.MallGraph.PathFinder = (() => {

  // ── Build adjacency list ────────────────────────────────────
  // Called once on init and whenever the graph changes.
  function buildAdjacency() {
    const adj = {}; // { nodeId: [{ nodeId, cost, type }] }
    const { nodes, byId } = window.MallGraph.Nodes;
    const { edges, PENALTIES } = window.MallGraph.Edges;

    nodes.forEach(n => { adj[n.id] = []; });

    edges.forEach(({ from, to, type }) => {
      const a = byId[from], b = byId[to];
      if (!a || !b) { console.warn(`[PathFinder] Unknown node in edge: ${from} → ${to}`); return; }

      const dist = euclidean(a, b) + (PENALTIES[type] || 0);

      // Bidirectional
      adj[from].push({ id: to, cost: dist, type });
      adj[to].push({ id: from, cost: dist, type });
    });

    return adj;
  }

  // ── Euclidean distance in 3D ────────────────────────────────
  function euclidean(a, b) {
    return Math.sqrt(
      (a.x - b.x) ** 2 +
      (a.y - b.y) ** 2 +
      (a.z - b.z) ** 2
    );
  }

  // ── Heuristic: 3D straight-line distance ───────────────────
  function heuristic(a, b) {
    return euclidean(a, b);
  }

  // ── Min-heap (priority queue) ───────────────────────────────
  class MinHeap {
    constructor() { this.data = []; }
    push(item) {
      this.data.push(item);
      this._bubbleUp(this.data.length - 1);
    }
    pop() {
      const top = this.data[0];
      const last = this.data.pop();
      if (this.data.length > 0) { this.data[0] = last; this._sinkDown(0); }
      return top;
    }
    get size() { return this.data.length; }
    _bubbleUp(i) {
      while (i > 0) {
        const p = Math.floor((i - 1) / 2);
        if (this.data[p].f <= this.data[i].f) break;
        [this.data[p], this.data[i]] = [this.data[i], this.data[p]];
        i = p;
      }
    }
    _sinkDown(i) {
      const n = this.data.length;
      while (true) {
        let min = i, l = 2*i+1, r = 2*i+2;
        if (l < n && this.data[l].f < this.data[min].f) min = l;
        if (r < n && this.data[r].f < this.data[min].f) min = r;
        if (min === i) break;
        [this.data[min], this.data[i]] = [this.data[i], this.data[min]];
        i = min;
      }
    }
  }

  // ── A* ──────────────────────────────────────────────────────
  /**
   * findShortestPath(startId, endId)
   * Honours step-free mode (escalator edges are skipped).
   * Returns { path: [node, ...], totalCost, edgeTypes: [type, ...] }
   * or null if no path exists.
   */
  // Step-free mode: route only through lifts (no escalators) —
  // useful for wheelchairs, strollers and luggage trolleys.
  let stepFree = false;
  try { stepFree = localStorage.getItem('mallnav.stepFree') === '1'; } catch (_) {}

  function setStepFree(on) {
    stepFree = !!on;
    try { localStorage.setItem('mallnav.stepFree', stepFree ? '1' : '0'); } catch (_) {}
  }

  function findShortestPath(startId, endId) {
    const { byId } = window.MallGraph.Nodes;
    const adj = buildAdjacency();

    if (!byId[startId] || !byId[endId]) {
      console.error(`[PathFinder] Invalid node(s): ${startId}, ${endId}`);
      return null;
    }
    if (startId === endId) return { path: [byId[startId]], totalCost: 0, edgeTypes: [] };

    const goal = byId[endId];
    const open = new MinHeap();
    const gScore = {}; // cost from start
    const cameFrom = {}; // { nodeId: { from: nodeId, type } }

    gScore[startId] = 0;
    open.push({ id: startId, f: heuristic(byId[startId], goal) });

    while (open.size > 0) {
      const { id: current } = open.pop();

      if (current === endId) {
        return reconstructPath(cameFrom, startId, endId, byId, gScore[endId]);
      }

      for (const { id: neighbor, cost, type } of (adj[current] || [])) {
        if (stepFree && type === 'escalator') continue;
        const tentative = (gScore[current] || 0) + cost;
        if (tentative < (gScore[neighbor] ?? Infinity)) {
          gScore[neighbor] = tentative;
          cameFrom[neighbor] = { from: current, type };
          const f = tentative + heuristic(byId[neighbor], goal);
          open.push({ id: neighbor, f });
        }
      }
    }

    return null; // no path
  }

  function reconstructPath(cameFrom, startId, endId, byId, totalCost) {
    const path = [];
    const edgeTypes = [];
    let cur = endId;

    while (cur !== startId) {
      path.unshift(byId[cur]);
      const link = cameFrom[cur];
      edgeTypes.unshift(link.type);
      cur = link.from;
    }
    path.unshift(byId[startId]);

    return { path, totalCost, edgeTypes };
  }

  return { findShortestPath, euclidean, setStepFree, isStepFree: () => stepFree };
})();