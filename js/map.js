// MallNav — landing page maps (Leaflet 2D + CesiumJS 3D globe)
// ═══════════════════════════════════════════════════════════════
//  SHOPS DATA — matches js/data/shops.js exactly
// ═══════════════════════════════════════════════════════════════
const FH = 5; // FLOOR_HEIGHT

const SHOPS = [
  // Ground Floor (y=0)
  {id:'GF-001',name:'FashionZone',      category:'retail',  x:-16,y:0,   z:-16,floor:0,color:'#4f9eff',w:9, h:3.5,d:9 },
  {id:'GF-002',name:"Barista's",        category:'food',    x:-16,y:0,   z:-24,floor:0,color:'#f5c542',w:9, h:3.5,d:5 },
  {id:'GF-003',name:'TechWorld',        category:'retail',  x: 16,y:0,   z:-16,floor:0,color:'#4f9eff',w:9, h:3.5,d:9 },
  {id:'GF-004',name:'Quick Bites',      category:'food',    x: 16,y:0,   z:-24,floor:0,color:'#f5c542',w:9, h:3.5,d:5 },
  {id:'GF-005',name:'CosmeticHouse',    category:'retail',  x:-16,y:0,   z: 16,floor:0,color:'#4f9eff',w:9, h:3.5,d:9 },
  {id:'GF-006',name:'ATM Zone',         category:'service', x:-22,y:0,   z: 22,floor:0,color:'#7c5cfc',w:5, h:3.5,d:5 },
  {id:'GF-007',name:'JewelryBox',       category:'retail',  x: 16,y:0,   z: 16,floor:0,color:'#4f9eff',w:9, h:3.5,d:9 },
  {id:'GF-008',name:'Restroom GF',      category:'amenity', x: 22,y:0,   z: 22,floor:0,color:'#2dd4bf',w:5, h:3.5,d:5 },
  {id:'GF-009',name:'Info Desk',        category:'service', x:  0,y:0,   z: -8,floor:0,color:'#7c5cfc',w:5, h:3.5,d:3 },
  {id:'GF-ESC',name:'Escalator Up',     category:'amenity', x:-22,y:0,   z:  0,floor:0,color:'#ff6b6b',w:4, h:3.5,d:5 },
  {id:'GF-ELV',name:'Elevator',         category:'amenity', x: 22,y:0,   z:  0,floor:0,color:'#2dd4bf',w:3, h:3.5,d:3 },
  // Floor 1 (y=FH)
  {id:'F1-001',name:'HomeDecor+',       category:'retail',  x:-16,y:FH,  z:-16,floor:1,color:'#4f9eff',w:9, h:3.5,d:9 },
  {id:'F1-002',name:'KidZone',          category:'retail',  x: 16,y:FH,  z:-16,floor:1,color:'#4f9eff',w:9, h:3.5,d:9 },
  {id:'F1-003',name:'SneakerVault',     category:'retail',  x:-16,y:FH,  z: 16,floor:1,color:'#4f9eff',w:9, h:3.5,d:9 },
  {id:'F1-004',name:'GourmetCorner',    category:'food',    x: 16,y:FH,  z: 16,floor:1,color:'#f5c542',w:9, h:3.5,d:9 },
  {id:'F1-005',name:'GameStop',         category:'retail',  x:-16,y:FH,  z:-24,floor:1,color:'#4f9eff',w:9, h:3.5,d:5 },
  {id:'F1-006',name:'PhoneHub',         category:'retail',  x: 16,y:FH,  z:-24,floor:1,color:'#4f9eff',w:9, h:3.5,d:5 },
  {id:'F1-007',name:'Pizza Palace',     category:'food',    x:-16,y:FH,  z: 24,floor:1,color:'#f5c542',w:9, h:3.5,d:5 },
  {id:'F1-008',name:'Sushi Express',    category:'food',    x: 16,y:FH,  z: 24,floor:1,color:'#f5c542',w:9, h:3.5,d:5 },
  {id:'F1-009',name:'Pharmacy',         category:'service', x:  0,y:FH,  z: -8,floor:1,color:'#7c5cfc',w:5, h:3.5,d:3 },
  {id:'F1-010',name:'Currency Exch.',   category:'service', x:-22,y:FH,  z: 22,floor:1,color:'#7c5cfc',w:5, h:3.5,d:5 },
  {id:'F1-011',name:'Restroom F1',      category:'amenity', x: 22,y:FH,  z: 22,floor:1,color:'#2dd4bf',w:5, h:3.5,d:5 },
  {id:'F1-ESC-D',name:'Escalator Down', category:'amenity', x:-22,y:FH,  z:  0,floor:1,color:'#ff6b6b',w:4, h:3.5,d:5 },
  {id:'F1-ELV',name:'Elevator F1',      category:'amenity', x: 22,y:FH,  z:  0,floor:1,color:'#2dd4bf',w:3, h:3.5,d:3 },
  // Floor 2 (y=FH*2)
  {id:'F2-001',name:'Food Court',       category:'food',    x:  0,y:FH*2,z:  0,floor:2,color:'#f5c542',w:12,h:3.5,d:12},
  {id:'F2-002',name:'Burger Junction',  category:'food',    x:-16,y:FH*2,z:-16,floor:2,color:'#f5c542',w:9, h:3.5,d:9 },
  {id:'F2-003',name:'Noodle House',     category:'food',    x: 16,y:FH*2,z:-16,floor:2,color:'#f5c542',w:9, h:3.5,d:9 },
  {id:'F2-004',name:'Dessert World',    category:'food',    x:-16,y:FH*2,z: 16,floor:2,color:'#f5c542',w:9, h:3.5,d:9 },
  {id:'F2-005',name:'Juice Bar',        category:'food',    x: 16,y:FH*2,z: 16,floor:2,color:'#f5c542',w:9, h:3.5,d:9 },
  {id:'F2-006',name:'CineMax 7',        category:'amenity', x:-16,y:FH*2,z:-24,floor:2,color:'#2dd4bf',w:9, h:3.5,d:5 },
  {id:'F2-007',name:'Arcade Zone',      category:'amenity', x: 16,y:FH*2,z:-24,floor:2,color:'#2dd4bf',w:9, h:3.5,d:5 },
  {id:'F2-008',name:'Prayer Room',      category:'amenity', x:-22,y:FH*2,z: 22,floor:2,color:'#2dd4bf',w:5, h:3.5,d:5 },
  {id:'F2-009',name:'Kids Play Area',   category:'amenity', x: 22,y:FH*2,z: 22,floor:2,color:'#2dd4bf',w:5, h:3.5,d:5 },
  {id:'F2-010',name:'Customer Service', category:'service', x:  0,y:FH*2,z: -8,floor:2,color:'#7c5cfc',w:5, h:3.5,d:3 },
  {id:'F2-011',name:'Restroom F2',      category:'amenity', x: 22,y:FH*2,z:  0,floor:2,color:'#2dd4bf',w:3, h:3.5,d:5 },
  {id:'F2-ESC',name:'Escalator Down',   category:'amenity', x:-22,y:FH*2,z:  0,floor:2,color:'#ff6b6b',w:4, h:3.5,d:5 },
  {id:'F2-ELV',name:'Elevator F2',      category:'amenity', x: 22,y:FH*2,z:  0,floor:2,color:'#2dd4bf',w:3, h:3.5,d:3 },
];

