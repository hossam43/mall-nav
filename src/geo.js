// MallNav — coordinate helpers (mirror tools/build_mall.py)
//   lng/lat ⇄ local metres (equirectangular) ⇄ rotated metres (building axes)

export function createGeo(data) {
  const { lon0, lat0, kx, ky, angle } = data.transform;
  const r = (angle * Math.PI) / 180;
  const cos = Math.cos(r), sin = Math.sin(r);

  /** rotated metres → [lng, lat] */
  const toLngLat = (x, y) => [lon0 + (x * cos - y * sin) / kx, lat0 + (x * sin + y * cos) / ky];

  /** [lng, lat] → rotated metres */
  function toXY([lng, lat]) {
    const lx = (lng - lon0) * kx, ly = (lat - lat0) * ky;
    return [lx * cos + ly * sin, -lx * sin + ly * cos];
  }

  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const distLL = (a, b) => dist(toXY(a), toXY(b));

  return { angle, toLngLat, toXY, dist, distLL };
}
