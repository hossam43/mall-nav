// MallNav — app controller
import { createGeo } from './geo.js';
import { createRouter } from './router.js';
import { createMap, GROUPS } from './map.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const params = new URLSearchParams(location.search);

const data = await (await fetch('data/mall.json')).json();
const geo = createGeo(data);
const router = createRouter(data, geo);
const mapView = createMap($('#map'), data, geo);

const unitsById = Object.fromEntries(data.units.map((u) => [u.id, u]));
const named = data.units.filter((u) => u.group !== 'available');
const floorName = (f) => data.floors.find((x) => x.level === f)?.name ?? `Floor ${f}`;
const floorShort = (f) => (f === 0 ? 'G' : String(f));

// ── State ────────────────────────────────────────────────────────────────
const state = {
  origin: null,             // { id, name, floor, cell, lngLat, kind }
  dest: null,               // unit
  route: null,
  step: 0,
  stepFree: params.get('sf') === '1' || localStorage.getItem('mallnav.stepFree') === '1',
  group: null,              // active category chip
  query: '',
  pickingStart: false,
  times: null,              // unit → { seconds, metres }
};

// ── Places ──────────────────────────────────────────────────────────────
function placeFromId(id) {
  if (!id) return null;
  const e = data.entrances.find((x) => x.id === id);
  if (e) return { id, kind: 'entrance', name: e.name, floor: 0, cell: e.cell, lngLat: e.lngLat };
  const c = data.connectors.find((x) => x.id === id);
  if (c) return { id, kind: 'core', name: c.name, floor: 0, cell: c.cell, lngLat: c.lngLat };
  const u = unitsById[id];
  if (u?.door) return { id, kind: 'unit', name: u.name, floor: u.floor, cell: u.door, lngLat: geo.cellToLngLat(...u.door) };
  const m = /^(-?[\d.]+),(-?[\d.]+),(\d)$/.exec(id);   // "lng,lat,floor" from a QR sticker
  if (m) return placeFromPoint([+m[1], +m[2]], +m[3]);
  return null;
}

function placeFromPoint(lngLat, floor) {
  const cell = geo.snap(String(floor), lngLat);
  if (!cell) return null;
  const ll = geo.cellToLngLat(...cell);
  return { id: `${ll[0].toFixed(6)},${ll[1].toFixed(6)},${floor}`, kind: 'point', name: 'Your position', floor, cell, lngLat: ll };
}

function setOrigin(place, { quiet = false } = {}) {
  state.origin = place;
  state.times = router.travelTimes(place, { stepFree: state.stepFree });
  mapView.setHere(place.lngLat, place.floor, place.kind === 'point' ? 'You are here' : `You · ${place.name}`);
  if (!quiet) toast(`Start set: ${place.name}`);
  if (state.dest) computeRoute(); else render();
}

const timeOf = (u) => state.times?.(u);
const fmtTime = (s) => (s < 50 ? '<1 min' : `${Math.round(s / 60)} min`);
const fmtDist = (m) => `${Math.round(m)} m`;

// ── Route ───────────────────────────────────────────────────────────────
function computeRoute() {
  const u = state.dest;
  const dest = { floor: u.floor, cell: u.door, name: u.name, unit: u };
  state.route = router.route(state.origin, dest, { stepFree: state.stepFree });
  state.step = 0;
  if (!state.route) { toast('No walkable route found'); return; }
  mapView.showRoute(state.route, [u.id]);
  mapView.setDest(u.center, u.floor);
  highlightFloors();
  mapView.setFloor(state.origin.floor);
  setFloorButtons(state.origin.floor);
  mapView.fitRoute(state.origin.floor);
  updateUrl();
  render();
}

function clearRoute() {
  state.route = null;
  state.dest = null;
  mapView.showRoute(null);
  mapView.setDest(null);
  mapView.select(null);
  highlightFloors();
  updateUrl();
  render();
}

function goToStep(n) {
  if (!state.route) return;
  state.step = Math.max(0, Math.min(n, state.route.steps.length - 1));
  const s = state.route.steps[state.step];
  if (s.floor !== mapView.floor) { mapView.setFloor(s.floor); setFloorButtons(s.floor); }
  const prev = state.route.steps[state.step - 1];
  if (s.start) mapView.fitRoute(s.floor);
  else if (prev && prev.floor === s.floor && !prev.vertical) mapView.fitPoints([geo.cellToLngLat(...prev.at), geo.cellToLngLat(...s.at)]);
  else mapView.fitRoute(s.floor);   // first step on a new floor: show that floor's whole leg
  render();
}