document.getElementById('stat-pois').textContent = SHOPS.length;

// ═══════════════════════════════════════════════════════════════
//  GEOREFERENCE MATHS
//  Scene origin (0,0,0) → 50.056375°N, 20.027750°E, 210m ASL
//  Scene +X = East, Scene +Z = South, 1 unit = 1 metre
// ═══════════════════════════════════════════════════════════════


function toWGS84(sx, sz) {
  // +x → east → lon+,  +z → south → lat-
  return [ GEO.lat - sz/GEO.mPDLat,  GEO.lon + sx/GEO.mPDLon ];
}
function toAlt(sy) { return GEO.alt + sy; }

// ═══════════════════════════════════════════════════════════════
//  VIEW STATE
// ═══════════════════════════════════════════════════════════════
let activeView = '2d', cesiumViewer = null, cesiumReady = false;

function switchView(mode) {
  if (activeView === mode) return;
  activeView = mode;
  const show3d = mode === '3d';
  document.getElementById('leaflet-map').style.display      = show3d ? 'none' : 'block';
  document.getElementById('cesium-container').style.display = show3d ? 'block' : 'none';
  document.getElementById('cesium-overlay').style.display   = show3d ? 'flex' : 'none';
  document.getElementById('cesium-legend').style.display    = show3d ? 'flex' : 'none';
  document.getElementById('tab-2d').classList.toggle('active', !show3d);
  document.getElementById('tab-3d').classList.toggle('active',  show3d);
  if (show3d && !cesiumReady) initCesium();
}

