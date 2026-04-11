// js/services/geoLoader.js
// ─────────────────────────────────────────────────────────────────────────────
// Single source loader for mall_units.geojson.
// Fetches once, caches the result, and provides helpers for both:
//   • Leaflet  (raw GeoJSON features, ready for L.geoJSON())
//   • Three.js (polygon rings projected from WGS84 → scene metres)
//
// GEOREFERENCE ANCHOR (must match GEO_ANCHOR in shops.js):
//   Scene (0,0,0)  →  50.056375°N, 20.027750°E
//   Scene +X = East   (+lon)
//   Scene +Z = South  (+lat inverted)
//   1 unit = 1 metre
//
// Usage:
//   import { loadGeoJSON, getFeaturesByFloor, wgsToScene } from './geoLoader.js';
//   const geojson = await loadGeoJSON();
// ─────────────────────────────────────────────────────────────────────────────

// ── Georeference constants ────────────────────────────────────────────────────
const ANCHOR_LAT = 50.056375;
const ANCHOR_LON = 20.027750;
const M_PER_DEG_LAT = 111320;
const M_PER_DEG_LON = 71645;   // 111320 × cos(50°)

// ── Category → colour mapping ─────────────────────────────────────────────────
// Extend this table as you add new categories from QGIS.
export const CATEGORY_COLORS = {
  // Food & Drink
  restaurant:   '#f5c542',
  food:         '#f5c542',
  drinks:       '#f5a500',
  dessert:      '#ff8fab',
  cafe:         '#e8a87c',

  // Retail
  retail:       '#4f9eff',
  fashion:      '#4f9eff',
  electronics:  '#3a7bd5',
  books:        '#4f9eff',

  // Entertainment
  entertainment:'#7c5cfc',
  gaming:       '#9b72ff',
  cinema:       '#7c5cfc',

  // Services & Amenities
  service:      '#7c5cfc',
  wellness:     '#2dd4bf',
  amenity:      '#2dd4bf',

  // Circulation
  corridor:     '#2a2f42',
  circulation:  '#2a2f42',

  // Fallback
  default:      '#888780',
};

/**
 * Normalise a raw category string to a known key.
 * QGIS exports category values like "Resturant", "Restaurant", "RESTAURANT"
 * — this maps them all to the same canonical key.
 */
export function normaliseCategory(raw = '') {
  const s = raw.trim().toLowerCase();
  if (['restaurant','resturant','restuarant','dining'].includes(s)) return 'restaurant';
  if (['food','food court'].includes(s)) return 'food';
  if (['drinks','drink','juice','smoothie','bar'].includes(s)) return 'drinks';
  if (['dessert','ice cream','desserts'].includes(s)) return 'dessert';
  if (['cinema','imax','movie'].includes(s)) return 'cinema';
  if (['entertainment','bowling','escape room'].includes(s)) return 'entertainment';
  if (['gaming','vr','arcade','game'].includes(s)) return 'gaming';
  if (['wellness','spa','gym'].includes(s)) return 'wellness';
  if (['retail','shop','store','fashion'].includes(s)) return 'retail';
  if (['service','services','currency','atm','pharmacy'].includes(s)) return 'service';
  if (['corridor','walkway','circulation'].includes(s)) return 'corridor';
  if (['amenity','amenities','restroom','wc','toilet'].includes(s)) return 'amenity';
  return 'default';
}

export function categoryColor(raw) {
  return CATEGORY_COLORS[normaliseCategory(raw)] ?? CATEGORY_COLORS.default;
}

// ── Coordinate projection ─────────────────────────────────────────────────────

/**
 * Convert a single WGS84 [lon, lat] pair → Three.js scene [x, z].
 * (y / altitude is handled separately via floorToY)
 */
export function wgsToScene(lon, lat) {
  const x =  (lon - ANCHOR_LON) * M_PER_DEG_LON;  // East  → +X
  const z =  (lat - ANCHOR_LAT) * M_PER_DEG_LAT * -1; // North → -Z  (scene +Z = South)
  // Note: small negative z = north of anchor (Kraków mall is north of anchor)
  return { x, z };
}

/**
 * Map floor attribute (string "0","1","2" or number) to Three.js Y position.
 * Floor slab base:  floor 0 → y=0,  floor 1 → y=5,  floor 2 → y=10
 */
export function floorToY(floorAttr) {
  const f = parseInt(floorAttr, 10);
  return isNaN(f) ? 0 : f * 5;
}

/**
 * Compute the centroid [lon, lat] of a GeoJSON ring (for label placement).
 */
export function ringCentroid(ring) {
  let sumLon = 0, sumLat = 0;
  const n = ring.length;
  for (const [lon, lat] of ring) { sumLon += lon; sumLat += lat; }
  return [sumLon / n, sumLat / n];
}

/**
 * Compute the centroid of a MultiPolygon feature (average of all ring centroids).
 */
export function featureCentroid(feature) {
  const coords = feature.geometry.coordinates;
  let sumLon = 0, sumLat = 0, count = 0;
  for (const polygon of coords) {
    const [lon, lat] = ringCentroid(polygon[0]);
    sumLon += lon; sumLat += lat; count++;
  }
  return [sumLon / count, sumLat / count];
}

// ── Loader ────────────────────────────────────────────────────────────────────
let _cache = null;

/**
 * Fetch and cache mall_units.geojson.
 * Returns the raw GeoJSON FeatureCollection.
 * Throws on network or parse error so the caller can handle it.
 */