function updateUrl() {
  const p = new URLSearchParams();
  if (state.origin) p.set('from', state.origin.id);
  if (state.dest) p.set('to', state.dest.id);
  if (state.stepFree) p.set('sf', '1');
  if (params.get('kiosk')) p.set('kiosk', params.get('kiosk'));
  history.replaceState(null, '', `${location.pathname}?${p}`);
}

// ── Rendering: bottom sheet ─────────────────────────────────────────────
const sheetBody = $('#sheetBody');

function icon(u, size = '') {
  const g = GROUPS[u.group];
  return `<span class="item-ico ${size}" style="background:${g.color}1f;color:${g.color}">${g.icon}</span>`;
}

function itemRow(u) {
  const t = timeOf(u);
  return `<button class="item" data-unit="${u.id}">
    ${icon(u)}
    <span class="item-main"><span class="item-title">${esc(u.name)}</span>
      <span class="item-sub">${esc(u.category)} · ${floorName(u.floor)}</span></span>
    <span class="item-time">${t ? `${fmtTime(t.seconds)}<br><span style="color:var(--text-3)">${fmtDist(t.metres)}</span>` : ''}</span>
  </button>`;
}

function hereCard() {
  return `<button class="here" data-action="change-start">
    <span class="pulse"></span>
    <span><span class="lbl">You are at</span><br><span class="val">${esc(state.origin.name)}</span>
    <span class="muted"> · ${floorName(state.origin.floor)}</span></span>
    <span class="chg">Change</span>
  </button>`;
}

const byTime = (a, b) => (timeOf(a)?.seconds ?? 1e9) - (timeOf(b)?.seconds ?? 1e9);

function renderHome() {
  const q = state.query.trim().toLowerCase();
  let html = hereCard();
  if (q || state.group) {
    const pool = state.group === 'available' ? data.units.filter((u) => u.group === 'available') : named;
    const hits = pool
      .filter((u) => !state.group || u.group === state.group)
      .filter((u) => !q || u.name.toLowerCase().includes(q) || u.category.toLowerCase().includes(q) || GROUPS[u.group].label.toLowerCase().includes(q))
      .sort(byTime);
    const title = state.group ? `${GROUPS[state.group].label} · nearest first` : `Results for “${esc(state.query)}”`;
    html += `<div class="section-title">${title}</div>`;
    html += hits.length ? `<div class="list">${hits.slice(0, 40).map(itemRow).join('')}</div>`
      : `<p class="muted">No shop matches “${esc(state.query)}”. Try a category above.</p>`;
  } else {
    const nearestFood = named.filter((u) => u.group === 'food').sort(byTime).slice(0, 3);
    const help = ['Customer Service', 'Pharmacy Plus', 'Prayer Room'].map((n) => named.find((u) => u.name === n)).filter(Boolean);
    html += `<div class="section-title">Hungry? Closest food</div><div class="list">${nearestFood.map(itemRow).join('')}</div>`;
    html += `<div class="section-title">Help & services</div><div class="list">${help.map(itemRow).join('')}</div>`;
    html += `<p class="muted" style="margin-top:14px">Tip: tap any shop on the map, or search above.</p>`;
  }
  sheetBody.innerHTML = html;
}

function renderPlace() {
  const u = state.dest;
  const g = GROUPS[u.group];
  const t = timeOf(u);
  let html = `<div class="place-head">
      <span class="place-ico" style="background:${g.color}22;color:${g.color}">${g.icon}</span>
      <div style="flex:1;min-width:0"><div class="eyebrow">${esc(g.label)}</div><div class="h1">${esc(u.name)}</div>
      <div class="tags"><span class="tag">${floorName(u.floor)}</span><span class="tag">${esc(u.category)}</span><span class="tag">${u.area} m²</span></div></div>
    </div>`;
  if (u.group === 'available') {
    const cs = named.find((x) => x.name === 'Customer Service');
    html += `<div class="lease">🏷️ <b>Available for lease.</b> ${u.area} m² on ${floorName(u.floor)}, ${t ? fmtTime(t.seconds) : ''} from ${esc(state.origin.name)}.
      Leasing enquiries are handled at Customer Service.</div>
      <div class="btn-row"><button class="btn btn-ghost" data-action="back">Back</button>
      ${cs ? `<button class="btn btn-primary" data-unit-go="${cs.id}">Route to Customer Service</button>` : ''}</div>`;
  } else {
    html += `<p class="muted" style="margin-top:10px">${t ? `<b style="color:var(--teal)">${fmtTime(t.seconds)}</b> walk · ${fmtDist(t.metres)} from ${esc(state.origin.name)}` : ''}</p>
      <div class="btn-row"><button class="btn btn-ghost" data-action="back">Back</button>
      <button class="btn btn-primary" data-action="directions">➤ Directions</button></div>
      <button class="btn btn-ghost btn-block" style="margin-top:10px" data-action="start-here">📍 I’m here — start from ${esc(u.name)}</button>`;
  }
  sheetBody.innerHTML = html;
}