function resetCurrentView() {
  if (activeView === '2d') resetMapView();
  else if (cesiumViewer)   flyToCesiumSite();
}


// ═══════════════════════════════════════════════════════════════
//  CATEGORY COLOURS  (inline — no import needed in plain HTML)
// ═══════════════════════════════════════════════════════════════
const CAT_COLORS = {
  restaurant:'#f5c542', food:'#f5c542', drinks:'#f5a500', dessert:'#ff8fab',
  cafe:'#e8a87c', retail:'#4f9eff', fashion:'#4f9eff', electronics:'#3a7bd5',
  books:'#4f9eff', entertainment:'#7c5cfc', gaming:'#9b72ff', cinema:'#7c5cfc',
  service:'#7c5cfc', wellness:'#2dd4bf', amenity:'#2dd4bf',
  corridor:'#2a2f42', circulation:'#2a2f42', default:'#888780',
};

function normCat(raw='') {
  const s = raw.trim().toLowerCase();
  if (['restaurant','resturant','restuarant','dining','luxury dining'].includes(s)) return 'restaurant';
  if (['food','food court'].includes(s)) return 'food';
  if (['drinks','drink','juice','smoothie','bar'].includes(s)) return 'drinks';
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

function catColor(raw) { return CAT_COLORS[normCat(raw)] ?? CAT_COLORS.default; }

// ═══════════════════════════════════════════════════════════════
//  LEAFLET MAP INIT
// ═══════════════════════════════════════════════════════════════
const GEO = { lat:50.056375, lon:20.027750, alt:210, mPDLat:111320, mPDLon:71645 };

const FOOTPRINT_WGS84 = [
  [50.056800,20.027200],[50.056800,20.028300],
  [50.055950,20.028300],[50.055950,20.027200],
];

const map = L.map('leaflet-map', { center:[GEO.lat,GEO.lon], zoom:18, minZoom:2, maxZoom:22 });

L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
  maxZoom:19, crossOrigin:true,
}).addTo(map);


// Main centroid pin
const pinIcon = L.divIcon({
  className:'',
  html:`<svg width="26" height="34" viewBox="0 0 26 34" fill="none">
    <path d="M13 0C5.82 0 0 5.82 0 13c0 9.1 13 21 13 21S26 22.1 26 13C26 5.82 20.18 0 13 0z" fill="#4f9eff" fill-opacity="0.92"/>
    <circle cx="13" cy="13" r="5" fill="white" fill-opacity="0.95"/>
    <circle cx="13" cy="13" r="2.5" fill="#4f9eff"/>
  </svg>`,
  iconSize:[26,34], iconAnchor:[13,34], popupAnchor:[0,-36],
});
L.marker([GEO.lat,GEO.lon],{icon:pinIcon}).addTo(map)
 .bindTooltip('Georeferenced Centre · WGS 84',{direction:'top',className:'mall-tip',offset:[0,-36]});

// Coordinate display
const coordEl = document.getElementById('cursor-coords');
map.on('mousemove', e => { coordEl.textContent = `${e.latlng.lat.toFixed(6)}°N   ${e.latlng.lng.toFixed(6)}°E`; });
map.on('mouseout',  () => { coordEl.textContent = 'Hover map for coordinates'; });

function resetMapView() {
  const target = (geojsonLayer && geojsonLayer.getLayers().length)
    ? geojsonLayer.getBounds()
    : L.latLngBounds(FOOTPRINT_WGS84);
  map.flyToBounds(target.pad(0.25), { duration: 1.3 });
}


