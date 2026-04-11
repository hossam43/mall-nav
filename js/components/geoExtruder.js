// js/components/geoExtruder.js
// ─────────────────────────────────────────────────────────────────────────────
// Converts GeoJSON MultiPolygon features from mall_units.geojson
// into Three.js extruded meshes, placed at their real georeferenced positions.
//
// Replaces the old procedural ShopUnit box builder.
// Routing graph (nodes/edges) is NOT changed — graphUtils.js still works.
//
// Public API:
//   buildExtrudedScene(scene, geojsonData)
//     → builds all meshes, adds to scene, returns meshArray
//
//   getShopMeshes()
//     → returns the array for raycasting / click detection
// ─────────────────────────────────────────────────────────────────────────────

import * as THREE from 'three'; // adjust path to match your project setup

// ── Georeference constants (match geoLoader.js and shops.js) ─────────────────
const ANCHOR_LAT    = 50.056375;
const ANCHOR_LON    = 20.027750;
const M_PER_DEG_LAT = 111320;
const M_PER_DEG_LON = 71645;   // 111320 × cos(50°)
const FLOOR_HEIGHT  = 5;        // metres between floor slabs
const UNIT_HEIGHT   = 3.5;      // extrusion height per unit

// ── Category → material colour ────────────────────────────────────────────────
const CAT_HEX = {
  restaurant: 0xf5c542, food:         0xf5c542, drinks:  0xf5a500,
  dessert:    0xff8fab, cafe:         0xe8a87c,
  retail:     0x4f9eff, fashion:      0x4f9eff, electronics: 0x3a7bd5,
  books:      0x4f9eff,
  entertainment: 0x7c5cfc, gaming:   0x9b72ff, cinema:   0x7c5cfc,
  service:    0x7c5cfc, wellness:    0x2dd4bf, amenity:  0x2dd4bf,
  corridor:   0x2a2f42, circulation: 0x2a2f42,
  default:    0x888780,
};

function normCat(raw = '') {
  const s = raw.trim().toLowerCase();
  if (['restaurant','resturant','restuarant','dining','luxury dining'].includes(s)) return 'restaurant';
  if (['food','food court'].includes(s)) return 'food';
  if (['drinks','drink','juice','smoothie'].includes(s)) return 'drinks';
  if (['dessert','ice cream'].includes(s)) return 'dessert';
  if (['cinema','imax'].includes(s)) return 'cinema';
  if (['entertainment','bowling','escape room'].includes(s)) return 'entertainment';
  if (['gaming','vr','arcade'].includes(s)) return 'gaming';
  if (['wellness','spa'].includes(s)) return 'wellness';
  if (['retail','shop','store'].includes(s)) return 'retail';
  if (['service','services'].includes(s)) return 'service';
  if (['amenity','restroom','wc'].includes(s)) return 'amenity';
  return 'default';
}

function catHex(raw) { return CAT_HEX[normCat(raw)] ?? CAT_HEX.default; }

// ── Coordinate projection ─────────────────────────────────────────────────────

/**
 * WGS84 [lon, lat] → Three.js {x, z} in metres relative to anchor.
 * Scene +X = East, Scene +Z = South (inverted lat).
 */
function wgsToScene(lon, lat) {
  return {
    x:  (lon - ANCHOR_LON) * M_PER_DEG_LON,
    z: -(lat - ANCHOR_LAT) * M_PER_DEG_LAT,  // north of anchor → negative z
  };
}

/**
 * Floor attribute (string "0","1","2") → Three.js Y base position.
 */
function floorToY(floorAttr) {
  const f = parseInt(floorAttr, 10);
  return isNaN(f) ? 0 : f * FLOOR_HEIGHT;
}

// ── THREE.Shape builder from a projected ring ─────────────────────────────────

/**
 * Build a THREE.Shape from a ring of {x, z} scene coords.
 * Three.js Shape uses x,y — we map scene x→shape.x, scene z→shape.y.
 */
function ringToShape(ring) {
  if (ring.length < 3) return null;
  const shape = new THREE.Shape();
  shape.moveTo(ring[0].x, ring[0].z);
  for (let i = 1; i < ring.length; i++) {
    shape.lineTo(ring[i].x, ring[i].z);
  }
  shape.closePath();
  return shape;
}

// ── Centroid helper ───────────────────────────────────────────────────────────

function ringCentroid(ring) {
  let sx = 0, sz = 0;
  for (const p of ring) { sx += p.x; sz += p.z; }
  return { x: sx / ring.length, z: sz / ring.length };
}

// ── Text sprite (matches mallScene.js style) ──────────────────────────────────

function makeTextSprite(text, color = '#ffffff') {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 56;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 56);
  ctx.font = '500 20px Space Grotesk, sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.length > 18 ? text.slice(0, 17) + '…' : text, 128, 28);
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(10, 2.2, 1);
  sprite.userData.isLabel = true;
  return sprite;
}

// ── Material cache (one material per category × opacity state) ────────────────
const _matCache = {};
function getMaterial(hex, opacity = 0.82) {
  const key = `${hex}_${opacity}`;
  if (!_matCache[key]) {
    _matCache[key] = new THREE.MeshStandardMaterial({
      color: hex,
      roughness: 0.6,
      metalness: 0.1,
      transparent: true,
      opacity,
      emissive: hex,
      emissiveIntensity: 0.04,
    });
  }
  return _matCache[key];
}

// ── Main builder ──────────────────────────────────────────────────────────────
let _shopMeshes = [];

/**
 * Build all extruded unit meshes from a GeoJSON FeatureCollection.
 * Adds every group to `scene` and returns the array for raycasting.
 *
 * @param {THREE.Scene} scene
 * @param {object}      geojsonData  - parsed FeatureCollection
 * @returns {THREE.Group[]}
 */