function renderRoute() {
  const r = state.route;
  const via = r.core ? ` · via ${r.core.name}` : '';
  const cur = r.steps[state.step];
  const last = state.step === r.steps.length - 1;
  const html = `<div class="row"><div style="min-width:0;flex:1"><div class="eyebrow" style="margin:0">Directions to</div>
      <div class="h1" style="margin-top:2px">${esc(state.dest.name)}</div></div>
      <button class="icon-btn" data-action="share" title="Share route" aria-label="Share route">⤴</button>
      <button class="icon-btn" data-action="end" title="End route" aria-label="End route">✕</button></div>
    <div class="route-sum"><span class="route-min">${fmtTime(r.seconds)}</span><span class="route-meta">${fmtDist(r.distance)}${esc(via)}</span></div>
    <div class="now">
      <span class="step-ico">${cur.icon}</span>
      <span><div class="now-count">STEP ${state.step + 1} OF ${r.steps.length} · ${floorName(cur.floor).toUpperCase()}</div>
      <div class="now-text">${esc(cur.text)}</div><div class="step-detail">${esc(cur.detail)}</div></span>
    </div>
    <div class="nav-bar">
      <button class="btn btn-ghost" data-action="prev" ${state.step === 0 ? 'disabled' : ''} aria-label="Previous step">◀</button>
      <button class="btn btn-primary" data-action="next">${last ? '✓ I’m here' : state.step === 0 ? 'Start ▶' : 'Next step ▶'}</button>
    </div>
    <div class="toggle-row compact"><span>♿ Step-free <span class="muted">(elevators only)</span></span>
      <button class="switch ${state.stepFree ? 'on' : ''}" data-action="stepfree" role="switch" aria-checked="${state.stepFree}" aria-label="Step-free route"></button></div>
    <div class="section-title">All steps · from ${esc(state.origin.name)}</div>
    <ol class="steps">${r.steps.map((s, k) => `
      <li class="step ${k === state.step ? 'current' : ''} ${k < state.step ? 'done' : ''} ${s.vertical ? 'vertical' : ''}" data-step="${k}">
        <span class="step-ico">${s.icon}</span>
        <span><div class="step-text">${esc(s.text)}</div><div class="step-detail">${esc(s.detail)}${s.vertical ? '' : ` · ${floorShort(s.floor)}`}</div></span>
      </li>`).join('')}</ol>`;
  sheetBody.innerHTML = html;
}

function render() {
  if (state.route) renderRoute();
  else if (state.dest) renderPlace();
  else renderHome();
}

// ── Sheet events ────────────────────────────────────────────────────────
sheetBody.addEventListener('click', (e) => {
  const unitBtn = e.target.closest('[data-unit]');
  if (unitBtn) return selectUnit(unitBtn.dataset.unit, true);
  const go = e.target.closest('[data-unit-go]');
  if (go) { state.dest = unitsById[go.dataset.unitGo]; mapView.select(state.dest.id); return computeRoute(); }
  const stepEl = e.target.closest('[data-step]');
  if (stepEl) return goToStep(+stepEl.dataset.step);
  const action = e.target.closest('[data-action]')?.dataset.action;
  switch (action) {
    case 'change-start': return openStartPicker();
    case 'back': state.dest = null; mapView.select(null); mapView.setDest(null); return render();
    case 'directions': return computeRoute();
    case 'start-here': { const p = placeFromId(state.dest.id); state.dest = null; mapView.select(null); mapView.setDest(null); return setOrigin(p); }
    case 'end': return clearRoute();
    case 'prev': return goToStep(state.step - 1);
    case 'next':
      if (state.step === state.route.steps.length - 1) { toast(`You’ve arrived at ${state.dest.name} 🎉`); return clearRoute(); }
      return goToStep(state.step + 1);
    case 'stepfree':
      state.stepFree = !state.stepFree;
      localStorage.setItem('mallnav.stepFree', state.stepFree ? '1' : '0');
      state.times = router.travelTimes(state.origin, { stepFree: state.stepFree });
      toast(state.stepFree ? 'Step-free: elevators only' : 'Escalators allowed');
      return computeRoute();
    case 'share': return shareRoute();
  }
});