// ═══════════════════════════════════════════════════════════════
//  FLOOR FILTER UI  (injected above the map)
// ═══════════════════════════════════════════════════════════════
(function buildFloorBar() {
  const bar = document.createElement('div');
  bar.id = 'floor-filter-bar';
  bar.style.cssText = `
    position:absolute; top:12px; left:50%; transform:translateX(-50%);
    z-index:600; display:flex; gap:6px; background:rgba(10,12,18,0.88);
    border:1px solid rgba(255,255,255,0.07); border-radius:10px; padding:5px 6px;
    backdrop-filter:blur(12px); pointer-events:auto;
  `;
  bar.innerHTML = `
  <button data-floor="0" class="ff-btn">Ground Floor</button>
<button data-floor="1" class="ff-btn">Floor 1</button>
<button data-floor="2" class="ff-btn ff-active">Floor 2</button>

  `;

  // Inject button styles
  const style = document.createElement('style');
  style.textContent = `
    .ff-btn {
      padding:5px 13px; border-radius:7px; border:1px solid rgba(255,255,255,0.07);
      background:transparent; color:#8b92a8; font-size:11px; font-weight:600;
      font-family:'Space Grotesk',sans-serif; cursor:pointer; transition:all 0.13s;
      letter-spacing:0.3px;
    }
    .ff-btn:hover { color:#f0f2f8; background:rgba(255,255,255,0.05); }
    .ff-btn.ff-active { background:rgba(79,158,255,0.15); color:#4f9eff; border-color:rgba(79,158,255,0.3); }
  `;
  document.head.appendChild(style);

  // Place bar inside map viewport div (which is position:relative)
  const viewport = document.querySelector('.map-viewport');
  if (viewport) viewport.appendChild(bar);

  // Wire up clicks — delegates to setFloor() defined below
  bar.addEventListener('click', e => {
    const btn = e.target.closest('.ff-btn');
    if (!btn) return;
    bar.querySelectorAll('.ff-btn').forEach(b => b.classList.remove('ff-active'));
    btn.classList.add('ff-active');
    setFloor(btn.dataset.floor);
  });
})();

// ═══════════════════════════════════════════════════════════════
//  GEOJSON LAYER MANAGEMENT
// ═══════════════════════════════════════════════════════════════
let geojsonData = null;        // full FeatureCollection
let geojsonLayer = null;       // active L.geoJSON layer
let currentFloor = '2';        // default: ground floor

/** Build popup HTML from feature properties */
function buildPopup(props) {
  const col = catColor(props.category || '');
  const floorNames = {'0':'Ground Floor','1':'Floor 1','2':'Floor 2'};
  return `
<div style="font-family:'Space Grotesk',sans-serif;min-width:230px;background:#13161f">
  <div style="background:${col}20;border-bottom:1px solid ${col}40;padding:13px 16px 10px">
    <div style="font-size:9px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:${col};margin-bottom:5px">${props.category||'Unit'}</div>
    <div style="font-size:15px;font-weight:700;color:#f0f2f8">${props.name||'Unnamed'}</div>
  </div>
  <div style="padding:10px 14px;display:grid;grid-template-columns:1fr 1fr;gap:6px">
    <div style="background:#0a0c12;border-radius:6px;padding:7px 9px">
      <div style="font-size:9px;color:#4a5068;letter-spacing:0.8px;text-transform:uppercase;margin-bottom:2px">Floor</div>
      <div style="font-size:12px;font-weight:600;color:#f0f2f8;font-family:'JetBrains Mono',monospace">${floorNames[String(props.floor)]||'Floor '+props.floor}</div>
    </div>
    <div style="background:#0a0c12;border-radius:6px;padding:7px 9px">
      <div style="font-size:9px;color:#4a5068;letter-spacing:0.8px;text-transform:uppercase;margin-bottom:2px">Unit ID</div>
      <div style="font-size:12px;font-weight:600;color:#f0f2f8;font-family:'JetBrains Mono',monospace">${props.id??'—'}</div>
    </div>
    <div style="background:#0a0c12;border-radius:6px;padding:7px 9px;grid-column:span 2">
      <div style="font-size:9px;color:#4a5068;letter-spacing:0.8px;text-transform:uppercase;margin-bottom:2px">Category</div>
      <div style="font-size:12px;font-weight:600;color:${col}">${props.category||'—'}</div>
    </div>
  </div>
  <div style="padding:0 14px 13px;display:flex;gap:6px">
    <a href="viewer.html"
      style="flex:1;padding:7px 0;border-radius:6px;border:1px solid rgba(79,158,255,0.3);background:rgba(79,158,255,0.1);color:#4f9eff;font-size:11px;font-weight:600;text-align:center;text-decoration:none;font-family:'Space Grotesk',sans-serif">
      Open indoor 3D viewer →
    </a>
  </div>
</div>`;
}

