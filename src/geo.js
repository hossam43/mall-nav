// MallNav — geometry helpers shared by the router and the map.
// The transform mirrors tools/build_mall.py exactly:
//   lon/lat ⇄ local metres (equirectangular) ⇄ rotated metres ⇄ grid cells

export function createGeo(data) {
  const { lon0, lat0, kx, ky, angle, minx, miny, cell } = data.transform;
  const r = (angle * Math.PI) / 180;
  const cos = Math.cos(r), sin = Math.sin(r);
  const { cols, rows } = data.grid;

  const grids = {};
  for (const [floor, b64] of Object.entries(data.grid.floors)) {
    const bin = atob(b64);
    const g = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) g[k] = bin.charCodeAt(k);
    grids[floor] = g;
  }

  /** rotated metres → [lng, lat] */
  function toLngLat(x, y) {
    const lx = x * cos - y * sin;
    const ly = x * sin + y * cos;
    return [lon0 + lx / kx, lat0 + ly / ky];
  }

  /** [lng, lat] → rotated metres */
  function toXY([lng, lat]) {
    const lx = (lng - lon0) * kx;
    const ly = (lat - lat0) * ky;
    return [lx * cos + ly * sin, -lx * sin + ly * cos];
  }

  const cellToXY = (i, j) => [minx + (i + 0.5) * cell, miny + (j + 0.5) * cell];
  const cellToLngLat = (i, j) => toLngLat(...cellToXY(i, j));
  const xyToCell = (x, y) => [Math.floor((x - minx) / cell), Math.floor((y - miny) / cell)];

  const isWalkable = (floor, i, j) =>
    i >= 0 && j >= 0 && i < cols && j < rows && grids[floor][j * cols + i] === 1;

  /** nearest walkable cell to a lng/lat on a floor (spiral search) */
  function snap(floor, lngLat) {
    const [i0, j0] = xyToCell(...toXY(lngLat));
    for (let rad = 0; rad < 60; rad++) {
      let best = null;
      for (let dj = -rad; dj <= rad; dj++) {
        for (let di = -rad; di <= rad; di++) {
          if (Math.max(Math.abs(di), Math.abs(dj)) !== rad) continue;
          if (isWalkable(floor, i0 + di, j0 + dj)) {
            const d = di * di + dj * dj;
            if (!best || d < best[2]) best = [i0 + di, j0 + dj, d];
          }
        }
      }
      if (best) return [best[0], best[1]];
    }
    return null;
  }

  return { cols, rows, cell, grids, angle, toLngLat, toXY, cellToXY, cellToLngLat, xyToCell, isWalkable, snap };
}