function selectUnit(id, fly = false) {
  const u = unitsById[id];
  if (!u) return;
  if (state.route) mapView.showRoute(null);
  state.route = null;
  state.dest = u;
  mapView.select(u.id);
  mapView.setDest(u.center, u.floor);
  if (u.floor !== mapView.floor) { mapView.setFloor(u.floor); setFloorButtons(u.floor); }
  if (fly) mapView.focus(u.center, 19);
  expandSheet();
  render();
}

// ── Search + chips ──────────────────────────────────────────────────────
const input = $('#searchInput');
input.addEventListener('input', () => {
  state.query = input.value;
  $('#searchClear').hidden = !input.value;
  if (state.route || state.dest) { clearRoute(); }
  render();
  expandSheet();
});
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sheetBody.querySelector('[data-unit]')?.click();
  if (e.key === 'Escape') { input.value = ''; input.dispatchEvent(new Event('input')); input.blur(); }
});
$('#searchClear').addEventListener('click', () => { input.value = ''; input.dispatchEvent(new Event('input')); });
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && document.activeElement !== input) { e.preventDefault(); input.focus(); }
});

const chipGroups = ['food', 'fashion', 'tech', 'fun', 'beauty', 'home', 'services', 'available'];
$('#chips').innerHTML = chipGroups.map((g) => {
  const G = GROUPS[g];
  const label = g === 'available' ? 'For lease' : G.label.split(' ')[0].replace(',', '');
  return `<button class="chip" data-group="${g}" role="listitem"><span class="dot" style="background:${G.color}"></span>${label}</button>`;
}).join('');
$('#chips').addEventListener('click', (e) => {
  const chip = e.target.closest('[data-group]');
  if (!chip) return;
  state.group = state.group === chip.dataset.group ? null : chip.dataset.group;
  document.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c.dataset.group === state.group));
  if (state.route || state.dest) clearRoute(); else render();
  expandSheet();
});

// ── Floors + views ──────────────────────────────────────────────────────
const floorSwitch = $('#floorSwitch');
floorSwitch.innerHTML = [...data.floors].reverse().map((f) =>
  `<button data-floor="${f.level}" role="radio" title="${f.name}">${floorShort(f.level)}</button>`).join('');
function setFloorButtons(f) {
  floorSwitch.querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', +b.dataset.floor === f);
    b.setAttribute('aria-checked', +b.dataset.floor === f);
  });
}
function highlightFloors() {
  const fs = new Set(state.route?.legs.map((l) => l.floor) ?? []);
  floorSwitch.querySelectorAll('button').forEach((b) => b.classList.toggle('has-route', fs.has(+b.dataset.floor)));
}
floorSwitch.addEventListener('click', (e) => {
  const b = e.target.closest('[data-floor]');
  if (!b) return;
  mapView.setFloor(+b.dataset.floor);
  setFloorButtons(+b.dataset.floor);
});
document.querySelector('.view-switch').addEventListener('click', (e) => {
  const b = e.target.closest('[data-view]');
  if (!b) return;
  document.querySelectorAll('.view-switch button').forEach((x) => x.classList.toggle('active', x === b));
  mapView.setView(b.dataset.view);
});
$('#recenterBtn').addEventListener('click', () => (state.route ? mapView.fitRoute(mapView.floor) : mapView.fitMall()));

// ── Map clicks ──────────────────────────────────────────────────────────
mapView.onUnitClick((id) => {
  if (state.pickingStart) { state.pickingStart = false; const p = placeFromId(id); if (p) setOrigin(p); return; }
  selectUnit(id);
});
mapView.onMapClick((lngLat) => {
  if (!state.pickingStart) return;
  state.pickingStart = false;
  const p = placeFromPoint(lngLat, mapView.floor);
  if (p) setOrigin(p); else toast('That spot is not walkable — tap a corridor');
});