/** Render (or re-render) the GeoJSON layer for a given floor */
function setFloor(floor) {
  if (floor === 'all') return;
currentFloor = String(floor);
  if (geojsonLayer) { map.removeLayer(geojsonLayer); geojsonLayer = null; }
  if (!geojsonData) return;

const features = geojsonData.features.filter(
  f => String(f.properties.floor) === currentFloor
);
  geojsonLayer = L.geoJSON({ type:'FeatureCollection', features }, {
    style: feature => {
      const col = catColor(feature.properties.category || '');
      return { color:col, weight:1.8, opacity:0.9, fillColor:col, fillOpacity:0.38 };
    },
    onEachFeature: (feature, layer) => {
      const p = feature.properties;

      // Hover highlight
      layer.on('mouseover', function() {
        const col = catColor(p.category || '');
        this.setStyle({ fillOpacity:0.65, weight:3, color:col });
        coordEl.textContent = `${p.name || 'Unit'} · Floor ${p.floor} · ID ${p.id ?? '—'}`;
      });
      layer.on('mouseout', function() {
        geojsonLayer.resetStyle(this);
        coordEl.textContent = 'Hover map for coordinates';
      });

      // Popup
      layer.bindPopup(
        L.popup({ maxWidth:280, closeOnClick:false, className:'mall-popup' })
          .setContent(buildPopup(p))
      );
    },
  }).addTo(map);

  // Fit bounds only on explicit floor change (not on first load — we keep fly-in)
  if (geojsonLayer.getLayers().length > 0) {
    map.fitBounds(geojsonLayer.getBounds().pad(0.15));
  }
}

// ═══════════════════════════════════════════════════════════════
//  LOAD GEOJSON
// ═══════════════════════════════════════════════════════════════
fetch('assets/geojson/mall_units.geojson')
  .then(r => {
    if (!r.ok) throw new Error(`GeoJSON fetch: ${r.status}`);
    return r.json();
  })
  .then(data => {
    geojsonData = data;

    // Update POI stat counter
    const statEl = document.getElementById('stat-pois');
    if (statEl) statEl.textContent = data.features.length;

    // Render default floor (Ground Floor = "0")
    setFloor('2');
  })
  .catch(err => {
    console.warn('mall_units.geojson not loaded:', err.message);
    // Graceful fallback: map still works, just no unit polygons
  });


// ─────────────────────────────────────────────────────────────────────────────
//  LEGEND  (injected into .map-viewport automatically)
// ─────────────────────────────────────────────────────────────────────────────
(function buildLegend() {
  const items = [
    { label:'Restaurant / Food', color:'#f5c542' },
    { label:'Entertainment',     color:'#7c5cfc' },
    { label:'Retail',            color:'#4f9eff' },
    { label:'Wellness',          color:'#2dd4bf' },
    { label:'Drinks / Dessert',  color:'#ff8fab' },
  ];
  const legend = document.createElement('div');
  legend.style.cssText = `
    position:absolute; bottom:40px; right:14px; z-index:600;
    background:rgba(10,12,18,0.88); border:1px solid rgba(255,255,255,0.07);
    border-radius:10px; padding:10px 13px; backdrop-filter:blur(12px);
  `;
  legend.innerHTML = items.map(i => `
    <div style="display:flex;align-items:center;gap:8px;font-size:11px;font-weight:500;
                font-family:'Space Grotesk',sans-serif;color:#8b92a8;margin-bottom:5px">
      <div style="width:10px;height:10px;border-radius:3px;background:${i.color};flex-shrink:0"></div>
      ${i.label}
    </div>`).join('');

  const viewport = document.querySelector('.map-viewport');
  if (viewport) viewport.appendChild(legend);
})();

// Popup style fix (Leaflet appends to body, needs global style)
const popStyle = document.createElement('style');
popStyle.textContent = `
  .mall-popup .leaflet-popup-content-wrapper {
    background:#13161f !important; padding:0 !important;
    border:1px solid rgba(79,158,255,0.35) !important;
    border-radius:12px !important; min-width:230px;
  }
  .mall-popup .leaflet-popup-content { margin:0 !important; width:auto !important; }
  .mall-popup .leaflet-popup-tip-container { display:none !important; }
  .mall-popup .leaflet-popup-close-button { color:#4a5068 !important; font-size:17px !important; padding:6px 10px !important; }
  .mall-tip { background:#1a1e2a !important; border:1px solid rgba(79,158,255,0.35) !important;
    color:#f0f2f8 !important; font-family:'Space Grotesk',sans-serif !important;
    font-size:12px !important; font-weight:500 !important; border-radius:7px !important;
    padding:5px 12px !important; box-shadow:0 8px 32px rgba(0,0,0,0.45) !important; }
  .mall-tip::before { display:none !important; }
`;
document.head.appendChild(popStyle);