export async function loadGeoJSON(path = 'assets/geojson/mall_units.geojson') {
  if (_cache) return _cache;
  const res = await fetch(path);
  if (!res.ok) throw new Error(`GeoJSON fetch failed: ${res.status} ${res.statusText}`);
  _cache = await res.json();
  return _cache;
}

/**
 * Return features filtered to a specific floor.
 * @param {object} geojson  - FeatureCollection
 * @param {number|string} floor - 0, 1, 2  (matches "floor" property in GeoJSON)
 */
export function getFeaturesByFloor(geojson, floor) {
  return geojson.features.filter(
    f => String(f.properties.floor) === String(floor)
  );
}

/**
 * Return all unique floor values present in the GeoJSON, sorted ascending.
 */
export function getFloors(geojson) {
  const floors = new Set(geojson.features.map(f => String(f.properties.floor)));
  return [...floors].sort();
}

/**
 * Build a Leaflet-ready style function based on category colour.
 */
export function leafletStyle(feature) {
  const col = categoryColor(feature.properties.category);
  return {
    color:       col,
    weight:      1.5,
    opacity:     0.9,
    fillColor:   col,
    fillOpacity: 0.35,
  };
}

/**
 * Build a Leaflet-ready hover/highlight style.
 */
export function leafletHighlightStyle(feature) {
  const col = categoryColor(feature.properties.category);
  return {
    color:       col,
    weight:      3,
    opacity:     1,
    fillColor:   col,
    fillOpacity: 0.6,
  };
}

/**
 * Generate the HTML string for a Leaflet popup.
 * Includes all fields useful for Phase 3 (routing start/end markers).
 */
export function buildPopupHTML(props) {
  const cat   = normaliseCategory(props.category || '');
  const col   = categoryColor(props.category || '');
  const floor = props.floor ?? '—';
  const floorNames = { '0': 'Ground Floor', '1': 'Floor 1', '2': 'Floor 2' };

  return `
<div style="font-family:'Space Grotesk',sans-serif;min-width:220px">
  <div style="background:${col}22;border-bottom:1px solid ${col}44;padding:12px 16px 10px">
    <div style="font-size:9px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:${col};margin-bottom:5px">
      ${props.category || 'Unit'}
    </div>
    <div style="font-size:15px;font-weight:700;color:#f0f2f8;line-height:1.2">${props.name || 'Unnamed'}</div>
  </div>
  <div style="padding:10px 16px;display:grid;grid-template-columns:1fr 1fr;gap:6px">
    <div style="background:#10131c;border-radius:6px;padding:7px 9px">
      <div style="font-size:9px;color:#4a5068;letter-spacing:0.8px;text-transform:uppercase;margin-bottom:3px">Floor</div>
      <div style="font-size:12px;font-weight:600;font-family:'JetBrains Mono',monospace;color:#f0f2f8">${floorNames[String(floor)] || 'Floor ' + floor}</div>
    </div>
    <div style="background:#10131c;border-radius:6px;padding:7px 9px">
      <div style="font-size:9px;color:#4a5068;letter-spacing:0.8px;text-transform:uppercase;margin-bottom:3px">Unit ID</div>
      <div style="font-size:12px;font-weight:600;font-family:'JetBrains Mono',monospace;color:#f0f2f8">${props.id ?? '—'}</div>
    </div>
    <div style="background:#10131c;border-radius:6px;padding:7px 9px">
      <div style="font-size:9px;color:#4a5068;letter-spacing:0.8px;text-transform:uppercase;margin-bottom:3px">Category</div>
      <div style="font-size:12px;font-weight:600;color:${col}">${props.category || '—'}</div>
    </div>
    <div style="background:#10131c;border-radius:6px;padding:7px 9px">
      <div style="font-size:9px;color:#4a5068;letter-spacing:0.8px;text-transform:uppercase;margin-bottom:3px">GIS Type</div>
      <div style="font-size:12px;font-weight:600;font-family:'JetBrains Mono',monospace;color:#f0f2f8">MultiPolygon</div>
    </div>
  </div>
  <div style="padding:0 16px 12px;display:flex;gap:6px">
    <button onclick="window._setRouteStart && window._setRouteStart(${props.id})"
      style="flex:1;padding:7px 0;border-radius:6px;border:1px solid rgba(79,158,255,0.35);background:rgba(79,158,255,0.1);color:#4f9eff;font-size:11px;font-weight:600;cursor:pointer;font-family:'Space Grotesk',sans-serif">
      Set as Start
    </button>
    <button onclick="window._setRouteEnd && window._setRouteEnd(${props.id})"
      style="flex:1;padding:7px 0;border-radius:6px;border:1px solid rgba(45,212,191,0.35);background:rgba(45,212,191,0.1);color:#2dd4bf;font-size:11px;font-weight:600;cursor:pointer;font-family:'Space Grotesk',sans-serif">
      Set as End
    </button>
  </div>
</div>`;
}

/**
 * Project a GeoJSON MultiPolygon's outer rings into Three.js scene coordinates.
 * Returns an array of rings, each ring = array of {x, z} points.
 * Use with THREE.Shape to build extruded geometry.
 *
 * @param {object} feature - GeoJSON Feature with MultiPolygon geometry
 * @returns {Array<Array<{x:number, z:number}>>}
 */
export function projectMultiPolygon(feature) {
  return feature.geometry.coordinates.map(polygon => {
    const outerRing = polygon[0]; // ignore holes for now
    return outerRing.map(([lon, lat]) => wgsToScene(lon, lat));
  });
}