// ── Sheet collapse (mobile) ─────────────────────────────────────────────
const sheet = $('#sheet');
$('#sheetHandle').addEventListener('click', () => {
  if (sheet.classList.contains('collapsed')) sheet.classList.remove('collapsed');
  else sheet.classList.toggle('expanded');
});
function expandSheet() { sheet.classList.remove('collapsed'); }

// ── Modals ──────────────────────────────────────────────────────────────
const modal = $('#modal'), modalBody = $('#modalBody');
function openModal(html) { modalBody.innerHTML = html; modal.hidden = false; }
function closeModal() { modal.hidden = true; }
$('#modalClose').addEventListener('click', closeModal);
modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

function openStartPicker() {
  const opts = [
    ...data.entrances.map((e) => ({ id: e.id, name: e.name, sub: 'Entrance · Ground floor', ico: '⇲' })),
    ...data.connectors.map((c) => ({ id: c.id, name: c.name, sub: 'Ground floor', ico: c.type === 'elevator' ? '🛗' : '⇅' })),
  ];
  openModal(`<div class="eyebrow">Where are you?</div><div class="h1">Choose your starting point</div>
    <button class="btn btn-primary btn-block" style="margin:16px 0 8px" data-pick="map">👆 Tap my position on the map</button>
    <input class="field" id="startSearch" placeholder="…or type the shop you’re next to" autocomplete="off" style="margin:8px 0" />
    <div class="list" id="startList">${opts.map((o) => `<button class="item" data-start="${o.id}"><span class="item-ico" style="background:#ffffff10">${o.ico}</span>
      <span class="item-main"><span class="item-title">${esc(o.name)}</span><span class="item-sub">${o.sub}</span></span></button>`).join('')}</div>`);
  const list = $('#startList');
  $('#startSearch').addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase().trim();
    if (!q) return;
    list.innerHTML = named.filter((u) => u.name.toLowerCase().includes(q)).slice(0, 12).map((u) =>
      `<button class="item" data-start="${u.id}">${icon(u)}<span class="item-main"><span class="item-title">${esc(u.name)}</span><span class="item-sub">${floorName(u.floor)}</span></span></button>`).join('');
  });
  modalBody.addEventListener('click', (e) => {
    const s = e.target.closest('[data-start]');
    if (s) { closeModal(); return setOrigin(placeFromId(s.dataset.start)); }
    if (e.target.closest('[data-pick]')) {
      closeModal();
      state.pickingStart = true;
      sheet.classList.add('collapsed');
      toast('Tap where you are on the map (switch floor first if needed)', 3500);
    }
  });
}

$('#menuBtn').addEventListener('click', () => {
  openModal(`<div class="eyebrow">MallNav</div><div class="h1">Menu</div>
    <button class="menu-link" data-menu="qr"><span style="font-size:22px">▦</span><span>QR codes for this mall<small>Print “You are here” stickers for pillars & entrances</small></span></button>
    <button class="menu-link" data-menu="about"><span style="font-size:22px">◈</span><span>About MallNav<small>Why malls use it · how the GIS data becomes routes</small></span></button>
    <a class="menu-link" href="viewer.html"><span style="font-size:22px">🧊</span><span>3D digital twin (Three.js lab)<small>The original indoor 3D prototype</small></span></a>
    <a class="menu-link" href="gis.html"><span style="font-size:22px">🗺</span><span>GIS overview<small>Leaflet + CesiumJS view of the surveyed units</small></span></a>
    <a class="menu-link" href="https://github.com/hossam43/mall-nav" target="_blank" rel="noopener"><span style="font-size:22px">⌥</span><span>Source code<small>github.com/hossam43/mall-nav</small></span></a>`);
  modalBody.querySelector('[data-menu="qr"]').addEventListener('click', openQr);
  modalBody.querySelector('[data-menu="about"]').addEventListener('click', openAbout);
});