export function buildExtrudedScene(scene, geojsonData) {
  _shopMeshes = [];

  for (const feature of geojsonData.features) {
    const props   = feature.properties;
    const hex     = catHex(props.category || '');
    const yBase   = floorToY(props.floor);
    const floor   = parseInt(props.floor, 10) || 0;

    // A MultiPolygon can have multiple polygons (e.g. Cinema Complex = 2 parts)
    for (const polygon of feature.geometry.coordinates) {
      const outerRing = polygon[0]; // ignore holes

      // Project ring to scene coords
      const projRing = outerRing.map(([lon, lat]) => wgsToScene(lon, lat));
      const shape    = ringToShape(projRing);
      if (!shape) continue;

      // Extrude settings
      const extrudeSettings = {
        depth:         UNIT_HEIGHT,
        bevelEnabled:  false,
      };

      // Build geometry — extruded along Y axis
      // THREE.ExtrudeGeometry extrudes along Z in shape space,
      // but we need it along world Y. We rotate the group 90° on X.
      const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
      const mat = getMaterial(hex);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow    = true;
      mesh.receiveShadow = true;

      // Wrap in group so we can rotate around group's own origin
      const grp = new THREE.Group();
      grp.add(mesh);

      // ExtrudeGeometry extrudes along local +Z.
      // We want extrusion along world +Y.
      // Shape was built in XY plane → extrude goes +Z.
      // Rotate group: -90° around X so +Z becomes +Y.
      grp.rotation.x = -Math.PI / 2;

      // Position: scene X and Z come from projection, Y = floor base
      grp.position.set(0, yBase, 0);

      // Edge outline
      const edgesGeo = new THREE.EdgesGeometry(geo);
      const edgeMat  = new THREE.LineBasicMaterial({
        color:       hex,
        transparent: true,
        opacity:     0.45,
      });
      grp.add(new THREE.LineSegments(edgesGeo, edgeMat));

      // Rooftop accent plane
      const centroid = ringCentroid(projRing);
      const roofGeo  = new THREE.PlaneGeometry(0.2, 0.2); // placeholder — real roof is the top face of extrusion
      // (The top face already exists in the ExtrudeGeometry. No separate mesh needed.)

      // Store all metadata in userData (compatible with routing graph lookups)
      grp.userData = {
        type:        'shop',
        id:          props.id,
        name:        props.name || 'Unnamed',
        category:    props.category || '',
        floor,
        color:       '#' + hex.toString(16).padStart(6, '0'),
        // Scene-space centroid (for A* graph snapping)
        centroid: {
          x: centroid.x,
          y: yBase + UNIT_HEIGHT / 2,
          z: centroid.z,
        },
        mainMesh: mesh,
      };

      // Label sprite — positioned at centroid, above the unit
      const labelColor = '#' + hex.toString(16).padStart(6, '0');
      const sprite = makeTextSprite(props.name || '', labelColor);
      // Label is in world space (not rotated with group), so we add it separately
      const labelY = yBase + UNIT_HEIGHT + 1.5;
      sprite.position.set(centroid.x, labelY, centroid.z);
      sprite.userData = { isLabel: true, floor };
      scene.add(sprite);

      scene.add(grp);
      _shopMeshes.push(grp);
    }
  }

  return _shopMeshes;
}

/**
 * Return the current mesh array (for raycasting in mallScene.js).
 */
export function getShopMeshes() { return _shopMeshes; }

/**
 * Show/hide meshes and labels by floor.
 * @param {number|'all'} floor
 */
export function filterByFloor(scene, floor) {
  _shopMeshes.forEach(grp => {
    grp.visible = floor === 'all' || grp.userData.floor === parseInt(floor, 10);
  });
  scene.children.forEach(obj => {
    if (obj.userData?.isLabel) {
      obj.visible = floor === 'all' || obj.userData.floor === parseInt(floor, 10);
    }
  });
}

/**
 * Highlight a mesh on hover.
 */
export function highlightMesh(grp, mode = 'hover') {
  const mesh = grp?.userData?.mainMesh;
  if (!mesh) return;
  mesh.material.emissiveIntensity = mode === 'selected' ? 0.35 : 0.18;
  mesh.material.opacity           = mode === 'selected' ? 1.0  : 0.92;
  if (mode === 'selected') grp.scale.y = 1.06;
}

/**
 * Reset a mesh to its default appearance.
 */
export function unhighlightMesh(grp) {
  const mesh = grp?.userData?.mainMesh;
  if (!mesh) return;
  mesh.material.emissiveIntensity = 0.04;
  mesh.material.opacity           = 0.82;
  grp.scale.y = 1;
}

// ─────────────────────────────────────────────────────────────────────────────
//  HOW TO WIRE THIS INTO mallScene.js
//  ───────────────────────────────────
//  1. Import at the top of mallScene.js:
//       import { buildExtrudedScene, getShopMeshes, filterByFloor,
//                highlightMesh, unhighlightMesh } from './geoExtruder.js';
//
//  2. In your MallScene.init(), after scene is created, after loadGeoJSON:
//       const geojson = await loadGeoJSON();
//       buildExtrudedScene(scene, geojson);
//
//  3. Replace your old raycasting array with:
//       const shopMeshes = getShopMeshes();
//
//  4. Floor selector calls:
//       filterByFloor(scene, floorNumber);
//
//  5. On hover/click:
//       highlightMesh(grp);
//       unhighlightMesh(grp);
//
//  6. userData.centroid gives you the scene-space position for graph node snapping.
//     In graphUtils.js, when building nav nodes from GeoJSON, use:
//       const { x, y, z } = grp.userData.centroid;
// ─────────────────────────────────────────────────────────────────────────────