// ═══════════════════════════════════════════════════════════════
//  CESIUM 3D GLOBE
//  No Ion token needed: OSM imagery + ellipsoid terrain (free)
// ═══════════════════════════════════════════════════════════════
function initCesium() {
  cesiumReady = true;

  // Suppress Ion token warning — we use only free providers
  Cesium.Ion.defaultAccessToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiJlYTc1YzM5MC1mNGI2LTQ4YTItYjA2NS1hMDY5ZDg2YWU1ZTMiLCJpZCI6MTk2NzQsInNjb3BlcyI6WyJhc3IiXSwiaWF0IjoxNTc3NDMzMzU1fQ.IOVw-Lm1hf0n7jPLd5Jmrl7UKfRBHLp0s3C6jGLhQp4';

  cesiumViewer = new Cesium.Viewer('cesium-container', {
    imageryProvider: new Cesium.OpenStreetMapImageryProvider({ url:'https://tile.openstreetmap.org/' }),
    terrainProvider: new Cesium.EllipsoidTerrainProvider(),
    baseLayerPicker:false, navigationHelpButton:false, homeButton:false,
    sceneModePicker:false, geocoder:false, fullscreenButton:false,
    infoBox:false, selectionIndicator:false, animation:false, timeline:false,
    creditContainer: document.createElement('div'),
  });

  const scene = cesiumViewer.scene;
  scene.backgroundColor = Cesium.Color.fromCssColorString('#0a0c12');
  scene.skyAtmosphere.show = true;
  scene.globe.enableLighting = false;
  scene.globe.baseColor = Cesium.Color.fromCssColorString('#0d1018');

  // Cool dark tint over OSM tiles
const img = cesiumViewer.imageryLayers.length > 0
  ? cesiumViewer.imageryLayers.get(0)
  : null;
if (img) {
  img.brightness = 0.5;
  img.contrast   = 1.15;
  img.hue        = 0.6;
}
  // ── Mall footprint polygon ──────────────────────────────────
  cesiumViewer.entities.add({
    name: 'Mall footprint',
    polygon: {
      hierarchy: Cesium.Cartesian3.fromDegreesArray(
        FOOTPRINT_WGS84.flatMap(([lat,lon]) => [lon,lat])
      ),
      height: GEO.alt,
      material: Cesium.Color.fromCssColorString('#4f9eff').withAlpha(0.14),
      outline: true,
      outlineColor: Cesium.Color.fromCssColorString('#4f9eff').withAlpha(0.85),
      outlineWidth: 2,
    },
  });

  // ── Outer building shell (extruded to full 3-floor height) ──
  cesiumViewer.entities.add({
    name: 'Mall shell',
    polygon: {
      hierarchy: Cesium.Cartesian3.fromDegreesArray(
        FOOTPRINT_WGS84.flatMap(([lat,lon]) => [lon,lat])
      ),
      height: GEO.alt,
      extrudedHeight: GEO.alt + FH*3 + 1,
      material: Cesium.Color.fromCssColorString('#1a1e2a').withAlpha(0.5),
      outline: true,
      outlineColor: Cesium.Color.fromCssColorString('#4f9eff').withAlpha(0.3),
      outlineWidth: 1.5,
      closeTop: true, closeBottom: false,
    },
  });

  // ── Floor slabs (3 coloured translucent planes) ─────────────
  const floorCols = ['#2dd4bf','#4f9eff','#7c5cfc'];
  for (let f=0; f<3; f++) {
    cesiumViewer.entities.add({
      name: `Floor ${f} slab`,
      polygon: {
        hierarchy: Cesium.Cartesian3.fromDegreesArray(
          FOOTPRINT_WGS84.flatMap(([lat,lon]) => [lon,lat])
        ),
        height: GEO.alt + f*FH,
        extrudedHeight: GEO.alt + f*FH + 0.25,
        material: Cesium.Color.fromCssColorString(floorCols[f]).withAlpha(0.3),
        outline: false,
      },
    });
  }

  // ── Shop boxes — each shop at its real WGS84 position ──────
  SHOPS.forEach(shop => {
    const [lat,lon] = toWGS84(shop.x, shop.z);
    const midAlt    = toAlt(shop.y) + shop.h/2;
    const col       = Cesium.Color.fromCssColorString(shop.color).withAlpha(0.8);

    cesiumViewer.entities.add({
      id:   shop.id,
      name: shop.name,
      position: Cesium.Cartesian3.fromDegrees(lon, lat, midAlt),
      box: {
        dimensions: new Cesium.Cartesian3(shop.w, shop.d, shop.h),
        material:     col,
        outline:      true,
        outlineColor: col.brighten(0.5, new Cesium.Color()),
        outlineWidth: 1,
      },
      label: {
        text: shop.name,
        font: '500 11px sans-serif',
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 2,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        pixelOffset: new Cesium.Cartesian2(0,-4),
        translucencyByDistance: new Cesium.NearFarScalar(60,1,350,0),
        scale: 0.85,
      },
    });
  });

  // ── Escalator shaft cylinder ────────────────────────────────
  const [escLat,escLon] = toWGS84(-22, 0);
  cesiumViewer.entities.add({
    name:'Escalator shaft',
    position: Cesium.Cartesian3.fromDegrees(escLon, escLat, GEO.alt + FH*1.5),
    cylinder:{
      length:FH*3, topRadius:1.5, bottomRadius:1.5,
      material: Cesium.Color.fromCssColorString('#ff6b6b').withAlpha(0.65),
      outline:true, outlineColor: Cesium.Color.fromCssColorString('#ff6b6b'),
    },
  });

  // ── Elevator shaft cylinder ─────────────────────────────────
  const [elvLat,elvLon] = toWGS84(22, 0);
  cesiumViewer.entities.add({
    name:'Elevator shaft',
    position: Cesium.Cartesian3.fromDegrees(elvLon, elvLat, GEO.alt + FH*1.5),
    cylinder:{
      length:FH*3, topRadius:1.2, bottomRadius:1.2,
      material: Cesium.Color.fromCssColorString('#2dd4bf').withAlpha(0.7),
      outline:true, outlineColor: Cesium.Color.fromCssColorString('#2dd4bf'),
    },
  });

  // ── Hover / pick handler ────────────────────────────────────
  const hoverInfo  = document.getElementById('cesium-hover-info');
  const hoverName  = document.getElementById('c-hover-name');
  const hoverFloor = document.getElementById('c-hover-floor');
  const floorNames = ['Ground Floor','Floor 1','Floor 2'];

  const handler = new Cesium.ScreenSpaceEventHandler(cesiumViewer.canvas);
  handler.setInputAction(mv => {
    const picked = cesiumViewer.scene.pick(mv.endPosition);
    if (Cesium.defined(picked) && picked.id?.id) {
      const shop = SHOPS.find(s => s.id === picked.id.id);
      if (shop) {
        hoverName.textContent  = shop.name;
        hoverFloor.textContent = floorNames[shop.floor];
        hoverInfo.style.display = 'flex';
        cesiumViewer.canvas.style.cursor = 'pointer';
        return;
      }
    }
    hoverInfo.style.display = 'none';
    cesiumViewer.canvas.style.cursor = 'default';
  }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);

  // Update coordinate display while over Cesium
  cesiumViewer.canvas.addEventListener('mousemove', e => {
    const ray = cesiumViewer.camera.getPickRay(new Cesium.Cartesian2(e.offsetX, e.offsetY));
    const pos = cesiumViewer.scene.globe.pick(ray, cesiumViewer.scene);
    if (pos) {
      const c = Cesium.Ellipsoid.WGS84.cartesianToCartographic(pos);
      coordEl.textContent = `${Cesium.Math.toDegrees(c.latitude).toFixed(6)}°N   ${Cesium.Math.toDegrees(c.longitude).toFixed(6)}°E`;
    }
  });

  flyToCesiumSite();
}

function flyToCesiumSite() {
  if (!cesiumViewer) return;
  cesiumViewer.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(GEO.lon, GEO.lat, GEO.alt + 300),
    orientation: { heading:Cesium.Math.toRadians(0), pitch:Cesium.Math.toRadians(-42), roll:0 },
    duration: 2.5,
    easingFunction: Cesium.EasingFunction.CUBIC_IN_OUT,
  });
}