function openQr() {
  const options = [
    ...data.entrances.map((e) => [e.id, `${e.name}`]),
    ...data.connectors.map((c) => [c.id, `${c.name} (Ground floor)`]),
    ...named.map((u) => [u.id, `${u.name} · ${floorName(u.floor)}`]),
  ];
  openModal(`<div class="eyebrow">For mall operators</div><div class="h1">“You are here” QR codes</div>
    <p class="muted" style="margin:8px 0 12px">Print one per entrance, escalator and pillar. Shoppers scan it with the phone camera and get directions from that exact spot — no app to install, no beacons.</p>
    <select class="field" id="qrSelect">${options.map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join('')}</select>
    <div class="qr-box" id="qrBox"></div>
    <div class="btn-row" style="margin-top:0"><button class="btn btn-ghost" id="qrDownload">⤓ Download PNG</button><button class="btn btn-primary" id="qrPrint">🖨 Print sticker</button></div>`);
  const draw = () => {
    const id = $('#qrSelect').value;
    const place = placeFromId(id);
    const url = `${location.origin}${location.pathname}?from=${encodeURIComponent(id)}`;
    let img = '';
    if (window.qrcode) {
      const qr = window.qrcode(0, 'M');
      qr.addData(url);
      qr.make();
      img = `<img alt="QR code" src="${qr.createDataURL(8, 2)}" />`;
    }
    $('#qrBox').innerHTML = `${img}<div class="qr-title">You are here: ${esc(place.name)}</div><div class="qr-sub">Scan for directions to any shop · ${floorName(place.floor)}</div>
      <div class="qr-sub mono" style="font-size:10px;word-break:break-all;margin-top:6px">${esc(url)}</div>`;
  };
  $('#qrSelect').addEventListener('change', draw);
  $('#qrPrint').addEventListener('click', () => window.print());
  $('#qrDownload').addEventListener('click', () => {
    const src = $('#qrBox img')?.src;
    if (!src) return;
    const a = document.createElement('a');
    a.href = src; a.download = `mallnav-qr-${$('#qrSelect').value}.png`; a.click();
  });
  draw();
}

function openAbout() {
  openModal(`<div class="eyebrow">About</div><div class="h1">Indoor wayfinding, from a QGIS survey to every phone</div>
    <ul class="pitch">
      <li><b>For shoppers</b> — scan a QR code, search “sushi” or “pharmacy”, follow turn-by-turn steps across floors. Works in the browser, no download.</li>
      <li><b>For mall operators</b> — QR stickers instead of beacons or kiosks, a step-free mode for wheelchairs and strollers, leasable units shown to visitors, and routes that send people past more shop fronts.</li>
      <li><b>How it works</b> — the floor plans were georeferenced and digitised in QGIS. A Python build step rasterises the walkable corridors to a 0.5 m grid per floor, finds every shop’s door, and places escalators, elevator and entrances. In the browser, A* finds the route in ~20 ms and MapLibre draws it on 3D-extruded floors.</li>
    </ul>
    <p class="muted">${data.units.length} units · ${data.floors.length} floors · ${data.connectors.length} vertical cores · ${data.entrances.length} entrances</p>`);
}

async function shareRoute() {
  updateUrl();
  const url = location.href;
  const text = `Directions to ${state.dest.name} (${fmtTime(state.route.seconds)} walk)`;
  try {
    if (navigator.share) await navigator.share({ title: 'MallNav', text, url });
    else { await navigator.clipboard.writeText(url); toast('Route link copied'); }
  } catch { /* user cancelled */ }
}

// ── Toast ───────────────────────────────────────────────────────────────
let toastTimer;
function toast(msg, ms = 2200) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

// ── Kiosk mode: reset to the home screen after 90 s without interaction ─
if (params.get('kiosk')) {
  let idle;
  const home = placeFromId(params.get('from')) || state.origin;
  const reset = () => {
    clearTimeout(idle);
    idle = setTimeout(() => { input.value = ''; state.query = ''; state.group = null; clearRoute(); setOrigin(home, { quiet: true }); mapView.fitMall(); }, 90000);
  };
  ['pointerdown', 'keydown'].forEach((ev) => document.addEventListener(ev, reset));
  reset();
}

// ── Boot ────────────────────────────────────────────────────────────────
$('#mallName').textContent = data.name;
await mapView.ready;
const start = placeFromId(params.get('from')) || placeFromId(data.entrances[0].id);
setFloorButtons(start.floor);
mapView.setFloor(start.floor);
setOrigin(start, { quiet: true });
const to = unitsById[params.get('to')];
if (to) { state.dest = to; mapView.select(to.id); computeRoute(); }
else render();
if (params.get('from')) toast(`Welcome! You’re at ${start.name}`);
window.__mallnav = { state, router, mapView, data, geo };   // handy for debugging in the console
