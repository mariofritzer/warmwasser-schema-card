/*
 * warmwasser-schema-card.js
 * Animated hydraulic diagram for Home Assistant: storage tank, heat pump, fresh water module,
 * solar thermal, additional heat source and heating circuits. Rendered entirely in the browser.
 * Every device and every value only appears when an entity is configured.
 *
 * Animiertes Anlagenschema für Home Assistant. Wird komplett im Browser gezeichnet.
 * Jedes Gerät und jeder Wert erscheint nur, wenn dafür eine Entität konfiguriert ist.
 *
 * Install: copy to /config/www/, add resource /local/warmwasser-schema-card.js (JavaScript module)
 */

const VERSION = '3.2.0';

/* ---------- Texte / Texts ---------- */
const T = {
  de: {
    titel: 'Warmwasser', speicherAvg: 'Speicher Ø', speicher: 'SPEICHER', zirk: 'Zirkulation', kalt: 'Kaltwasser', warm: 'Warmwasser',
    wpAn: 'Verdichter läuft', wpAus: 'Standby', sperre: 'EVU-Sperre', abtauen: 'Abtauen', kuehlen: 'Kühlbetrieb', waerme: 'Wärme',
    brennt: 'Brennt', glut: 'Glut', aus: 'Aus', an: 'An', brennerAn: 'Brenner an', warmK: 'Warm', aktiv: 'Aktiv', laeuft: 'Läuft',
    legLaeuft: 'Legionellenschutz läuft', legHeute: 'Legionellen: heute', legVor: (n) => `Legionellen: vor ${n} ${n === 1 ? 'Tag' : 'Tagen'}`,
    raum: 'Raum', ww: 'WARMWASSER', puffer: 'PUFFER', modusTitle: 'Pumpenmodus umschalten', zirkTitle: 'Zirkulationspumpe ein/aus',
    mischerTitle: (m) => `Mischer ${m} (Anteil Puffer)`, hk: 'HK', solar: 'Solar', abgas: 'Abgas', luft: 'Luft', enth: 'Enthärtung',
    auto: 'AUTO', hand: 'HAND', modusAus: 'AUS', hsO: 'Heizstab oben', hsU: 'Heizstab unten',
    typ: { kamin: 'Kamin', holzvergaser: 'Holzvergaser', pellet: 'Pellets', gas: 'Gastherme', oel: 'Ölkessel', fernwaerme: 'Fernwärme', bhkw: 'BHKW' },
  },
  en: {
    titel: 'Hot water', speicherAvg: 'Tank Ø', speicher: 'TANK', zirk: 'Circulation', kalt: 'Cold water', warm: 'Hot water',
    wpAn: 'Compressor on', wpAus: 'Standby', sperre: 'Grid lock', abtauen: 'Defrosting', kuehlen: 'Cooling', waerme: 'Heat',
    brennt: 'Burning', glut: 'Embers', aus: 'Off', an: 'On', brennerAn: 'Burner on', warmK: 'Warm', aktiv: 'Active', laeuft: 'Running',
    legLaeuft: 'Legionella protection', legHeute: 'Legionella: today', legVor: (n) => `Legionella: ${n} ${n === 1 ? 'day' : 'days'} ago`,
    raum: 'Room', ww: 'HOT WATER', puffer: 'BUFFER', modusTitle: 'Toggle pump mode', zirkTitle: 'Toggle circulation pump',
    mischerTitle: (m) => `Mixer ${m} (buffer share)`, hk: 'HC', solar: 'Solar', abgas: 'Flue', luft: 'Air', enth: 'Softener',
    auto: 'AUTO', hand: 'MANUAL', modusAus: 'OFF', hsO: 'Heater top', hsU: 'Heater bottom',
    typ: { kamin: 'Stove', holzvergaser: 'Wood boiler', pellet: 'Pellets', gas: 'Gas boiler', oel: 'Oil boiler', fernwaerme: 'District heat', bhkw: 'CHP' },
  },
};
const sprache = (cfg, hass) => {
  const l = cfg && cfg.sprache && cfg.sprache !== 'auto' ? cfg.sprache : (hass && (hass.locale?.language || hass.language)) || 'de';
  return String(l).toLowerCase().startsWith('de') ? 'de' : 'en';
};

const DEFAULTS = {
  hersteller: 'HOVAL',
  name_wp: 'WP',
  name_fm: 'FM',
  fuehler: [],
  hs_stufen: 7,
  t_min: 40,
  t_max: 55,
  farben: {
    aktiv: '#ffb300', warm: '#ff4b3e', kalt: '#3d8bff', led: '#4cd964', solar: '#ff9f1c', quelle: '#2dd4bf',
    tw_kalt: '#34c759', tw_warm: '#ff4b3e', geraet_hell: '#ef4438', geraet_dunkel: '#a3151a',
  },
};
const ZUSATZ_ICON = {
  kamin: 'mdi:fireplace', holzvergaser: 'mdi:fire', pellet: 'mdi:fire', gas: 'mdi:gas-burner', oel: 'mdi:oil',
  fernwaerme: 'mdi:pipe', bhkw: 'mdi:engine',
};
const TYPEN = ['trennblech', 'schicht', 'kombi', 'hygiene', 'getrennt'];
const HK_X = [170, 255, 85, 0, -85, -170];

const CSS = `
:host{display:block}
ha-card{overflow:hidden}
.kopf{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px 16px 6px}
.kopf .l{display:flex;align-items:center;gap:12px}
.kopf .ic{width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--secondary-background-color)}
.kopf .t1{font-size:16px;font-weight:600;color:var(--primary-text-color)}
.kopf .t2{font-size:12px;color:var(--secondary-text-color)}
.chips{display:flex;gap:6px;flex-wrap:wrap}
.chip{display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:999px;font-size:12px;font-weight:600;background:var(--secondary-background-color);color:var(--secondary-text-color)}
svg{display:block;width:100%;height:auto;max-height:860px;padding:4px 8px 8px;box-sizing:border-box}
.en{padding:2px 16px 14px;display:grid;gap:6px}
.layout-note{padding:8px 16px;font-size:13px;color:var(--secondary-text-color)}
.er{display:grid;grid-template-columns:20px 110px 1fr 76px;align-items:center;gap:8px;font-size:12px;color:var(--secondary-text-color);cursor:pointer}
.er .b{height:8px;border-radius:4px;background:var(--secondary-background-color);overflow:hidden}
.er .b i{display:block;height:100%;border-radius:4px}
.er .v{text-align:right;font-weight:600;color:var(--primary-text-color);font-variant-numeric:tabular-nums}
.w0,.w1,.w2,.w3,.wa{fill:none;stroke-linecap:round;stroke-linejoin:round}
.w0{stroke:#000;stroke-opacity:.35;stroke-width:10px}.w1{stroke-width:7px}.w2{stroke:#fff;stroke-opacity:.22;stroke-width:2px}
.w3{stroke:#fff;stroke-width:2.6px;stroke-dasharray:1 13;animation:wf 1s linear infinite}.wa{stroke:#fff;stroke-width:1.6px}
.wk,.wn{fill:url(#wwNut);stroke:#1e2126;stroke-width:.8px}.wm{fill:#2b2f35;stroke:#8a9099;stroke-width:1.2px}
.ws{fill:var(--secondary-text-color,#9aa0a6)}.wv{fill:var(--primary-text-color,#e0e3e7)}
.wt{font-weight:700}.wc{text-anchor:middle}.we{text-anchor:end}
.wo{stroke:rgba(0,0,0,.45);stroke-width:2.5px;paint-order:stroke;stroke-linejoin:round}
.wb{animation:wb 1.6s infinite}.wp{animation:wp 1.6s infinite;transform-box:fill-box;transform-origin:center}
.wr{animation:wr 1.2s linear infinite;transform-origin:390px 226px}.wg{animation:wr 2.4s linear infinite;transform-box:fill-box;transform-origin:center}
.wl{animation:wl .9s infinite;transform-box:fill-box;transform-origin:50% 100%}
.wx{cursor:pointer}
@keyframes wf{to{stroke-dashoffset:-28}}@keyframes wb{50%{opacity:.45}}
@keyframes wp{from{opacity:.8}to{opacity:0;transform:scale(1.8)}}@keyframes wr{to{transform:rotate(360deg)}}
@keyframes wl{33%{transform:scale(1.08,.86)}66%{transform:scale(.94,1.1)}}
`;

/* ---------- Hilfsfunktionen ---------- */
const ENT = /^[a-z_]+\.[a-z0-9_]+$/i;
const isEnt = (v) => typeof v === 'string' && ENT.test(v);
const hasEnt = (o) => !!o && typeof o === 'object' && Object.values(o).some(isEnt);
const zeigen = (o) => o === true || (!!o && typeof o === 'object' && (o.anzeigen === true || hasEnt(o)));
const isNum = (v) => v !== null && v !== undefined && v !== '' && typeof v !== 'boolean' && Number.isFinite(Number(v));
const sensorReader = (h) => {
  const S = (e) => (e && h.states[e] ? h.states[e].state : 'unknown');
  const U = (e, d) => (e && h.states[e]?.attributes?.unit_of_measurement) || d;
  const ON = (e) => { const s = S(e); return s === 'on' || (isNum(s) && Number(s) > 0); };
  const NUM = (e) => (e && isNum(S(e)) ? Number(S(e)) : 0);
  return { S, U, ON, NUM };
};
const r1 = (n) => Math.round(n * 10) / 10;
const r2 = (n) => Math.round(n * 100) / 100;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (t) => (isNum(t) ? Number(t).toFixed(1) + '°' : '–');
const watt = (w) => (w >= 1000 ? (w / 1000).toFixed(2) + ' kW' : Math.round(w) + ' W');
const collect = (o, out) => {
  if (isEnt(o)) out.push(o);
  else if (Array.isArray(o)) o.forEach((x) => collect(x, out));
  else if (o && typeof o === 'object') Object.values(o).forEach((x) => collect(x, out));
  return out;
};

// Public YAML boundary for the optional distributor. Keep this independent of
// entity availability and DOM/editor state: list order IS physical slot order.
const DISTRIBUTOR_TYPES = ['heizkoerper', 'fussboden', 'warmwasser', 'frei'];
function normalizeDistributor(value, legacyCircuits) {
  if (value === undefined) return null;
  const invalid = (field, message) => { throw new Error(`verteiler${field}: ${message}`); };
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid('', 'Objekt erwartet / expected object');
  if (!Array.isArray(value.anschluesse) || !value.anschluesse.length) invalid('.anschluesse', 'Mindestens ein Platz erforderlich / at least one slot required');
  if (legacyCircuits?.length) invalid('', 'Entweder verteiler oder heizkreise verwenden / use either verteiler or heizkreise');
  return { anschluesse: value.anschluesse.map((item, i) => {
    const field = `.anschluesse[${i}]`;
    if (!item || typeof item !== 'object' || Array.isArray(item)) invalid(field, 'Objekt erwartet / expected object');
    const slot = { ...item, name: item.name ?? item.label ?? '', typ: item.typ ?? 'frei', status: item.status ?? 'aktiv', richtung: item.richtung ?? 'unten' };
    if (typeof slot.name !== 'string') invalid(`${field}.name`, 'Text erwartet / expected text');
    for (const [key, options] of [['typ', DISTRIBUTOR_TYPES], ['status', ['aktiv', 'blind']], ['richtung', ['oben', 'unten']]]) {
      if (!options.includes(slot[key])) invalid(`${field}.${key}`, options.join(', '));
    }
    slot.symboltyp = item.symboltyp ?? slot.typ;
    if (![...DISTRIBUTOR_TYPES, 'kein'].includes(slot.symboltyp)) invalid(`${field}.symboltyp`, 'heizkoerper, fussboden, warmwasser, frei, kein');
    for (const key of ['pumpe', 'vorlauf', 'ruecklauf', 'wmz']) {
      if (item[key] == null || item[key] === '') delete slot[key];
      else if (!isEnt(item[key])) invalid(`${field}.${key}`, 'Entitäts-ID erwartet / expected entity ID');
    }
    if (item.icon == null || item.icon === '') delete slot.icon;
    else if (typeof item.icon !== 'string' || !/^[a-z0-9-]+:[a-z0-9-]+$/i.test(item.icon)) invalid(`${field}.icon`, 'Icon wie mdi:radiator erwartet / expected icon ID');
    if (item.mischer !== undefined) invalid(`${field}.mischer`, 'Im neuen Verteiler noch nicht unterstützt / not yet supported');
    return slot;
  }) };
}

/* Gleiche DOM-Struktur? Dann nur Attribute/Texte angleichen, damit Animationen weiterlaufen. */
function sameShape(a, b) {
  if (a.childNodes.length !== b.childNodes.length) return false;
  for (let i = 0; i < a.childNodes.length; i++) {
    const x = a.childNodes[i], y = b.childNodes[i];
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) return false;
    if (x.nodeType === 1 && !sameShape(x, y)) return false;
  }
  return true;
}
function patch(a, b) {
  for (let i = 0; i < a.childNodes.length; i++) {
    const x = a.childNodes[i], y = b.childNodes[i];
    if (x.nodeType === 3) { if (x.data !== y.data) x.data = y.data; continue; }
    if (x.nodeType !== 1) continue;
    for (const at of y.attributes) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
    for (const at of [...x.attributes]) if (!y.hasAttribute(at.name)) x.removeAttribute(at.name);
    patch(x, y);
  }
}

/* ======================================================================== */
// Internal diagram template. Ports use local coordinates; a shared coordinate does
// not create an edge. Boundary components identify connections outside this diagram.
function createDiagramBuilder() {
  const components = {}, junctions = {}, connections = {};
  function component(id, x, y, width, height, parent = null) {
    if (components[id]) throw new Error(`Duplicate component: ${id}`);
    const origin = { x, y }, item = components[id] = { id, origin, baseOrigin: { x, y }, bounds: { x: 0, y: 0, width, height }, ports: {} };
    if (parent) {
      item.parent = parent.id; item.localOrigin = { x: x - parent.origin.x, y: y - parent.origin.y };
      Object.defineProperties(origin, {
        x: { enumerable: true, get: () => parent.origin.x + item.localOrigin.x, set: v => { item.localOrigin.x = v - parent.origin.x; } },
        y: { enumerable: true, get: () => parent.origin.y + item.localOrigin.y, set: v => { item.localOrigin.y = v - parent.origin.y; } },
      });
    }
    return item;
  }
  function port(comp, id, x, y, direction, medium, role, rect, canonicalSide) {
    if (comp.ports[id]) throw new Error(`Duplicate port: ${comp.id}.${id}`);
    comp.ports[id] = { id, x: x - comp.origin.x, y: y - comp.origin.y, direction, medium, role,
      stub: rect && { x: rect[0] - comp.origin.x, y: rect[1] - comp.origin.y, width: rect[2], height: rect[3] } };
    if (canonicalSide) comp.ports[id].canonicalSide = canonicalSide;
    return `${comp.id}.${id}`;
  }
  function junction(id, x, y, parent = null, medium = 'heating-water', kind = 'tee') {
    if (junctions[id]) throw new Error(`Duplicate junction: ${id}`);
    const j = junctions[id] = { id, x, y, medium, kind };
    if (parent) {
      j.parent = parent.id; j.local = { x: x - parent.origin.x, y: y - parent.origin.y };
      Object.defineProperties(j, {
        x: { enumerable: true, get: () => parent.origin.x + j.local.x, set: v => { j.local.x = v - parent.origin.x; } },
        y: { enumerable: true, get: () => parent.origin.y + j.local.y, set: v => { j.local.y = v - parent.origin.y; } },
      });
    }
    return id;
  }
  function connection(id, from, to, via = []) {
    if (connections[id]) throw new Error(`Duplicate connection: ${id}`);
    connections[id] = { id, from, to, via };
  }
  const p = (comp, id, x, y, dir, role, rect, medium = 'heating-water', canonicalSide) => port(comp, id, x, y, dir, medium, role, rect, canonicalSide);
  return { components, junctions, connections, component, p, junction, connection };
}

function buildTankSection(c, builder, geometry) {
  const { component, p } = builder;
  const { split, tt, fm, wp, hk, yt, ro, bo, ru, bu, heaterY } = geometry;
  const hot = component(split ? 'hot-tank' : 'tank', 72, 14, 130, split ? yt - 22 : 360);
  const buffer = split ? component('buffer-tank', 72, yt + 8, 130, 366 - yt) : hot;
  component('tank-feet', 93, 362, 88, 22, buffer);
  if (tt) component('domestic-inner', 100, 18, 76, 334, hot);
  if (c.solar) component('solar-exchanger', 110, 348, 76, 26, buffer);
  if (c.heizstab_oben) component('upper-heater', 106, heaterY - 13, 108, 41, hot);
  if (c.heizstab_unten) component('lower-heater', 106, (ru + bu) / 2 - 13, 108, 41, buffer);
  c.fuehler.forEach((f, i) => {
    const pos = isNum(f.hoehe) ? Number(f.hoehe) : ((i + 0.5) * 100) / c.fuehler.length;
    const y = 40 + 310 * clamp(pos, 0, 100) / 100;
    component(`sensor-${i}`, 2, y - 15, 74, 30, split && y > yt ? buffer : hot);
  });

  const tank = {};
  if (fm) tank.fmSupply = p(hot, 'fm-supply', 206, 46, 'right', 'supply', [198, 40, 14, 12], 'heating-water', 'right');
  if (wp) {
    tank.wpSupply = p(hot, 'wp-supply', 206, ro, 'right', 'supply', [198, ro - 6, 14, 12], 'heating-water', 'right');
    tank.wpReturn = p(hot, 'wp-return', 206, bo, 'right', 'return', [198, bo - 6, 14, 12], 'heating-water', 'right');
  }
  if (wp || hk) {
    tank.lowerSupply = p(buffer, 'lower-supply', 206, ru, 'right', 'supply', [198, ru - 6, 14, 12], 'heating-water', 'right');
    tank.lowerReturn = p(buffer, 'lower-return', 206, bu, 'right', 'return', [198, bu - 6, 14, 12], 'heating-water', 'right');
  }
  return { hot, buffer, tank };
}

function buildAdditionalHeatSection(c, builder, geometry, buffer) {
  const { component, p, junction, connection, connections } = builder;
  const { ru, bu } = geometry;
  if (c.kamin) {
    const ts = p(buffer, 'additional-supply', 70, ru, 'left', 'supply', [62, ru - 6, 14, 12], 'heating-water', 'left');
    const tr = p(buffer, 'additional-return', 70, bu, 'left', 'return', [62, bu - 6, 14, 12], 'heating-water', 'left');
    const device = component('additional-heat', -150, -30, 90, 394);
    const ds = p(device, 'supply', -58, ru, 'right', 'supply', [-64, ru - 6, 10, 12], 'heating-water', 'right');
    const dr = p(device, 'return', -58, bu, 'right', 'return', [-64, bu - 6, 10, 12], 'heating-water', 'right');
    connection('additional-supply', ds, ts);
    if (c.kamin.wmz) {
      const meter = component('additional-meter', -36, ru - 6, 12, 12, device);
      connections['additional-supply'].via.push(junction('additional-meter-point', -30, ru, meter, 'heating-water', 'meter'));
    }
    if (c.kamin.typ === 'fernwaerme') {
      const boundary = component('district-boundary', -120, -26, 30, 1, device); boundary.boundary = true;
      const a = p(boundary, 'supply', -120, -26, 'top', 'supply', null, 'district-loop');
      const b = p(boundary, 'return', -90, -26, 'top', 'return', null, 'district-loop');
      const d = p(device, 'district-supply', -120, 150, 'top', 'supply', null, 'district-loop');
      const e = p(device, 'district-return', -90, 150, 'top', 'return', null, 'district-loop');
      connection('district-supply', a, d); connection('district-return', e, b);
    }
    if (c.kamin.pumpe) {
      const pump = component('additional-pump', -34, bu - 10, 20, 20, device);
      const a = p(pump, 'in', -14, bu, 'right', 'return'), b = p(pump, 'out', -34, bu, 'left', 'return');
      connection('additional-return-tank', tr, a); connection('additional-pump-through', a, b); connection('additional-return-device', b, dr);
    } else connection('additional-return', tr, dr);
  }
}

function buildSolarSection(c, builder, buffer) {
  const { component, p, connection } = builder;
  if (c.solar) {
    const ts = p(buffer, 'solar-supply', 110, 374, 'bottom', 'supply', [104, 368, 12, 8], 'solar-loop', 'bottom');
    const tr = p(buffer, 'solar-return', 122, 374, 'bottom', 'return', [116, 368, 12, 8], 'solar-loop', 'bottom');
    const sx = c.kamin ? -240 : -85, collector = component('solar-collector', sx, -22, 87, 286);
    const cs = p(collector, 'supply', sx + 52, 36, 'bottom', 'supply', null, 'solar-loop');
    const cr = p(collector, 'return', sx + 8, 36, 'bottom', 'return', null, 'solar-loop');
    connection('solar-supply', cs, ts); connection('solar-coil', ts, tr);
    if (c.solar.pumpe) {
      const pump = component('solar-pump', sx - 2, 190, 20, 20, collector);
      const a = p(pump, 'in', sx + 8, 210, 'bottom', 'return', null, 'solar-loop');
      const b = p(pump, 'out', sx + 8, 190, 'top', 'return', null, 'solar-loop');
      connection('solar-return-tank', tr, a); connection('solar-pump-through', a, b); connection('solar-return-collector', b, cr);
    } else connection('solar-return', tr, cr);
  }
}

function buildFreshWaterSection(builder, geometry, hot, tank) {
  const { component, p, connection } = builder;
  const { fm, tt, split, bo } = geometry;
  if (fm) {
    tank.fmReturn = split ? p(hot, 'fm-return', 206, bo - 14, 'right', 'return', [198, bo - 20, 12, 12], 'heating-water', 'right')
      : p(hot, 'fm-return', 137, 376, 'bottom', 'return', [131, 370, 12, 12], 'heating-water', 'bottom');
    const f = component('fm', 340, 14, 110, 90);
    const fs = p(f, 'supply', 336, 46, 'left', 'supply', [332, 40, 10, 12], 'heating-water', 'left');
    const fr = split ? p(f, 'return', 336, 90, 'left', 'return', [332, 84, 10, 12], 'heating-water', 'left')
      : p(f, 'return', 452, 90, 'right', 'return', [448, 84, 10, 12], 'heating-water', 'right');
    p(f, 'cold-water', 362, 12, 'top', 'inlet', [356, 8, 12, 10], 'domestic-water', 'top');
    p(f, 'hot-water', 428, 12, 'top', 'outlet', [422, 8, 12, 10], 'domestic-water', 'top');
    connection('fm-supply', tank.fmSupply, fs); connection('fm-return', fr, tank.fmReturn);
  }
  if (tt) {
    p(hot, 'cold-water', 110, 18, 'top', 'inlet', [104, 12, 12, 8], 'domestic-water', 'top');
    p(hot, 'hot-water', 164, 18, 'top', 'outlet', [158, 12, 12, 8], 'domestic-water', 'top');
  }
}

// Diverter valve in the heat pump supply (wp.ventil_position: vorlauf): the heat
// pump feeds the valve, which charges the hot-water tank (upper) or the buffer
// (lower). The tank returns join at a junction (combined) or enter the heat pump
// separately (wp.ruecklauf_anbindung: getrennt).
function buildSupplyValve(c, builder, geometry, tank, w, v, ws) {
  const { p, junction, connection } = builder;
  const { hk, ym, bu } = geometry;
  if (hk) throw new Error('wp.ventil_position: vorlauf wird mit Heizkreisen noch nicht unterstützt / is not supported with heating circuits yet.');
  if (c.wp.wmz) throw new Error('wp.ventil_position: vorlauf wird mit Wärmemengenzähler (wmz) noch nicht unterstützt / is not supported with a heat meter yet.');
  const separate = c.wp.ruecklauf_anbindung === 'getrennt', yr = ym + 26, ys = ym + 44;
  if (yr + 24 > bu) throw new Error('wp.ventil_position: vorlauf passt nicht bei dieser Trennung (speicher.trennung zu hoch) / does not fit this tank split (speicher.trennung too high).');
  const wr = p(w, 'return', 326, yr, 'left', 'return', [322, yr - 6, 10, 12], 'heating-water', 'left');
  const wr2 = separate ? p(w, 'return-lower', 326, ys, 'left', 'return', [322, ys - 6, 10, 12], 'heating-water', 'left') : null;
  const vo = p(v, 'upper', 262, ym - 14, 'top', 'supply');
  const vu = p(v, 'lower', 262, ym + 14, 'bottom', 'supply');
  const vw = p(v, 'wp', 277, ym, 'right', 'supply');
  connection('wp-valve-supply', ws, vw);
  connection('wp-upper-supply', vo, tank.wpSupply);
  connection('wp-lower-supply', vu, tank.lowerSupply);
  if (separate) {
    connection('wp-upper-return', tank.wpReturn, wr);
    connection('wp-lower-return', tank.lowerReturn, wr2);
  } else {
    const rj = junction('return-junction', 310, yr);
    connection('wp-upper-return', tank.wpReturn, rj);
    connection('wp-lower-return', tank.lowerReturn, rj);
    connection('wp-return', rj, wr);
  }
}
function buildHeatPumpSection(c, builder, geometry, tank) {
  const { component, p, junction, connection, connections } = builder;
  const { wp, hk, ym, ru, bu } = geometry;
  if (wp) {
    const w = component('wp', 330, 150, 120, 222), v = component('valve', 228, ym - 14, 49, 28);
    const ws = p(w, 'upper-supply', 350, 146, 'top', 'supply', [344, 142, 12, 10], 'heating-water', 'top');
    if (c.wp.ventil_position === 'vorlauf') { buildSupplyValve(c, builder, geometry, tank, w, v, ws); return; }
    const wl = p(w, 'lower-supply', 326, ru, 'left', 'supply', [322, ru - 6, 10, 12], 'heating-water', 'left');
    const wr = p(w, 'return', 326, ym, 'left', 'return', [322, ym - 6, 10, 12], 'heating-water', 'left');
    const vo = p(v, 'upper', 262, ym - 14, 'top', 'return');
    const vu = p(v, 'lower', 262, ym + 14, 'bottom', 'return');
    const vw = p(v, 'wp', 277, ym, 'right', 'return');
    connection('wp-upper-supply', ws, tank.wpSupply);
    if (c.wp.wmz) {
      const meter = component('wp-meter', 294, 94, 12, 12, w);
      connections['wp-upper-supply'].via.push(junction('wp-meter-point', 300, 100, meter, 'heating-water', 'meter'));
    }
    connection('wp-upper-return', tank.wpReturn, vo);
    connection('wp-valve-return', vw, wr);
    if (hk) { junction('supply-tee', 295, ru); junction('return-tee', 240, bu); }
    connection('wp-lower-supply', wl, tank.lowerSupply, hk ? ['supply-tee'] : []);
    connection('wp-lower-return', tank.lowerReturn, vu, hk ? ['return-tee'] : []);
  }
}

function buildDomesticWaterSection(c, builder, geometry, hot) {
  const { component, p, junction, connection, components, connections } = builder;
  const { fm, tt } = geometry;
  if (fm || tt) {
    const tk = fm ? 362 : 110, tw = fm ? 428 : 164, bottom = fm ? 12 : 18;
    const boundary = component('domestic-boundary', tk, -26, tw - tk, 1, fm ? components.fm : hot); boundary.boundary = true;
    const cold = p(boundary, 'cold', tk, -26, 'top', 'inlet', null, 'domestic-water');
    const warm = p(boundary, 'hot', tw, -26, 'top', 'outlet', null, 'domestic-water');
    const device = fm ? 'fm' : hot.id;
    if (c.zirkulationspumpe) {
      const cj = junction('domestic-cold-tee', tk, -6, boundary, 'domestic-water');
      const wj = junction('domestic-hot-tee', tw, -6, boundary, 'domestic-water');
      connection('domestic-cold', cold, `${device}.cold-water`, [cj]);
      connection('domestic-hot', `${device}.hot-water`, warm, [wj]);
      const pump = component('circulation-pump', (tk + tw) / 2 - 10, -16, 20, 20, boundary);
      const a = p(pump, 'in', (tk + tw) / 2 + 10, -6, 'right', 'inlet', null, 'domestic-water');
      const b = p(pump, 'out', (tk + tw) / 2 - 10, -6, 'left', 'outlet', null, 'domestic-water');
      connection('circulation-hot', wj, a); connection('circulation-pump-through', a, b); connection('circulation-cold', b, cj);
    } else {
      connection('domestic-cold', cold, `${device}.cold-water`);
      connection('domestic-hot', `${device}.hot-water`, warm);
    }
    if (c.trinkwasser && c.trinkwasser.zaehler) {
      const meter = component('domestic-meter', tk - 6, -24, 12, 12, boundary);
      connections['domestic-cold'].via.unshift(junction('domestic-meter-point', tk, -18, meter, 'domestic-water', 'meter'));
    }
    if (tt) connection('domestic-exchanger', `${device}.cold-water`, `${device}.hot-water`);
  }
}

function buildHeatSourceSection(c, builder, geometry) {
  const { component, p, connection, components } = builder;
  const { wp } = geometry;
  if (wp && ['sole', 'wasser'].includes(c.wp.typ)) {
    const w = components.wp, source = component('heat-source', 382, 404, 100, 156);
    const wa = p(w, 'source-in', 400, 372, 'bottom', 'inlet', [394, 368, 12, 8], 'source-loop', 'bottom');
    const wb = p(w, 'source-out', 430, 372, 'bottom', 'outlet', [424, 368, 12, 8], 'source-loop', 'bottom');
    const a = p(source, 'in', 400, c.wp.typ === 'sole' ? 540 : 535, 'top', 'inlet', null, 'source-loop');
    const b = p(source, 'out', 430, c.wp.typ === 'sole' ? 540 : 535, 'top', 'outlet', null, 'source-loop');
    connection('source-in', wa, a); connection('source-out', b, wb);
    if (c.wp.typ === 'sole') connection('source-ground-loop', a, b);
  }
}

function buildHeatingCircuitsSection(c, builder, geometry, tank) {
  const { component, p, junction, connection, connections } = builder;
  const { hk, weiche, wp } = geometry;
  if (hk) {
    const slots = c.verteiler?.anschluesse;
    const upper = slots?.some(slot => slot.richtung === 'oben');
    const dy = weiche ? 70 : 0, yy = (upper ? 620 : 420) + dy, yr = yy + 28, ymix = 482 + dy, ye = 548 + dy;
    const positions = slots ? slots.map((_, i) => 220 - (slots.length - 1 - i) * 110) : HK_X.slice(0, c.heizkreise.length).sort((a, b) => a - b);
    const left = Math.min(...positions) - 40;
    const manifold = component('manifolds', left, yy, (weiche ? 372 : 317) - left, yr - yy);
    const supply = junction('manifold-primary-supply', weiche ? 356 : 295, yy, manifold, 'heating-water', weiche ? 'endpoint' : 'tee');
    const ret = junction('manifold-primary-return', weiche ? 372 : 312, yr, manifold, 'heating-water', weiche ? 'endpoint' : 'tee');
    const sl = p(manifold, 'supply-left', left, yy, 'left', 'supply');
    const sr = weiche ? supply : p(manifold, 'supply-right', 300, yy, 'right', 'supply');
    const rl = p(manifold, 'return-left', left, yr, 'left', 'return');
    const rr = weiche ? ret : p(manifold, 'return-right', 317, yr, 'right', 'return');
    const sj = [], rj = [];
    positions.forEach((x, i) => {
      if (slots) {
        const slot = slots[i], up = slot.richtung === 'oben', blind = slot.status === 'blind';
        const endY = up ? yy - (blind ? 36 : 96) : yr + (blind ? 36 : 96);
        const branch = component(`distributor-slot-${i}`, x - 48, endY - (up ? 108 : 0), 96, up ? (blind ? 108 : 204) : 96, manifold);
        branch.kind = blind ? 'blank' : 'consumer'; branch.slotIndex = i;
        // Snapshot only the configuration values that select painted geometry.
        branch.distributorGeometry = Object.freeze({ symboltyp:slot.symboltyp, icon:slot.icon ?? null });
        branch.endOffset = endY - branch.origin.y; branch.up = up;
        const bs = p(branch, 'supply', x - 16, endY, up ? 'bottom' : 'top', 'supply');
        const br = p(branch, 'return', x + 16, endY, up ? 'bottom' : 'top', 'return');
        if (blind) { branch.ports.supply.closed = true; branch.ports.return.closed = true; }
        const sv = junction(`manifold-supply-${i}`, x - 16, yy, manifold);
        const rv = junction(`manifold-return-${i}`, x + 16, yr, manifold);
        sj.push(sv); rj.push(rv);
        connection(`distributor-supply-${i}`, sv, bs);
        connection(`distributor-return-${i}`, br, rv);
        if (!blind && slot.pumpe) {
          const py = up ? yy - 50 : yr + 50;
          const pump = component(`distributor-pump-${i}`, x - 26, py - 10, 20, 20, branch);
          const a = p(pump, 'in', x - 16, py + (up ? 10 : -10), up ? 'bottom' : 'top', 'supply');
          const b = p(pump, 'out', x - 16, py + (up ? -10 : 10), up ? 'top' : 'bottom', 'supply');
          connections[`distributor-supply-${i}`].to = a;
          connection(`distributor-pump-through-${i}`, a, b);
          connection(`distributor-pump-out-${i}`, b, bs);
        }
        return;
      }
      const branch = component(`heating-circuit-${i}`, x - 22, ye - 9, 44, 60);
      const bs = p(branch, 'supply', x - 16, ye, 'top', 'supply');
      const br = p(branch, 'return', x + 16, ye, 'top', 'return');
      const sv = junction(`manifold-supply-${i}`, x - 16, yy, manifold);
      const rv = junction(`manifold-return-${i}`, x + 16, yr, manifold);
      sj.push(sv); rj.push(rv);
      if (c.heizkreise[i].mischer) {
        const mixer = component(`heating-mixer-${i}`, x - 50, ymix - 14, 49, 28, branch);
        const mi = p(mixer, 'supply', x - 16, ymix - 14, 'top', 'supply');
        const mo = p(mixer, 'mixed', x - 16, ymix + 14, 'bottom', 'supply');
        const mb = p(mixer, 'bypass', x - 1, ymix, 'right', 'return');
        const tee = junction(`heating-return-tee-${i}`, x + 16, ymix, branch);
        connection(`heating-supply-${i}`, sv, mi);
        connection(`heating-mixed-${i}`, mo, bs);
        connection(`heating-return-${i}`, br, rv, [tee]);
        connection(`heating-bypass-${i}`, tee, mb);
      } else {
        connection(`heating-supply-${i}`, sv, bs);
        connection(`heating-return-${i}`, br, rv);
      }
      if (c.heizkreise[i].pumpe) {
        const pump = component(`heating-pump-${i}`, x - 26, 504 + dy, 20, 20, branch);
        const a = p(pump, 'in', x - 16, 504 + dy, 'top', 'supply');
        const b = p(pump, 'out', x - 16, 524 + dy, 'bottom', 'supply');
        connections[c.heizkreise[i].mischer ? `heating-mixed-${i}` : `heating-supply-${i}`].to = a;
        connection(`heating-pump-through-${i}`, a, b);
        connection(`heating-pump-out-${i}`, b, bs);
      }
    });
    // The primary connection may land exactly at the visible rail end.
    if (weiche) {
      connection('manifold-supply', sl, supply, sj);
      connection('manifold-return', rl, ret, rj);
    } else {
      connection('manifold-supply', sl, sr, [...sj, supply]);
      connection('manifold-return', rl, rr, [...rj, ret]);
    }
    let hs = supply, hr = ret;
    if (weiche) {
      const w = component('separator', 322, 400, 20, 72);
      const a = p(w, 'primary-supply', 322, 410, 'left', 'supply');
      const b = p(w, 'primary-return', 322, 462, 'left', 'return');
      const d = p(w, 'secondary-supply', 342, 410, 'right', 'supply');
      const e = p(w, 'secondary-return', 342, 462, 'right', 'return');
      connection('separator-supply', d, supply); connection('separator-return', ret, e); hs = a; hr = b;
    }
    connection('hk-supply', wp ? 'supply-tee' : tank.lowerSupply, hs);
    connection('hk-return', hr, wp ? 'return-tee' : tank.lowerReturn);
  }
}

// Resolve painted heating symbols and rails without enabling routing. Rectangles
// conservatively cover the specified SVG paint, not complete router obstacles:
// heating-circuit arrows, floor/radiator icons, text and connected pipes are not
// covered here. Rail points describe the painted centerline, not graph incidence.
function resolveHeatingGeometry(model) {
  const bodies = [], rails = [];
  const addBody = (id, rect) => {
    const c = model.components[id];
    if (c) bodies.push({ owner:id, x:c.origin.x + rect.x, y:c.origin.y + rect.y, width:rect.width, height:rect.height });
  };
  addBody('separator', { x:-0.6, y:-0.6, width:21.2, height:73.2 });
  for (const id of Object.keys(model.components)) {
    // The pump's animated halo scales its stroked radius (10 + 0.75) by 1.8.
    if (/^heating-pump-\d+$/.test(id)) addBody(id, { x:-9.35, y:-9.35, width:38.7, height:38.7 });
    if (/^heating-mixer-\d+$/.test(id)) addBody(id, { x:-0.8, y:-0.8, width:50.6, height:29.6 });
  }
  const point = ref => {
    const j = model.junctions[ref];
    if (j) return { x:j.x, y:j.y };
    const dot = ref.lastIndexOf('.'), c = model.components[ref.slice(0, dot)], p = c.ports[ref.slice(dot + 1)];
    return { x:c.origin.x + p.x, y:c.origin.y + p.y };
  };
  // This is the renderer's paint order; neither order implies connectivity.
  for (const id of ['manifold-return', 'manifold-supply']) {
    const edge = model.connections[id]; if (!edge) continue;
    const from = point(edge.from), to = point(edge.to), via = edge.via.map(point);
    const points = [from];
    if (to.y === from.y && via.every(j => j.y === from.y && j.x >= Math.min(from.x, to.x) && j.x <= Math.max(from.x, to.x))) points.push(to);
    else {
      for (const j of [...via, to]) { points.push({ x:j.x, y:points.at(-1).y }, j); }
    }
    const areas = [];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      if (a.x === b.x && a.y === b.y) continue;
      // This overestimates SVG's butt caps and remains conservative at joins.
      areas.push({ x:Math.min(a.x,b.x)-9, y:Math.min(a.y,b.y)-9, width:Math.abs(a.x-b.x)+18, height:Math.abs(a.y-b.y)+18 });
    }
    // The renderer does not set fill="none": SVG implicitly closes an open
    // rail path for filling. The highlight uses the same path shifted up by 3;
    // the combined bounding box conservatively covers both implicit fills.
    const xs = points.map(p => p.x), ys = points.map(p => p.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    if (minX !== maxX && minY !== maxY)
      areas.push({ x:minX, y:minY-3, width:maxX-minX, height:maxY-minY+3 });
    // End caps have a 0.8px stroke; they remain separate even for bent rails.
    areas.push({ x:from.x-5.4, y:from.y-10.4, width:5.8, height:20.8 },
      { x:to.x-0.4, y:to.y-10.4, width:5.8, height:20.8 });
    rails.push({ id, owner:'manifolds', points, areas });
  }
  return { bodies, rails };
}

// Optional paint envelopes for legacy heating-circuit endpoints only. Pass the
// actual heatingCircuitState hks array to include the configured pictograms at
// their rendered row-dependent position; without it only arrows are resolved.
// These rectangles do not cover text, connected pipes, or flexible distributors,
// and do not indicate that moving or routing any component is supported.
function resolveHeatingEndpointGeometry(model, hks = []) {
  const areas = [];
  for (const [id, branch] of Object.entries(model.components)) {
    const match = /^heating-circuit-(\d+)$/.exec(id);
    if (!match) continue;
    const add = (kind, x, y, width, height) => areas.push({ owner:id, kind, x:branch.origin.x + x, y:branch.origin.y + y, width, height });
    // Two open chevrons, stroke 1.6 with round joins and caps.
    add('supply-arrow', 1.2, -0.8, 9.6, 5.6);
    add('return-arrow', 33.2, -0.8, 9.6, 5.6);
    const state = hks[Number(match[1])];
    if (!state || !Array.isArray(state.zeilen)) continue;
    const y = 12 * state.zeilen.length;
    if (['fussboden', 'fussbodenheizung', 'floor'].includes(state.typ))
      add('floor', -4, 36 + y, 48, 20);
    else if (['heizkoerper', 'radiator'].includes(state.typ))
      add('radiator', 1.25, 34.25 + y, 41.5, 21.5);
  }
  return areas;
}

// Optional paint envelopes for the flexible distributor's fixed SVG shapes.
// Requires the complete normalized anschluesse used to build the model. These areas omit
// text, rails and connected pipes; they are neither a
// complete component boundary nor permission to route or move the renderer.
function resolveDistributorGeometry(model, slots) {
  const areas = [];
  const invalid = () => { throw new Error('Distributor geometry requires the complete normalized slot list matching the model.'); };
  if (!model || !model.components || !Array.isArray(slots) || !slots.length) invalid();
  const ids = Object.keys(model.components).filter(id => /^distributor-slot-\d+$/.test(id));
  if (ids.length !== slots.length) invalid();
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i], branch = model.components[`distributor-slot-${i}`];
    if (!Object.hasOwn(slots, i) || !slot || !branch ||
        !['aktiv', 'blind'].includes(slot.status) || !['oben', 'unten'].includes(slot.richtung) ||
        ![...DISTRIBUTOR_TYPES, 'kein'].includes(slot.symboltyp) || !branch.distributorGeometry ||
        branch.distributorGeometry.symboltyp !== slot.symboltyp ||
        branch.distributorGeometry.icon !== (slot.icon ?? null) ||
        (branch.kind === 'blank') !== (slot.status === 'blind') ||
        branch.up !== (slot.richtung === 'oben') ||
        !!model.components[`distributor-pump-${i}`] !== (slot.status !== 'blind' && !!slot.pumpe)) invalid();
  }
  for (const [i, slot] of slots.entries()) {
    const id = `distributor-slot-${i}`, branch = model.components[id];
    const x = branch.origin.x + 48, y = branch.origin.y + branch.endOffset;
    const add = (owner, kind, left, top, width, height) => areas.push({ owner, kind, x:left, y:top, width, height });
    if (branch.kind === 'blank') {
      // The stroked 16x8 cap contains the diagonal's 2px stroke.
      for (const [kind, px] of [['supply-cap', x - 16], ['return-cap', x + 16]])
        add(id, kind, px - 8.4, y - 4.4, 16.8, 8.8);
      continue;
    }
    const d = branch.up ? -1 : 1;
    add(id, 'supply-arrow', x - 20.8, Math.min(y - d * 9, y - d * 5) - 0.8, 9.6, 5.6);
    add(id, 'return-arrow', x + 11.2, Math.min(y - d * 9, y - d * 5) - 0.8, 9.6, 5.6);
    const pumpId = `distributor-pump-${i}`, pump = model.components[pumpId];
    if (slot.pumpe && pump)
      add(pumpId, 'pump', pump.origin.x - 9.35, pump.origin.y - 9.35, 38.7, 38.7);
    const sy = branch.up ? y - 34 : y + 65;
    // The foreignObject viewport has no SVG stroke; this is its 24px box,
    // not a claim about arbitrary content painted outside that viewport.
    if (slot.icon) add(id, 'icon', x - 12, sy, 24, 24);
    else if (slot.symboltyp === 'heizkoerper') add(id, 'radiator', x - 20.75, sy - 0.75, 41.5, 21.5);
    else if (slot.symboltyp === 'fussboden') add(id, 'floor', x - 26, sy - 1, 48, 20);
    // The closed droplet's pointed join extends beyond a half-stroke.
    else if (slot.symboltyp === 'warmwasser') add(id, 'hot-water', x - 10, sy - 4, 20, 31);
    else if (slot.symboltyp === 'frei') add(id, 'free', x - 10, sy, 20, 20);
  }
  return areas;
}

function finishDiagramModel(c, builder, geometry, hot, buffer) {
  const { components, junctions, connections } = builder;
  const { fm, wp, hk, yt, ro, bo, ru, bu, ym, heaterY } = geometry;
  const resolve = (ref) => {
    if (junctions[ref]) return junctions[ref];
    const [id, name] = ref.split('.');
    const result = components[id] && components[id].ports[name];
    if (!result) throw new Error(`Unknown diagram reference: ${ref}`);
    return result;
  };
  for (const edge of Object.values(connections)) {
    if (resolve(edge.from).medium !== resolve(edge.to).medium) throw new Error(`Medium mismatch: ${edge.id}`);
    for (const id of edge.via) {
      if (!junctions[id]) throw new Error(`Unknown junction: ${id}`);
      if (junctions[id].medium !== resolve(edge.from).medium) throw new Error(`Medium mismatch: ${edge.id} via ${id}`);
    }
  }
  for (const edge of Object.values(connections)) {
    edge.routingPolicy = /(?:pump-through)/.test(edge.id) ? 'pump-through'
      : /(?:coil|exchanger|ground-loop)/.test(edge.id) ? 'internal-coil'
      : /^manifold-/.test(edge.id) ? 'manifold-rail'
      : ['fm-supply', 'fm-return', 'wp-upper-supply', 'wp-lower-supply', 'wp-upper-return', 'wp-lower-return', 'wp-valve-return',
        'additional-supply', 'additional-return', 'additional-return-tank',
        'solar-supply', 'solar-return', 'solar-return-tank', 'hk-supply', 'hk-return'].includes(edge.id) ? 'external' : 'fixed';
  }
  // Routing areas are local painted exclusion zones, separate from reference bounds.
  if (fm) {
    for (const id of new Set([hot.id, buffer.id, 'fm', ...(wp ? ['wp', 'valve'] : []), ...(components['heat-source'] ? ['heat-source'] : [])])) {
      const b = components[id].bounds;
      components[id].routingAreas = [{ ...b }];
      for (const port of Object.values(components[id].ports)) if (port.stub)
        components[id].routingAreas.push({ ...port.stub });
    }
    for (const id of Object.keys(components).filter(id => id.startsWith('sensor-'))) {
      components[id].routingAreas = [{ x:-80, y:0, width:240, height:30 }];
    }
  }
  declarePortSides(components);
  // The standard renderer only routes an external module. The layout editor
  // can also route the pump alone or move tanks with no external pipes.
  const standardRouting = fm &&
    (!wp || ((c.wp.typ === 'luft' && !c.wp.quelle_ein && !c.wp.quelle_aus) &&
      c.wp.ventil_position !== 'vorlauf' && !c.wp.wmz && !c.wp.sg_ready &&
      String(c.name_wp ?? '').length <= 5 && String(c.text_wp_an ?? '').length <= 12 && String(c.text_wp_aus ?? '').length <= 12)) &&
    !hk && (!c.solar && !c.kamin && !c.zirkulationspumpe && !c.trinkwasser && !c.legionellen) &&
    !c.heizstab_oben && !c.heizstab_unten && (!(fm || wp) || String(c.hersteller ?? '').length <= 8) &&
    (!fm || String(c.name_fm ?? '').length <= 3) && c.fuehler.every(f => String(f.name ?? '').length <= 20) &&
    String(c.text_tw_kalt ?? '').length <= 20 && String(c.text_tw_warm ?? '').length <= 20;
  const list = c.verteiler?.anschluesse || c.heizkreise;
  const listIds = new Set();
  let invalidListIds = false;
  list.forEach((entry,i) => {
    const key = entry.layout_id ?? entry.id;
    if (key == null) return;
    if (!/^[a-zA-Z0-9_-]+$/.test(String(key)) || listIds.has(String(key))) invalidListIds = true;
    listIds.add(String(key));
    const prefix = c.verteiler ? 'distributor' : 'heating';
    const part = components[(c.verteiler ? 'distributor-slot-' : 'heating-circuit-') + i];
    part.layoutId = prefix + ':' + key;
    for (const edge of Object.values(connections)) if (edge.id.startsWith(prefix+'-') && edge.id.endsWith('-'+i))
      edge.layoutId = edge.id.slice(0,edge.id.lastIndexOf('-')) + ':' + key;
  });
  return { ...(invalidListIds ? {invalidListIds} : {}), components, junctions, connections, geometry: { yt, ro, bo, ru, bu, ym, heaterY },
    routingScope: { fm: standardRouting, layoutFm: true } };
}

// Ports with a proven alternative connector side (left/right). The alternative
// mirrors the drawn anchor and stub about the component's vertical centre line;
// the symbols of these components are symmetric. All other ports stay fixed.
const PORT_SIDES = {
  'hot-tank': ['fm-supply', 'fm-return', 'wp-supply', 'wp-return'], 'buffer-tank': ['lower-supply', 'lower-return'],
  tank: ['fm-supply', 'wp-supply', 'wp-return', 'lower-supply', 'lower-return'], fm: ['supply', 'return'],
  wp: ['lower-supply', 'return', 'return-lower', 'valve-supply'], valve: ['wp'],
};
// The valve symbol is asymmetric: its side port turns the whole symbol, so the
// top and bottom ports move with it.
const PORT_SIDE_SIBLINGS = { valve: { wp: ['upper', 'lower'] } };
function declarePortSides(components) {
  for (const [id, names] of Object.entries(PORT_SIDES)) for (const name of names) {
    const comp = components[id], port = comp?.ports[name];
    if (!port || !['left', 'right'].includes(port.direction)) continue;
    const width = comp.bounds.width, other = port.direction === 'left' ? 'right' : 'left';
    const siblings = (PORT_SIDE_SIBLINGS[id]?.[name] || []).filter((n) => comp.ports[n]);
    port.sides = {
      [port.direction]: { x: port.x, direction: port.direction, stub: port.stub, siblings: Object.fromEntries(siblings.map((n) => [n, comp.ports[n].x])) },
      [other]: { x: width - port.x, direction: other, stub: port.stub && { ...port.stub, x: width - port.stub.x - port.stub.width },
        siblings: Object.fromEntries(siblings.map((n) => [n, width - comp.ports[n].x])) },
    };
    port.side = port.direction;
  }
}
// Select one of a port's declared sides; anchor, stub, escape direction and
// routing area change together. Undeclared sides are rejected.
function setPortSide(model, reference, side) {
  const [id, name] = reference.split('.'), comp = model.components[id], port = comp?.ports[name], geometry = port?.sides?.[side];
  if (!geometry) return false;
  port.x = geometry.x; port.direction = geometry.direction; port.stub = geometry.stub && { ...geometry.stub }; port.side = side;
  for (const [name, x] of Object.entries(geometry.siblings || {})) comp.ports[name].x = x;
  if (comp.routingAreas) comp.routingAreas = [{ ...comp.bounds }, ...Object.values(comp.ports).filter((p) => p.stub).map((p) => ({ ...p.stub }))];
  return true;
}

function diagramModel(c) {
  const split = c.typ === 'getrennt', tt = c.typ === 'kombi' || c.typ === 'hygiene';
  const fm = !tt && !!(c.fm || c.zirkulationspumpe), wp = !!c.wp, hk = c.heizkreise.length > 0 || !!c.verteiler, weiche = hk && !!c.weiche;
  const yt = 40 + 310 * clamp(c.trennung, 35, 70) / 100, gap = split ? 32 : 18;
  const bo = yt - gap, ru = yt + gap, bu = 340, ym = (ru + 338) / 2;
  const fmHeater = split && !!c.heizstab_oben && !!(c.fm || c.zirkulationspumpe);
  const ro = fmHeater ? Math.min(70, bo - 54) : 70;
  const nominalHeaterY = (ro + bo) / 2;
  const heaterY = fmHeater && Math.abs(nominalHeaterY - (bo - 14)) < 18 ? (ro + bo - 14) / 2 : nominalHeaterY;
  const builder = createDiagramBuilder();
  const geometry = { split, tt, fm, wp, hk, weiche, yt, ro, bo, ru, bu, ym, heaterY };
  const { hot, buffer, tank } = buildTankSection(c, builder, geometry);
  buildAdditionalHeatSection(c, builder, geometry, buffer);
  buildSolarSection(c, builder, buffer);
  buildFreshWaterSection(builder, geometry, hot, tank);
  buildHeatPumpSection(c, builder, geometry, tank);
  buildDomesticWaterSection(c, builder, geometry, hot);
  buildHeatSourceSection(c, builder, geometry);
  buildHeatingCircuitsSection(c, builder, geometry, tank);
  return finishDiagramModel(c, builder, geometry, hot, buffer);
}
function diagramPort(model, reference) {
  if (model.junctions[reference]) return model.junctions[reference];
  const [id, name] = reference.split('.'), component = model.components[id], port = component && component.ports[name];
  if (!port) throw new Error(`Unknown port: ${reference}`);
  return { x: component.origin.x + port.x, y: component.origin.y + port.y };
}
function diagramStub(model, reference) {
  const [id, name] = reference.split('.'), component = model.components[id], port = component && component.ports[name];
  if (!port || !port.stub) throw new Error(`Unknown stub: ${reference}`);
  const r = port.stub;
  return [component.origin.x + r.x, component.origin.y + r.y, r.width, r.height];
}

/* ---------- Experimentelles Layout (versteckte Kartenoption layout_editor_beta) ----------
 * Format (docs/layout-editor-beta.md):
 *   layout: { version: 2, components: { <id>: { x, y } }, ports: { '<id>.<port>': { mode: 'auto' | 'manual', side } } }
 * Components use absolute SVG origins; only deviations are stored. Ports default
 * to `auto`. Without `layout_editor_beta: true` a saved layout is ignored and
 * rendering is unchanged. First scope: configurations whose fresh-water pipes
 * the router already covers. */
const LAYOUT_LABELS = {
  de: { manifolds: 'Verteiler und Heizkreise', separator: 'Hydraulische Weiche', tanks: 'Beide Speicher', tank: 'Speicher', 'hot-tank': 'Warmwasserspeicher', 'buffer-tank': 'Pufferspeicher', fm: 'Frischwassermodul', wp: 'Wärmepumpe', valve: 'Umschaltventil', 'heat-source': 'Wärmequelle', 'additional-heat': 'Zusatzwärme', 'solar-collector': 'Solarkollektor' },
  en: { manifolds: 'Manifold and circuits', separator: 'Hydraulic separator', tanks: 'Both tanks', tank: 'Tank', 'hot-tank': 'Hot-water tank', 'buffer-tank': 'Buffer tank', fm: 'Fresh water module', wp: 'Heat pump', valve: 'Diverter valve', 'heat-source': 'Heat source', 'additional-heat': 'Additional heat', 'solar-collector': 'Solar collector' },
};
// Absolute bound for saved positions: only catches absurd values (typos), so
// components can be parked far out while others are placed.
const LAYOUT_LIMIT = 5000;
const LAYOUT_NOTICE_CODES = ['duplicate-id', 'legacy-version', 'unsupported-version', 'invalid-layout', 'unknown-id', 'unknown-port', 'invalid-position', 'invalid-mode', 'invalid-side', 'out-of-range'];
// Route only the pipe groups present in the model.
const fmRouteIds = model => model.components.fm ? ['fm-supply', 'fm-return'] : [];
const wpPrimaryIds = (model) => ['wp-upper-supply', 'wp-lower-supply', 'wp-upper-return', 'wp-lower-return', ...(model.connections['wp-valve-supply'] ? ['wp-valve-supply', ...(model.connections['wp-return'] ? ['wp-return'] : [])] : ['wp-valve-return'])];
function layoutKeys(c, model) {
  if (!model.routingScope?.layoutFm) return [];
  return [...(c.typ === 'getrennt' ? ['hot-tank', 'buffer-tank', 'tanks'] : ['tank']), ...(model.components.fm ? ['fm'] : []),
    ...(c.wp ? ['wp', 'valve'] : []), ...(model.components['heat-source'] ? ['heat-source'] : []),
    ...(model.components.manifolds ? ['manifolds'] : []), ...(model.components.separator ? ['separator'] : []),
    ...(model.components['additional-heat'] ? ['additional-heat'] : []), ...(model.components['solar-collector'] ? ['solar-collector'] : [])];
}
function layoutComponentIds(c, key) { return key === 'tanks' ? ['hot-tank', 'buffer-tank'] : [key]; }
const layoutObject = (value) => !!value && typeof value === 'object' && !Array.isArray(value);
// Validate a saved layout against the model. Returns { components, ports } or { status, code }.
function parseLayout(c, model) {
  const layout = c.layout, fail = (status, code) => ({ status, code });
  if (!layoutObject(layout)) return fail('invalid', 'invalid-layout');
  if (layout.version === 1) return fail('invalid', 'legacy-version');
  if (layout.version !== 2) return fail('invalid', 'unsupported-version');
  if (Object.keys(layout).some((k) => !['version', 'components', 'ports'].includes(k))) return fail('invalid', 'invalid-layout');
  if (model.invalidListIds) return fail('invalid', 'duplicate-id');
  const movable = new Set(layoutKeys(c, model).flatMap((k) => layoutComponentIds(c, k)));
  const components = {}, ports = {};
  if (layout.components !== undefined && !layoutObject(layout.components)) return fail('invalid', 'invalid-layout');
  // A stored member ID anchors the whole group to that member's position.
  // Resolve it after list reordering, before translating the rail and its children.
  let railAnchor = false;
  for (const [key, value] of Object.entries(layout.components || {})) {
    const member = Object.values(model.components).find(b => b.layoutId === key);
    const id = member ? 'manifolds' : key;
    if (!Object.hasOwn(model.components,id)) return fail('invalid', 'unknown-id');
    if (!movable.has(id)) return fail('unsupported', 'unsupported-configuration');
    if (id === 'manifolds') {
      if (railAnchor) return fail('invalid', 'invalid-layout');
      railAnchor = true;
    }
    if (!layoutObject(value) || !isNum(value.x) || !isNum(value.y)) return fail('invalid', 'invalid-position');
    const base = model.components[id].baseOrigin, anchor = member?.baseOrigin ?? base;
    const x = Math.round(Number(value.x)) + base.x - anchor.x;
    const y = Math.round(Number(value.y)) + base.y - anchor.y;
    if ([x,y,value.x,value.y].some(n => Math.abs(n) > LAYOUT_LIMIT)) return fail('invalid', 'out-of-range');
    if (x !== base.x || y !== base.y) components[id] = { x, y };
  }
  if (layout.ports !== undefined && !layoutObject(layout.ports)) return fail('invalid', 'invalid-layout');
  for (const [ref, value] of Object.entries(layout.ports || {})) {
    const [id, name] = ref.split('.'), port = model.components[id]?.ports[name];
    if (!port?.sides || !movable.has(id)) return fail('invalid', 'unknown-port');
    if (!layoutObject(value) || !['auto', 'manual'].includes(value.mode)) return fail('invalid', 'invalid-mode');
    if (value.mode === 'manual' && !port.sides[value.side]) return fail('invalid', 'invalid-side');
    if (value.mode === 'manual') ports[ref] = value.side;
  }
  return { components, ports };
}
// Painted areas that must not overlap between independently moved groups.
const LAYOUT_MARGIN = 6;
function layoutCollision(c, model) {
  const margin = LAYOUT_MARGIN, boxes = [];
  const groupOf = (id) => { let b = model.components[id]; while (b.parent) b = model.components[b.parent]; return b.id; };
  for (const [id, b] of Object.entries(model.components)) {
    if (b.boundary) continue;
    const group = groupOf(id);
    boxes.push({ group, id, x: b.origin.x + b.bounds.x, y: b.origin.y + b.bounds.y, width: b.bounds.width, height: b.bounds.height });
    for (const p of Object.values(b.ports)) if (p.stub) boxes.push({ group, id, x: b.origin.x + p.stub.x, y: b.origin.y + p.stub.y, width: p.stub.width, height: p.stub.height });
  }
  for (const area of model.heatingAreas || []) boxes.push({ ...area, group:groupOf(area.owner), id:area.owner });
  const fm = model.components.fm, boundary = model.components['domestic-boundary'];
  if (boundary) {
    const group = boundary.parent, device = model.components[group];
    const bx = boundary.origin.x, by = boundary.origin.y, bw = boundary.bounds.width;
    // The domestic connections move with the module or integrated tank.
    boxes.push({ group, id: 'domestic', x: bx - 60, y: by - 4, width: bw + 120, height: 20 });
    boxes.push({ group, id: 'domestic', x: bx - 5, y: by, width: 10, height: device.origin.y - by });
    boxes.push({ group, id: 'domestic', x: bx + bw - 5, y: by, width: 10, height: device.origin.y - by });
  }
  if (c.fuehler.length) {
    const d = model.legendOffset || { x: 0, y: 0 };
    boxes.push({ group: fm ? 'fm' : 'legend', id: 'legend', x: 362 + d.x, y: 112 + d.y, width: 88, height: 24 });
  }
  // The first overlapping pair, as { a, b } with box ids and groups; null if clear.
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (a.group !== b.group && a.x < b.x + b.width + margin && b.x < a.x + a.width + margin && a.y < b.y + b.height + margin && b.y < a.y + a.height + margin)
      return { a: { id: a.id, group: a.group }, b: { id: b.id, group: b.group } };
  }
  return null;
}
// Readable name of a collision box, e.g. "Fühlerplatte am Pufferspeicher".
function layoutPartName(part, de) {
  const names = LAYOUT_LABELS[de ? 'de' : 'en'], owner = names[part.group] || part.group;
  if (part.id.startsWith('sensor-')) return de ? `Fühlerplatte am ${owner}` : `sensor plate of the ${owner.toLowerCase()}`;
  if (/-heater$/.test(part.id)) return de ? `Heizstab im ${owner}` : `heater of the ${owner.toLowerCase()}`;
  if (part.id === 'tank-feet') return de ? `Füße am ${owner}` : `feet of the ${owner.toLowerCase()}`;
  if (part.id === 'legend') return de ? 'Temperaturlegende' : 'temperature legend';
  if (part.id === 'domestic') return de ? 'Trinkwasser-Anschlüsse' : 'domestic water connections';
  return owner;
}
// Content bounds of a moved layout: components, domestic labels, legend and pipes.
function layoutViewBox(model, routes, legend, legionella = false) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const add = (x, y, width = 0, height = 0) => { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x + width); maxY = Math.max(maxY, y + height); };
  for (const b of Object.values(model.components)) if (!b.boundary) add(b.origin.x + b.bounds.x, b.origin.y + b.bounds.y, b.bounds.width, b.bounds.height);
  for (const area of model.heatingAreas || []) add(area.x, area.y, area.width, area.height);
  const boundary = model.components['domestic-boundary'];
  if (boundary) add(boundary.origin.x - 60, boundary.origin.y - 8, boundary.bounds.width + 120, 22);
  const d = model.legendOffset || { x: 0, y: 0 };
  if (legend) add(362 + d.x, 112 + d.y, 88, 24);
  if (legionella) {
    const tank = model.components['hot-tank'] || model.components.tank;
    if (tank) add((model.components['domestic-inner'] ? 226 : 80) + tank.origin.x - tank.baseOrigin.x,
      -26 + tank.origin.y - tank.baseOrigin.y, 120, 16);
  }
  for (const route of Object.values(routes || {})) for (const p of route.points || []) add(p.x - 6, p.y - 6, 12, 12);
  const pad = 14;
  return { minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad };
}
// Returns { status: 'none' | 'applied' | 'invalid' | 'unsupported', code?, model? }.
// User-facing reason why a saved layout is not drawn (card notice and editor).
function layoutNotice(code, de) {
  const shown = de ? ' Die Standardansicht wird angezeigt.' : ' The standard diagram is shown.';
  if (code === 'duplicate-id') return (de ? 'Heizkreis- und Verteiler-IDs müssen eindeutig sein.' : 'Circuit and distributor IDs must be unique.') + shown;
  if (code === 'legacy-version') return (de ? 'Das gespeicherte Layout hat das alte Format (Version 1) und wird nicht mehr unterstützt. Im Editor „Zurücksetzen“ wählen und neu anordnen.' : 'The saved layout uses the old format (version 1), which is no longer supported. Choose “Reset” in the editor and arrange again.') + shown;
  if (code === 'unsupported-version') return (de ? 'Diese Layout-Version wird nicht unterstützt.' : 'This layout version is not supported.') + shown;
  if (['invalid-layout', 'unknown-id', 'unknown-port', 'invalid-position', 'invalid-mode', 'invalid-side', 'out-of-range'].includes(code))
    return (de ? `Das gespeicherte Layout enthält einen ungültigen Eintrag (${code}).` : `The saved layout contains an invalid entry (${code}).`) + shown;
  return (de ? 'Die gespeicherte Anordnung kann mit dieser Anlage derzeit nicht dargestellt werden.' : 'The saved arrangement cannot currently be displayed for this system.') + shown;
}
// Rank complete, compiled batches. Prioritise avoiding a run around an
// entire component, even if several other pipes become a little longer.
// Count each bridge once and ignore intermediate collinear escape points.
function layoutRouteCost(routes) {
  let score = 0, worst = 0, longest;
  for (const [id, r] of Object.entries(routes)) {
    const points = r.points.slice();
    normalizeDirectedPolyline(points, []);
    const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    let length = 0;
    for (let i = 1; i < points.length; i++) length += distance(points[i - 1], points[i]);
    const excess = length - distance(points[0], points.at(-1));
    if (excess > worst) { worst = excess; longest = id; }
    score += length + 20 * (points.length - 2) + 60 * r.crossings.filter(c => c.bridge).length;
  }
  return { score: score + worst, detour: worst > 400, longest };
}
function cheaperLayout(a, b) {
  return a.detour === b.detour ? a.score < b.score : !a.detour;
}
// Recompile the connected branches with the primary pipes so every crossing
// receives a single paint order. Only named tees can join a primary run.
function compileLayoutBranches(model, routes) {
  const edges = model.connections, parts = model.components, at = ref => diagramPort(model, ref);
  const batch = [], obstacles = [];
  for (const b of Object.values(parts)) for (const area of b.routingAreas || [])
    obstacles.push({ owner:b.id, x:b.origin.x+area.x, y:b.origin.y+area.y, width:area.width, height:area.height });
  obstacles.push(...(model.heatingAreas || []));
  // The compiler checks curves and crossings. Check straight strokes here,
  // allowing only an outward lead at the two connected devices.
  const owner = ref => {
    let b = parts[ref.split('.')[0]];
    while (b?.parent) b = parts[b.parent];
    return b?.id;
  };
  const clear = ({id, points}) => {
    const {from, to} = edges[id];
    for (const [ref,p,q] of [[from, points[0], points[1]], [to, points.at(-1), points.at(-2)]]) {
      const [key, name] = ref.split('.');
      const dir = parts[key]?.ports[name]?.direction;
      if (!q || (dir && !{left:q.x<p.x, right:q.x>p.x, top:q.y<p.y, bottom:q.y>p.y}[dir])) return false;
    }
    for (let i=1; i<points.length; i++) {
      const p = points[i-1], q = points[i];
      for (const rect of obstacles) {
        const root = owner(rect.owner);
        if ((i === 1 && root === owner(from)) || (i === points.length-1 && root === owner(to))) continue;
        if (Math.max(p.x,q.x) >= rect.x-5 && Math.min(p.x,q.x) <= rect.x+rect.width+5 &&
            Math.max(p.y,q.y) >= rect.y-5 && Math.min(p.y,q.y) <= rect.y+rect.height+5) return false;
      }
    }
    return true;
  };
  const compile = radius => {
    const blocked = batch.find(r => !routes[r.id] && !clear(r));
    return blocked ? { status:'failed', code:'pipe-obstacle', connectionIds:[blocked.id] }
      : compilePipeRoutes(batch, {obstacles, radius});
  };
  const add = (id, points) => {
    const edge = edges[id];
    const nodes = [edge.from, ...edge.via, edge.to].map(ref => ({ref, x:at(ref).x, y:at(ref).y}));
    points = points.map(({x,y}) => ({x,y})).filter((p,i,a) => !i || p.x!==a[i-1].x || p.y!==a[i-1].y);
    normalizeDirectedPolyline(points, []);
    batch.push({id, points, nodes, role:id.includes('supply') ? 'supply' : 'neutral'});
  };
  if (parts['solar-collector']) {
    const a = at(edges['solar-supply'].from), b = at(edges['solar-supply'].to);
    const id = parts['solar-pump'] ? 'solar-return-tank' : 'solar-return';
    const c = at(edges[id].from), d = at(edges[id].to);
    const bottom = Math.max(b.y+30, d.y+24, a.y+24, parts['additional-heat'] ? parts['additional-heat'].origin.y+436 : 0);
    const right = a.x > b.x;
    const u = bottom + (right ? 24 : 0), v = bottom + (right ? 0 : 24);
    add('solar-supply',[a,{x:a.x,y:u},{x:b.x,y:u},b]);
    add(id,[c,{x:c.x,y:v},{x:d.x,y:v},d]);
  }
  if (parts.separator) {
    const a = at('separator.secondary-supply'), b = at('manifold-primary-supply');
    const d = at('manifold-primary-return'), e = at('separator.secondary-return');
    const sx = Math.max(a.x+20,b.x), rx = Math.max(sx+20,d.x);
    add('separator-supply',[a,{x:sx,y:a.y},{x:sx,y:b.y},b]);
    add('separator-return',[d,{x:rx,y:d.y},{x:rx,y:e.y},e]);
  }
  if (parts.manifolds && parts.wp) {
    for (const [id,ref,reverse] of [['wp-lower-supply','supply-tee',true],['wp-lower-return','return-tee',false]]) {
      const ps = routes[id].points.slice();
      normalizeDirectedPolyline(ps, []);
      if (reverse) ps.reverse();
      const [a,b] = ps, j = model.junctions[ref];
      if (a.y !== b.y || Math.abs(b.x-a.x) < 24)
        return { status:'failed', code:'tee-clearance', connectionIds:[id] };
      j.x = a.x + Math.sign(b.x-a.x)*Math.min(reverse ? (parts.separator ? 98 : 100) : (parts.fm ? 44 : 34), Math.abs(b.x-a.x)-12);
      j.y = a.y;
      edges[id].via = [ref];
    }
  }
  for (const [id,r] of Object.entries(routes)) add(id,r.points);
  if (!parts.manifolds) return compile(8);
  const a = at(edges['hk-supply'].from), b = at(edges['hk-supply'].to);
  const d = at(edges['hk-return'].from), e = at(edges['hk-return'].to);
  const y = Math.max(e.y+24,a.y+24);
  let failure;
  // Try parallel return lanes between the supply tee and separator.
  const gaps = parts.separator && parts.wp ? [26,22,18,36] : [22];
  for (const gap of gaps) for (const offset of [0,24,48,72,96]) {
    const count = batch.length;
    const x = parts.separator ? b.x-50 : b.x, z = parts.separator ? d.x-gap : d.x;
    const sx = parts.wp ? a.x : x+offset, rx = parts.wp ? e.x : z+offset;
    const turn = parts.separator ? b.y : b.y-24;
    const channel = parts.wp && !parts.separator ? Math.min(sx,z-22) : sx;
    const bend = e.y-22;
    add('hk-supply',[a,{x:sx,y:a.y},...(channel===sx ? [] : [{x:sx,y:bend},{x:channel,y:bend}]),{x:channel,y:turn},{x:b.x,y:turn},b]);
    add('hk-return',[d,{x:z,y:d.y},{x:z,y:y+offset},{x:rx,y:y+offset},{x:rx,y:e.y},e]);
    const compiled = compile(5);
    if (compiled.status === 'routed') return compiled;
    failure ??= compiled;
    batch.length = count;
  }
  return failure;
}
function layoutDiagramModel(c) {
  const base = diagramModel(c), parsed = parseLayout(c, base);
  if (parsed.status) return parsed;
  if (!Object.keys(parsed.components).length && !Object.keys(parsed.ports).length) return { status: 'none' };
  // Ports in `auto` take the sides facing their partner. The other variant is
  // only tried when module and tank overlap horizontally (no clear facing
  // side) or the facing sides fail; the shorter routed variant wins.
  let best = null, failure = null, detail = null;
  // With a heat pump the router requires the complete primary batch.
  const routingIds = [...fmRouteIds(base), ...(c.wp ? wpPrimaryIds(base) : []),
    ...(c.wp && ['sole', 'wasser'].includes(c.wp.typ) ? ['source-in', 'source-out'] : []),
    ...Object.values(base.connections).filter(edge => edge.routingPolicy === 'external' && !['fm-supply', 'fm-return', ...wpPrimaryIds(base), 'source-in', 'source-out'].includes(edge.id)).map(edge => edge.id)];
  const evaluate = (model) => {
    const meter = model.components['wp-meter'];
    if (meter) meter.boundary = true;
    const overlap = layoutCollision(c, model);
    if (overlap) { if (!failure) { failure = 'collision'; detail = overlap; } return; }
    const routes = routeDiagramConnections(model, routingIds.filter(id => !id.startsWith('hk-') && !id.startsWith('solar-')));
    if (Object.values(routes).every(r => r.status === 'routed') && (model.components.manifolds || model.components['solar-collector'])) {
      const joined = compileLayoutBranches(model, routes);
      if (joined.status !== 'routed') {
        if (!failure) { failure = joined.code; detail = { related: joined.connectionIds }; }
        return;
      }
      for (const [id, route] of Object.entries(joined.routes))
        routes[id] = { ...route, status:'routed', paintOrder:joined.paintOrder.indexOf(id) };
    }
    const bad = Object.values(routes).find((r) => r.status !== 'routed');
    if (bad) { failure ??= bad.code || bad.reason; detail ??= { route: Object.keys(routes).find(id => routes[id] === bad), related: bad.connectionIds }; return; }
    const cost = layoutRouteCost(routes);
    if (cost.detour && (model.connections['wp-valve-supply'] || base.geometry.yt >= 226)) { failure = 'detour'; detail = { route: cost.longest }; return; }
    if (meter) {
      const pipe = routes['wp-upper-supply'], points = pipe.points.slice();
      normalizeDirectedPolyline(points, []);
      meter.boundary = false;
      const j = model.junctions['wp-meter-point'];
      let placed = false;
      for (let i = 1; i < points.length && !placed; i++) {
        const a = points[i-1], b = points[i], length = Math.abs(b.x-a.x)+Math.abs(b.y-a.y);
        for (let n = 22; n <= length-22; n += 5) {
          meter.origin.x = a.x + Math.sign(b.x-a.x)*n - 6; meter.origin.y = a.y + Math.sign(b.y-a.y)*n - 6;
          if (pipe.crossings.some(k => Math.hypot(k.point.x-j.x,k.point.y-j.y)<20)) continue;
          // Reserve the entire value and unit independently of the live reading.
          const positions = a.x === b.x ? [[-60,-5],[12,-5]] : [[-24,-22],[-24,12]];
          for (const [dx,dy] of positions) {
            const x = j.x+dx, y = j.y+dy;
            const blocked = Object.values(routes).some(r => r.points.some((p,i,ps) => i &&
              Math.max(p.x,ps[i-1].x) >= x-5 && Math.min(p.x,ps[i-1].x) <= x+53 &&
              Math.max(p.y,ps[i-1].y) >= y-5 && Math.min(p.y,ps[i-1].y) <= y+15));
            if (blocked) continue;
            const left = Math.min(-6,dx), top = Math.min(-6,dy);
            meter.bounds = { x:left+6, y:top+6, width:Math.max(6,dx+48)-left, height:Math.max(6,dy+10)-top };
            if (layoutCollision(c, model)) continue;
            meter.label = { x:300+dx+48, y:100+dy+8 };
            placed = true; break;
          }
          if (placed) break;
        }
      }
      if (!placed) { failure ??= 'meter-clearance'; return; }
      model.connections['wp-upper-supply'].via.push(j.id);
    }
    model.layoutRoutes = routes;   // reused by the renderer
    if (!best || cheaperLayout(cost, best.cost)) best = { model, cost };
  };
  const preferred = layoutVariant(c, parsed, {});
  if (preferred.components.wp &&
      (!preferred.components.fm || preferred.fmLeft === preferred.wpLeft)) {
    for (const plan of layoutPlans(preferred, parsed.components.valve)) {
      // Moving the valve above the pump adds a loop or swaps its outlets.
      // Only explore this family if the parallel channels did not fit.
      if (plan.valveSide && best && !best.cost.detour) continue;
      evaluate(layoutVariant(c, parsed, { plan }));
    }
  }
  if (!best || best.cost.detour) evaluate(preferred);
  // At high splits the lowered pump can block both parallel lanes.
  // Try a higher side connector within the housing before giving up.
  if (!best && preferred.components.wp?.ports['lower-supply'] && !parsed.components.valve && base.geometry.yt >= 226) {
    for (const height of [32, 54, 18]) {
      const shifted = layoutVariant(c, parsed, { height });
      for (const plan of layoutPlans(shifted)) {
        evaluate(layoutVariant(c, parsed, { height, plan }));
        if (best) break;
      }
      if (best) break;
      evaluate(shifted);
      if (best) break;
    }
  }
  const hot = preferred.components[c.typ === 'getrennt' ? 'hot-tank' : 'tank'];
  const overlaps = (id) => { const b = preferred.components[id]; return !!b && b.origin.x < hot.origin.x + hot.bounds.width && hot.origin.x < b.origin.x + b.bounds.width; };
  // Only an ambiguous side (module or heat pump above/below the tank) tries
  // the other side; pipes around the far side of a tank are not offered.
  const fmFlip = overlaps('fm'), wpFlip = !!c.wp && overlaps('wp');
  if (fmFlip) evaluate(layoutVariant(c, parsed, { fm: !preferred.fmLeft }));
  if (wpFlip) evaluate(layoutVariant(c, parsed, { wp: !preferred.wpLeft }));
  if (fmFlip && wpFlip) evaluate(layoutVariant(c, parsed, { fm: !preferred.fmLeft, wp: !preferred.wpLeft }));
  return best ? { status: 'applied', model: best.model } : { status: 'unsupported', code: failure, ...(detail ? { detail } : {}) };
}
// One candidate model. Without a choice in `flip`, auto ports face their
// partner: fm and tank fm ports each other, heat pump and tank heat-pump
// ports each other, and the valve's side port the heat pump.
function layoutVariant(c, parsed, flip) {
  const model = diagramModel(c);
  for (const [id, p] of Object.entries(parsed.components)) Object.assign(model.components[id].origin, p);
  // Legacy collector and flue bounds leave only three units between them.
  // Reserve clearance for the solar loop when opening an existing installation.
  const collector = model.components['solar-collector'];
  if (collector && model.components['additional-heat'] && !parsed.components['solar-collector'])
    collector.origin.x = Math.min(collector.origin.x, model.components['additional-heat'].origin.x - collector.bounds.width - 20);
  // Inline meters are placed on a straight run of the final supply.
  if (model.components['wp-meter']) model.connections['wp-upper-supply'].via = [];
  // Without its own position the valve stays between heat pump and tanks: it
  // follows the heat pump horizontally to its tank-facing side and stays at the
  // height of the tank returns it connects.
  const pump = model.components.wp, valve = model.components.valve;
  // Valve in the supply (layouts only): the heat pump feeds the valve from its
  // side outlet at the height of the buffer supply, like the lower supply of
  // the return variant, instead of over the top.
  const supplyValve = !!model.connections['wp-valve-supply'];
  if (supplyValve) {
    const y = model.geometry.ru - pump.baseOrigin.y;
    pump.ports['valve-supply'] = { id: 'valve-supply', x: -4, y, direction: 'left', medium: 'heating-water', role: 'supply', stub: { x: -8, y: y - 6, width: 10, height: 12 }, canonicalSide: 'left' };
    declarePortSides({ wp: pump });
    model.connections['wp-valve-supply'].from = 'wp.valve-supply';
  }
  if (pump && valve && (parsed.components.wp || flip.plan) && !parsed.components.valve) {
    const tank = model.components[c.typ === 'getrennt' ? 'hot-tank' : 'tank'];
    // In the supply the straight feed needs less room, leaving more for the
    // pipes between valve and tanks.
    const gap = supplyValve ? 40 : pump.baseOrigin.x - (valve.baseOrigin.x + valve.bounds.width);
    const left = pump.origin.x + pump.bounds.width / 2 < tank.origin.x + tank.bounds.width / 2;
    valve.origin.x = left ? pump.origin.x + pump.bounds.width + gap : pump.origin.x - gap - valve.bounds.width;
    valve.origin.y = valve.baseOrigin.y + tank.origin.y - tank.baseOrigin.y;
    if (supplyValve) valve.origin.y = pump.origin.y + pump.ports['valve-supply'].y - valve.ports.wp.y;
    if (flip.plan) Object.assign(valve.origin, flip.plan.valve);
  }
  model.layoutRouting = true;
  const rail = model.components.manifolds;
  if (rail) {
    for (const part of Object.values(model.components)) {
      if (/^heating-circuit-/.test(part.id)) {
        part.origin.x += rail.origin.x - rail.baseOrigin.x;
        part.origin.y += rail.origin.y - rail.baseOrigin.y;
        part.parent = rail.id;
      }
    }
    const sep = model.components.separator;
    if (sep && !parsed.components.separator) {
      // Leave room for the return bridge beside the source pipes.
      sep.origin.x += rail.origin.x - rail.baseOrigin.x - (model.components['heat-source'] ? 6 : 0);
      sep.origin.y += rail.origin.y - rail.baseOrigin.y;
    }
    const rows = c.heizkreise.map(h => ({ typ:h.typ, zeilen:[h.vorlauf || h.vorlauf_soll, h.raum, h.wmz].filter(Boolean) }));
    model.heatingAreas = [...resolveHeatingGeometry(model).bodies, ...resolveHeatingEndpointGeometry(model, rows),
      ...(c.verteiler ? resolveDistributorGeometry(model, c.verteiler.anschluesse) : [])];
    if (!sep) {
      model.connections['hk-supply'].endDirection = 'top';
      model.connections['hk-return'].startDirection = 'top';
    }
    if (pump) {
      // Attach tees to the straight tank-side legs after primary routing.
      model.connections['wp-lower-supply'].via = [];
      model.connections['wp-lower-return'].via = [];
      model.connections['hk-supply'].startDirection = 'bottom';
      model.connections['hk-return'].endDirection = 'bottom';
    }
  }
  if (!model.components.fm) {
    for (const id of ['tank', 'hot-tank', 'buffer-tank', 'wp', 'valve', 'heat-source']) {
      const b = model.components[id];
      if (b) b.routingAreas = [{ ...b.bounds }, ...Object.values(b.ports).filter(p => p.stub).map(p => ({ ...p.stub }))];
    }
  }
  // The heat source belongs to the heat pump: without its own position it moves
  // along (same offset), keeping the pipes between them straight.
  const sourcePart = model.components['heat-source'], pumpPart = model.components.wp;
  if (sourcePart && pumpPart && parsed.components.wp && !parsed.components['heat-source']) {
    sourcePart.origin.x = sourcePart.baseOrigin.x + pumpPart.origin.x - pumpPart.baseOrigin.x;
    sourcePart.origin.y = sourcePart.baseOrigin.y + pumpPart.origin.y - pumpPart.baseOrigin.y;
  }
  if (sourcePart) for (const id of ['source-in', 'source-out']) model.connections[id].routingPolicy = 'external';
  const split = c.typ === 'getrennt', fm = model.components.fm, hot = model.components[split ? 'hot-tank' : 'tank'];
  const center = (b) => b.origin.x + b.bounds.width / 2, fmCenter = fm ? center(fm) : Infinity, wp = model.components.wp;
  model.fmLeft = flip.fm ?? fmCenter < center(hot);          // tank fm ports on the left
  model.wpLeft = wp ? flip.wp ?? center(wp) < center(hot) : false;   // tank heat-pump ports on the left
  const auto = (id, name) => id === 'fm' ? (model.fmLeft ? 'right' : 'left')
    : id === 'wp' ? (model.wpLeft ? 'right' : 'left')
    : id === 'valve' ? parsed.ports[`${id}.${name}`] ?? flip.plan?.valveSide ?? (center(wp) < center(model.components.valve) ? 'left' : 'right')
    : name.startsWith('fm-') ? (model.fmLeft ? 'left' : 'right') : (model.wpLeft ? 'left' : 'right');
  for (const [id, comp] of Object.entries(model.components)) for (const [name, port] of Object.entries(comp.ports)) {
    if (!port.sides) continue;
    const ref = `${id}.${name}`;
    setPortSide(model, ref, parsed.ports[ref] || auto(id, name));
  }
  if (flip.height) {
    const port = wp.ports['lower-supply'];
    port.stub.y += flip.height - port.y;
    port.y = flip.height;
    wp.routingAreas = [{ ...wp.bounds }, ...Object.values(wp.ports).filter(p => p.stub).map(p => ({ ...p.stub }))];
  }
  // At low tank splits the heater terminal blocks one of the two port
  // escapes. Spread the stubs vertically for the automatic layout only.
  if (split && pump && model.components['upper-heater'] && !Object.keys(parsed.ports).length) {
    const supply = hot.ports['wp-supply'], ret = hot.ports['fm-return'] || hot.ports['wp-return'];
    const room = 11 + 13 + 1; // terminal half height, clearance and margin
    if (ret.y - supply.y < room * 2) {
      const shift = (port, y) => {
        for (const side of Object.values(port.sides)) side.stub.y += y - port.y;
        port.stub.y += y - port.y;
        port.y = y;
      };
      shift(supply, ret.y - room * 2);
      if (fm) shift(hot.ports['fm-supply'], Math.min(hot.ports['fm-supply'].y, supply.y - 20));
      hot.routingAreas = [{ ...hot.bounds }, ...Object.values(hot.ports).filter(p => p.stub).map(p => ({ ...p.stub }))];
      const heater = model.components['upper-heater'];
      heater.origin.y = hot.origin.y + ret.y - room - 13;
    }
  }
  // Heaters sit inside their tank; only the terminal box protrudes on the
  // right (x 198..214 around the heater axis), which pipes must avoid.
  for (const id of ['upper-heater', 'lower-heater']) if (model.components[id]) model.components[id].routingAreas = [{ x: 92, y: 2, width: 16, height: 22 }];
  // Sensor plates block only their painted plate and connector line. They sit
  // on the tank side with fewer module ports; on the buffer, away from the
  // module. A tank with a heater keeps them on the left (the heater is right).
  for (const [id, b] of Object.entries(model.components)) {
    if (!id.startsWith('sensor-')) continue;
    const tank = model.components[b.parent], sides = Object.values(tank.ports).filter((p) => p.sides).map((p) => p.side);
    const heater = Object.values(model.components).some((h) => /-heater$/.test(h.id) && h.parent === tank.id);
    const right = !heater && (sides.length ? sides.filter((s) => s === 'left').length > sides.filter((s) => s === 'right').length
      : fmCenter < tank.origin.x + tank.bounds.width / 2);
    const dx = right ? tank.origin.x + tank.bounds.width - b.origin.x : 0;   // right plates start at the tank edge
    if (right) { b.side = 'right'; b.bounds = { ...b.bounds, x: dx }; }
    b.routingAreas = [{ x: dx - 1, y: 0, width: 76, height: 30 }];
  }
  for (const b of Object.values(model.components)) if (!b.boundary && /^(additional-|solar-)/.test(b.id) && !['solar-exchanger', 'additional-meter'].includes(b.id) && !b.routingAreas)
    b.routingAreas = [{ ...b.bounds }, ...Object.values(b.ports).filter(p => p.stub).map(p => ({ ...p.stub }))];
  // Valve in the supply: the heat pump feeds the valve, which is routed like
  // the other primary pipes.
  if (model.connections['wp-valve-supply']) {
    model.connections['wp-valve-supply'].routingPolicy = 'external';
    // A buffer above the hot-water tank takes the valve's upper outlet, so
    // both supplies leave the valve towards their tank without turning back.
    const at = (ref) => { const [id, name] = ref.split('.'), b = model.components[id]; return b.origin.y + b.ports[name].y; };
    const k = model.connections;
    if (split && at(k['wp-lower-supply'].to) < at(k['wp-upper-supply'].to)) {
      k['wp-upper-supply'].from = 'valve.lower'; k['wp-lower-supply'].from = 'valve.upper';
      model.valveSwapped = true;
    }
    // Combined returns: both tank returns end at a junction in front of the
    // heat pump return port, each arriving from its own side; one more pipe
    // joins the junction to the port.
    const junction = model.junctions['return-junction'];
    if (junction) {
      const port = model.components.wp.ports.return, origin = model.components.wp.origin, toward = port.direction === 'left' ? 'right' : 'left';
      // In front of the port, or the nearest place beside it where both tank
      // returns can arrive on free legs (the valve usually sits just above the
      // port). Each return prefers to arrive from its own tank's side.
      const vectors = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] };
      // Painted areas and the first 24 units in front of every port.
      const areas = Object.values(model.components).flatMap((b) => [...(b.routingAreas || []).map((r) => ({ x: b.origin.x + r.x, y: b.origin.y + r.y, width: r.width, height: r.height })),
        ...(b.routingAreas ? Object.values(b.ports).filter((q) => vectors[q.direction] && q !== port).map((q) => {
          const x = b.origin.x + q.x, y = b.origin.y + q.y, [dx, dy] = vectors[q.direction];
          return { x: Math.min(x, x + dx * 24), y: Math.min(y, y + dy * 24), width: Math.abs(dx * 24), height: Math.abs(dy * 24) };
        }) : [])]);
      const clear = (x0, y0, x1, y1) => areas.every((r) => Math.max(x0, x1) < r.x - 20 || Math.min(x0, x1) > r.x + r.width + 20 || Math.max(y0, y1) < r.y - 20 || Math.min(y0, y1) > r.y + r.height + 20);
      const px = origin.x + port.x, py = origin.y + port.y, sign = port.direction === 'left' ? -1 : 1, away = port.direction;
      const end = (id) => { const [owner, name] = model.connections[id].from.split('.'), b = model.components[owner]; return b.origin.y + b.ports[name].y; };
      const choose = (x, y) => {
        if (!clear(x, y, x, y)) return null;
        // With the module on the far side the tee moves toward the
        // tank. Reserve the actual 20-unit lead on its horizontal leg.
        const reach = flip.plan?.outside ? 20 : 40;
        const open = ['top', 'bottom', away].filter((d) => clear(x, y, x + vectors[d][0] * reach, y + vectors[d][1] * 40));
        if (flip.plan) {
          // The guided upper return arrives horizontally. Keep the lower leg
          // long enough to turn towards the tank without doubling back.
          const dy = end('wp-lower-return') - y;
          const lower = dy < 0 ? 'top' : 'bottom';
          return Math.abs(dy) >= 20 && open.includes(away) && open.includes(lower)
            ? { x, y, upper: away, lower } : null;
        }
        const wish = (dy) => [dy < 0 ? 'top' : 'bottom', away, dy < 0 ? 'bottom' : 'top'].filter((d) => open.includes(d));
        const upper = wish(end('wp-upper-return') - y), lower = wish(end('wp-lower-return') - y);
        for (const u of upper) for (const l of lower) if (u !== l) return { x, y, upper: u, lower: l };
        return null;
      };
      const distances = flip.plan?.outside ? [60, 50, 40] : flip.plan?.spread ? [50, 40, 60] : [40, 50, 60];
      const spot = [0, 10, -10, 20, -20, 30, -30, 40, -40, 50, -50, 60, -60].flatMap((dy) => distances.map((dx) => [px + sign * dx, py + dy]))
        .reduce((found, [x, y]) => found || choose(x, y), null) || { x: px + sign * 40, y: py, upper: flip.plan ? away : 'top', lower: 'bottom' };
      junction.x = spot.x; junction.y = spot.y;
      const { upper, lower } = spot;
      model.connections['wp-upper-return'].endDirection = upper;
      model.connections['wp-lower-return'].endDirection = lower;
      model.connections['wp-return'].startDirection = toward;
      model.connections['wp-return'].routingPolicy = 'external';
    }
  }
  if (flip.plan) {
    if (flip.plan.swapReturns) {
      model.connections['wp-upper-return'].to = 'valve.lower';
      model.connections['wp-lower-return'].to = 'valve.upper';
      model.valveSwapped = true;
    }
    model.layoutGuides = flip.plan.guides;
    if (model.junctions['return-junction']) model.layoutGuides['wp-upper-return'].at(-1).y = model.junctions['return-junction'].y;
  }
  // Without a module, keep the legend above the pump and away from its top outlet.
  const owner = fm || wp || hot;
  const offset = { x: owner.origin.x - owner.baseOrigin.x, y: owner.origin.y - owner.baseOrigin.y };
  // The standalone tank legend is centred at (280, 30) instead of (405, 122).
  if (!fm && !wp) { offset.x += 280 - 405; offset.y += 30 - 122; }
  model.legendOffset = flip.plan?.legend || offset;
  return model;
}

// Lay out parallel runs between the tank stubs and the pump. Work in
// distances from the tank face so the same plans apply on either side.
function* layoutPlans(model, pinned) {
  const { components: parts, connections: edges } = model;
  const at = ref => diagramPort(model, ref);
  const upper = at(edges['wp-upper-return'].from), lower = at(edges['wp-lower-return'].from);
  const supply = at(edges['wp-upper-supply'].to), buffer = at(edges['wp-lower-supply'].to);
  const sign = model.wpLeft ? -1 : 1, X = d => upper.x + sign * d, D = x => sign * (x - upper.x);
  const point = (d, y) => ({ x: X(d), y });
  const fm = parts.fm && at('fm.return');
  const outlet = at('wp.return'), valve = parts.valve, forward = !!edges['wp-valve-supply'];
  const split = !!parts['hot-tank'], width = D(outlet.x);
  // 14 clears the painted obstacle with the router's 13-unit padding.
  // Reserve the valve body and both escape leads (18 and 16).
  const min = Math.max(22, D(lower.x) + 22, ...Object.values(parts).filter(b => b.parent && /-heater$/.test(b.id))
    .flatMap(b => b.routingAreas.map(r => D(b.origin.x + r.x + (sign > 0 ? r.width : 0)) + 14)));
  const max = width - 34 - valve.bounds.width - 14;
  // In a wide gap prefer the normal straight valve feed, also when mirrored.
  // A narrow gap can still fit the valve against the tank when the
  // module return passes on the pump side of the valve.
  const narrow = max < min;
  if (width > 2 * parts.wp.bounds.width || (narrow && (forward || split || !fm))) return;
  const tight = forward && upper.y - supply.y < 86;
  // Compare a compact run and a more widely spaced run. Change the
  // valve height and the preferred tee distance as well as the lateral gap.
  for (const spread of [false, true]) {
    if (narrow && spread) break;
    const lane = spread ? Math.min(max, min + 8) : min;
    const center = pinned ? D(at('valve.upper').x) : Math.min(max + 48, lane + (spread ? 48 : 55), tight && fm ? D(fm.x) - 48 : Infinity);
    let vy = forward
      ? Math.max(supply.y + 32, fm ? fm.y + 12 : supply.y, upper.y - (tight ? 28 : spread ? 32 : 37))
      : valve.baseOrigin.y + valve.bounds.height / 2 + lower.y - model.geometry.bu + (spread ? 8 : 0);
    const guides = {};
    let y = supply.y;
    if (fm) {
      const inlet = at('fm.supply'), feed = at(edges['fm-supply'].from);
      // At low splits there is no crossing room above the valve. Pass
      // above the FM feed if its horizontal legs leave room for both bridges.
      const above = tight && (inlet.y === feed.y || feed.y - inlet.y > 38);
      const aboveY = inlet.y === feed.y ? feed.y - 20 : feed.y - Math.min(20, (feed.y - inlet.y) / 2);
      y = above ? aboveY
        : Math.max(tight ? supply.y : fm.y, supply.y + 20);
      // If the pump's top escape is too low to fit a bridge between
      // the two bends, cross its supply on the vertical FM leg instead.
      if (!forward) {
        const elbow = at('wp.upper-supply').y - 18;
        if (fm.y <= elbow - 20 && y > elbow - 17) y = Math.max(y, elbow + 20);
      }
      if (tight && !above) vy = y + 34;
      const tankEnd = at(edges['fm-return'].to);
      // A raised hot tank can put its return almost level with the
      // module outlet. Turn at the module to leave the WP return clear.
      const rise = split && !forward && tankEnd.y < y && upper.y - y < 14;
      if (rise) y = tankEnd.y;
      const bend = D(fm.x) - (rise ? 18 : tight ? 20 : 28);
      guides['fm-return'] = [point(bend, y), point(lane, y), point(lane, split ? tankEnd.y : lower.y + 20)];
      if (inlet.y > feed.y) guides['fm-supply'] = [point(D(inlet.x) - 18, feed.y)];
      else if (inlet.y < feed.y) guides['fm-supply'] = [point(lane + 32, inlet.y)];
    }
    if (pinned) vy = at('valve.wp').y;
    // A fixed valve may block the inner run even with the lane at
    // its minimum. Clear the side outlet and cross its horizontal feed.
    const outside = fm && !split && (narrow || (pinned && center - 34 < lane + 14));
    if (outside) {
      const track = center + 15 + 14;
      const [bend, start, end] = guides['fm-return'];
      guides['fm-return'] = [bend, point(track, start.y), point(track, end.y)];
    }
    let legend;
    if (forward) {
      const end = outlet.y;
      const separate = !edges['wp-return'];
      // If the module passes the side outlet, turn at the pump
      // before crossing it. The tee must also stay inside that run.
      if (outside) guides['wp-valve-supply'] = [point(width - 18, vy)];
      const track = outside ? lane + 12 : lane + 24;
      guides['wp-upper-return'] = [point(track, upper.y), point(track, buffer.y + 24)];
      if (separate && end > lower.y - 18) guides['wp-upper-return'].push(point(track + 28, buffer.y + 24), point(track + 28, end));
      else guides['wp-upper-return'].push(point(track, end));
      if (upper.y < vy + 28) guides['wp-upper-return'].splice(0, 1, point(lane, upper.y), point(lane, vy + 30), point(track, vy + 30));
      if (separate) guides['wp-lower-return'] = [point(track, lower.y), point(track, at('wp.return-lower').y)];
    } else {
      const top = at('wp.upper-supply');
      const cross = fm ? Math.min(top.y - 18, Math.max(y + 20, parts.fm.origin.y + parts.fm.bounds.height + 14)) : supply.y;
      const low = at('wp.lower-supply');
      const half = valve.bounds.height / 2;
      if (!pinned && !spread && low.y > buffer.y) {
        // Follow the lower supply until the lower return needs its lead.
        const below = low.y + half + 14;
        const last = lower.y - half - 16;
        const gap = { guides, lane, width, cross, upper, lower, buffer, supply, top, low, outlet, point, D, sign };
        yield* parallelReturnPlans(model, gap);
        if (below <= last) vy = Math.max(vy, below);
        else {
          yield* raisedValvePlans(model, gap);
          // At the last possible height, two 5-unit half strokes
          // can still fit if the supply turns beyond the valve body.
          if (low.y + 10 <= last) vy = last;
        }
      }
      const riser = !outside && upper.y - cross < 18 ? center + 18 : center;
      guides['wp-upper-supply'] = [{ x: top.x, y: cross }, point(riser, cross), point(riser, supply.y)];
      // A lowered buffer needs separate vertical runs for the supply
      // and the return. Leave 13 units beside the 18-unit port escape.
      const offset = buffer.y >= outlet.y - 10 ? 18 + 13 : 26;
      guides['wp-lower-supply'] = [point(width - offset, buffer.y)];
      if (fm && top.x >= 356 + model.legendOffset.x && top.x <= 474 + model.legendOffset.x && top.y < 169 + model.legendOffset.y)
        legend = {x: model.legendOffset.x + sign * 120, y: model.legendOffset.y};
    }
    yield { guides, legend, spread, outside, valve: { x: X(center) - (sign > 0 ? 34 : 15), y: vy - valve.bounds.height / 2 } };
  }
}

// Pack the valve and a pair of parallel pipes into the free space.
// The FM can pass on either side of the valve. On the outside it needs
// room for a bridge across the side outlet before that pipe turns.
function* parallelReturnPlans(model, { guides, lane, width, cross, upper, lower, buffer, supply, top, low, outlet, point, D, sign }) {
  const { valve, fm } = model.components;
  const half = valve.bounds.height / 2, span = valve.bounds.width;
  const charge = width - 18, feed = charge - 12;
  const first = Math.max(upper.y + half + 16, buffer.y + half + 14);
  const last = lower.y - half - 16;
  if (first > last) return;
  // The heater can force the motor farther into the gap. Stagger the
  // two pump pipes so the feed has room for a bridge at the valve and
  // the supply can still turn outside its own padded connector.
  const feedTurn = first + 17, supplyTurn = low.y - 20;
  if (fm && model.components['lower-heater'] && supplyTurn - feedTurn >= 15) {
    const near = lane - 14 + LAYOUT_MARGIN;
    const track = near + span + 14;
    const bridgeEnd = track + 17;
    const wall = D(model.components.wp.origin.x + (sign > 0 ? 0 : model.components.wp.bounds.width)) - 14;
    if (bridgeEnd + 12 <= wall && bridgeEnd > feed) {
      const axis = near + 34;
      const [bend, start, end] = guides['fm-return'];
      const x = point(near, first).x - (sign > 0 ? 0 : span);
      yield { valve: { x, y: first - half }, guides: { ...guides,
        'fm-return': [bend, point(track, start.y), point(track, end.y)],
        'wp-upper-supply': [{ x: top.x, y: cross }, point(axis, cross), point(axis, supply.y)],
        'wp-lower-supply': [point(charge, supplyTurn), point(wall, supplyTurn), point(wall, buffer.y)],
        'wp-valve-return': [point(bridgeEnd, first), point(bridgeEnd, feedTurn), point(feed, feedTurn), point(feed, outlet.y)]
      } };
    }
  }
  for (const outside of fm ? [false, true] : [false]) {
    const track = outside ? feed - 20 : lane;
    const limit = (outside ? track - 14 : feed - 16) - span;
    // The tank wall is four units behind the port. Reserve room for
    // the motor, or the complete FM lane when passing on the inside.
    const near = Math.max(4, D(lower.x) + 4, fm && !outside ? lane + 14 : 0);
    if (near > limit || (outside && track < lane)) continue;
    const axis = near + 34;
    const paths = { ...guides,
      'wp-upper-supply': [{ x: top.x, y: cross }, point(axis, cross), point(axis, supply.y)],
      'wp-lower-supply': [point(charge, buffer.y)]
    };
    if (outside) {
      const [bend, start, end] = guides['fm-return'];
      paths['fm-return'] = [bend, point(track, start.y), point(track, end.y)];
    }
    const x = point(near, first).x - (sign > 0 ? 0 : span);
    for (const y of freeValveHeights(model, x, first, last)) {
      yield { valve: { x, y: y - half }, guides: { ...paths, 'wp-valve-return': [point(feed, y), point(feed, outlet.y)] } };
    }
  }
}

// Subtract occupied vertical intervals before building candidate models.
// Only the two ends of each free span need testing for a straight feed.
// The final collision check also includes stubs, domestic lines and labels.
function* freeValveHeights(model, x, first, last) {
  const { valve } = model.components;
  const pad = valve.bounds.height / 2 + LAYOUT_MARGIN;
  const blocked = [];
  for (const part of Object.values(model.components)) {
    if (part === valve || part.boundary) continue;
    const left = part.origin.x + part.bounds.x;
    if (left >= x + valve.bounds.width + LAYOUT_MARGIN || left + part.bounds.width + LAYOUT_MARGIN <= x) continue;
    const top = part.origin.y + part.bounds.y;
    blocked.push([top - pad, top + part.bounds.height + pad]);
  }
  for (const [start, end] of blocked.sort((a, b) => a[0] - b[0])) {
    if (start >= last) break;
    if (first <= start) {
      yield first;
      if (first < start) yield start;
    }
    first = Math.max(first, end);
    if (first > last) return;
  }
  yield first;
  if (first < last) yield last;
}

// When the pump drops below the tank ports, use the space above it.
// Reserve parallel tracks from the tank outwards for the FM, tank return,
// supplies and valve feed. A crossing needs 8 + 6 + 5 + 1 units to a bend.
function* raisedValvePlans(model, { guides, lane, width, cross, upper, lower, buffer, supply, top, low, outlet, point, D, sign }) {
  const { valve, fm } = model.components;
  const room = 20, lead = 16, half = valve.bounds.height / 2;
  const side = sign > 0 ? 'left' : 'right';
  const face = valve.ports.wp.sides[side].siblings.upper;
  const nose = sign > 0 ? face : valve.bounds.width - face;
  const tankTrack = lane + 24; // adjacent bridges need more than two 11-unit envelopes
  for (const swapReturns of [false, true]) {
    const vy = upper.y + (swapReturns ? -1 : 1) * (half + lead);
    const turn = vy + (swapReturns ? -1 : 1) * (half + lead);
    const elbow = swapReturns ? upper.y + room : vy + half + 14;
    if (elbow > top.y - 18 || turn >= lower.y || (swapReturns && turn < supply.y + room)) continue;
    // The upper leg may pass alongside the FM, or below its padded edge.
    const edge = fm && turn < fm.origin.y + fm.bounds.height + 14
      ? D(fm.origin.x + (sign > 0 ? 0 : fm.bounds.width)) - 14 : Infinity;
    const axis = Math.min(width, edge, D(top.x) - room);
    const feed = axis - nose - lead;
    const charge = feed - 23;
    if (charge < tankTrack + room) continue;
    const paths = { ...guides,
      'wp-valve-return': [point(feed, vy), point(feed, outlet.y)],
      'wp-lower-return': [point(tankTrack, lower.y), point(tankTrack, turn), point(axis, turn)],
      'wp-lower-supply': [point(charge, low.y), point(charge, buffer.y)]
    };
    if (swapReturns) {
      paths['wp-upper-supply'] = [{ x: top.x, y: elbow }, point(charge, elbow), point(charge, supply.y)];
    } else {
      const around = Math.max(D(top.x) + room, axis + valve.bounds.width - nose + 14);
      paths['wp-upper-supply'] = [{ x: top.x, y: elbow }, point(around, elbow), point(around, cross), point(charge, cross), point(charge, supply.y)];
    }
    yield { guides: paths, swapReturns, valveSide: side,
      valve: { x: point(axis, vy).x - face, y: vy - half },
      legend: { x: model.legendOffset.x + sign * 120, y: model.legendOffset.y } };
  }
}

// Only sides backed by the existing drawn connector geometry are declared here.
// Other port directions may describe routing or boundaries, not a symbol side.
function diagramPortGeometry(model, reference) {
  const anchor = diagramPort(model, reference);
  const [id, name] = reference.split('.'), component = model.components[id];
  const port = component && component.ports[name];
  if (!port) throw new Error(`Unknown port: ${reference}`);
  return { anchor, stub: port.stub ? diagramStub(model, reference) : null, side: port.canonicalSide || null };
}

// clearance is the TOTAL obstacle inflation radius, including any stroke allowance.
// Ports may cross their own owner's inflated obstacles only on their escape segment.
function routeOrthogonalConnection(request) {
  const fail = (code, reason) => ({ status: 'failed', code, reason });
  const finite = n => typeof n === 'number' && Number.isFinite(n);
  const vectors = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] };
  const dirs = ['left', 'right', 'top', 'bottom'];
  const opposite = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' };
  const pointValid = p => p && finite(p.x) && finite(p.y);
  if (!request || !pointValid(request.from) || !pointValid(request.to) ||
      !Object.hasOwn(vectors, request.from.direction) || !Object.hasOwn(vectors, request.to.direction) ||
      (request.vias !== undefined && !Array.isArray(request.vias)) ||
      (request.obstacles !== undefined && !Array.isArray(request.obstacles))) {
    return fail('invalid-input', 'Expected finite ports, cardinal directions, vias and obstacles.');
  }
  const clearance = request.clearance === undefined ? 6 : request.clearance;
  const lead = request.lead === undefined ? 16 : request.lead;
  if (!finite(clearance) || clearance < 0 || !finite(lead) || lead <= 0 ||
      (request.vias || []).some(p => !pointValid(p)) ||
      (request.obstacles || []).some(b => !b || !pointValid(b) || !finite(b.width) || !finite(b.height) || b.width < 0 || b.height < 0)) {
    return fail('invalid-input', 'Clearance, lead, vias or obstacle dimensions are invalid.');
  }
  const boxes = (request.obstacles || []).map(b => ({
    owner: b.owner, left: b.x - clearance, right: b.x + b.width + clearance,
    top: b.y - clearance, bottom: b.y + b.height + clearance
  }));
  if (boxes.some(b => ![b.left, b.right, b.top, b.bottom].every(finite))) {
    return fail('invalid-input', 'Inflated obstacle coordinates must be finite.');
  }
  const bridgeRoom = 20;
  const crossable = (Array.isArray(request.crossable) ? request.crossable : []).filter(s => s && [s.a, s.b].every(pointValid) && (s.a.x === s.b.x) !== (s.a.y === s.b.y)).map(s => {
    const horizontal = s.a.y === s.b.y, lo = horizontal ? Math.min(s.a.x, s.b.x) : Math.min(s.a.y, s.b.y), hi = horizontal ? Math.max(s.a.x, s.b.x) : Math.max(s.a.y, s.b.y);
    // Parallel pipes keep the normal clearance. A bridge needs more room from
    // both pipes' corners: corner radius, bridge radius and half the pipe
    // width (compilePipeRoutes) plus one unit.
    return { horizontal, line: horizontal ? s.a.y : s.a.x, left: Math.min(s.a.x, s.b.x) - clearance, right: Math.max(s.a.x, s.b.x) + clearance,
      top: Math.min(s.a.y, s.b.y) - clearance, bottom: Math.max(s.a.y, s.b.y) + clearance, from: lo + bridgeRoom, to: hi - bridgeRoom, lo, hi };
  });
  // Closed obstacle boundaries prevent a centerline from grazing the inflated body.
  const inside = (p, b) => p.x >= b.left && p.x <= b.right && p.y >= b.top && p.y <= b.bottom;
  const intersects = (a, c, b) => a.y === c.y
    ? a.y >= b.top && a.y <= b.bottom && Math.min(a.x, c.x) <= b.right && Math.max(a.x, c.x) >= b.left
    : a.x === c.x && a.x >= b.left && a.x <= b.right && Math.min(a.y, c.y) <= b.bottom && Math.max(a.y, c.y) >= b.top;
  const sameOwner = (port, box) => port.owner != null && box.owner === port.owner;
  // One unit of numerical space beyond each padded boundary. No iterative probing.
  const margin = 1;
  function escape(port) {
    const [dx, dy] = vectors[port.direction];
    let length = lead;
    for (const b of boxes) {
      if (!sameOwner(port, b)) continue;
      if (dx && port.y >= b.top && port.y <= b.bottom) {
        const far = dx > 0 ? b.right - port.x : port.x - b.left;
        const near = dx > 0 ? b.left - port.x : port.x - b.right;
        if (far >= 0 && near <= length) length = Math.max(length, far + margin);
      } else if (dy && port.x >= b.left && port.x <= b.right) {
        const far = dy > 0 ? b.bottom - port.y : port.y - b.top;
        const near = dy > 0 ? b.top - port.y : port.y - b.bottom;
        if (far >= 0 && near <= length) length = Math.max(length, far + margin);
      }
    }
    const end = { x: port.x + dx * length, y: port.y + dy * length };
    if (!pointValid(end) || boxes.some(b => !sameOwner(port, b) && intersects(port, end, b)) ||
        boxes.some(b => inside(end, b))) return null;
    return end;
  }
  const start = escape(request.from), end = escape(request.to);
  if (!start || !end) return fail('blocked-port', 'A port escape intersects an incompatible obstacle or cannot clear its owner.');
  const vias = request.vias || [];
  if (vias.some(p => boxes.some(b => inside(p, b)))) return fail('no-route', 'A required via lies inside an inflated obstacle.');
  const anchors = [start, ...vias, end];
  // Guided layouts are evaluated repeatedly during a drag. Try clear
  // orthogonal legs first, using the same escape points and padded boxes
  // as the grid search. The complete batch still goes through the compiler.
  if (request.guided && !crossable.length) {
    const points = [request.from, start];
    const clear = (a, b) => !boxes.some(box => intersects(a, b, box));
    for (const b of anchors.slice(1)) {
      const a = points.at(-1);
      if (a.x === b.x && a.y === b.y) continue;
      if (a.x !== b.x && a.y !== b.y) {
        const prev = points.at(-2);
        const horizontal = { x: b.x, y: a.y }, vertical = { x: a.x, y: b.y };
        const bends = prev.y === a.y ? [horizontal, vertical] : [vertical, horizontal];
        const bend = bends.find(p => clear(a, p) && clear(p, b));
        if (!bend) return fail('no-route', 'Blocked layout guide');
        points.push(bend);
      } else if (!clear(a, b)) return fail('no-route', 'Blocked layout guide');
      points.push(b);
    }
    points.push(request.to);
    return { status: 'routed', points: points.map(({ x, y }) => ({ x, y })) };
  }
  const xs = new Set(), ys = new Set();
  for (const p of anchors) { xs.add(p.x); ys.add(p.y); }
  for (const b of [...boxes, ...crossable]) {
    xs.add(b.left - margin); xs.add(b.right + margin);
    ys.add(b.top - margin); ys.add(b.bottom + margin);
  }
  const X = [...xs].sort((a, b) => a - b), Y = [...ys].sort((a, b) => a - b);
  if (![...X, ...Y].every(finite)) return fail('invalid-input', 'Search coordinates must be finite.');
  const target = anchors.map(p => [X.indexOf(p.x), Y.indexOf(p.y)]);
  const advance = (x, y, stage) => {
    while (stage < target.length && target[stage][0] === x && target[stage][1] === y) stage++;
    return stage;
  };
  // Numeric states and per-edge caches keep the search identical but fast:
  // obstacle tests run once per grid edge instead of once per relaxation.
  const NX = X.length, NY = Y.length, S = target.length + 1, dirIndex = { left: 0, right: 1, top: 2, bottom: 3 };
  const key = (x, y, direction, stage) => ((x * NY + y) * 4 + dirIndex[direction]) * S + stage;
  const edges = new Int16Array(NX * NY * 4).fill(-1), bands = new Int8Array(NX * NY).fill(-1);
  // Hard obstacles: mark every grid edge a box touches (closed boundaries, as
  // in intersects()). blockedH[x,y]: (x,y)-(x+1,y); blockedV[x,y]: (x,y)-(x,y+1).
  const blockedH = new Uint8Array(NX * NY), blockedV = new Uint8Array(NX * NY);
  const lower = (A, v) => { let lo = 0, hi = A.length; while (lo < hi) { const m = (lo + hi) >> 1; if (A[m] < v) lo = m + 1; else hi = m; } return lo; };
  const upper = (A, v) => { let lo = 0, hi = A.length; while (lo < hi) { const m = (lo + hi) >> 1; if (A[m] <= v) lo = m + 1; else hi = m; } return lo; };
  for (const b of boxes) {
    const x0 = lower(X, b.left), x1 = upper(X, b.right) - 1, y0 = lower(Y, b.top), y1 = upper(Y, b.bottom) - 1;
    // Horizontal edges on rows inside the box whose span reaches into [left, right].
    for (let y = y0; y <= y1; y++) for (let x = Math.max(0, x0 - 1); x <= Math.min(NX - 2, x1); x++) blockedH[x * NY + y] = 1;
    for (let x = x0; x <= x1; x++) for (let y = Math.max(0, y0 - 1); y <= Math.min(NY - 2, y1); y++) blockedV[x * NY + y] = 1;
  }
  // -2: blocked; otherwise the number of placed pipes crossed by the edge.
  const edge = (x0, y0, d, x1, y1) => {
    const i = (x0 * NY + y0) * 4 + d;
    if (edges[i] !== -1) return edges[i];
    const hard = d === 0 ? blockedH[(x0 - 1) * NY + y0] : d === 1 ? blockedH[x0 * NY + y0] : d === 2 ? blockedV[x0 * NY + y0 - 1] : blockedV[x0 * NY + y0];
    let value = hard ? -2 : 0;
    const a = { x: X[x0], y: Y[y0] }, b = { x: X[x1], y: Y[y1] };
    if (value === 0) for (const pipe of crossable) {
      // Optional placed pipes (layouts only) may be crossed at a right angle
      // away from their ends; parallel runs are blocked.
      if (!intersects(a, b, pipe)) continue;
      const across = pipe.horizontal ? a.x === b.x : a.y === b.y, at = pipe.horizontal ? a.x : a.y;
      if (!across || at < pipe.from || at > pipe.to) { value = -2; break; }
      if (!inside(a, pipe)) value++;
    }
    return edges[i] = value;
  };
  // A turn at node cur: the run that arrived (cur.direction) or the edge that
  // leaves (direction) must not cross a placed pipe closer than bridgeRoom.
  const nearBridge = (cur, direction, crossingsOut) => {
    const px = X[cur.x], py = Y[cur.y];
    for (const pipe of crossable) {
      const along = pipe.horizontal ? px : py, off = (pipe.horizontal ? py : px) - pipe.line;
      if (along < pipe.lo || along > pipe.hi || off === 0 || Math.abs(off) >= bridgeRoom) continue;
      const [ix, iy] = vectors[cur.direction], [ox, oy] = vectors[direction];
      const inDir = pipe.horizontal ? iy : ix, outDir = pipe.horizontal ? oy : ox;
      if (inDir && Math.sign(off) === Math.sign(inDir)) return true;              // crossed just before the turn
      if (crossingsOut && outDir && Math.sign(off) === -Math.sign(outDir)) return true;   // about to cross after it
    }
    return false;
  };
  const band = (x, y) => { const i = x * NY + y; if (bands[i] === -1) { const a = { x: X[x], y: Y[y] }; bands[i] = crossable.some(pipe => inside(a, pipe)) ? 1 : 0; } return bands[i] === 1; };
  const heap = [];
  function push(item) {
    let i = heap.length; heap.push(item);
    while (i) { const p = (i - 1) >> 1; if (heap[p].f <= item.f) break; heap[i] = heap[p]; i = p; }
    heap[i] = item;
  }
  function pop() {
    const first = heap[0], last = heap.pop();
    if (heap.length) {
      let i = 0;
      while (2 * i + 1 < heap.length) {
        let c = 2 * i + 1;
        if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++;
        if (heap[c].f >= last.f) break;
        heap[i] = heap[c]; i = c;
      }
      heap[i] = last;
    }
    return first;
  }
  // Optional A* (layouts only): admissible estimate = distance to the next
  // anchor plus the remaining anchor-to-anchor distances. Without it the
  // priority equals the cost, as before.
  const rest = new Float64Array(S);
  for (let k = target.length - 2; k >= 0; k--) rest[k] = rest[k + 1] + Math.abs(anchors[k].x - anchors[k + 1].x) + Math.abs(anchors[k].y - anchors[k + 1].y);
  const estimate = request.astar ? (x, y, stage) => stage >= target.length ? 0 : Math.abs(X[x] - anchors[stage].x) + Math.abs(Y[y] - anchors[stage].y) + rest[stage] : () => 0;
  const sx = target[0][0], sy = target[0][1], initialStage = advance(sx, sy, 1);
  const initialKey = key(sx, sy, request.from.direction, initialStage);
  const distance = new Float64Array(NX * NY * 4 * S).fill(Infinity), previous = new Int32Array(NX * NY * 4 * S).fill(-1);
  distance[initialKey] = 0;
  push({ x: sx, y: sy, direction: request.from.direction, stage: initialStage, cost: 0, f: estimate(sx, sy, initialStage), key: initialKey });
  let finish = -1;
  while (heap.length) {
    const cur = pop();
    if (distance[cur.key] !== cur.cost) continue;
    if (cur.stage === target.length && cur.x === target[target.length - 1][0] && cur.y === target[target.length - 1][1] && cur.direction !== request.to.direction) { finish = cur.key; break; }
    for (const direction of dirs) {
      if (direction === opposite[cur.direction]) continue;
      const [dx, dy] = vectors[direction], x = cur.x + dx, y = cur.y + dy;
      if (x < 0 || x >= NX || y < 0 || y >= NY) continue;
      const crossings = edge(cur.x, cur.y, dirIndex[direction], x, y);
      if (crossings === -2) continue;
      // No turn while crossing a placed pipe, nor within bridge room of a
      // bridge just passed or about to be passed.
      if (crossable.length && direction !== cur.direction && (band(cur.x, cur.y) || nearBridge(cur, direction, crossings))) continue;
      const stage = advance(x, y, cur.stage), nextKey = key(x, y, direction, stage);
      const cost = cur.cost + Math.abs(X[cur.x] - X[x]) + Math.abs(Y[cur.y] - Y[y]) + (direction === cur.direction ? 0 : 20) + crossings * 60;
      if (cost >= distance[nextKey]) continue;
      distance[nextKey] = cost; previous[nextKey] = cur.key;
      push({ x, y, direction, stage, cost, f: cost + estimate(x, y, stage), key: nextKey });
    }
  }
  if (finish < 0) return fail('no-route', 'No obstacle-free orthogonal route satisfies the ports and required vias.');
  const raw = [];
  for (let k = finish; k >= 0; k = previous[k]) {
    const cell = Math.floor(k / (4 * S));
    raw.push({ x: X[Math.floor(cell / NY)], y: Y[cell % NY] });
  }
  raw.reverse();
  // Preserve all mandatory via coordinates, even when collinear.
  const viaAt = p => vias.some(v => v.x === p.x && v.y === p.y);
  const simplified = raw.filter((p, i) => i === 0 || i === raw.length - 1 || viaAt(p) ||
    !((raw[i - 1].x === p.x && p.x === raw[i + 1].x) || (raw[i - 1].y === p.y && p.y === raw[i + 1].y)));
  const points = [{ x: request.from.x, y: request.from.y }, ...simplified, { x: request.to.x, y: request.to.y }];
  return { status: 'routed', points: points.filter((p, i) => !i || p.x !== points[i - 1].x || p.y !== points[i - 1].y) };
}

// Candidates are private to this runtime and must retain their search policy.
const directedRouteProvenance = new WeakMap();
function directedPolicy(options) {
  return JSON.stringify({ radius: options.radius ?? 8, bridgeRadius: options.bridgeRadius ?? 6,
    halfWidth: options.halfWidth ?? 5, obstacles: (options.obstacles ?? []).map(o => [o.x,o.y,o.width,o.height,o.owner ?? null]) });
}
// Preserve semantic vertices while removing only straight, forward helper points.
function normalizeDirectedPolyline(points, nodes) {
  for (let i = points.length - 2; i > 0; i--) {
    const a = points[i-1], p = points[i], b = points[i+1];
    if (nodes.some(n => n.x === p.x && n.y === p.y)) continue;
    if ((a.x === p.x && p.x === b.x && (p.y-a.y)*(b.y-p.y) > 0) ||
        (a.y === p.y && p.y === b.y && (p.x-a.x)*(b.x-p.x) > 0)) points.splice(i, 1);
  }
}
// Fixed centerlines have no owner-escape exception: their complete stroke must
// clear every obstacle. This is a primitive, not general manifold support.
function validateDirectedFixedPolyline(request, options = {}) {
  const fail = reason => ({ status:'failed', code:'invalid-input', reason });
  if (!request || typeof request.id !== 'string' || !request.id || request.id === '__proto__' ||
      (request.role !== undefined && !['supply','neutral'].includes(request.role)) ||
      !Array.isArray(request.points) || request.points.length < 2 || !Array.isArray(request.nodes) || request.nodes.length < 2 ||
      !options || typeof options !== 'object' || Array.isArray(options) ||
      Object.keys(options).some(k => !['radius','bridgeRadius','halfWidth','obstacles'].includes(k)))
    return fail('Expected a fixed polyline, ordered nodes and valid options.');
  const half = options.halfWidth === undefined ? 5 : options.halfWidth;
  const radius = options.radius === undefined ? 8 : options.radius;
  const bridge = options.bridgeRadius === undefined ? 6 : options.bridgeRadius;
  const obstacles = options.obstacles === undefined ? [] : options.obstacles;
  if (![half,radius,bridge].every(Number.isFinite) || half < 0 || radius < 0 || bridge <= 0 || !Array.isArray(obstacles) ||
      Array.from(obstacles).some(o => !o || ![o.x,o.y,o.width,o.height].every(Number.isFinite) || o.width < 0 || o.height < 0 || (o.owner != null && typeof o.owner !== 'string')) ||
      Array.from(request.points).some(p => !p || !Number.isFinite(p.x) || !Number.isFinite(p.y)))
    return fail('Invalid geometry or compiler policy.');
  const points = request.points.map(p => ({x:p.x,y:p.y}));
  for (let i=0; i<points.length-1; i++) {
    const a=points[i], b=points[i+1];
    if ((a.x === b.x) === (a.y === b.y)) return fail('Segments must be nonzero and orthogonal.');
    for (const o of obstacles) {
      if (![o.x-half,o.y-half,o.x+o.width+half,o.y+o.height+half].every(Number.isFinite)) return fail('Invalid inflated obstacle.');
      if (Math.max(a.x,b.x) >= o.x-half && Math.min(a.x,b.x) <= o.x+o.width+half &&
          Math.max(a.y,b.y) >= o.y-half && Math.min(a.y,b.y) <= o.y+o.height+half)
        return {status:'failed',code:'pipe-obstacle',reason:'Fixed pipe stroke intersects an obstacle.'};
    }
  }
  let last = -1; const seen = new Set();
  for (const n of request.nodes) {
    if (!n || typeof n.ref !== 'string' || !n.ref || !Number.isFinite(n.x) || !Number.isFinite(n.y) || seen.has(n.ref)) return fail('Invalid node.');
    const i = points.findIndex((p,k) => k>last && p.x===n.x && p.y===n.y);
    if (i < 0 || (last < 0 && i !== 0)) return fail('Nodes must be ordered vertices including endpoints.');
    last=i; seen.add(n.ref);
  }
  if (last !== points.length-1) return fail('Final endpoint must be a node.');
  normalizeDirectedPolyline(points, request.nodes);
  const gap = (a,b,c,d) => Math.max(0, Math.min(a,b)-Math.max(c,d), Math.min(c,d)-Math.max(a,b));
  for (let i=0; i<points.length-1; i++) for (let j=i+2; j<points.length-1; j++) {
    const a=points[i], b=points[i+1], c=points[j], d=points[j+1];
    const straight=points.slice(i,j+2).every(p => a.x===b.x ? p.x===a.x : p.y===a.y) &&
      points.slice(i,j+1).every((p,k) => Math.sign(points[i+k+1].x-p.x)===Math.sign(b.x-a.x) && Math.sign(points[i+k+1].y-p.y)===Math.sign(b.y-a.y));
    if (!straight && Math.hypot(gap(a.x,b.x,c.x,d.x),gap(a.y,b.y,c.y,d.y)) < 2*half)
      return {status:'failed',code:'pipe-clearance',reason:'Non-adjacent fixed pipe sections are too close.'};
  }
  const candidate=Object.freeze({status:'routed',id:request.id,role:request.role,
    points:Object.freeze(points.map(p=>Object.freeze(p))),
    nodes:Object.freeze(request.nodes.map(n=>Object.freeze({ref:n.ref,x:n.x,y:n.y}))) });
  directedRouteProvenance.set(candidate,{policy:directedPolicy(options)});
  const checked=compileDirectedJunctionBatch([candidate],options);
  return checked.status === 'routed' ? candidate : checked;
}
// Directed junction sides point outward from the node, on both incident legs.
// This adapter is independent of model topology and is not used by legacy routing.
function routeDirectedJunctionConnection(request) {
  const fail = (code, reason) => ({ status: 'failed', code, reason });
  const sides = ['left', 'right', 'top', 'bottom'];
  if (!request || typeof request.id !== 'string' || !request.id || request.id === '__proto__' || !Array.isArray(request.junctions) ||
      !request.from || !request.to || typeof request.from.ref !== 'string' || !request.from.ref ||
      typeof request.to.ref !== 'string' || !request.to.ref ||
      (request.role !== undefined && !['supply', 'neutral'].includes(request.role)) ||
      [request.from.owner, request.to.owner].some(owner => owner != null && typeof owner !== 'string') ||
      Array.from(request.junctions).some(j => !j || typeof j.ref !== 'string' || !j.ref ||
        !Number.isFinite(j.x) || !Number.isFinite(j.y) || !sides.includes(j.incomingSide) ||
        !sides.includes(j.outgoingSide) || j.incomingSide === j.outgoingSide)) {
    return fail('invalid-input', 'Expected named endpoints and directed junctions with distinct outward sides.');
  }
  const options = request.compileOptions === undefined ? {} : request.compileOptions;
  if (!options || typeof options !== 'object' || Array.isArray(options) ||
      Object.keys(options).some(k => !['radius', 'bridgeRadius', 'halfWidth'].includes(k)))
    return fail('invalid-input', 'Invalid compiler options.');
  if (request.obstacles !== undefined && (!Array.isArray(request.obstacles) ||
      Array.from(request.obstacles).some(o => !o || ![o.x,o.y,o.width,o.height].every(Number.isFinite) || o.width < 0 || o.height < 0 || (o.owner != null && typeof o.owner !== 'string'))))
    return fail('invalid-input', 'Invalid obstacles.');
  const halfWidth = options.halfWidth === undefined ? 5 : options.halfWidth;
  const clearance = request.clearance === undefined ? 6 : request.clearance;
  if (!Number.isFinite(halfWidth) || halfWidth < 0 || !Number.isFinite(clearance) || clearance < halfWidth ||
      (options.radius !== undefined && (!Number.isFinite(options.radius) || options.radius < 0)) ||
      (options.bridgeRadius !== undefined && (!Number.isFinite(options.bridgeRadius) || options.bridgeRadius <= 0)))
    return fail('invalid-input', 'Clearance must include the pipe half-width and compiler dimensions must be valid.');
  const nodes = [request.from, ...request.junctions, request.to];
  if (new Set(nodes.map(n => n.ref)).size !== nodes.length)
    return fail('invalid-input', 'Node references must be unique within a connection.');
  const points = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[i], b = nodes[i + 1];
    const from = i === 0 ? a : { x: a.x, y: a.y, direction: a.outgoingSide };
    const to = i === nodes.length - 2 ? b : { x: b.x, y: b.y, direction: b.incomingSide };
    const part = routeOrthogonalConnection({ from, to, obstacles: request.obstacles, clearance: request.clearance, lead: request.lead });
    if (part.status !== 'routed') return part;
    const outward = (a, b, side) => side === 'left' ? b.y === a.y && b.x < a.x
      : side === 'right' ? b.y === a.y && b.x > a.x
      : side === 'top' ? b.x === a.x && b.y < a.y : b.x === a.x && b.y > a.y;
    if (part.points.length < 2 || !outward(part.points[0], part.points[1], from.direction) ||
        !outward(part.points.at(-1), part.points.at(-2), to.direction))
      return fail('invalid-input', 'Port escape is not representable at these coordinates.');
    points.push(...(i ? part.points.slice(1) : part.points));
  }
  normalizeDirectedPolyline(points, nodes);
  // Reject close non-adjacent strokes conservatively, except one continuous
  // straight run split into collinear segments by mandatory nodes.
  const axisDistance = (a, b, c, d) => {
    const gap = (a1, a2, b1, b2) => Math.max(0, Math.min(a1,a2) - Math.max(b1,b2), Math.min(b1,b2) - Math.max(a1,a2));
    return Math.hypot(gap(a.x,b.x,c.x,d.x), gap(a.y,b.y,c.y,d.y));
  };
  for (let i = 0; i < points.length - 1; i++) for (let j = i + 2; j < points.length - 1; j++) {
    const a = points[i], b = points[i+1], c = points[j], d = points[j+1];
    const straight = points.slice(i, j + 2).every(p => a.x === b.x ? p.x === a.x : p.y === a.y) &&
      points.slice(i, j + 1).every((p, k) => Math.sign(points[i+k+1].x-p.x) === Math.sign(b.x-a.x) && Math.sign(points[i+k+1].y-p.y) === Math.sign(b.y-a.y));
    if (!straight && axisDistance(a,b,c,d) < 2 * halfWidth)
      return fail('pipe-clearance', 'Non-adjacent sections of the same pipe are too close.');
  }
  const candidate = Object.freeze({ status:'routed', id: request.id, role: request.role,
    points: Object.freeze(points.map(p => Object.freeze({ x:p.x, y:p.y }))),
    nodes: Object.freeze(nodes.map(n => Object.freeze({ ref:n.ref, x:n.x, y:n.y }))) });
  // Check the combined line as well as the individual searches. Cross-connection
  // contacts and crossings still require one compiler pass for the entire batch.
  const policy = { ...options, obstacles: request.obstacles };
  directedRouteProvenance.set(candidate, { policy: directedPolicy(policy) });
  const checked = compileDirectedJunctionBatch([candidate], policy);
  if (checked.status !== 'routed') return checked;
  return candidate;
}

// Reference identity must resolve to one point throughout a directed batch.
function compileDirectedJunctionBatch(routes, options = {}) {
  const fail = reason => ({ status: 'failed', code: 'invalid-input', reason });
  if (!Array.isArray(routes) || !options || typeof options !== 'object' || Array.isArray(options) ||
      (options.obstacles !== undefined && (!Array.isArray(options.obstacles) || Array.from(options.obstacles).some(o => !o || ![o.x,o.y,o.width,o.height].every(Number.isFinite) || o.width < 0 || o.height < 0 || (o.owner != null && typeof o.owner !== 'string')))))
    return fail('Expected routes and compiler options.');
  const refs = new Map();
  for (const route of routes) {
    if (!route || route.id === '__proto__' || !Array.isArray(route.nodes)) return fail('Each route requires a safe ID and nodes.');
    const provenance = directedRouteProvenance.get(route);
    if (!provenance || provenance.policy !== directedPolicy(options))
      return fail('Routes must be unchanged candidates searched with the same obstacle and compiler policy.');
    let last = -1;
    const seen = new Set();
    for (const node of route.nodes) {
      if (!node || typeof node.ref !== 'string' || !node.ref || !Number.isFinite(node.x) || !Number.isFinite(node.y))
        return fail('Each node requires a reference and finite coordinates.');
      const vertex = route.points.findIndex((p, i) => i > last && p.x === node.x && p.y === node.y);
      if (seen.has(node.ref) || vertex < 0 || (last < 0 && vertex !== 0))
        return fail('Nodes must be unique ordered vertices including endpoints.');
      seen.add(node.ref); last = vertex;
      const previous = refs.get(node.ref);
      if (previous && (previous.x !== node.x || previous.y !== node.y))
        return fail(`Reference ${node.ref} resolves to inconsistent coordinates.`);
      refs.set(node.ref, node);
    }
    if (last !== route.points.length - 1) return fail('Nodes must include the final endpoint.');
  }
  const compiled = compilePipeRoutes(routes, options);
  if (compiled.status !== 'routed') return compiled;
  const bridges = Object.values(compiled.routes).flatMap(route => route.crossings.filter(c => c.bridge));
  const envelope = (options.bridgeRadius ?? 6) + (options.halfWidth ?? 5);
  for (let i = 0; i < bridges.length; i++) for (let j = i + 1; j < bridges.length; j++) {
    if (Math.abs(bridges[i].point.x - bridges[j].point.x) <= 2 * envelope &&
        Math.abs(bridges[i].point.y - bridges[j].point.y) <= 2 * envelope)
      return { status:'failed', code:'bridge-clearance', reason:'Bridge envelopes may overlap.' };
  }
  return compiled;
}

/* Compiles a batch of already validated orthogonal centerlines. The router must
 * validate straight segments including halfWidth and owner escape exceptions.
 * This compiler additionally validates conservative corner/bridge envelopes. */
function compilePipeRoutes(routes, options = {}) {
  const radius = options.radius ?? 8, bridgeRadius = options.bridgeRadius ?? 6, halfWidth = options.halfWidth ?? 5;
  const obstacles = options.obstacles ?? [];
  const fail = (code, ids, reason) => ({status:'failed', code, connectionIds:[...new Set(ids)].sort(), reason});
  if (![radius, bridgeRadius, halfWidth].every(n => Number.isFinite(n) && n >= 0) || bridgeRadius === 0 || !Array.isArray(routes)) return fail('invalid-input', [], 'Invalid compiler options or routes');
  const rs = routes.map(r => ({...r})).sort((a,b) =>
    Number(a.role === 'supply') - Number(b.role === 'supply') || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const eq = (a,b) => a.x === b.x && a.y === b.y;
  const dist = (a,b) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
  const inRange = (v,a,b) => v >= Math.min(a,b) && v <= Math.max(a,b);
  const nodeAt = (r,p) => (r.nodes || []).filter(n => n.ref != null && eq(n,p));
  const junction = (a,b,p) => nodeAt(a,p).some(n => nodeAt(b,p).some(m => m.ref === n.ref));
  const pointSegmentDistance = (p,a,b) => {
    const x=Math.max(Math.min(a.x,b.x),Math.min(Math.max(a.x,b.x),p.x));
    const y=Math.max(Math.min(a.y,b.y),Math.min(Math.max(a.y,b.y),p.y));
    return Math.hypot(p.x-x,p.y-y);
  };
  const segmentDistance = (a,b,c,d) => Math.min(pointSegmentDistance(a,c,d),pointSegmentDistance(b,c,d),pointSegmentDistance(c,a,b),pointSegmentDistance(d,a,b));
  const seen = new Set();
  for (const r of rs) {
    if (typeof r.id !== 'string' || seen.has(r.id) || !Array.isArray(r.points) || r.points.length < 2 || !Array.isArray(r.nodes) || r.points.some(p => !p || !Number.isFinite(p.x) || !Number.isFinite(p.y))) return fail('invalid-input', [r.id].filter(x => typeof x === 'string'), 'Invalid route or duplicate ID');
    seen.add(r.id);
    for (let i=0;i<r.points.length-1;i++) { const a=r.points[i],b=r.points[i+1]; if (eq(a,b) || (a.x !== b.x && a.y !== b.y)) return fail('invalid-centerline',[r.id],'Segments must be nonzero and orthogonal'); }
    r._compilerRadii = r.points.map((p,i) => {
      if (!i || i === r.points.length-1 || nodeAt(r,p).length) return 0;
      const a=r.points[i-1], b=r.points[i+1];
      if ((a.x === p.x) === (p.x === b.x)) return 0;
      return Math.min(radius,dist(a,p)/2,dist(p,b)/2);
    });
    r._compilerCrossings = [];
  }
  for (const r of rs) for (let i=0;i<r.points.length-1;i++) for (let j=i+1;j<r.points.length-1;j++) {
    const a=r.points[i], b=r.points[i+1], c=r.points[j], d=r.points[j+1], ah=a.y===b.y, ch=c.y===d.y;
    let contact=false, overlap=false, point;
    if (ah===ch) {
      if (ah ? a.y===c.y : a.x===c.x) {
        const lo=Math.max(Math.min(ah?a.x:a.y,ah?b.x:b.y),Math.min(ah?c.x:c.y,ah?d.x:d.y));
        const hi=Math.min(Math.max(ah?a.x:a.y,ah?b.x:b.y),Math.max(ah?c.x:c.y,ah?d.x:d.y));
        contact=lo<=hi; overlap=lo<hi;
        if(contact) point=ah?{x:lo,y:a.y}:{x:a.x,y:lo};
      }
    } else {
      point=ah?{x:c.x,y:a.y}:{x:a.x,y:c.y};
      contact=inRange(point.x,a.x,b.x)&&inRange(point.y,a.y,b.y)&&inRange(point.x,c.x,d.x)&&inRange(point.y,c.y,d.y);
    }
    if(contact && (j!==i+1 || overlap || !eq(point,b))) return fail('self-contact',[r.id],'Route intersects or overlaps itself');
  }
  // The later route in paint order owns the bridge at each crossing.
  for (let i=0;i<rs.length;i++) for (let j=i+1;j<rs.length;j++) {
    const a=rs[i], b=rs[j];
    for(let ai=0;ai<a.points.length-1;ai++) for(let bi=0;bi<b.points.length-1;bi++) {
      const p=a.points[ai],q=a.points[ai+1],u=b.points[bi],v=b.points[bi+1], ah=p.y===q.y,bh=u.y===v.y;
      let x;
      if (ah===bh) {
        if ((ah ? p.y!==u.y : p.x!==u.x)) {
          const separation=Math.abs(ah?p.y-u.y:p.x-u.x);
          const lo=Math.max(Math.min(ah?p.x:p.y,ah?q.x:q.y),Math.min(ah?u.x:u.y,ah?v.x:v.y));
          const hi=Math.min(Math.max(ah?p.x:p.y,ah?q.x:q.y),Math.max(ah?u.x:u.y,ah?v.x:v.y));
          if (segmentDistance(p,q,u,v)<2*halfWidth) return fail('pipe-clearance',[a.id,b.id],'Pipe envelopes overlap');
          continue;
        }
        const lo=Math.max(Math.min(ah?p.x:p.y,ah?q.x:q.y),Math.min(ah?u.x:u.y,ah?v.x:v.y));
        const hi=Math.min(Math.max(ah?p.x:p.y,ah?q.x:q.y),Math.max(ah?u.x:u.y,ah?v.x:v.y));
        if (lo>hi) { if (segmentDistance(p,q,u,v)<2*halfWidth) return fail('pipe-clearance',[a.id,b.id],'Pipe envelopes overlap'); continue; }
        if (lo<hi) return fail('collinear-overlap',[a.id,b.id],'Collinear segments overlap');
        x=ah?{x:lo,y:p.y}:{x:p.x,y:lo};
      } else {
        x=ah?{x:u.x,y:p.y}:{x:p.x,y:u.y};
        if (!inRange(x.x,p.x,q.x)||!inRange(x.y,p.y,q.y)||!inRange(x.x,u.x,v.x)||!inRange(x.y,u.y,v.y)) { if (segmentDistance(p,q,u,v)<2*halfWidth) return fail('pipe-clearance',[a.id,b.id],'Pipe envelopes overlap'); continue; }
      }
      if (junction(a,b,x)) continue;
      if (ah===bh || eq(x,p)||eq(x,q)||eq(x,u)||eq(x,v)) return fail('unnamed-contact',[a.id,b.id],'Contact is not a named shared junction');
      const clearance=bridgeRadius+halfWidth;
      if (dist(x,p)<=a._compilerRadii[ai]+clearance || dist(x,q)<=a._compilerRadii[ai+1]+clearance || dist(x,u)<=b._compilerRadii[bi]+clearance || dist(x,v)<=b._compilerRadii[bi+1]+clearance) return fail('crossing-near-corner',[a.id,b.id],'Crossing too close to an endpoint or corner');
      // The later route takes the bridge; the earlier route remains straight.
      b._compilerCrossings.push({point:x, segment:bi, otherId:a.id, otherSegment:ai, bridge:true});
      a._compilerCrossings.push({point:x, segment:ai, otherId:b.id, otherSegment:bi, bridge:false});
    }
  }
  const intersectsObstacle = (box) => obstacles.some(o => Number.isFinite(o.x)&&Number.isFinite(o.y)&&Number.isFinite(o.width)&&Number.isFinite(o.height) && box.x1 <= o.x+o.width && box.x2 >= o.x && box.y1 <= o.y+o.height && box.y2 >= o.y);
  const bbox = pts => ({x1:Math.min(...pts.map(p=>p.x))-halfWidth,y1:Math.min(...pts.map(p=>p.y))-halfWidth,x2:Math.max(...pts.map(p=>p.x))+halfWidth,y2:Math.max(...pts.map(p=>p.y))+halfWidth});
  const connectedLegs = (route, indices) => {
    const chosen=new Set(indices), ps=route.points;
    const sameDirection = (i,j) => Math.sign(ps[i+1].x-ps[i].x)===Math.sign(ps[j+1].x-ps[j].x) && Math.sign(ps[i+1].y-ps[i].y)===Math.sign(ps[j+1].y-ps[j].y);
    for (const start of indices) {
      let i=start; while(i>0 && sameDirection(i-1,i)) chosen.add(--i);
      i=start; while(i<ps.length-2 && sameDirection(i,i+1)) chosen.add(++i);
    }
    // A short S-shaped continuation remains one stroke: the leg beyond
    // the next bend must continue in the same direction, never reverse.
    if (indices.length===2) {
      let left=Math.min(...chosen), right=Math.max(...chosen);
      if (left>0 && sameDirection(left-1,right)) {
        chosen.add(--left); while(left>0 && sameDirection(left-1,left)) chosen.add(--left);
      }
      if (right<ps.length-2 && sameDirection(right+1,Math.min(...indices))) {
        chosen.add(++right); while(right<ps.length-2 && sameDirection(right,right+1)) chosen.add(++right);
      }
    }
    return chosen;
  };
  const curvePipeConflict = (box, route, bridge, ownSegments) => {
    const allowedOwn=connectedLegs(route,ownSegments);
    for (const other of rs) {
      for (let i=0;i<other.points.length-1;i++) {
        const a=other.points[i], b=other.points[i+1];
        // The bridge deliberately crosses this one segment. Other segments,
        // even from the same route, still have to clear its envelope.
        if (other.id===route.id && allowedOwn.has(i)) continue;
        if (bridge && bridge.otherId===other.id && bridge.otherSegment===i) continue;
        const segment=bbox([a,b]);
        if (box.x1<=segment.x2 && box.x2>=segment.x1 && box.y1<=segment.y2 && box.y2>=segment.y1) return other.id;
      }
    }
    return null;
  };
  const result={};
  for (const r of rs) {
    let d=`M${r.points[0].x} ${r.points[0].y}`;
    for(let i=0;i<r.points.length-1;i++) {
      const a=r.points[i], b=r.points[i+1], dx=Math.sign(b.x-a.x),dy=Math.sign(b.y-a.y), endR=r._compilerRadii[i+1];
      const crossings=r._compilerCrossings.filter(c=>c.segment===i && c.bridge).sort((c,e)=>dist(a,c.point)-dist(a,e.point));
      for(let k=0;k<crossings.length;k++) {
        const c=crossings[k], p=c.point, br=bridgeRadius;
        if (k && dist(p,crossings[k-1].point)<=2*(br+halfWidth)) return fail('crossings-too-close',[r.id,c.otherId,crossings[k-1].otherId],'Bridge envelopes overlap');
        const before={x:p.x-dx*br,y:p.y-dy*br}, after={x:p.x+dx*br,y:p.y+dy*br};
        // Full circle envelope is conservative for either SVG arc sweep.
        const bridgeBox=bbox([{x:p.x-br,y:p.y-br},{x:p.x+br,y:p.y+br}]);
        if (intersectsObstacle(bridgeBox)) return fail('curve-obstacle',[r.id],'Bridge envelope intersects an obstacle');
        const bridgeConflict=curvePipeConflict(bridgeBox,r,c,[i]);
        if (bridgeConflict) return fail('curve-pipe-clearance',[r.id,bridgeConflict],'Bridge envelope intersects another pipe');
        d+=`L${before.x} ${before.y}A${br} ${br} 0 0 1 ${after.x} ${after.y}`;
      }
      const before={x:b.x-dx*endR,y:b.y-dy*endR}; d+=`L${before.x} ${before.y}`;
      if(endR) {
        const next=r.points[i+2], after={x:b.x+Math.sign(next.x-b.x)*endR,y:b.y+Math.sign(next.y-b.y)*endR};
        const cornerBox=bbox([before,b,after]);
        if(intersectsObstacle(cornerBox)) return fail('curve-obstacle',[r.id],'Corner envelope intersects an obstacle');
        const cornerConflict=curvePipeConflict(cornerBox,r,null,[i,i+1]);
        if(cornerConflict) return fail('curve-pipe-clearance',[r.id,cornerConflict],'Corner envelope intersects another pipe');
        d+=`Q${b.x} ${b.y} ${after.x} ${after.y}`;
      }
    }
    result[r.id]={points:r.points.map(p=>({x:p.x,y:p.y})),path:d,crossings:r._compilerCrossings.map(c=>({point:c.point,otherId:c.otherId,bridge:c.bridge}))};
  }
  return {status:'routed',routes:result,paintOrder:rs.map(r => r.id)};
}

// Extract only incidences proven by the canonical one-circuit WP/HK recipes.
// This is metadata, not a complete geometry, collision exemption or routing opt-in.
function resolveLegacyWpHeatingIncidences(model) {
  const unsupported = () => ({ status:'unsupported', reason:'unproven-geometry' });
  try {
    const { components:c, connections:e, junctions:j } = model;
    const allowed = new Set(['tank','tank-feet','wp','valve','manifolds','heating-circuit-0']);
    if (Object.keys(c).some(id => !allowed.has(id)) || [...allowed].some(id => !c[id])) return unsupported();
    const specs = {
      'wp-lower-supply':['wp.lower-supply','tank.lower-supply',['supply-tee']],
      'wp-lower-return':['tank.lower-return','valve.lower',['return-tee']],
      'hk-supply':['supply-tee','manifold-primary-supply',[]],
      'hk-return':['manifold-primary-return','return-tee',[]],
      'heating-supply-0':['manifold-supply-0','heating-circuit-0.supply',[]],
      'heating-return-0':['heating-circuit-0.return','manifold-return-0',[]],
      'manifold-supply':['manifolds.supply-left','manifolds.supply-right',['manifold-supply-0','manifold-primary-supply']],
      'manifold-return':['manifolds.return-left','manifolds.return-right',['manifold-return-0','manifold-primary-return']]
    };
    const ids = ['supply-tee','return-tee','manifold-primary-supply','manifold-primary-return','manifold-supply-0','manifold-return-0'];
    // diagramPort resolves junctions before ports; extra keys could shadow a
    // port reference and invalidate the directions inferred below.
    if (Object.keys(j).length !== ids.length || Object.keys(j).some(id => !ids.includes(id))) return unsupported();
    const port = ref => { const [id,name] = ref.split('.'), b=c[id], p=b.ports[name]; return {x:b.origin.x+p.x,y:b.origin.y+p.y,medium:p.medium}; };
    const node = ref => j[ref] || port(ref);
    for (const [id,[from,to,via]] of Object.entries(specs)) {
      const edge=e[id];
      if (!edge || edge.id !== id || edge.from !== from || edge.to !== to || !Array.isArray(edge.via) || JSON.stringify(edge.via) !== JSON.stringify(via)) return unsupported();
      for (const ref of [from,...via,to]) {
        const p=node(ref); if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y) || p.medium !== 'heating-water') return unsupported();
      }
    }
    for (const id of ids) if (!j[id] || j[id].id !== id || j[id].kind !== 'tee') return unsupported();
    // No unaccounted connection may share one of these references.
    for (const [key, edge] of Object.entries(e)) if (!specs[key] && [edge.from,...edge.via,edge.to].some(ref => ids.includes(ref))) return unsupported();
    const s=j['supply-tee'], r=j['return-tee'], ps=j['manifold-primary-supply'], pr=j['manifold-primary-return'], bs=j['manifold-supply-0'], br=j['manifold-return-0'];
    const ws=port('wp.lower-supply'), ts=port('tank.lower-supply'), tr=port('tank.lower-return'), vr=port('valve.lower');
    const sl=port('manifolds.supply-left'), sr=port('manifolds.supply-right'), rl=port('manifolds.return-left'), rr=port('manifolds.return-right');
    const hs=port('heating-circuit-0.supply'), hr=port('heating-circuit-0.return');
    // The renderer's fixed bends and bridges place local legs on these axes.
    if (!(s.x===295 && r.x===240 && ps.x===295 && pr.x===312 && ws.y===s.y && ts.y===s.y && tr.y===r.y &&
      ws.x>s.x && ts.x<254 && tr.x<r.x && vr.x===262 && r.y>vr.y && s.y<model.geometry.ym-9 && ps.y>399 && pr.y>381 && r.y<348 &&
      sl.y===bs.y && bs.y===ps.y && ps.y===sr.y && sl.x<bs.x && bs.x<ps.x && ps.x<sr.x &&
      rl.y===br.y && br.y===pr.y && pr.y===rr.y && rl.x<br.x && br.x<pr.x && pr.x<rr.x &&
      bs.y<br.y-11 && hs.x===bs.x && hs.y>br.y+11 && hr.x===br.x && hr.y>br.y)) return unsupported();
    const incidence = (connectionId, segmentIndex, side) => ({connectionId, segmentIndex, side});
    const entries = {
      'supply-tee':[incidence('wp-lower-supply',0,'right'),incidence('wp-lower-supply',1,'left'),incidence('hk-supply',0,'bottom')],
      'return-tee':[incidence('wp-lower-return',0,'left'),incidence('wp-lower-return',1,'right'),incidence('hk-return',0,'bottom')],
      'manifold-primary-supply':[incidence('manifold-supply',1,'left'),incidence('manifold-supply',2,'right'),incidence('hk-supply',0,'top')],
      'manifold-primary-return':[incidence('manifold-return',1,'left'),incidence('manifold-return',2,'right'),incidence('hk-return',0,'top')],
      'manifold-supply-0':[incidence('manifold-supply',0,'left'),incidence('manifold-supply',1,'right'),incidence('heating-supply-0',0,'bottom')],
      'manifold-return-0':[incidence('manifold-return',0,'left'),incidence('manifold-return',1,'right'),incidence('heating-return-0',0,'bottom')]
    };
    return {status:'resolved', junctions:ids.map(id => ({ref:id,x:j[id].x,y:j[id].y,medium:j[id].medium,incidences:entries[id]}))};
  } catch (_) { return unsupported(); }
}

// Resolve model references without mutating geometry or confusing bounds with obstacles.
function routeDiagramConnections(model, ids, options = {}) {
  const result = {}, candidates = [];
  const primary = [...fmRouteIds(model), ...wpPrimaryIds(model)];
  // The source pipes may accompany the primary batch (layouts only).
  const sourceIds = ['source-in', 'source-out'];
  if (model.components.wp && (model.components.fm || model.layoutRouting) && ids.some(id => primary.includes(id)) &&
      primary.some(id => !ids.includes(id))) {
    for (const id of ids) result[id] = { status:'unsupported', reason:'incomplete-batch' };
    return result;
  }
  const resolve = ref => {
    const j = model.junctions[ref];
    if (j) return { x: j.x, y: j.y, medium: j.medium, ref, owner: ref, junction: true };
    const dot = ref.lastIndexOf('.'), owner = ref.slice(0, dot), c = model.components[owner], p = c && c.ports[ref.slice(dot + 1)];
    let routingOwner = owner, root = c;
    if (model.layoutRouting) while (root?.parent) { routingOwner = root.parent; root = model.components[root.parent]; }
    return p && { x: c.origin.x + p.x, y: c.origin.y + p.y, direction: p.direction, medium: p.medium, role: p.role, owner: routingOwner, ref };
  };
  const obstacles = [];
  for (const [id, c] of Object.entries(model.components)) for (const area of c.routingAreas || []) {
    let owner = id, root = c;
    if (model.layoutRouting) while (root.parent) { owner = root.parent; root = model.components[root.parent]; }
    obstacles.push({ id, owner, x: c.origin.x + area.x, y: c.origin.y + area.y, width: area.width, height: area.height });
  }
  if (model.routingScope) {
    // Domestic paths are fixed V-then-H polylines, with their full painted width.
    for (const id of ['domestic-cold', 'domestic-hot']) {
      if (model.layoutRouting && ids.includes(id)) continue;
      const edge = model.connections[id]; if (!edge) continue;
      const a = resolve(edge.from), b = resolve(edge.to); if (!a || !b) continue;
      obstacles.push({ id, x: a.x - 5, y: Math.min(a.y,b.y) - 5, width: 10, height: Math.abs(a.y-b.y) + 10 });
      if (a.x !== b.x) obstacles.push({ id, x: Math.min(a.x,b.x) - 5, y: b.y - 5, width: Math.abs(a.x-b.x) + 10, height: 10 });
    }
    const boundary = model.components['domestic-boundary'];
    // Experimental layouts reserve only the painted label area.
    if (boundary) obstacles.push(model.layoutRouting
      ? { id:'domestic-labels', x: boundary.origin.x - 60, y: boundary.origin.y - 4, width: boundary.bounds.width + 120, height: 20 }
      : { id:'domestic-labels', x: boundary.origin.x - 120, y: boundary.origin.y - 8, width: 350, height: 22 });
    const legend = model.legendOffset || { x: 0, y: 0 };
    if (Object.keys(model.components).some(id => id.startsWith('sensor-'))) obstacles.push({ id:'legend', x: 370 + legend.x, y: 110 + legend.y, width: 90, height: 28 });
  }
  // Layouts: junctions ending routed pipes (combined returns) keep a small
  // area, so the pipes arrive straight and other pipes pass at a distance.
  if (model.layoutRouting) for (const ref of new Set(ids.flatMap(id => model.connections[id] ? [model.connections[id].from, model.connections[id].to] : []))) {
    const j = model.junctions[ref];
    if (j) obstacles.push({ id: ref, owner: ref, x: j.x - 6, y: j.y - 6, width: 12, height: 12 });
  }
  for (const id of ids) {
    const edge = model.connections[id];
    if (!edge) { result[id] = { status:'failed', code:'unknown-reference' }; continue; }
    const refs = [edge.from, ...(edge.via || []), edge.to], resolved = refs.map(resolve);
    // Layouts: a junction endpoint may take a direction per connection.
    if (edge.startDirection && resolved[0]) resolved[0] = { ...resolved[0], direction: edge.startDirection };
    if (edge.endDirection && resolved.at(-1)) resolved[resolved.length - 1] = { ...resolved.at(-1), direction: edge.endDirection };
    if (resolved.some(p => !p)) { result[id] = { status:'failed', code:'unknown-reference' }; continue; }
    if (resolved.some(p => p.medium !== resolved[0].medium)) { result[id] = { status:'failed', code:'medium-mismatch' }; continue; }
    if (edge.routingPolicy !== 'external') { result[id] = { status:'unsupported', reason:'connection-policy' }; continue; }
    if (!resolved[0].direction || !resolved.at(-1).direction) { result[id] = { status:'unsupported', reason:'direction-required' }; continue; }
    if (!options || typeof options !== 'object' || Array.isArray(options) || Object.keys(options).length) { result[id] = { status:'failed', code:'invalid-options' }; continue; }
    if (model.routingScope && !(model.layoutRouting ? model.routingScope.layoutFm : model.routingScope.fm)) { result[id] = { status:'unsupported', reason:'unsupported-configuration' }; continue; }
    const displacedSource = sourceIds.includes(id) && resolved[0].x !== resolved.at(-1).x;
    const requiredVias = resolved.slice(1,-1).map(p => ({ id:p.ref, x:p.x, y:p.y }));
    const guides = model.layoutGuides?.[id] || [];
    const vias = [...guides, ...requiredVias.filter(v => !guides.some(g => g.x === v.x && g.y === v.y))];
    const routed = routeOrthogonalConnection({ from: resolved[0], to: resolved.at(-1), guided: !!model.layoutGuides && !displacedSource,
      vias, obstacles, clearance:13, lead:16, ...(model.layoutRouting ? { astar: true } : {}) });
    if (routed.status !== 'routed') {
      // Beta layouts require the full batch. A blocked port also
      // invalidates the unguided search, so skip the remaining pipes.
      if (model.layoutRouting) return Object.fromEntries(ids.map(key => [key, routed]));
      result[id] = routed;
      continue;
    }
    const role = resolved[0].role === 'supply' && resolved.at(-1).role === 'supply' ? 'supply' : 'neutral';
    const nodes = resolved.map(p => ({ ref:p.ref, x:p.x, y:p.y }));
    // A crossing can lie on a straight escape lead or search waypoint.
    if (model.layoutGuides) normalizeDirectedPolyline(routed.points, nodes);
    candidates.push({ id, role, points:routed.points, nodes,
      ...(model.layoutRouting ? { endpoints: { from: resolved[0], to: resolved.at(-1), vias: resolved.slice(1,-1).map(p => ({ id:p.ref, x:p.x, y:p.y })) } } : {}) });
  }
  if (candidates.length) {
    // A displaced source can require an extra bend outside the space
    // between pump and source. Route that pair together, then validate
    // it against the complete primary batch.
    const source = candidates.filter(c => sourceIds.includes(c.id));
    if (model.layoutGuides && source.length === 2 && source.some(c => c.endpoints.from.x !== c.endpoints.to.x)) {
      const pair = sequentialLayoutRoutes(source, obstacles);
      if (pair) for (const c of source) c.points = pair.routes[c.id].points;
    }
    const batchRoutes = model.layoutRouting ? candidates.map(({ endpoints, ...route }) => route) : candidates;
    const compile = radius => compilePipeRoutes(batchRoutes, { radius, bridgeRadius:6, halfWidth:5, obstacles });
    let compiled = compile(8);
    // A 5-unit bend leaves room for a bridge 17 units from the turn.
    // Keep the stroke, bridge and obstacle envelopes unchanged.
    if (model.layoutGuides && compiled.code === 'crossing-near-corner') {
      const compact = compile(5);
      if (compact.status === 'routed') compiled = compact;
    }
    // Experimental layouts only: independently routed pipes may share a
    // channel. Retry in sequence with earlier pipes as obstacles.
    if (compiled.status !== 'routed' && model.layoutRouting && !model.layoutGuides && candidates.length > 1 && candidates.length === ids.length) {
      const retry = sequentialLayoutRoutes(candidates, obstacles);
      if (retry) compiled = retry;
    }
    if (compiled.status === 'routed') for (const [id, route] of Object.entries(compiled.routes)) result[id] = { status:'routed', ...route, paintOrder:compiled.paintOrder.indexOf(id) };
    else for (const c of candidates) result[c.id] = { status:'failed', code:compiled.code, reason:compiled.reason,
      ...(compiled.connectionIds ? { connectionIds: compiled.connectionIds } : {}) };
  }
  return result;
}

// Route the candidates one after another, treating the inner segments of the
// pipes already placed as obstacles. Tries every order of up to three pipes.
function sequentialLayoutRoutes(candidates, obstacles) {
  const span = (c) => Math.abs(c.endpoints.from.x - c.endpoints.to.x) + Math.abs(c.endpoints.from.y - c.endpoints.to.y);
  const vectors = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] };
  const lead = (p, length, owner) => { const [dx, dy] = vectors[p.direction] || [0, 0], q = { x: p.x + dx * length, y: p.y + dy * length };
    return { owner, x: Math.min(p.x, q.x), y: Math.min(p.y, q.y), width: Math.abs(p.x - q.x), height: Math.abs(p.y - q.y) }; };
  const segment = (a, b, owner) => ({ owner, x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) });
  const attempt = (order, crossing) => {
    const placed = [], extra = [], crossable = [];
    for (const candidate of order) {
      const from = candidate.endpoints.from, to = candidate.endpoints.to;
      // Without crossings: placed pipes are obstacles and the leads of all other
      // ports stay clear. With crossings: placed pipes may be bridged (not
      // followed), their leads are fixed, and only pending leads stay clear.
      const others = crossing ? order.slice(order.indexOf(candidate) + 1) : candidates.filter((other) => other !== candidate);
      // A pending port keeps its real escape lead (from the first, independent
      // routing; it clears the port's own stub) plus a little extra.
      const escapeLead = (port, first, second) => Math.max(crossing ? 16 : 22, Math.abs(first.x - second.x) + Math.abs(first.y - second.y) + (crossing ? 0 : 6));
      const leads = others.flatMap((other) => [
        // Pipes sharing a junction may always pass its leads.
        lead(other.endpoints.from, escapeLead(other.endpoints.from, other.points[0], other.points[1]), crossing || other.endpoints.from.junction ? other.endpoints.from.owner : undefined),
        lead(other.endpoints.to, escapeLead(other.endpoints.to, other.points.at(-1), other.points.at(-2)), crossing || other.endpoints.to.junction ? other.endpoints.to.owner : undefined)]);
      const routed = routeOrthogonalConnection({ from, to, vias: candidate.endpoints.vias, obstacles: [...obstacles, ...extra, ...leads], crossable, clearance:13, lead:16, astar: true });
      if (routed.status !== 'routed') return { failed: candidate.id };
      placed.push({ ...candidate, points: routed.points });
      const pts = routed.points;
      if (crossing) extra.push(segment(pts[0], pts[1], from.owner), segment(pts.at(-2), pts.at(-1), to.owner));
      for (let i = 1; i < pts.length - 2; i++) {
        if (crossing) crossable.push({ a: pts[i], b: pts[i + 1] });
        else extra.push(segment(pts[i], pts[i + 1]));
      }
    }
    const compiled = compilePipeRoutes(placed.map(({ endpoints, ...route }) => route), { radius:8, bridgeRadius:6, halfWidth:5, obstacles });
    return compiled.status === 'routed' ? { compiled } : { failed: compiled.connectionIds?.at(-1) };
  };
  // Prefer layouts without crossings; bridges only when necessary. Short pipes
  // go first; a pipe that fails moves to the front for the next try (rip-up).
  for (const crossing of [false, true]) {
    let order = [...candidates].sort((a, b) => span(a) - span(b));
    const seen = new Set();
    // Batches with more than three pipes (heat pump) need bridges in practice:
    // a single crossing-free try is enough.
    const limit = !crossing && candidates.length > 3 ? 1 : candidates.length + 1;
    for (let tries = 0; tries < limit; tries++) {
      const signature = order.map((c) => c.id).join();
      if (seen.has(signature)) break;
      seen.add(signature);
      const result = attempt(order, crossing);
      if (result.compiled) {
        const cost = layoutRouteCost(result.compiled.routes);
        if (!cost.detour) return result.compiled;
        // A short pipe can take the only direct corridor. Give the pipe
        // with the largest excess first choice once, then compare both
        // complete arrangements. Keep the valid original on any failure.
        const first = order.find(c => c.id === cost.longest);
        if (first && first !== order[0]) {
          const retry = attempt([first, ...order.filter(c => c !== first)], true);
          if (retry.compiled && cheaperLayout(layoutRouteCost(retry.compiled.routes), cost)) return retry.compiled;
        }
        return result.compiled;
      }
      const failed = order.find((c) => c.id === result.failed);
      if (!failed) break;
      order = [failed, ...order.filter((c) => c !== failed)];
    }
  }
  return null;
}

// Select and validate the complete routed batch before drawing any pipe.
function preparePipeRoutes({ model, FM, WP, SPLIT, tankId, fmTempText, fmFlowText, wpPowerText, wpCopText, wpTemperatures, wpStatus, L }) {
  const routingIds = model.layoutRouting
    ? Object.values(model.connections).filter(edge => edge.routingPolicy === 'external').map(edge => edge.id)
    : [...fmRouteIds(model), ...(WP ? wpPrimaryIds(model) : []),
      ...(WP && model.connections['source-in'] ? ['source-in', 'source-out'] : [])];
  const movedRouting = model.layoutRouting || (FM && [...new Set([tankId, ...(SPLIT ? ['buffer-tank'] : []), 'fm', ...(WP ? ['wp', 'valve'] : [])])].some(id => { const b = model.components[id]; return b.origin.x !== b.baseOrigin.x || b.origin.y !== b.baseOrigin.y; }));
  const routes = movedRouting ? (model.layoutRoutes || routeDiagramConnections(model, routingIds)) : null;
  if (routes) for (const [id, route] of Object.entries(routes)) if (route.status !== 'routed') {
    const error = new Error(`Pipe routing ${route.status}: ${id}: ${route.code || route.reason}`);
    error.code = route.code || route.reason; throw error;
  }
  if (movedRouting && !model.layoutRouting && ([fmTempText.length > 7, fmFlowText.length > 10,
    wpPowerText.length > 10, wpCopText.length > 12, wpTemperatures.length > 20,
    wpStatus && ![L.wpAn, L.wpAus, L.sperre, L.abtauen, L.kuehlen].includes(wpStatus[0]) && String(wpStatus[0]).length > 14].some(Boolean))) {
    const error = new Error('Pipe routing unsupported: display label overflow');
    error.code = 'label-overflow'; throw error;
  }
  return routes;
}

function renderTank({ model, SPLIT, tankId, bufferId, L, c, TYP, y_t, point, col, fl, zapf, zirk_on, TT, TG, portStub, openComponent, closeComponent }) {
  let o = '';
  o += openComponent('tank-feet') + `<rect x="93" y="362" width="11" height="22" rx="2" fill="#3a3f46"/><rect x="170" y="362" width="11" height="22" rx="2" fill="#3a3f46"/>` + closeComponent('tank-feet');
  const cap = (component) => {
    const { x, y: a } = component.origin, { width, height } = component.bounds, b = a + height;
    const gradient = component.origin.y === component.baseOrigin.y ? 'wwTemp' : `wwTemp-${component.id}`;
    return `<rect x="${x}" y="${a}" width="${width}" height="${b - a}" rx="65" ry="22" fill="url(#${gradient})" filter="url(#wwShadow)"/><rect x="${x}" y="${a}" width="${width}" height="${b - a}" rx="65" ry="22" fill="url(#wwCyl)"/>` +
    `<rect x="${x + 14}" y="${a + 30}" width="7" height="${b - a - 60}" rx="3.5" fill="#fff" opacity=".14"/><path d="M${x} ${a + 26}Q${x + 65} ${a + 46} ${x + 130} ${a + 26}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.2"/><path d="M${x} ${b - 26}Q${x + 65} ${b - 6} ${x + 130} ${b - 26}" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="1.2"/>` +
    `<rect x="${x}" y="${a}" width="${width}" height="${b - a}" rx="65" ry="22" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.5"/>`;
  };
  const etikett = (y, t) => `<text x="137" y="${y}" font-size="8.5" class="wc wt wo" letter-spacing="1" fill="#fff" opacity=".8">${esc(t)}</text>`;
  const liter = (v) => (v !== null && v !== undefined && v !== '' ? `${v} l` : '');
  if (SPLIT) {
    const a = model.components[tankId], b = model.components[bufferId];
    o += cap(a) + cap(b);
    o += openComponent(tankId) + etikett(38, [L.ww, liter(c.volumen_ww)].filter(Boolean).join(' · ')) + closeComponent(tankId);
    o += openComponent(bufferId) + etikett(338, [L.puffer, liter(c.volumen)].filter(Boolean).join(' · ')) + closeComponent(bufferId);
  } else {
    const a = model.components[tankId];
    o += cap(a);
    if (liter(c.volumen)) o += openComponent(tankId) + etikett(338, liter(c.volumen)) + closeComponent(tankId);
  }
  if (TYP === 'kombi') {
    o += openComponent('domestic-inner');
    const ib = y_t - 14, inner = model.components['domestic-inner'], edge = model.connections['domestic-exchanger'];
    const aa = point(edge.from), bb = point(edge.to), dx = inner.origin.x - inner.baseOrigin.x, dy = inner.origin.y - inner.baseOrigin.y;
    const ax = aa.x - dx, ay = aa.y - dy, bx = bb.x - dx, by = bb.y - dy;
    o += `<rect x="102" y="30" width="70" height="${ib - 30}" rx="35" ry="14" fill="${col(fl.length ? fl[0].wert : 'x')}" fill-opacity=".9" stroke="#fff" stroke-opacity=".7" stroke-width="1.5"/>`;
    o += `<rect x="110" y="44" width="5" height="${Math.max(0, ib - 74)}" rx="2.5" fill="#fff" opacity=".2"/>`;
    o += `<path d="M${ax} ${ay}V${ib - 10}" stroke="#cfd4da" stroke-width="2" opacity=".8"/><path d="M${bx} ${by}V34" stroke="#cfd4da" stroke-width="2" opacity=".8"/>`;
    o += `<text x="146" y="${ib - 12}" font-size="8" class="wc wt wo" fill="#fff" opacity=".85">WW</text>`;
    if (zapf || zirk_on) o += `<path d="M${ax} ${ay}V${ib - 10}" class="w3" style="stroke-width:1.4px"/>`;
    o += closeComponent('domestic-inner');
  }
  if (TYP === 'hygiene') {
    o += openComponent('domestic-inner');
    const inner = model.components['domestic-inner'], edge = model.connections['domestic-exchanger'];
    const a = point(edge.from), b = point(edge.to), dx = inner.origin.x - inner.baseOrigin.x, dy = inner.origin.y - inner.baseOrigin.y;
    let hp = `M${a.x - dx} ${a.y - dy}V352H100`;
    for (let y = 352; y > 48; y -= 24) hp += `C100 ${y - 8} 176 ${y - 4} 176 ${y - 12}C176 ${y - 20} 100 ${y - 16} 100 ${y - 24}`;
    hp += `L164 32V${b.y - dy}${b.x - dx !== 164 ? `H${b.x - dx}` : ''}`;
    o += `<path d="${hp}" fill="none" stroke="#cfd4da" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>`;
    if (zapf || zirk_on) o += `<path d="${hp}" class="w3" style="stroke-width:1.4px"/>`;
    o += closeComponent('domestic-inner');
  }
  if (TT) o += portStub(`${tankId}.cold-water`) + portStub(`${tankId}.hot-water`);
  if (TG) o += openComponent(tankId) + `<rect x="73" y="${y_t - 2}" width="128" height="4" fill="url(#wwGrid)"/><path d="M73 ${y_t - 2}H201M73 ${y_t + 2}H201" stroke="#fff" stroke-opacity=".6" stroke-width=".7"/>` + closeComponent(tankId);
  return o;
}

function tankState(c, S, y_t) {
  const fl = c.fuehler.map((f, i) => {
    const pos = isNum(f.hoehe) ? Number(f.hoehe) : ((i + 0.5) * 100) / c.fuehler.length;
    return { name: f.name, entity: f.entity, index: i, wert: S(f.entity), y: 40 + (310 * clamp(pos, 0, 100)) / 100 };
  }).sort((a, b) => a.y - b.y);
  const TG = c.typ === 'trennblech', SPLIT = c.typ === 'getrennt';
  const ueber = fl.filter((f) => f.y < y_t), unter = fl.filter((f) => f.y > y_t);
  const w_ueber = ueber.length ? ueber[ueber.length - 1].wert : unter.length ? unter[0].wert : 'x';
  const w_unter = unter.length ? unter[0].wert : w_ueber;
  const stops = (TG || SPLIT || !fl.length ? [...fl, { y: y_t - 2, wert: w_ueber }, { y: y_t + 2, wert: w_unter }] : [...fl]).sort((a, b) => a.y - b.y);
  const temps = fl.map((f) => f.wert).filter(isNum).map(Number);
  const avg = temps.length ? temps.reduce((a, b) => a + b, 0) / temps.length : null;
  const col = (t) => {
    if (!isNum(t)) return 'rgb(138,144,153)';
    const x = clamp((Number(t) - c.t_min) / (c.t_max - c.t_min), 0, 1);
    if (x < 0.5) { const k = x * 2; return `rgb(${Math.trunc(47 + 119 * k)},${Math.trunc(107 - 37 * k)},${Math.trunc(255 - 15 * k)})`; }
    const k = (x - 0.5) * 2; return `rgb(${Math.trunc(166 + 89 * k)},${Math.trunc(70 - 11 * k)},${Math.trunc(240 - 192 * k)})`;
  };

  return { fl, stops, avg, col };
}

function renderTankSensors({ fl, col, more, openComponent, closeComponent, model }) {
  const pille = (f, right) => {
    // Right-hand plates (experimental layouts only) mirror the canonical recipe.
    const y = r1(f.y), cl = col(f.wert), lx = right ? 202 : 60, px = right ? 214 : 2, tx = right ? 243 : 31, cx = right ? 202 : 72;
    return `<g${more(f.entity)}><line x1="${lx}" y1="${y}" x2="${right ? 214 : 72}" y2="${y}" stroke="${cl}" stroke-width="1.5"/>` +
      `<rect x="${px}" y="${r1(y - 15)}" width="58" height="30" rx="10" style="fill:var(--secondary-background-color,#2a2d33)" stroke="${cl}" stroke-width="1.5"/>` +
      `<text x="${tx}" y="${r1(y - 3)}" font-size="8" class="wc ws" font-weight="600" letter-spacing=".8">${esc(f.name)}</text>` +
      `<text x="${tx}" y="${r1(y + 10)}" font-size="12" class="wc wt wv">${fmt(f.wert)}</text>` +
      `<circle cx="${cx}" cy="${y}" r="4" fill="${cl}" stroke="#fff" stroke-width="1.5"/></g>`;
  };
  return fl.map((f) => { const id = `sensor-${f.index}`; return openComponent(id) + pille(f, model?.components[id]?.side === 'right') + closeComponent(id); }).join('');
}

function renderHeaters({ hso, hsu, geo, y_ru, y_bu, openComponent, closeComponent, F, c, more, S }) {
  let o = '';
  const stab = (y, hs) => {
    const cl = hs.on ? F.aktiv : '#b0b6bd', pitch = 70 / c.hs_stufen;
    let s = hs.on ? `<ellipse cx="156" cy="${y}" rx="50" ry="13" fill="url(#wwHeat)" class="wb" style="animation-duration:2.4s"/>` : '';
    s += `<g${more(hs.stufe || hs.leistung || hs.temp)}><path d="M202 ${y}h-10l-3-4${'l-6 8l-6-8'.repeat(6)}l-3 4" fill="none" stroke="${cl}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    s += `<rect x="198" y="${y - 11}" width="16" height="22" rx="3" fill="#2b2f35" stroke="${cl}" stroke-width="1.5"/>`;
    s += `<text x="192" y="${y - 13}" font-size="9.5" class="we wo wt" fill="${hs.on ? F.aktiv : '#fff'}">${esc(hs.name)}</text>`;
    if (hs.stufe) for (let i = 0; i < c.hs_stufen; i++)
      s += `<rect x="${r2(124 + i * pitch)}" y="${y + 11}" width="${r2(pitch - 2)}" height="4" rx="1.5" fill="${i < hs.step ? F.aktiv : 'rgba(255,255,255,.3)'}"/>`;
    const info = [hs.leistung ? watt(hs.p) : '', hs.temp ? fmt(S(hs.temp)) : ''].filter(Boolean).join(' · ');
    if (info) s += `<text x="192" y="${y + (hs.stufe ? 28 : 22)}" font-size="9" class="we wo" fill="#fff">${info}</text>`;
    return s + '</g>';
  };
  if (hso) o += openComponent('upper-heater') + stab(geo.heaterY, hso) + closeComponent('upper-heater');
  if (hsu) o += openComponent('lower-heater') + stab((y_ru + y_bu) / 2, hsu) + closeComponent('lower-heater');
  return o;
}

function heaterState(c, L, S, NUM) {
  const heiz = (x, n) => {
    if (!x) return null;
    const step = x.stufe && isNum(S(x.stufe)) ? Math.trunc(Number(S(x.stufe))) : 0;
    const p = NUM(x.leistung);
    return { ...x, name: x.name || n, step, p, on: x.stufe ? step > 0 : p > 5 };
  };
  const hso = heiz(c.heizstab_oben, L.hsO), hsu = heiz(c.heizstab_unten, L.hsU);
  const HS = !!(hso || hsu), hs_on = (hso && hso.on) || (hsu && hsu.on);
  const hs_p = (hso ? hso.p : 0) + (hsu ? hsu.p : 0), hs_hatP = (hso && hso.leistung) || (hsu && hsu.leistung);

  return { hso, hsu, HS, hs_on, hs_p, hs_hatP };
}

// Constrain variable labels to their reserved width without re-routing on state changes.
function fitLabel(model, value, limit, width) {
  return model.layoutRouting && String(value ?? '').length > limit
    ? ` textLength="${width}" lengthAdjust="spacingAndGlyphs"` : '';
}

function renderHeatPump({ WP, W, model, portStub, openComponent, closeComponent, c, wpCopText, wp_abtau, F, wp_on, kuehl, QT, more, wpStatus, wpPowerText, wpTemperatures, S, L, wp_sperre }) {
  if (!WP) return '';
  let o = '';
  const b = model.components.wp, { x, y } = b.origin, { width, height } = b.bounds;
  o += `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="14" fill="url(#wwRed)" filter="url(#wwShadow)"/><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="14" fill="url(#wwBox)"/>`;
  o += c.wp.ventil_position === 'vorlauf'
    ? portStub(model.connections['wp-valve-supply'].from) + (model.connections['wp-return'] ? portStub(model.connections['wp-return'].to)
      : portStub(model.connections['wp-upper-return'].to) + portStub(model.connections['wp-lower-return'].to))
    : portStub(model.connections['wp-upper-supply'].from) + portStub(model.connections['wp-lower-supply'].from) + portStub(model.connections['wp-valve-return'].to);
  o += openComponent('wp');
  o += `<text x="342" y="168" font-size="9" class="wt" letter-spacing="2" fill="#fff" opacity=".9"${fitLabel(model, esc(c.hersteller), 6, 52)}>${esc(c.hersteller)}</text>`;
  if (W.cop) o += `<text x="438" y="168" font-size="9" class="we wt wx" data-more="${esc(W.cop)}" fill="#fff"${fitLabel(model, wpCopText, 7, 40)}>${wpCopText}</text>`;
  o += `<circle cx="390" cy="226" r="42" fill="#15171b" stroke="#0c0d0f" stroke-width="3"/><circle cx="390" cy="226" r="36" fill="#1d2025"/>`;
  const fan = wp_abtau ? F.kalt : wp_on ? (kuehl ? F.kalt : F.aktiv) : '#6b7280';
  const dreht = wp_on || wp_abtau;
  if (QT === 'luft') {
    o += `<g fill="${fan}"${dreht ? ' class="wr"' : ''}${wp_abtau ? ' style="animation-duration:4s"' : ''}>` +
      [0, 72, 144, 216, 288].map((a) => `<path d="M390 226Q405 213 397 192Q383 203 390 226Z" transform="rotate(${a} 390 226)"/>`).join('') + '</g>';
    o += `<circle cx="390" cy="226" r="14" fill="none" stroke="#fff" stroke-opacity=".07"/><circle cx="390" cy="226" r="25" fill="none" stroke="#fff" stroke-opacity=".07"/>`;
  } else {
    o += `<g${dreht ? ' class="wr" style="animation-duration:3s"' : ''}><path d="M390 222a4 4 0 1 1-4 4a9 9 0 1 0 9-9a15 15 0 1 1-15 15a22 22 0 1 0 22-22" fill="none" stroke="${fan}" stroke-width="3.5" stroke-linecap="round"/></g>`;
  }
  o += `<circle cx="390" cy="226" r="7" fill="#2b2f35" stroke="#555b63" stroke-width="1.5"/>`;
  const st = wpStatus;
  o += `<g${more(W.leistung || W.betrieb || W.waerme)}><rect x="342" y="282" width="96" height="46" rx="8" fill="#0f1114" fill-opacity=".85" stroke="#fff" stroke-opacity=".08"/>`;
  if (W.leistung) o += `<text x="390" y="305" font-size="17" class="wc wt" fill="${wp_on ? (kuehl ? F.kalt : F.aktiv) : '#e0e3e7'}"${fitLabel(model, wpPowerText, 8, 90)}>${wpPowerText}</text>`;
  o += `<text x="390" y="${W.leistung ? 320 : 309}" font-size="${W.leistung ? 8.5 : 10}" class="wc" fill="${st[1]}"${fitLabel(model, esc(st[0]), 14, 88)}>${esc(st[0])}</text></g>`;
  const vr = wpTemperatures;
  if (vr) o += `<text x="390" y="341" font-size="8.5" class="wc wx" data-more="${esc(W.vorlauf || W.ruecklauf)}" fill="#fff" opacity=".9"${fitLabel(model, vr, 20, 112)}>${vr}</text>`;
  o += `<text x="342" y="364" font-size="20" font-weight="800" fill="#fff"${fitLabel(model, esc(c.name_wp), 3, 50)}>${esc(c.name_wp)}</text>`;
  if (W.sg_ready) o += `<text x="424" y="356" font-size="8" class="we wt wx" data-more="${esc(W.sg_ready)}" fill="#fff" opacity=".85"${fitLabel(model, S(W.sg_ready), 5, 28)}>SG ${esc(S(W.sg_ready))}</text>`;
  o += `<circle cx="434" cy="353" r="5" fill="${wp_sperre ? F.warm : wp_on ? F.led : '#4b5058'}" stroke="#fff" stroke-opacity=".35"${wp_on ? ' class="wb"' : ''}/>`;
  if (QT === 'luft' && (W.quelle_ein || W.quelle_aus))
    o += `<text x="390" y="382" font-size="8" class="wc wv wx" data-more="${esc(W.quelle_ein || W.quelle_aus)}">${L.luft} ${[W.quelle_ein ? fmt(S(W.quelle_ein)) : '', W.quelle_aus ? fmt(S(W.quelle_aus)) : ''].filter(Boolean).join(' → ')}</text>`;
  o += closeComponent('wp');
  return o;
}

function heatPumpState(c, L, F, S, ON, NUM) {
  const W = c.wp, WP = !!W;
  const wp = W ? NUM(W.leistung) : 0;
  const wp_sperre = W && W.sperre ? ON(W.sperre) : false;
  const wp_abtau = W && W.abtauen ? ON(W.abtauen) : false;
  const kuehl = W && W.kuehlen ? ON(W.kuehlen) : false;
  const wp_on = WP && !wp_sperre && (W.betrieb ? ON(W.betrieb) : wp > W.schwelle);
  const CW = kuehl ? F.kalt : F.warm, CK = kuehl ? F.warm : F.kalt;
  const QT = W ? (['sole', 'wasser'].includes(W.typ) ? W.typ : 'luft') : null;
  /* Umschaltventil: vb = Anteil obere Zone (Warmwasser), null = unbekannt */
  let vb = null;
  if (W && W.ventil) {
    const s = S(W.ventil), sl = String(s).toLowerCase();
    // Eigene Ventilwerte (kommagetrennt, ohne Groß-/Kleinschreibung) haben Vorrang
    // Own valve values (comma-separated, case-insensitive) take precedence
    const eigen = (v) => v !== undefined && v !== null && String(v).split(',').map((x) => x.trim().toLowerCase()).filter(Boolean).includes(sl.trim());
    if (eigen(W.ventil_oben)) vb = 1;
    else if (eigen(W.ventil_unten)) vb = 0;
    else if (isNum(s)) vb = clamp(Number(s) > 1 ? Number(s) / 100 : Number(s), 0, 1);
    else if (sl === 'on' || /warm|ww|dhw|trink|oben|upper|hot/.test(sl)) vb = 1;
    else if (sl === 'off' || /heiz|puffer|unten|lower|heat|buffer|hz/.test(sl)) vb = 0;
    // Optional: Ventile, die umgekehrt melden (z. B. "on" = Heizung) / valves reporting the other way round
    if (vb !== null && W.ventil_invertieren === true) vb = 1 - vb;
  }
  const wpO = wp_on && (vb === null || vb > 0.04), wpU = wp_on && (vb === null || vb < 0.96);
  const tO = vb === null ? 1 : 1 / Math.max(vb, 0.04), tU = vb === null ? 1 : 1 / Math.max(1 - vb, 0.04);

  return { W, WP, wp, wp_sperre, wp_abtau, kuehl, wp_on, CW, CK, QT, vb, wpO, wpU, tO, tU };
}

// Heat source pipes (brine/water): independent of the valve position.
function renderSourcePipes({ model, point, F, W, ON, QT, wp_on, primaryPipe }) {
  let o = '';
    const qon = sourcePumpState(W, wp_on, ON);
    const ia = point(model.connections['source-in'].from), ib = point(model.connections['source-in'].to);
    const oa = point(model.connections['source-out'].from), ob = point(model.connections['source-out'].to);
    if (model.layoutRouting && primaryPipe) {
      // Layouts: both connections are routed with the other pipes. Brine flows
      // down the first pipe, through the loop and back up; well water flows the
      // other way, against the direction of the connections.
      const reverse = QT === 'wasser';
      o += primaryPipe('source-in', '', F.quelle, qon, 1, reverse) + primaryPipe('source-out', '', F.quelle, qon, 1, reverse);
      if (QT === 'sole') o += rohr(`M${ib.x} ${ib.y}Q${ib.x} ${ib.y + 12} ${(ib.x + oa.x) / 2} ${ib.y + 12}Q${oa.x} ${oa.y + 12} ${oa.x} ${oa.y}`, F.quelle, qon);
      return o;
    }
    if (QT === 'sole') {
      const ground = model.connections['source-ground-loop'], gs = point(ground.from), ge = point(ground.to);
      const toGround = gs.x !== ib.x || gs.y !== ib.y ? `H${gs.x}V${gs.y}` : '';
      const fromGround = ge.x !== oa.x || ge.y !== oa.y ? `H${oa.x}V${oa.y}` : '';
      o += rohr(`M${ia.x} ${ia.y}V381A9 9 0 0 1 400 399V${ib.y}${ib.x !== 400 ? `H${ib.x}` : ''}${toGround}Q${gs.x} ${gs.y + 12} ${(gs.x + ge.x) / 2} ${gs.y + 12}Q${ge.x} ${ge.y + 12} ${ge.x} ${ge.y}${fromGround}V399A9 9 0 0 1 430 381V${ob.y}${ob.x !== 430 ? `H${ob.x}` : ''}`, F.quelle, qon);
    }
    else o += rohr(`M${ib.x} ${ib.y}V399A9 9 0 0 0 400 381V${ia.y}${ia.x !== 400 ? `H${ia.x}` : ''}`, F.quelle, qon) + rohr(`M${ob.x} ${ob.y}V381A9 9 0 0 1 430 399V${oa.y}${oa.x !== 430 ? `H${oa.x}` : ''}`, F.quelle, qon);
  return o;
}

// Pipes of a heat pump with the diverter valve in the supply. Paths run in flow
// direction. The supply to the hot-water tank crosses the fresh-water return and
// the tank return; the supply to the valve crosses the combined return.
function renderSupplyValvePipes({ primaryPipe, FM, model, point, SPLIT, y_bo, y_bu, y_ro, y_ru, CK, CW, wpO, tO, wpU, tU, wp_on }) {
  let o = '';
  const k = model.connections, separate = !k['wp-return'], y_m = model.geometry.ym;
  const upperReturn = point(k['wp-upper-return'].to), lowerReturn = point(k['wp-lower-return'].to);
  // Tank returns: down (hot-water tank) or up (buffer) to the heat pump return.
  o += primaryPipe('wp-upper-return', `M206 ${y_bo}H302Q310 ${y_bo} 310 ${y_bo + 8}V${upperReturn.y}${separate ? 'H326' : ''}`, CK, wpO, tO);
  o += primaryPipe('wp-lower-return', separate
    ? `M206 ${y_bu}H312Q320 ${y_bu} 320 ${y_bu - 8}V${lowerReturn.y}H326`
    : `M206 ${y_bu}H302Q310 ${y_bu} 310 ${y_bu - 8}V${lowerReturn.y}`, CK, wpU, tU);
  if (!separate) {
    // Layouts: the junction sits in front of the heat pump port.
    const rj = model.junctions['return-junction'], wr = point(k['wp-return'].to);
    o += primaryPipe('wp-return', model.layoutRouting ? `M${rj.x} ${rj.y}H${wr.x}` : `M310 ${upperReturn.y}H326`, CK, wp_on);
  }
  // Valve to the hot-water tank (upper): bridges over the fresh-water return and the tank return.
  const fmY = FM && SPLIT ? point(k['fm-return'].to).y : y_bo - 14;
  const crossings = [...(FM && SPLIT ? [fmY] : []), y_bo].filter(y => y > y_ro + 8 && y < y_m - 18).sort((a, b) => b - a);
  o += primaryPipe('wp-upper-supply', `M262 ${y_m - 14}H258Q250 ${y_m - 14} 250 ${y_m - 22}` + crossings.map(y => `V${y + 4}A4 4 0 0 0 250 ${y - 4}`).join('') + `V${y_ro + 8}Q250 ${y_ro} 242 ${y_ro}H206`, CW, wpO, tO);
  // Valve to the buffer (lower).
  o += primaryPipe('wp-lower-supply', `M262 ${y_m + 14}H225V${y_ru}H206`, CW, wpU, tU);
  // Heat pump to the valve: the bridge crosses the blue return without joining it.
  o += primaryPipe('wp-valve-supply', `M350 146V136Q350 128 342 128H333Q325 128 325 136V${y_m}H315A5 5 0 0 0 305 ${y_m}H277`, CW, wp_on);
  return o;
}

function renderPrimaryPipes({ primaryPipe, FM, WP, model, point, F, fm_on, c, SPLIT, y_bo, y_bu, CK, wpO, tO, wpU, tU, wp_on, y_ro, y_ru, CW, HK, QS, W, ON, QT }) {
  let o = '';
  if (FM) {
    const fs = point(model.connections['fm-supply'].from), fe = point(model.connections['fm-supply'].to);
    const fr = point(model.connections['fm-return'].from), ft = point(model.connections['fm-return'].to);
    o += primaryPipe('fm-supply', `M${fs.x} ${fs.y}H${fe.x}${fe.y !== fs.y ? `V${fe.y}` : ''}`, F.warm, fm_on);
    // Separate tanks need the fresh-water return on the hot-water tank,
    // while shared tanks retain the bottom connection.
    const radius = Math.min(8, Math.max(0, (ft.y - fr.y) / 2));
    const simpleReturn = WP && ft.y > 108 && ft.y <= 147 && !c.wp.wmz;
    // With the valve in the supply the heat pump supply runs down at x=325; keep clear of it.
    const returnX = WP && c.wp.ventil_position === 'vorlauf' ? 300 : simpleReturn ? 280 : WP && (ft.y > 108 || c.wp.wmz) ? 322 : 315;
    // Near the charging-pipe corner, cross its straight leg instead. With a
    // meter on that leg, carry the return below the crossing and back up.
    const returnDetour = WP && ft.y <= 147 && !!c.wp.wmz;
    const detourY = Math.max(155, ft.y + 32);
    const fmRuecklauf = SPLIT
      ? returnDetour
        ? `M${fr.x} ${fr.y}H330Q322 ${fr.y} 322 ${fr.y + 8}V${detourY - 8}Q322 ${detourY} 314 ${detourY}H288Q280 ${detourY} 280 ${detourY - 8}V${ft.y + 8}Q280 ${ft.y} 272 ${ft.y}H${ft.x}`
        : `M${fr.x} ${fr.y}H${returnX + radius}Q${returnX} ${fr.y} ${returnX} ${fr.y + radius}V${ft.y - radius}Q${returnX} ${ft.y} ${returnX - radius} ${ft.y}H${ft.x}`
      : `M${fr.x} ${fr.y}H458Q466 90 466 98V382Q466 390 458 390H${ft.x + 8}Q${ft.x} 390 ${ft.x} 382V${ft.y}`;
    o += primaryPipe('fm-return', fmRuecklauf, F.kalt, fm_on);
  }
  if (WP && c.wp.ventil_position === 'vorlauf') {
    o += renderSupplyValvePipes({ primaryPipe, FM, model, point, SPLIT, y_bo, y_bu, y_ro, y_ru, CK, CW, wpO, tO, wpU, tU, wp_on });
    if (QS) o += renderSourcePipes({ model, point, F, W, ON, QT, wp_on, primaryPipe });
  } else if (WP) {
    const returnTee = HK ? model.junctions[model.connections['wp-lower-return'].via[0]] : null;
    const wo = point(model.connections['wp-upper-return'].from), wv = point(model.connections['wp-upper-return'].to);
    const wu = point(model.connections['wp-lower-return'].from), wvu = point(model.connections['wp-lower-return'].to);
    const wvp = point(model.connections['wp-valve-return'].from), wr = point(model.connections['wp-valve-return'].to);
    const ws = point(model.connections['wp-upper-supply'].from), wst = point(model.connections['wp-upper-supply'].to);
    const wl = point(model.connections['wp-lower-supply'].from), wlt = point(model.connections['wp-lower-supply'].to);
    o += primaryPipe('wp-upper-return', `M${wo.x} ${wo.y}H252Q262 ${y_bo} 262 ${y_bo + 10}V${wv.y}${wv.x !== 262 ? `H${wv.x}` : ''}`, CK, wpO, tO);
    o += primaryPipe('wp-lower-return', `M${wu.x} ${wu.y}${returnTee && returnTee.y !== wu.y ? `V${returnTee.y}` : ''}H252Q262 ${returnTee ? returnTee.y : y_bu} 262 ${(returnTee ? returnTee.y : y_bu) - 10}V${wvu.y}${wvu.x !== 262 ? `H${wvu.x}` : ''}`, CK, wpU, tU);
    o += primaryPipe('wp-valve-return', `M${wvp.x} ${wvp.y}H${wr.x}${wr.y !== wvp.y ? `V${wr.y}` : ''}`, CK, wp_on);
    // Bridge the fresh-water return where it crosses the hot-water charging pipe.
    const simpleReturn = FM && SPLIT && y_bo - 14 > 108 && y_bo - 14 <= 147 && !c.wp.wmz;
    const wwLadung = FM && SPLIT && (y_bo - 14 > 108 || c.wp.wmz) && !simpleReturn
      ? 'H328A6 6 0 0 1 316 128H308'
      : 'H308';
    const fmY = FM && SPLIT ? point(model.connections['fm-return'].to).y : y_bo - 14;
    const bridgeY = simpleReturn ? 90 : fmY;
    const verticalBridge = FM && SPLIT && (simpleReturn || (!c.wp.wmz && fmY >= y_ro + 20 && fmY <= 108))
      ? `V${bridgeY + 6}A6 6 0 0 1 300 ${bridgeY - 6}` : '';
    const meter = model.connections['wp-upper-supply'].via.length ? model.junctions[model.connections['wp-upper-supply'].via[0]] : null;
    const meterDetour = meter && (meter.x !== 300 || meter.y > 120 || meter.y < y_ro + 8) ? `V${meter.y}H${meter.x}H300` : '';
    o += primaryPipe('wp-upper-supply', `M${ws.x} ${ws.y}V136Q350 128 342 128${wwLadung}Q300 128 300 120${verticalBridge}${meterDetour}V${y_ro + 8}Q300 ${y_ro} 292 ${y_ro}H${wst.x}${wst.y !== y_ro ? `V${wst.y}` : ''}`, CW, wpO, tO);
    const sj = HK ? model.junctions[model.connections['wp-lower-supply'].via[0]] : null;
    // The tees lie on these continuous paths; their explicit via references
    // record incidence without changing the legacy SVG paint order.
    const lowerBridge = FM && SPLIT ? 'H268A6 6 0 0 0 256' : 'H270A8 8 0 0 0 254';
    o += primaryPipe('wp-lower-supply', `M${wl.x} ${wl.y}${sj && sj.y !== wl.y ? `V${sj.y}` : ''}${lowerBridge} ${sj ? sj.y : y_ru}H${wlt.x}${wlt.y !== (sj ? sj.y : y_ru) ? `V${wlt.y}` : ''}`, CW, wpU, tU);
    if (QS) o += renderSourcePipes({ model, point, F, W, ON, QT, wp_on, primaryPipe });
  }
  return o;
}

function renderAdditionalAndSolarPipes({ K, SO, model, point, F, k_pumpe, so_on, primaryPipe }) {
  let o = '';
  if (K) {
    const returnFirst = model.connections[K.pumpe ? 'additional-return-tank' : 'additional-return'];
    const returnLast = model.connections[K.pumpe ? 'additional-return-device' : 'additional-return'];
    const supply = model.connections['additional-supply'];
    const a = point(returnFirst.from), d = point(returnLast.to), e = point(supply.from), b = point(supply.to);
    const middle = K.pumpe ? model.connections['additional-pump-through'] : null;
    const pin = K.pumpe ? point(returnFirst.to) : null, m1 = middle ? point(middle.from) : null, m2 = middle ? point(middle.to) : null, pout = K.pumpe ? point(returnLast.from) : null;
    const through = pin && (pin.y !== a.y || pout.y !== a.y || pin.x <= pout.x || m1.x !== pin.x || m1.y !== pin.y || m2.x !== pout.x || m2.y !== pout.y) ? `H${pin.x}V${pin.y}H${m1.x}V${m1.y}H${m2.x}V${m2.y}H${pout.x}V${pout.y}V${d.y}` : '';
    const meter = supply.via.length ? model.junctions[supply.via[0]] : null;
    const detour = meter && (meter.y !== e.y || meter.x < Math.min(e.x, b.x) || meter.x > Math.max(e.x, b.x)) ? `H${meter.x}V${meter.y}` : '';
    if (model.layoutRouting && primaryPipe) {
      if (K.pumpe) {
        o += primaryPipe('additional-return-tank', `M${a.x} ${a.y}H${pin.x}`, F.kalt, k_pumpe);
        o += rohr(`M${pin.x} ${pin.y}H${m1.x}V${m1.y}H${m2.x}V${m2.y}H${pout.x}`, F.kalt, k_pumpe);
        o += primaryPipe('additional-return-device', `M${pout.x} ${pout.y}H${d.x}`, F.kalt, k_pumpe);
      } else o += primaryPipe('additional-return', `M${a.x} ${a.y}${through}H${d.x}${!through && d.y !== a.y ? `V${d.y}` : ''}`, F.kalt, k_pumpe);
      o += primaryPipe('additional-supply', `M${e.x} ${e.y}${detour}H${b.x}${(detour ? meter.y : e.y) !== b.y ? `V${b.y}` : ''}`, F.warm, k_pumpe);
    } else o += rohr(`M${a.x} ${a.y}${through}H${d.x}${!through && d.y !== a.y ? `V${d.y}` : ''}`, F.kalt, k_pumpe) + rohr(`M${e.x} ${e.y}${detour}H${b.x}${(detour ? meter.y : e.y) !== b.y ? `V${b.y}` : ''}`, F.warm, k_pumpe);
  }
  if (SO) {
    const supply = model.connections['solar-supply'], a = point(supply.to), cs = point(supply.from);
    const first = model.connections[SO.pumpe ? 'solar-return-tank' : 'solar-return'];
    const last = model.connections[SO.pumpe ? 'solar-return-collector' : 'solar-return'];
    const b = point(first.from), cr = point(last.to);
    const feet = model.components['tank-feet'], lane = feet ? feet.origin.y + feet.bounds.height + 21 : 405;
    const solarSupplyPath = `M${cs.x} ${cs.y}V${lane - 18}Q${cs.x} ${lane - 10} ${cs.x + 8} ${lane - 10}H${a.x - 8}Q${a.x} ${lane - 10} ${a.x} ${lane - 18}V${a.y}`;
    if (model.layoutRouting && primaryPipe) o += primaryPipe('solar-supply', solarSupplyPath, F.warm, so_on);
    else o += rohr(solarSupplyPath, F.warm, so_on);
    const middle = SO.pumpe ? model.connections['solar-pump-through'] : null;
    const pin = SO.pumpe ? point(first.to) : null, m1 = middle ? point(middle.from) : null, m2 = middle ? point(middle.to) : null, pout = SO.pumpe ? point(last.from) : null;
    const through = pin && (pin.x !== cr.x || pout.x !== cr.x || pin.y <= pout.y || m1.x !== pin.x || m1.y !== pin.y || m2.x !== pout.x || m2.y !== pout.y) ? `V${pin.y}H${pin.x}V${m1.y}H${m1.x}V${m2.y}H${m2.x}V${pout.y}H${pout.x}H${cr.x}` : '';
    if (model.layoutRouting && primaryPipe) {
      if (SO.pumpe) {
        o += primaryPipe('solar-return-tank', `M${b.x} ${b.y}V${lane}H${pin.x}V${pin.y}`, F.kalt, so_on);
        o += rohr(`M${pin.x} ${pin.y}V${m1.y}H${m1.x}V${m2.y}H${m2.x}V${pout.y}`, F.kalt, so_on);
        o += primaryPipe('solar-return-collector', `M${pout.x} ${pout.y}V${cr.y}H${cr.x}`, F.kalt, so_on);
      } else o += primaryPipe('solar-return', `M${b.x} ${b.y}V${lane - 8}Q${b.x} ${lane} ${b.x - 8} ${lane}H${cr.x + 8}Q${cr.x} ${lane} ${cr.x} ${lane - 8}V${cr.y}`, F.kalt, so_on);
    } else o += rohr(`M${b.x} ${b.y}V${lane - 8}Q${b.x} ${lane} ${b.x - 8} ${lane}H${cr.x + 8}Q${cr.x} ${lane} ${cr.x} ${lane - 8}${through}V${cr.y}`, F.kalt, so_on);
  }

  return o;
}

function renderHeatingPipes({ primaryPipe, WP, akt, distributorRunning, wpU, model, point, td, hk_fl, FM, W8, y_bu, y_m, y_ru, CK, CW, hks, aktReturn, aktSupply, y_rv, y_vv }) {
  let o = '';
  const verteiler = (edge, cl) => {
    const from = point(edge.from), to = point(edge.to);
    const points = edge.via.map((id) => model.junctions[id]);
    const route = (offset) => {
      if (to.y === from.y && points.every((j) => j.y === from.y && j.x >= Math.min(from.x, to.x) && j.x <= Math.max(from.x, to.x))) return `M${from.x} ${from.y + offset}H${to.x}`;
      return `M${from.x} ${from.y + offset}` + points.map((j) => `H${j.x}V${j.y + offset}`).join('') + `H${to.x}V${to.y + offset}`;
    };
    return `<path d="${route(0)}" stroke="#000" stroke-opacity=".35" stroke-width="18"/><path d="${route(0)}" stroke="${cl}" stroke-width="14"/>` +
      `<path d="${route(-3)}" stroke="#fff" stroke-opacity=".25" stroke-width="3"/>` +
      `<rect x="${from.x - 5}" y="${from.y - 10}" width="5" height="20" rx="1.5" class="wk"/><rect x="${to.x}" y="${to.y - 10}" width="5" height="20" rx="1.5" class="wk"/>`;
  };
  if (WP && (akt.length || distributorRunning) && !wpU) {
    const supply = model.connections['wp-lower-supply'], ret = model.connections['wp-lower-return'];
    const a = point(supply.to), b = point(ret.from), sj = model.junctions[supply.via[0]], rj = model.junctions[ret.via[0]];
    if (model.layoutRouting) {
      // Only the horizontal legs between the tank and the two tees carry
      // heating flow here. Follow the same bridges in reverse direction.
      const leg = (id, from, to) => {
        const sign = Math.sign(to.x-from.x);
        let path = `M${from.x} ${from.y}`;
        const crossings = model.layoutRoutes[id].crossings.filter(({bridge, point:p}) =>
          bridge && p.y === from.y && (p.x-from.x)*sign > 0 && (to.x-p.x)*sign > 0);
        for (const {point:p} of crossings.sort((a,b) => sign*(a.point.x-b.point.x)))
          path += `L${p.x-6*sign} ${p.y}A6 6 0 0 0 ${p.x+6*sign} ${p.y}`;
        return path + `L${to.x} ${to.y}`;
      };
      o += `<path d="${leg('wp-lower-supply',a,sj)}${leg('wp-lower-return',rj,b)}" class="w3" style="${td}"/>`;
    } else o += `<path d="M${a.x} ${a.y}H254A8 8 0 0 1 270 ${sj.y}H${sj.x}M${rj.x} ${rj.y}H${b.x}${b.y !== rj.y ? `V${b.y}` : ''}" class="w3" style="${td}"/>`;
  }
  const hs = model.connections['hk-supply'], hr = model.connections['hk-return'];
  const source = point(hs.from), sink = point(hs.to);
  const back = point(hr.from), backEnd = point(hr.to);
  const tf = 1 / Math.max(hk_fl, 0.04), fl1 = hk_fl > 0.04;
  if (model.layoutRouting) {
    o += primaryPipe('hk-return', '', CK, fl1, tf) + primaryPipe('hk-supply', '', CW, fl1, tf);
  } else {
  const jmp = (x) => (FM ? `399A9 9 0 0 0 ${x} 381` : '381');
  const rl1 = W8 ? `M${back.x} ${back.y}H320Q312 462 312 454V${jmp(312)}` : `M${back.x} ${back.y}V${jmp(312)}`;
  o += rohr(WP ? `${rl1}V368Q312 360 304 360H${backEnd.x + 8}Q${backEnd.x} 360 ${backEnd.x} ${backEnd.y + 12}V${backEnd.y}` : `${rl1}V${y_bu + 8}Q312 ${y_bu} 304 ${y_bu}H${backEnd.x}${backEnd.y !== y_bu ? `V${backEnd.y}` : ''}`, CK, fl1, tf);
  o += rohr((WP ? `M${source.x} ${source.y}V${y_m - 9}A9 9 0 0 0 295 ${y_m + 9}V351A9 9 0 0 0 295 369`
    : `M${source.x} ${source.y}H287Q295 ${y_ru} 295 ${y_ru + 8}V${y_bu - 9}A9 9 0 0 0 295 ${y_bu + 9}`) +
    `V${FM ? '381A9 9 0 0 0 295 399' : '399'}` + (W8 ? `V402Q295 410 303 410H304A8 8 0 0 1 320 410H${sink.x}${sink.y !== 410 ? `V${sink.y}` : ''}` : `V${sink.y}${sink.x !== 295 ? `H${sink.x}` : ''}`), CW, fl1, tf);
  }
  if (W8 && model.layoutRouting) {
    o += primaryPipe('separator-supply', '', CW, fl1, tf) + primaryPipe('separator-return', '', CK, fl1, tf);
  } else if (W8) {
    const ss = model.connections['separator-supply'], sr = model.connections['separator-return'];
    const a = point(ss.from), b = point(ss.to), d = point(sr.from), e = point(sr.to);
    o += rohr(`M${a.x} ${a.y}H348Q356 410 356 418V${b.y}${b.x !== 356 ? `H${b.x}` : ''}`, CW, fl1, tf);
    o += rohr(`M${d.x} ${d.y}V470Q372 462 364 462A8 8 0 0 0 348 462H${e.x}${e.y !== 462 ? `V${e.y}` : ''}`, CK, fl1, tf);
  }
  for (const [i, x] of hks.entries()) {
    const edge = model.connections[`heating-return-${i}`], a = point(edge.from), b = point(edge.to);
    const rx = a.x;
    if (x.MIX) {
      const j = model.junctions[edge.via[0]], bypassEdge = model.connections[`heating-bypass-${i}`];
      const bypassStart = point(bypassEdge.from), bypass = point(bypassEdge.to);
      o += rohr(`M${rx} ${a.y}V${j.y}${j.x !== rx ? `H${j.x}` : ''}`, CK, x.on);
      o += rohr(`M${j.x} ${j.y}V${b.y}${b.x !== j.x ? `H${b.x}` : ''}`, CK, x.on && x.a > 0.04, 1 / Math.max(x.a, 0.04));
      o += rohr(`M${bypassStart.x} ${bypassStart.y}H${bypass.x}${bypass.y !== bypassStart.y ? `V${bypass.y}` : ''}`, CK, x.on && x.a < 0.96, 1 / Math.max(1 - x.a, 0.04));
    } else o += rohr(`M${rx} ${a.y}V${b.y}${b.x !== rx ? `H${b.x}` : ''}`, CK, x.on);
  }
  const railAnimation = (from, to, edge, y) => {
    const nodes = [point(edge.from), ...edge.via.map((id) => model.junctions[id]), point(edge.to)];
    const vertices = [nodes[0]];
    for (const node of nodes.slice(1)) {
      const previous = vertices[vertices.length - 1];
      if (previous.x !== node.x) vertices.push({ x: node.x, y: previous.y });
      if (vertices[vertices.length - 1].y !== node.y) vertices.push(node);
    }
    const index = (p) => vertices.findIndex((v) => v.x === p.x && v.y === p.y);
    const first = index(from), last = index(to);
    if (first < 0 || last < 0) return `M${from.x} ${from.y}H${to.x}${to.y !== from.y ? `V${to.y}` : ''}`;
    const section = first <= last ? vertices.slice(first, last + 1) : vertices.slice(last, first + 1).reverse();
    if (section.every((v) => v.y === y)) return `M${from.x} ${from.y}H${to.x}`;
    return `M${from.x} ${from.y}` + section.slice(1).map((v, i) => v.x === section[i].x ? `V${v.y}` : `H${v.x}`).join('');
  };
  o += verteiler(model.connections['manifold-return'], CK);
  if (akt.length) {
    const i = akt[aktReturn.indexOf(Math.min(...aktReturn))], from = model.junctions[`manifold-return-${i}`], to = model.junctions['manifold-primary-return'];
    o += `<path d="${railAnimation(from, to, model.connections['manifold-return'], y_rv)}" class="w3" style="${td}"/>`;
  }
  for (const [i, x] of hks.entries()) {
    const edge = model.connections[`heating-supply-${i}`], a = point(edge.from);
    const b = point(!x.MIX && x.pumpe ? model.connections[`heating-pump-out-${i}`].to : edge.to);
    const sx = a.x, jump = `M${sx} ${a.y}V${y_rv - 11}A11 11 0 0 1 ${sx} ${y_rv + 11}`;
    const throughPump = (start, target, inlet) => {
      if (!x.pumpe) return `V${target.y}${target.x !== start.x ? `H${target.x}` : ''}`;
      const outlet = point(model.connections[`heating-pump-out-${i}`].from), pump = model.components[`heating-pump-${i}`];
      const middle = model.connections[`heating-pump-through-${i}`], m1 = point(middle.from), m2 = point(middle.to);
      const standard = inlet.x === start.x && outlet.x === start.x && inlet.y === pump.baseOrigin.y && outlet.y === pump.baseOrigin.y + 20 && m1.x === inlet.x && m1.y === inlet.y && m2.x === outlet.x && m2.y === outlet.y;
      return standard ? `V${target.y}${target.x !== start.x ? `H${target.x}` : ''}` : `V${inlet.y}H${inlet.x}V${m1.y}H${m1.x}V${m2.y}H${m2.x}V${outlet.y}H${outlet.x}V${target.y}${target.x !== outlet.x ? `H${target.x}` : ''}`;
    };
    if (x.MIX) {
      const mixed = model.connections[`heating-mixed-${i}`], d = point(mixed.from), e = point(x.pumpe ? model.connections[`heating-pump-out-${i}`].to : mixed.to);
      o += rohr(`${jump}V${b.y}${b.x !== sx ? `H${b.x}` : ''}`, CW, x.on && x.a > 0.04, 1 / Math.max(x.a, 0.04));
      o += rohr(`M${d.x} ${d.y}${throughPump(d, e, point(mixed.to))}`, x.c, x.on);
    } else o += rohr(`${jump}${throughPump(a, b, point(edge.to))}`, CW, x.on);
  }
  o += verteiler(model.connections['manifold-supply'], CW);
  if (akt.length) {
    const i = akt[aktSupply.indexOf(Math.min(...aktSupply))], from = model.junctions['manifold-primary-supply'], to = model.junctions[`manifold-supply-${i}`];
    o += `<path d="${railAnimation(from, to, model.connections['manifold-supply'], y_vv)}" class="w3" style="${td}"/>`;
  }
  return o;
}

function renderDistrictPipes({ model, point, F, k_feuer, primaryPipe }) {
  const a = point(model.connections['district-supply'].from), b = point(model.connections['district-supply'].to);
  const d = point(model.connections['district-return'].from), e = point(model.connections['district-return'].to);
  return model.layoutRouting && primaryPipe
    ? primaryPipe('district-supply', `M${a.x} ${a.y}V${b.y}${b.x !== a.x ? `H${b.x}` : ''}`, F.warm, k_feuer) + primaryPipe('district-return', `M${d.x} ${d.y}V${e.y}${e.x !== d.x ? `H${e.x}` : ''}`, F.kalt, k_feuer)
    : rohr(`M${a.x} ${a.y}V${b.y}${b.x !== a.x ? `H${b.x}` : ''}`, F.warm, k_feuer) + rohr(`M${d.x} ${d.y}V${e.y}${e.x !== d.x ? `H${e.x}` : ''}`, F.kalt, k_feuer);
}

function renderFreshWaterModule({ FM, FMx, model, portStub, openComponent, closeComponent, c, more, zapf, F, fmTempText, fmFlowText }) {
  if (!FM) return '';
  let o = '';
  const b = model.components.fm, { x, y } = b.origin, { width, height } = b.bounds;
  o += `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="12" fill="url(#wwRed)" filter="url(#wwShadow)"/><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="12" fill="url(#wwBox)"/>`;
  o += portStub(model.connections['fm-supply'].to) + portStub(model.connections['fm-return'].from) + portStub('fm.cold-water') + portStub('fm.hot-water');
  o += openComponent('fm');
  o += `<text x="352" y="32" font-size="8" class="wt" letter-spacing="2" fill="#fff" opacity=".85"${fitLabel(model, esc(c.hersteller), 6, 52)}>${esc(c.hersteller)}</text><text x="352" y="92" font-size="22" font-weight="800" fill="#fff"${fitLabel(model, esc(c.name_fm), 2, 37)}>${esc(c.name_fm)}</text>`;
  if (FMx && (FMx.temp || FMx.durchfluss)) {
    o += `<g${more(FMx.temp || FMx.durchfluss)}><rect x="392" y="62" width="52" height="34" rx="5" fill="#0f1114" fill-opacity=".85" stroke="#fff" stroke-opacity=".08"/>`;
    if (FMx.temp) o += `<text x="418" y="${FMx.durchfluss ? 77 : 84}" font-size="11" class="wc wt" fill="${zapf ? F.aktiv : '#e0e3e7'}"${fitLabel(model, fmTempText, 6, 46)}>${fmTempText}</text>`;
    if (FMx.durchfluss) o += `<text x="418" y="${FMx.temp ? 90 : 84}" font-size="8.5" class="wc" fill="${zapf ? F.aktiv : '#9aa0a6'}"${fitLabel(model, fmFlowText, 8, 46)}>${fmFlowText}</text>`;
    o += '</g>';
    o += `<path d="M430 22C426 29 424 32 424 35A6 6 0 0 0 436 35C436 32 434 29 430 22Z" fill="#fff" opacity=".85"/>`;
  } else o += `<path d="M430 30C424 40 421 45 421 49A9 9 0 0 0 439 49C439 45 436 40 430 30Z" fill="#fff" opacity=".85"/>`;
  o += closeComponent('fm');
  return o;
}

function renderDomesticPipes({ TW, ZK, model, point, dc, de, dh, dw, F, zirk_on, zapf, primaryPipe }) {
  let o = '';
  if (TW) {
    if (ZK) {
      const hot = model.connections['circulation-hot'], cold = model.connections['circulation-cold'];
      const middle = model.connections['circulation-pump-through'];
      const a = point(hot.from), pin = point(hot.to), m1 = point(middle.from), m2 = point(middle.to), pout = point(cold.from), b = point(cold.to);
      const through = pin.y !== a.y || pout.y !== a.y || pin.x <= pout.x || m1.x !== pin.x || m1.y !== pin.y || m2.x !== pout.x || m2.y !== pout.y ? `H${pin.x}V${pin.y}H${m1.x}V${m1.y}H${m2.x}V${m2.y}H${pout.x}V${pout.y}V${b.y}` : '';
      if (model.layoutRouting && primaryPipe) {
        o += primaryPipe('circulation-hot', `M${a.x} ${a.y}H${pin.x}`, F.tw_warm, zirk_on);
        o += rohr(`M${pin.x} ${pin.y}H${m1.x}V${m1.y}H${m2.x}V${m2.y}H${pout.x}`, F.tw_warm, zirk_on);
        o += primaryPipe('circulation-cold', `M${pout.x} ${pout.y}H${b.x}`, F.tw_warm, zirk_on);
      } else o += rohr(`M${a.x} ${a.y}${through}H${b.x}${!through && b.y !== a.y ? `V${b.y}` : ''}`, F.tw_warm, zirk_on);
    }
    const domesticPath = (a, b, edge) => {
      const points = edge.via.map((id) => model.junctions[id]);
      if (points.every((j) => j.x === a.x && j.y >= Math.min(a.y, b.y) && j.y <= Math.max(a.y, b.y))) return `M${a.x} ${a.y}V${b.y}${b.x !== a.x ? `H${b.x}` : ''}`;
      return `M${a.x} ${a.y}` + points.map((j) => `V${j.y}H${j.x}`).join('') + `V${b.y}H${b.x}`;
    };
    const coldPath = domesticPath(dc, de, model.connections['domestic-cold']), hotPath = domesticPath(dh, dw, model.connections['domestic-hot']);
    if (model.layoutRouting && primaryPipe) o += primaryPipe('domestic-cold', coldPath, F.tw_kalt) + primaryPipe('domestic-hot', hotPath, F.tw_warm);
    else o += rohr(coldPath, F.tw_kalt) + rohr(hotPath, F.tw_warm);
    const coldFlow = model.layoutRoutes?.['domestic-cold']?.path || coldPath, hotFlow = model.layoutRoutes?.['domestic-hot']?.path || hotPath;
    if (zapf) o += `<path d="${coldFlow}${hotFlow}" class="w3"/>`;
    else if (zirk_on) {
      const cj = point(model.connections['circulation-cold'].to), hj = point(model.connections['circulation-hot'].from);
      o += `<path d="M${cj.x} ${cj.y}V${de.y}${de.x !== cj.x ? `H${de.x}` : ''}M${dh.x} ${dh.y}V${hj.y}${hj.x !== dh.x ? `H${hj.x}` : ''}" class="w3"/>`;
    }
  }
  return o;
}

function renderDomesticWater({ TW, ZK, c, model, tk, tw, F, zirk_on, zapf, more, zaehlerSym, pumpe, L, TT, FMx, S, NUM, U, ON }) {
  let o = '';
  const TWc = c.trinkwasser;
  if (TW) {
    const domesticOffset = model.components['domestic-boundary'].origin.y - model.components['domestic-boundary'].baseOrigin.y;
    o += TWc && TWc.zaehler ? `<g${more(TWc.zaehler)}>${zaehlerSym(model.components['domestic-meter'].origin.x + 6, model.components['domestic-meter'].origin.y + 6)}</g>` : `<path d="M${tk - 4}${-23 + domesticOffset}l4 4 4-4" class="wa"/>`;
    o += `<path d="M${tw - 4}${-19 + domesticOffset}l4-4 4 4" class="wa"/>`;
    if (ZK) {
      const b = model.components['circulation-pump'], px = b.origin.x + 10, py = b.origin.y + 10;
      o += `<g data-act="zirk" class="wx"><title>${L.zirkTitle}</title><circle cx="${px}" cy="${py}" r="14" fill="transparent"/>${pumpe(px, py, 'l', zirk_on)}</g>`;
      o += `<text x="${px}" y="${py - 14}" font-size="7" class="wc ws" font-weight="600">${L.zirk}</text>`;
    }
    o += `<text x="${tk - 8}" y="${-14 + domesticOffset}" font-size="7.5" class="we" font-weight="600" fill="${F.tw_kalt}">${esc(c.text_tw_kalt ?? L.kalt)}</text><text x="${tw + 8}" y="${-14 + domesticOffset}" font-size="7.5" font-weight="600" fill="${F.tw_warm}">${esc(c.text_tw_warm ?? L.warm)}</text>`;
    if (TT && FMx && (FMx.temp || FMx.durchfluss))
      o += `<text x="${tw + 8}" y="${-3 + domesticOffset}" font-size="8" class="wt"${more(FMx.temp || FMx.durchfluss)} fill="${zapf ? F.aktiv : '#9aa0a6'}">${[FMx.temp ? fmt(S(FMx.temp)) : '', FMx.durchfluss ? r1(NUM(FMx.durchfluss)) + ' l/min' : ''].filter(Boolean).join(' · ')}</text>`;
    if (TWc) {
      const z1 = [TWc.temp ? fmt(S(TWc.temp)) : '', TWc.zaehler ? `${r1(NUM(TWc.zaehler))} ${U(TWc.zaehler, 'm³')}` : ''].filter(Boolean).join(' · ');
      if (z1) o += `<text x="${tk - 8}" y="${-3 + domesticOffset}" font-size="8" class="we wv wx" data-more="${esc(TWc.temp || TWc.zaehler)}">${esc(z1)}</text>`;
      if (TWc.enthaertung) {
        const softener = softenerState(TWc.enthaertung, L, S, U, ON);
        o += `<text x="${tk - 8}" y="${8 + domesticOffset}" font-size="8" class="we ws wx" data-more="${esc(TWc.enthaertung)}">${L.enth} ${softener}</text>`;
      }
    }
  }
  return o;
}

function freshWaterState(c, FMx, ZK, S, ON, NUM) {
  const zirk_on = ZK && ON(c.zirkulationspumpe);
  const zapf = FMx && FMx.durchfluss ? NUM(FMx.durchfluss) > 0.1 : false;
  const fm_on = FMx && FMx.pumpe ? ON(FMx.pumpe) : zapf || zirk_on;
  // Keep validation and paint text identical. These strings do not affect route geometry.
  const fmTempText = FMx && FMx.temp ? fmt(S(FMx.temp)) : '';
  const fmFlowText = FMx && FMx.durchfluss ? `${r1(NUM(FMx.durchfluss))} l/min` : '';
  return { zirk_on, zapf, fm_on, fmTempText, fmFlowText };
}

function heatPumpDisplay(c, state, L, F, S, NUM) {
  const { W, WP, wp, wp_sperre, wp_abtau, kuehl, wp_on } = state;
  const wpPowerText = W && W.leistung ? watt(wp) : '';
  const wpCopText = W && W.cop ? `COP ${isNum(S(W.cop)) ? Number(S(W.cop)).toFixed(1) : '–'}` : '';
  const wpStatus = WP ? (wp_sperre ? [L.sperre, F.warm] : wp_abtau ? [L.abtauen, F.kalt] : kuehl && wp_on ? [L.kuehlen, F.kalt]
    : wp_on ? [W.waerme ? L.waerme + ' ' + watt(NUM(W.waerme)) : c.text_wp_an ?? L.wpAn, '#9aa0a6'] : [c.text_wp_aus ?? L.wpAus, '#9aa0a6']) : null;
  const wpTemperatures = W ? [W.vorlauf ? 'VL ' + fmt(S(W.vorlauf)) : '', W.ruecklauf ? 'RL ' + fmt(S(W.ruecklauf)) : ''].filter(Boolean).join(' · ') : '';
  return { wpPowerText, wpCopText, wpStatus, wpTemperatures };
}

const renderPumpe = (x, y, d, on, aktiv) => {
  const dx = { l: -1, r: 1 }[d] || 0, dy = { u: -1, d: 1 }[d] || 0, cl = on ? aktiv : '#8a9099';
  return (on ? `<circle cx="${x}" cy="${y}" r="10" fill="none" stroke="${cl}" stroke-width="1.5" class="wp"/>` : '') +
    `<circle cx="${x}" cy="${y}" r="10" fill="#2b2f35" stroke="${cl}" stroke-width="1.6"/>` +
    `<path d="M${r2(x + 10 * dx)} ${r2(y + 10 * dy)}L${r2(x - 5 * dx + 8.66 * dy)} ${r2(y - 5 * dy + 8.66 * dx)}L${r2(x - 5 * dx - 8.66 * dy)} ${r2(y - 5 * dy - 8.66 * dx)}Z" fill="${on ? aktiv : '#6b7280'}"/>`;
};
// d = -1 draws the mirrored symbol (side port left, motor right); layouts only.
const renderMischer = (x, y, cl, a, cw, ck, d = 1) =>
  `<line x1="${x}" y1="${y}" x2="${x - 18 * d}" y2="${y}" stroke="#8a9099" stroke-width="2"/>` +
  `<rect x="${d > 0 ? x - 34 : x + 18}" y="${y - 9}" width="16" height="18" rx="3" class="wm"/>` +
  `<text x="${x - 26 * d}" y="${y + 3}" font-size="8" class="wc wt" fill="#cfd4da">M</text>` +
  `<path d="M${x - 9} ${y - 14}H${x + 9}L${x} ${y}ZM${x - 9} ${y + 14}H${x + 9}L${x} ${y}ZM${x + 15 * d} ${y - 9}V${y + 9}L${x} ${y}Z" fill="#1f2329" stroke="${cl}" stroke-width="1.6" stroke-linejoin="round"/>` +
  (a !== null ? `<path d="M${x - 9} ${y - 14}H${x + 9}L${x} ${y}Z" fill="${cw}" fill-opacity="${r2(0.1 + 0.8 * a)}"/><path d="M${x + 15 * d} ${y - 9}V${y + 9}L${x} ${y}Z" fill="${ck}" fill-opacity="${r2(0.9 - 0.8 * a)}"/>` : '') +
  `<circle cx="${x}" cy="${y}" r="2.5" fill="${cl}"/>`;

const renderChip = (icon, text, on, e, aktiv) =>
  `<span class="chip${e ? ' wx' : ''}"${e ? ` data-more="${esc(e)}"` : ''}${on ? ` style="background:color-mix(in srgb,${aktiv} 16%,transparent);color:${aktiv}"` : ''}><ha-icon icon="${icon}" style="--mdc-icon-size:15px"></ha-icon>${text}</span>`;

function additionalHeatState(c, L, F, S, ON) {
  const K = c.kamin;
  const kTyp = K ? K.typ : null, kName = K ? K.name || L.typ[kTyp] : '';
  const kFeuerTyp = !!K && ['kamin', 'holzvergaser', 'pellet', 'gas', 'oel'].includes(kTyp);
  let t_k = 'x', k_tr = 'flat', k_warm = false, k_feuer = false, k_glut = false, k_pumpe = false, k_mod = ['', '#8a9099'];
  if (K) {
    t_k = K.temp ? S(K.temp) : 'x';
    const tkf = isNum(t_k) ? Number(t_k) : 0;
    if (K.trend) {
      const tr = S(K.trend).toLowerCase();
      k_tr = /steig|ris|up/.test(tr) ? 'up' : /fall|sink|down/.test(tr) ? 'down' : 'flat';
    }
    k_pumpe = K.pumpe ? ON(K.pumpe) : false;
    k_warm = isNum(t_k) && tkf >= K.warm;
    k_feuer = K.brenner ? ON(K.brenner) : !kFeuerTyp && K.pumpe ? k_pumpe : isNum(t_k) && tkf >= K.feuer;
    k_glut = kFeuerTyp && !k_feuer && k_warm;
    if (K.modus) {
      const km = S(K.modus).toLowerCase();
      k_mod = km.includes('auto') ? [L.auto, F.led] : km.includes('hand') || km.includes('manu') ? [L.hand, F.aktiv]
        : [['0', 'aus', 'off'].includes(km) ? L.modusAus : km.slice(0, 6).toUpperCase(), '#8a9099'];
    }
  }
  const kHell = !!K && ['pellet', 'gas', 'oel', 'fernwaerme', 'bhkw'].includes(kTyp);

  return { K, kTyp, kName, kFeuerTyp, t_k, k_tr, k_warm, k_feuer, k_glut, k_pumpe, k_mod, kHell };
}

function renderSolarCollector({ SO, so_on, x0, model, F, L, S, U, NUM, more, pumpe, openComponent, closeComponent }) {
  let o = '';
  if (SO) {
    o += openComponent('solar-collector');
    o += `<g${more(SO.kollektor || SO.leistung || SO.pumpe)}>`;
    o += `<path d="M${x0} 36L${x0 + 14} -22H${x0 + 70}L${x0 + 56} 36Z" fill="url(#wwSol)" stroke="#9aa0a6" stroke-width="1.2" stroke-linejoin="round"/>`;
    o += [1, 2, 3].map((k) => `<path d="M${x0 + k * 14} 36L${x0 + 14 + k * 14} -22" stroke="#9aa0a6" stroke-opacity=".6" stroke-width=".8"/>`).join('');
    o += `<path d="M${x0 + 7} 7H${x0 + 63}" stroke="#9aa0a6" stroke-opacity=".6" stroke-width=".8"/>`;
    const sc = so_on ? '#ffd23f' : '#6b7280';
    o += `<circle cx="${x0 + 80}" cy="-16" r="5" fill="${sc}"${so_on ? ' class="wb" style="animation-duration:3s"' : ''}/>` +
      [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M${x0 + 80} -24v-3" stroke="${sc}" stroke-width="1.5" stroke-linecap="round" transform="rotate(${a} ${x0 + 80} -16)"/>`).join('');
    if (SO.kollektor) o += `<text x="${x0 + 30}" y="54" font-size="11" class="wc wt${so_on ? '' : ' wv'}"${so_on ? ` fill="${F.solar}"` : ''}>${fmt(S(SO.kollektor))}</text>`;
    o += `<text x="${x0 + 30}" y="${SO.kollektor ? 66 : 54}" font-size="7.5" class="wc ws" font-weight="600" letter-spacing="1">${esc(String(SO.name || L.solar).toUpperCase())}</text></g>`;
    o += closeComponent('solar-collector');
    if (SO.pumpe) {
      const b = model.components['solar-pump'];
      o += `<g${more(SO.pumpe)}>${pumpe(b.origin.x + 10, b.origin.y + 10, 'u', so_on)}</g>`;
    }
    o += openComponent('solar-collector');
    if (SO.leistung) o += `<text x="${x0 + 30}" y="250" font-size="8.5" class="wc wt wx${so_on ? '' : ' ws'}" data-more="${esc(SO.leistung)}"${so_on ? ` fill="${F.solar}"` : ''}>${watt(NUM(SO.leistung))}</text>`;
    if (SO.wmz) o += `<text x="${x0 + 30}" y="264" font-size="8" class="wc ws wx" data-more="${esc(SO.wmz)}">${r1(NUM(SO.wmz))} ${esc(U(SO.wmz, 'kWh'))}</text>`;
    o += closeComponent('solar-collector');
  }
  return o;
}

function renderSolarExchanger({ SO, so_on, model, F, point, bufferId, portStub, openComponent, closeComponent }) {
  let o = '';
  if (SO) {
    o += openComponent('solar-exchanger');
    const edge = model.connections['solar-coil'], a = point(edge.from), b = point(edge.to);
    const coil = model.components['solar-exchanger'], dx = coil.origin.x - coil.baseOrigin.x, dy = coil.origin.y - coil.baseOrigin.y;
    const ax = a.x - dx, ay = a.y - dy, bx = b.x - dx, by = b.y - dy;
    const sp = `M${ax} ${ay}V348H180Q186 348 186 354Q186 360 180 360H128Q122 360 122 366V${by}${bx !== 122 ? `H${bx}` : ''}`;
    o += `<path d="${sp}" fill="none" stroke="${F.solar}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>`;
    if (so_on) o += `<path d="${sp}" class="w3" style="stroke-width:1.6px"/>`;
    o += closeComponent('solar-exchanger');
    o += portStub(`${bufferId}.solar-supply`) + portStub(`${bufferId}.solar-return`);
  }
  return o;
}

function solarState(c, ON, NUM) {
  const SO = c.solar;
  const so_on = SO && SO.pumpe ? ON(SO.pumpe) : SO && SO.leistung ? NUM(SO.leistung) > 10 : false;
  return { SO, so_on };
}

function distributorSlotState(slots, S, U, ON) {
  return slots.map(slot => {
    if (slot.status === 'blind') return { on: false, rows: [] };
    const rows = [];
    for (const [key, prefix] of [['vorlauf', 'VL'], ['ruecklauf', 'RL'], ['wmz', '']]) {
      if (!slot[key]) continue;
      const value = S(slot[key]);
      const text = key === 'wmz' ? `${isNum(value) ? r1(Number(value)) : '–'} ${U(slot[key], 'kWh')}` : `${prefix} ${fmt(value)}`;
      rows.push({ text, entity: slot[key] });
    }
    return { on: !!slot.pumpe && ON(slot.pumpe), rows };
  });
}

function heatingCircuitState(c, hkPos, L, S, U, ON, NUM, CW, CK) {
  const hks = c.heizkreise.map((hk, i) => {
    const MIX = !!hk.mischer, m = MIX ? S(hk.mischer) : 'x';
    const a = MIX && isNum(m) ? (clamp(Number(m), -100, 100) + 100) / 200 : 1;
    const zeilen = [];
    if (hk.vorlauf || hk.vorlauf_soll)
      zeilen.push({ t: 'VL ' + [hk.vorlauf ? fmt(S(hk.vorlauf)) : '', hk.vorlauf_soll ? '→ ' + fmt(S(hk.vorlauf_soll)) : ''].filter(Boolean).join(' '), e: hk.vorlauf || hk.vorlauf_soll });
    if (hk.raum) zeilen.push({ t: L.raum + ' ' + fmt(S(hk.raum)), e: hk.raum });
    if (hk.wmz) zeilen.push({ t: r1(NUM(hk.wmz)) + ' ' + U(hk.wmz, 'kWh'), e: hk.wmz });
    return {
      ...hk, name: hk.name || `${L.hk} ${i + 1}`, MIX, m, a, x: hkPos[i], zeilen,
      on: !!hk.pumpe && ON(hk.pumpe),
      c: MIX ? `color-mix(in srgb,${CW} ${Math.round(a * 100)}%,${CK})` : CW,
    };
  });
  const distributorSlots = c.verteiler?.anschluesse;
  const distributorState = distributorSlots ? distributorSlotState(distributorSlots, S, U, ON) : [];
  const distributorRunning = distributorState.filter(slot => slot.on).length;
  const HK = hks.length > 0 || !!distributorSlots;
  const hk_fl = distributorSlots ? distributorRunning : hks.filter((x) => x.on).reduce((s, x) => s + x.a, 0);
  const akt = hks.map((x, i) => x.on && x.a > 0.04 ? i : -1).filter((i) => i >= 0);
  return { hks, HK, hk_fl, akt, distributorSlots, distributorState, distributorRunning };
}

function energyState(c, NUM) {
  const vals = c.energie.map((e) => NUM(e.entity));
  return { vals, max: Math.max(...vals, 0.001) };
}

function renderHeatMeters({ WP, W, K, FM, SPLIT, model, point, y_ru, more, zaehlerSym, NUM, U, openComponent, closeComponent }) {
  let o = '';
  if (WP && W.wmz) {
    const label = model.components['wp-meter'].label || { x:292, y:FM && SPLIT ? Math.min(103, point(model.connections['fm-return'].to).y - 15) : 103 };
    const value = `${r1(NUM(W.wmz))} ${esc(U(W.wmz, 'kWh'))}`;
    o += openComponent('wp-meter') + `<g${more(W.wmz)}>${zaehlerSym(300, 100)}<text x="${label.x}" y="${label.y}" font-size="8" class="we wt wv"${fitLabel(model, value, 9, 48)}>${value}</text></g>` + closeComponent('wp-meter');
  }
  if (K && K.wmz) o += openComponent('additional-meter') + `<g${more(K.wmz)}>${zaehlerSym(-30, y_ru)}<text x="-30" y="${y_ru - 11}" font-size="8" class="wc wt wv">${r1(NUM(K.wmz))} ${esc(U(K.wmz, 'kWh'))}</text></g>` + closeComponent('additional-meter');
  return o;
}

function legionellaState(LG, L, F, S, ON) {
    const lAkt = LG.aktiv ? ON(LG.aktiv) : false;
    let t = '', lc = '#8a9099';
    if (lAkt) { t = L.legLaeuft; lc = F.aktiv; }
    else if (LG.letzte) {
      const s = S(LG.letzte);
      const tage = isNum(s) ? Number(s) : Number.isFinite(Date.parse(s)) ? Math.floor((Date.now() - Date.parse(s)) / 86400000) : null;
      if (tage !== null) {
        t = tage <= 0 ? L.legHeute : L.legVor(Math.round(tage));
        lc = tage <= LG.tage ? F.led : F.warm;
      }
    }
    return { lAkt, t, lc };
}

function renderLegionellaBadge({ c, L, F, S, ON, TT, tankId, openComponent, closeComponent }) {
  let o = '';
  const LG = c.legionellen;
  if (LG) {
    const { lAkt, t, lc } = legionellaState(LG, L, F, S, ON);
    const bx = TT ? 226 : 80;
    if (t) o += openComponent(tankId) + `<g data-more="${esc(LG.letzte || LG.aktiv)}" class="wx${lAkt ? ' wb' : ''}"><rect x="${bx}" y="-26" width="120" height="16" rx="8" fill="${lc}" fill-opacity=".16" stroke="${lc}"/><text x="${bx + 60}" y="-15" font-size="8" class="wc wt" fill="${lc}">${t}</text></g>` + closeComponent(tankId);
  }
  return o;
}

function renderHeatSource({ QS, QT, W, model, portStub, openComponent, closeComponent, S }) {
  if (!QS) return '';
  let o = '';
  o += openComponent('heat-source');
  o += `<rect x="382" y="404" width="100" height="156" rx="4" fill="#6b4f3a" fill-opacity=".35"/><path d="M382 404H482" stroke="#4cb050" stroke-width="3"/>`;
  if (QT === 'wasser') {
    o += `<rect x="382" y="478" width="100" height="82" rx="4" fill="#3d8bff" fill-opacity=".25"/><path d="M382 478q6-4 12 0t12 0 12 0 12 0 12 0 12 0 12 0 12 0 4 0" fill="none" stroke="#3d8bff" stroke-opacity=".7" stroke-width="1.2"/>`;
    o += `<rect x="391" y="408" width="18" height="140" rx="3" fill="none" stroke="#9aa0a6" stroke-opacity=".7"/><rect x="421" y="408" width="18" height="140" rx="3" fill="none" stroke="#9aa0a6" stroke-opacity=".7"/>`;
  }
  o += closeComponent('heat-source');
  o += portStub(model.connections['source-in'].from) + portStub(model.connections['source-out'].to);
  o += openComponent('heat-source');
  if (W.quelle_ein) o += `<text x="444" y="426" font-size="8.5" class="wt wv wx" data-more="${esc(W.quelle_ein)}">↑ ${fmt(S(W.quelle_ein))}</text>`;
  if (W.quelle_aus) o += `<text x="444" y="440" font-size="8.5" class="wt wv wx" data-more="${esc(W.quelle_aus)}">↓ ${fmt(S(W.quelle_aus))}</text>`;
  o += closeComponent('heat-source');
  return o;
}

function sourcePumpState(W, wp_on, ON) {
  return wp_on || (W.quelle_pumpe ? ON(W.quelle_pumpe) : false);
}

function softenerState(entity, L, S, U, ON) {
  const ev = S(entity);
  return isNum(ev) ? r1(Number(ev)) + ' ' + esc(U(entity, '%')) : ON(entity) ? L.an : L.aus;
}

function additionalHeatDisplay(K, kTyp, L, S, NUM) {
    const lade = K.zuluft ? `${L.luft} ${isNum(S(K.zuluft)) ? Math.round(Number(S(K.zuluft))) + ' %' : S(K.zuluft)}`
      : kTyp === 'bhkw' && K.leistung_el ? `${watt(NUM(K.leistung_el))} el` : K.leistung ? watt(NUM(K.leistung)) : '';
    return lade;
}

function photovoltaicState(entity, NUM) {
  return { text: watt(NUM(entity)), on: NUM(entity) > 10 };
}

function additionalHeatStatus(kTyp, kFeuerTyp, k_feuer, k_glut, L) {
  const st = kTyp === 'kamin' ? (k_feuer ? L.brennt : k_glut ? L.glut : L.aus)
    : kFeuerTyp ? (k_feuer ? L.brennerAn : k_glut ? L.warmK : L.aus)
    : k_feuer ? (kTyp === 'bhkw' ? L.laeuft : L.aktiv) : L.aus;
  return st;
}

/* ---------- Zustandsfreie SVG-Bausteine / Stateless SVG primitives ---------- */
const rohr = (d, cl, f = false, t = 1, reverse = false) =>
  `<path d="${d}" class="w0"/><path d="${d}" class="w1" style="stroke:${cl}"/><path d="${d}" class="w2"/>` +
  (f ? `<path d="${d}" class="w3"${t !== 1 || reverse ? ` style="${[t !== 1 ? `animation-duration:${r2(t)}s` : '', reverse ? 'animation-direction:reverse' : ''].filter(Boolean).join(';')}"` : ''}/>` : '');
const tee = (x, y) => `<circle cx="${x}" cy="${y}" r="5.5" class="wn"/><circle cx="${x - 1.5}" cy="${y - 1.5}" r="1.6" fill="#fff" opacity=".45"/>`;
const stub = (x, y, w, hh) => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="2" class="wk"/>`;
const zaehlerSym = (x, y) => `<rect x="${x - 6}" y="${y - 6}" width="12" height="12" rx="2" fill="#2b2f35" stroke="#cfd4da"/><circle cx="${x}" cy="${y}" r="2.6" fill="none" stroke="#cfd4da"/>`;
const flamme = (w, hh) =>
  `M${-w} 0C${-w - 2} ${r1(-hh * 0.45)} ${r1(-w * 0.15)} ${r1(-hh * 0.6)} ${r1(w * 0.1)} ${-hh}C${r1(w * 0.5)} ${r1(-hh * 0.6)} ${r1(w + 2)} ${r1(-hh * 0.4)} ${w} 0Z`;

function renderHeatingCircuits({ W8, c, model, more, S, openComponent, closeComponent, hks, mischer, CW, L, y_hm, pumpe, y_he, F }) {
  let o = '';
  if (W8) {
    const WX = c.weiche;
    const b = model.components.separator, { x, y } = b.origin, { width, height } = b.bounds;
    o += `<g${more(WX.temp)}><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="10" fill="url(#wwW8)" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/>`;
    o += openComponent('separator');
    o += `<rect x="326" y="406" width="4" height="60" rx="2" fill="#fff" opacity=".25"/>`;
    if (WX.temp) o += `<text x="332" y="436" font-size="7.5" class="wc wt wo" fill="#fff" transform="rotate(-90 332 436)">${fmt(S(WX.temp))}</text>`;
    o += closeComponent('separator');
    o += '</g>';
  }
  for (const [i, x] of hks.entries()) {
    const branch = model.components[`heating-circuit-${i}`], drawX = branch.baseOrigin.x + 22, sx = drawX - 16;
    if (x.MIX) {
      const m = model.components[`heating-mixer-${i}`], j = model.junctions[`heating-return-tee-${i}`];
      o += mischer(m.origin.x + 34, m.origin.y + 14, CW, isNum(x.m) ? x.a : null) + tee(j.x, j.y);
      if (isNum(x.m)) o += openComponent(`heating-mixer-${i}`) + `<text x="${sx - 26}" y="${y_hm + 19}" font-size="7.5" class="wc wt wx" data-more="${esc(x.mischer)}" style="fill:${x.c}"><title>${L.mischerTitle(esc(x.m))}</title>${Math.round(x.a * 100)}%</text>` + closeComponent(`heating-mixer-${i}`);
    }
    if (x.pumpe) {
      const b = model.components[`heating-pump-${i}`];
      o += `<g${more(x.pumpe)}>${pumpe(b.origin.x + 10, b.origin.y + 10, 'd', x.on)}</g>`;
    }
    o += openComponent(`heating-circuit-${i}`);
    o += `<path d="M${sx - 4} ${y_he - 9}l4 4 4-4M${drawX + 12} ${y_he - 5}l4-4 4 4" class="wa"/>`;
    o += `<text x="${drawX}" y="${y_he + 16}" font-size="10" class="wc wt${x.on ? '' : ' wv'}"${x.on ? ` fill="${F.aktiv}"` : ''}>${esc(x.name)}</text>`;
    let y = y_he + 28;
    for (const z of x.zeilen) { o += `<text x="${drawX}" y="${y}" font-size="8.5" class="wc ws wx" data-more="${esc(z.e)}">${esc(z.t)}</text>`; y += 12; }
    const hc = x.on ? x.c : '#8a9099';
    if (x.typ === 'fussboden' || x.typ === 'fussbodenheizung' || x.typ === 'floor')
      o += `<path d="M${drawX - 22} ${y}h40a3 3 0 0 1 0 6h-40a3 3 0 0 0 0 6h40a3 3 0 0 1 0 6h-40" fill="none" stroke="${hc}" stroke-width="2" stroke-linecap="round"/>`;
    else if (x.typ === 'heizkoerper' || x.typ === 'radiator')
      o += `<rect x="${drawX - 20}" y="${y - 2}" width="40" height="20" rx="3" fill="#2b2f35" stroke="${hc}" stroke-width="1.5"/>` +
        [0, 1, 2, 3, 4].map((k) => `<path d="M${drawX - 14 + k * 7} ${y + 2}v12" stroke="${hc}" stroke-width="2" stroke-linecap="round"/>`).join('');
    o += closeComponent(`heating-circuit-${i}`);
  }
  return o;
}

function renderValve({ WP, W, model, more, mischer, CK, CW, vb, supply }) {
  if (!WP) return '';
  // A layout may turn the valve so that its side port faces left.
  if (supply) CK = CW;   // in the supply the valve takes the supply colour
  const v = model.components.valve, d = v.ports.wp.side === 'left' ? -1 : 1;
  const vx = v.origin.x + (d > 0 ? 34 : v.bounds.width - 34), vy = v.origin.y + v.bounds.height / 2;
  // Swapped outlets (layouts): the upper outlet feeds the buffer.
  if (model.valveSwapped && vb !== null) vb = 1 - vb;
  return W.ventil ? `<g${more(W.ventil)}>${mischer(vx, vy, CK, vb, CW, CK, d)}</g>` : mischer(vx, vy, CK, null, CW, CK, d);
}

function renderAdditionalHeatFlue({ K, kTyp, L, S, openComponent, closeComponent }) {
  let o = '';
  if (kTyp !== 'fernwaerme') o += openComponent('additional-heat') + `<rect x="-114" y="-30" width="18" height="180" fill="url(#wwFlue)"/><rect x="-118" y="2" width="26" height="8" rx="2" fill="#2b2f35"/><rect x="-117" y="128" width="24" height="5" rx="1.5" fill="#2b2f35"/>` + closeComponent('additional-heat');
  if (K.abgas && kTyp !== 'fernwaerme') o += openComponent('additional-heat') + `<text x="-90" y="60" font-size="8" class="wv wx" data-more="${esc(K.abgas)}">${L.abgas} ${fmt(S(K.abgas))}</text>` + closeComponent('additional-heat');
  return o;
}

function renderAdditionalHeatControls({ K, model, more, pumpe, k_pumpe, k_mod, L, y_bu, openComponent, closeComponent }) {
  let o = '';
  if (K.pumpe) { const b = model.components['additional-pump']; o += `<g${more(K.pumpe)}>${pumpe(b.origin.x + 10, b.origin.y + 10, 'l', k_pumpe)}</g>`; }
  if (K.modus) {
    o += openComponent('additional-heat');
    o += `<g data-act="modus" class="wx"><title>${L.modusTitle}</title><rect x="-52" y="${y_bu + 12}" width="56" height="19" fill="transparent"/>`;
    o += `<rect x="-48" y="${y_bu + 15}" width="48" height="13" rx="6.5" fill="${k_mod[1]}" fill-opacity=".18" stroke="${k_mod[1]}"/>`;
    o += `<text x="-27" y="${y_bu + 24.5}" font-size="7.5" class="wc wt" letter-spacing=".6" fill="${k_mod[1]}">${esc(k_mod[0])}</text>`;
    o += `<path d="M-9 ${y_bu + 19.5}l3 2-3 2" fill="none" stroke="${k_mod[1]}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    o += closeComponent('additional-heat');
  }
  return o;
}

function renderAdditionalHeatDevice({ K, kTyp, kName, kFeuerTyp, t_k, k_tr, k_warm, k_feuer, k_glut, kHell, L, F, S, NUM, more, openComponent, closeComponent }) {
  let o = '';
  const txt = kHell ? '#1f2329' : '#fff';
  o += openComponent('additional-heat');
  o += `<rect x="-146" y="362" width="12" height="22" rx="2" fill="#3a3f46"/><rect x="-76" y="362" width="12" height="22" rx="2" fill="#3a3f46"/>`;
  o += `<rect x="-150" y="150" width="90" height="214" rx="10" fill="url(#wwSteel)" filter="url(#wwShadow)"/><rect x="-150" y="150" width="90" height="214" rx="10" fill="url(#wwBox)"/>`;
  o += `<rect x="-154" y="146" width="98" height="10" rx="3" fill="#2b2f35" stroke="#555b63" stroke-width=".8"/><text x="-142" y="170" font-size="8" class="wt" letter-spacing="1.5" fill="${txt}" opacity=".85">${esc(String(kName).toUpperCase())}</text>`;
  if (K.temp) {
    o += `<g${more(K.temp)}><rect x="-142" y="176" width="74" height="28" rx="5" fill="#0f1114" fill-opacity=".9" stroke="#fff" stroke-opacity=".08"/>`;
    o += `<text x="${K.trend ? -112 : -105}" y="195" font-size="14" class="wc wt" fill="${k_warm || k_feuer ? F.aktiv : '#e0e3e7'}">${fmt(t_k)}</text>`;
    if (K.trend) o += `<text x="-80" y="195" font-size="13" class="wc wt" fill="${k_tr === 'up' ? F.warm : k_tr === 'down' ? F.kalt : '#8a9099'}">${k_tr === 'up' ? '↑' : k_tr === 'down' ? '↓' : '→'}</text>`;
    o += '</g>';
  }
  o += `<rect x="-142" y="212" width="74" height="88" rx="${kHell ? 30 : 6}" fill="#15171b" stroke="#555b63" stroke-width="1.2"/>`;
  o += `<g clip-path="url(#wwWin)"><rect x="-136" y="218" width="62" height="76" fill="#0c0d0f"/>`;
  if (kFeuerTyp) {
    if (k_feuer) {
      const fc = kTyp === 'gas' ? ['#1f6fff', '#5fa0ff', '#cfe3ff'] : ['#ff5a1f', '#ffa21c', '#ffe27a'];
      const sk = kTyp === 'gas' || kTyp === 'oel' ? 0.7 : 1;
      o += `<rect x="-136" y="218" width="62" height="76" fill="url(#wwFire)" class="wb" style="animation-duration:1.7s"/>`;
      for (const [fx, w, hh, d] of [[-118, 9, 32, 0.9], [-105, 12, 50, 1.1], [-92, 9, 38, 0.8]])
        o += `<g transform="translate(${fx} 284)"><g class="wl" style="animation-duration:${d}s" opacity=".95"><path d="${flamme(w, r1(hh * sk))}" fill="${fc[0]}"/><path d="${flamme(r1(w * 0.65), r1(hh * 0.7 * sk))}" fill="${fc[1]}"/><path d="${flamme(r1(w * 0.35), r1(hh * 0.42 * sk))}" fill="${fc[2]}"/></g></g>`;
    }
    if (k_warm && ['kamin', 'holzvergaser', 'pellet'].includes(kTyp))
      o += `<ellipse cx="-105" cy="287" rx="30" ry="9" fill="url(#wwGlut)" class="wb" style="animation-duration:${k_feuer ? '1.2s' : '3s'}"/>`;
    if (kTyp === 'kamin' || kTyp === 'holzvergaser') {
      const ls = k_warm ? '#ff7a1f' : '#2a1a10';
      o += `<rect x="-128" y="280" width="46" height="9" rx="4.5" fill="#4a2e1c" stroke="${ls}" transform="rotate(6 -105 284)"/><rect x="-126" y="279" width="44" height="9" rx="4.5" fill="#5b3a24" stroke="${ls}" transform="rotate(-7 -105 284)"/>`;
    } else if (kTyp === 'pellet') {
      o += Array.from({ length: 14 }, (_, k) => `<rect x="${-126 + (k % 7) * 6}" y="${282 + Math.floor(k / 7) * 4}" width="5" height="3" rx="1.5" fill="${k_warm ? '#c46a2a' : '#6b4a2b'}"/>`).join('');
    } else o += `<rect x="-122" y="286" width="34" height="5" rx="2" fill="#3a3f46"/>`;
  } else if (kTyp === 'fernwaerme') {
    for (let k = 0; k < 7; k++) o += `<path d="M-128 ${230 + k * 9}h46" stroke="${k % 2 ? F.kalt : F.warm}" stroke-width="4" stroke-linecap="round" opacity="${k_feuer ? 1 : 0.35}"/>`;
  } else {
    const gc = k_feuer ? F.aktiv : '#6b7280';
    o += `<g${k_feuer ? ' class="wg"' : ''}><circle cx="-105" cy="252" r="16" fill="none" stroke="${gc}" stroke-width="5" stroke-dasharray="5 4"/><circle cx="-105" cy="252" r="9" fill="${gc}"/></g>`;
    o += `<path d="M-100 272l-9 12h7l-4 10 10-13h-7z" fill="${k_feuer ? '#ffd23f' : '#6b7280'}"/>`;
  }
  o += `<path d="M-136 292H-74" stroke="#2b2f35" stroke-width="3"/><path d="M-132 222H-118L-134 262Z" fill="#fff" opacity=".06"/></g>`;
  o += `<rect x="-142" y="308" width="74" height="20" rx="3" fill="#2b2f35" stroke="#555b63"/>`;
  const lade = additionalHeatDisplay(K, kTyp, L, S, NUM);
  o += lade ? `<text x="-105" y="321" font-size="8" class="wc wt wx" data-more="${esc(K.zuluft || K.leistung_el || K.leistung)}" fill="#cfd4da">${esc(lade)}</text>` : `<path d="M-118 318H-92" stroke="#15171b" stroke-width="3" stroke-linecap="round"/>`;
  if (K.temp || K.brenner || K.pumpe) {
    const st = additionalHeatStatus(kTyp, kFeuerTyp, k_feuer, k_glut, L);
    o += `<text x="-105" y="349" font-size="9" class="wc" font-weight="600" fill="${k_feuer ? (kHell ? '#c2410c' : F.aktiv) : k_glut ? '#ff8c2a' : kHell ? '#4b5058' : '#9aa0a6'}">${st}</text>`;
  }
  o += closeComponent('additional-heat');

  return o;
}

function renderCardHeader({ chip, avg, col, titel, L, c, S, NUM, SO, so_on, K, kTyp, t_k, k_feuer, WP, W, kuehl, wp, wp_on, HS, hs_hatP, hs_p, hs_on }) {
  let o = `<div class="kopf"><div class="l"><div class="ic"><ha-icon icon="mdi:water-boiler" style="--mdc-icon-size:22px;color:${avg !== null ? col(avg) : 'var(--secondary-text-color)'}"></ha-icon></div>`;
  o += `<div><div class="t1">${esc(titel)}</div>${avg !== null ? `<div class="t2">${L.speicherAvg} ${r1(avg)} °C</div>` : ''}</div></div><div class="chips">`;
  if (c.aussen) o += chip('mdi:thermometer', fmt(S(c.aussen)), false, c.aussen);
  if (c.pv) {
    const { text, on } = photovoltaicState(c.pv, NUM);
    o += chip('mdi:solar-power', text, on, c.pv);
  }
  if (SO && SO.kollektor) o += chip('mdi:solar-panel', fmt(S(SO.kollektor)), so_on, SO.kollektor);
  if (K && (K.temp || K.brenner || K.pumpe)) o += chip(ZUSATZ_ICON[kTyp], K.temp ? fmt(t_k) : k_feuer ? L.an : L.aus, k_feuer, K.temp || K.brenner || K.pumpe);
  if (WP && W.leistung) o += chip(kuehl ? 'mdi:snowflake' : 'mdi:heat-pump', watt(wp), wp_on, W.leistung);
  if (HS && hs_hatP) o += chip('mdi:heating-coil', watt(hs_p), hs_on);
  o += '</div></div>';

  return o;
}

function renderTemperatureLegend({ fl, FM, WP, L, c, offset }) {
  let o = '';
  if (fl.length) {
    const d = offset || { x: 0, y: 0 };
    const lx = (offset || FM || WP ? 405 : 280) + d.x, ly = (offset || FM || WP ? 122 : 30) + d.y;
    o += `<text x="${lx}" y="${ly}" font-size="8" class="wc ws" font-weight="600" letter-spacing=".8">${L.speicher}</text><rect x="${lx - 19}" y="${ly + 6}" width="38" height="5" rx="2.5" fill="url(#wwLegend)"/><text x="${lx - 23}" y="${ly + 11}" font-size="8" class="we ws">${c.t_min}°</text><text x="${lx + 23}" y="${ly + 11}" font-size="8" class="ws">${c.t_max}°</text>`;
  }
  return o;
}

function renderDailyEnergy({ c, F, NUM, U }) {
  let o = '';
  if (c.energie.length) {
    const pal = [F.aktiv, F.warm, F.kalt, F.solar, F.led, '#a855f7'];
    const { vals, max } = energyState(c, NUM);
    o += '<div class="en">' + c.energie.map((e, i) =>
      `<div class="er" data-more="${esc(e.entity)}"><ha-icon icon="${esc(e.icon || 'mdi:lightning-bolt')}" style="--mdc-icon-size:16px"></ha-icon><span>${esc(e.name || e.entity)}</span>` +
      `<div class="b"><i style="width:${r1((vals[i] / max) * 100)}%;background:${e.farbe || pal[i % pal.length]}"></i></div><span class="v">${r1(vals[i])} ${esc(U(e.entity, 'kWh'))}</span></div>`).join('') + '</div>';
  }
  return o;
}

// The flexible distributor uses the existing rail/pipe/pump recipes. Only its
// ordered slot geometry is new; no general layout API or automatic router.
function renderDistributor(model, slots, states, draw) {
  const { pumpe, more, CW, CK, F, language } = draw;
  const point = ref => diagramPort(model, ref);
  const supplyRail = point(model.connections['manifold-supply'].from).y;
  const returnRail = point(model.connections['manifold-return'].from).y;
  const running = states.map((state, i) => state.on ? i : -1).filter(i => i >= 0);
  let out = '<g data-distributor="flexible">';
  if (running.length) {
    // The rails carry flow only as far as the leftmost running consumer.
    const i = running[0], a = point('manifold-primary-supply'), b = point(`manifold-supply-${i}`);
    const d = point(`manifold-return-${i}`), e = point('manifold-primary-return');
    out += `<path d="M${a.x} ${a.y}H${b.x}" class="w3"/><path d="M${d.x} ${d.y}H${e.x}" class="w3"/>`;
  }
  const vertical = (edge, crossing) => {
    const a = point(edge.from), b = point(edge.to), dir = Math.sign(b.y - a.y);
    let path = `M${a.x} ${a.y}`;
    // A bridge is a visual crossing, never a shared hydraulic junction.
    if (crossing !== null && Math.min(a.y, b.y) < crossing && Math.max(a.y, b.y) > crossing) {
      path += `V${crossing - dir * 13}A13 13 0 0 1 ${a.x} ${crossing + dir * 13}`;
    }
    return path + `V${b.y}` + (a.x === b.x ? '' : `H${b.x}`);
  };
  const text = (x, y, value, css, entity) => {
    const size = css === 'wc wt wv' ? 10 : 8.5;
    return `<text x="${x}" y="${y}" font-size="${size}" class="${css}${entity ? ' wx' : ''}"${entity ? ` data-more="${esc(entity)}"` : ''}>${esc(value)}</text>`;
  };
  slots.forEach((slot, i) => {
    const component = model.components[`distributor-slot-${i}`], up = component.up, blind = component.kind === 'blank';
    const x = component.origin.x + 48, endY = component.origin.y + component.endOffset;
    const on = running.includes(i), name = slot.name || (blind ? (language === 'de' ? 'Blind' : 'Capped') : `${language === 'de' ? 'Anschluss' : 'Port'} ${i + 1}`);
    const supply = model.connections[`distributor-supply-${i}`], ret = model.connections[`distributor-return-${i}`];
    out += `<g data-distributor-slot="${i}" data-status="${slot.status}" data-direction="${slot.richtung}"><title>${esc(name)} · ${blind ? (language === 'de' ? 'Blindanschluss' : 'Capped port') : slot.typ}</title>`;
    out += rohr(vertical(supply, up ? null : returnRail), blind ? '#8a9099' : CW, on);
    if (!blind && slot.pumpe) {
      out += rohr(vertical(model.connections[`distributor-pump-through-${i}`], null), CW, on);
      out += rohr(vertical(model.connections[`distributor-pump-out-${i}`], null), CW, on);
    }
    out += rohr(vertical(ret, up ? supplyRail : null), blind ? '#8a9099' : CK, on);
    if (blind) {
      for (const px of [x - 16, x + 16]) {
        out += `<rect data-blank-cap="true" x="${px - 8}" y="${endY - 4}" width="16" height="8" rx="2" class="wk"/><path d="M${px - 5} ${endY - 2}l10 4" stroke="#555b63" stroke-width="2"/>`;
      }
      out += text(x, up ? endY - 29 : endY + 20, name, 'wc wt wv');
      out += text(x, up ? endY - 15 : endY + 34, language === 'de' ? 'Blind · verschlossen' : 'Capped · closed', 'wc ws');
    } else {
      if (slot.pumpe) {
        const pump = model.components[`distributor-pump-${i}`];
        out += `<g${more(slot.pumpe)}>${pumpe(pump.origin.x + 10, pump.origin.y + 10, up ? 'u' : 'd', on)}</g>`;
      }
      const d = up ? -1 : 1;
      out += `<path d="M${x - 20} ${endY - d * 9}l4 ${d * 4} 4 ${-d * 4}M${x + 12} ${endY - d * 5}l4 ${-d * 4} 4 ${d * 4}" class="wa"/>`;
      const labelY = up ? endY - 94 : endY + 18;
      out += text(x, labelY, name, 'wc wt wv');
      let rowY = labelY + 14;
      for (const row of states[i].rows) {
        out += text(x, rowY, row.text, 'wc ws', row.entity); rowY += 13;
      }
      const sy = up ? endY - 34 : endY + 65, color = on ? F.aktiv : '#8a9099';
      out += `<g data-symboltyp="${slot.icon ? 'icon' : slot.symboltyp}">`;
      if (slot.icon) out += `<foreignObject x="${x - 12}" y="${sy}" width="24" height="24"><div xmlns="http://www.w3.org/1999/xhtml" style="color:${color}"><ha-icon icon="${esc(slot.icon)}" style="--mdc-icon-size:24px;display:block"></ha-icon></div></foreignObject>`;
      else if (slot.symboltyp === 'heizkoerper') {
        out += `<rect x="${x - 20}" y="${sy}" width="40" height="20" rx="3" fill="#2b2f35" stroke="${color}" stroke-width="1.5"/>`;
        for (let k = 0; k < 5; k++) out += `<path d="M${x - 14 + k * 7} ${sy + 4}v12" stroke="${color}" stroke-width="2" stroke-linecap="round"/>`;
      } else if (slot.symboltyp === 'fussboden') out += `<path d="M${x - 22} ${sy}h40a3 3 0 0 1 0 6h-40a3 3 0 0 0 0 6h40a3 3 0 0 1 0 6h-40" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/>`;
      else if (slot.symboltyp === 'warmwasser') out += `<path d="M${x} ${sy}C${x - 5} ${sy + 8} ${x - 9} ${sy + 12} ${x - 9} ${sy + 16}a9 9 0 0 0 18 0C${x + 9} ${sy + 12} ${x + 5} ${sy + 8} ${x} ${sy}Z" fill="none" stroke="${color}" stroke-width="2"/>`;
      else if (slot.symboltyp === 'frei') out += `<circle cx="${x}" cy="${sy + 10}" r="9" fill="none" stroke="${color}" stroke-width="2"/>`;
      out += '</g>';
    }
    out += '</g>';
  });
  return out + '</g>';
}

class WarmwasserSchemaCard extends HTMLElement {
  static getConfigElement() { return document.createElement('warmwasser-schema-card-editor'); }
  static getStubConfig() { return { speicher: { typ: 'trennblech' }, fuehler: [] }; }
  getCardSize() { return 10; }
  getGridOptions() { return { columns: 'full', min_columns: 6 }; }

  setConfig(config) {
    if (!config) throw new Error('Keine Konfiguration / no configuration');
    const c = { ...DEFAULTS, ...config, farben: { ...DEFAULTS.farben, ...(config.farben || {}) } };
    c.fuehler = (config.fuehler || [])
      .map((f) => (Array.isArray(f) ? { name: f[0], entity: f[1], hoehe: f[2] } : { name: f.name, entity: f.entity, hoehe: f.hoehe }))
      .filter((f) => isEnt(f.entity));
    const sp = config.speicher || {};
    const tr = sp.trennung ?? config.trennung;
    c.typ = TYPEN.includes(sp.typ) ? sp.typ : tr === false || tr === null ? 'schicht' : 'trennblech';
    c.trennung = isNum(tr) ? Number(tr) : 50;
    c.volumen = sp.volumen ?? config.volumen ?? null;
    c.volumen_ww = sp.volumen_ww ?? null;
    c.heizstab_oben = hasEnt(config.heizstab_oben) ? { ...config.heizstab_oben } : null;
    c.heizstab_unten = hasEnt(config.heizstab_unten) ? { ...config.heizstab_unten } : null;
    const wpc = config.wp || (config.wp_leistung ? { leistung: config.wp_leistung, schwelle: config.wp_schwelle } : null);
    c.wp = hasEnt(wpc) ? { schwelle: 100, typ: 'luft', ...wpc } : null;
    // `ventil` is an entity id; a boolean is not one and must not become a click target.
    if (c.wp && typeof c.wp.ventil === 'boolean') c.wp.ventil = '';
    const kz = config.zusatzwaerme || config.kamin;
    c.kamin = hasEnt(kz) ? { warm: 30, feuer: 35, ...kz, typ: ZUSATZ_ICON[kz.typ] ? kz.typ : 'kamin' } : null;
    c.solar = hasEnt(config.solar) ? { ...config.solar } : null;
    c.fm = zeigen(config.fm) ? (typeof config.fm === 'object' ? { ...config.fm } : {}) : null;
    c.weiche = zeigen(config.weiche) ? (typeof config.weiche === 'object' ? { ...config.weiche } : {}) : null;
    c.trinkwasser = hasEnt(config.trinkwasser) ? { ...config.trinkwasser } : null;
    c.zirkulationspumpe = isEnt(config.zirkulationspumpe) ? config.zirkulationspumpe : '';
    c.pv = isEnt(config.pv) ? config.pv : config.pv && isEnt(config.pv.leistung) ? config.pv.leistung : '';
    c.aussen = isEnt(config.aussen) ? config.aussen : '';
    c.legionellen = hasEnt(config.legionellen) ? { tage: 7, ...config.legionellen } : null;
    c.heizkreise = (config.heizkreise || []).filter(hasEnt).slice(0, 6);
    c.verteiler = normalizeDistributor(config.verteiler, config.heizkreise);
    c.energie = (config.energie || []).filter((e) => e && isEnt(e.entity));
    this._cfg = c;
    this._model = this._baseModel = diagramModel(c);
    // Hidden beta: a saved layout is only evaluated with layout_editor_beta.
    this._layout = config.layout_editor_beta === true && config.layout !== undefined ? layoutDiagramModel(c) : null;
    this._ents = [...new Set(collect(c, []))];
    this._key = null;
    if (this._hass) this._update();
  }

  set hass(hass) {
    this._hass = hass;
    this._update();
  }

  connectedCallback() {
    this._fitDistributorText();
    document.fonts?.ready.then(() => this._fitDistributorText());
  }

  disconnectedCallback() {
    this._textResizeObserver?.disconnect();
    this._textResizeObserver = null;
  }

  _fitDistributorText() {
    if (!this.isConnected || !this._box || !this._cfg?.verteiler) return;
    // A card can first render detached or hidden. Measure again when shown.
    if (!this._textResizeObserver) {
      this._textResizeObserver = new ResizeObserver(() => this._fitDistributorText());
      this._textResizeObserver.observe(this);
    }
    const labels = [...this._box.querySelectorAll('[data-distributor] text')];
    // Remove previous fitting before measuring; short/narrow text must not stretch.
    labels.forEach(label => { label.removeAttribute('textLength'); label.removeAttribute('lengthAdjust'); });
    const widths = labels.map(label => label.getComputedTextLength());
    labels.forEach((label, i) => {
      if (widths[i] > 94) {
        label.setAttribute('textLength', '94');
        label.setAttribute('lengthAdjust', 'spacingAndGlyphs');
      }
    });
  }

  _init() {
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${CSS}</style><ha-card><div id="c"></div></ha-card>`;
    this._box = root.getElementById('c');
    root.addEventListener('click', (ev) => this._click(ev));
  }

  _update() {
    if (!this._cfg || !this._hass) return;
    const key = sprache(this._cfg, this._hass) + '|' + this._ents.map((e) => this._hass.states[e]?.state).join('|');
    if (key === this._key) return;
    this._key = key;
    if (!this._box) this._init();
    const tpl = document.createElement('template');
    tpl.innerHTML = this._renderWithLayout();
    if (this._box.firstChild && sameShape(this._box, tpl.content)) patch(this._box, tpl.content);
    else this._box.replaceChildren(tpl.content);
    this._fitDistributorText();
  }

  // Render the saved layout if it can be drawn; otherwise the standard diagram
  // with a short notice. The result is kept for the editor (_layoutResult).
  _renderWithLayout() {
    const state = this._layout;
    this._layoutResult = state ? { status: state.status, code: state.code || null, ...(state.detail ? { detail: state.detail } : {}) } : null;
    this._drawnModel = this._baseModel;
    if (state?.status === 'applied') {
      this._model = state.model;
      try { const html = this._render(); this._drawnModel = state.model; return html; }
      catch (error) { this._layoutResult = { status: 'unsupported', code: error.code || 'render-failed' }; }
      finally { this._model = this._baseModel; }
    }
    let html = this._render();
    if (this._layoutResult && this._layoutResult.status !== 'none') {
      const de = sprache(this._cfg, this._hass) === 'de';
      html += `<div class="layout-note" role="status">${esc(layoutNotice(this._layoutResult.code, de))}</div>`;
    }
    return html;
  }

  _click(ev) {
    const el = ev.composedPath().find((n) => n.dataset && (n.dataset.act || n.dataset.more));
    if (!el || !this._hass) return;
    ev.stopPropagation();
    if (el.dataset.act === 'modus') {
      this._hass.callService('input_select', 'select_next', { entity_id: this._cfg.kamin.modus, cycle: true });
    } else if (el.dataset.act === 'zirk') {
      this._hass.callService('homeassistant', 'toggle', { entity_id: this._cfg.zirkulationspumpe });
    } else if (el.dataset.more) {
      const e = new Event('hass-more-info', { bubbles: true, composed: true });
      e.detail = { entityId: el.dataset.more };
      this.dispatchEvent(e);
    }
  }

  _render() {
    const c = this._cfg, h = this._hass, F = c.farben, L = T[sprache(c, h)];
    const { S, U, ON, NUM } = sensorReader(h);
    const more = (e) => (e ? ` data-more="${esc(e)}" class="wx"` : '');
    const titel = c.titel ?? L.titel;

    /* ---------- Speicher ---------- */
    const TYP = c.typ, TG = TYP === 'trennblech', SPLIT = TYP === 'getrennt', TT = TYP === 'kombi' || TYP === 'hygiene';
    const model = this._model, geo = model.geometry;
    const y_t = geo.yt, y_ro = geo.ro, y_bo = geo.bo, y_ru = geo.ru, y_bu = geo.bu, y_m = geo.ym;
    const point = (ref) => diagramPort(model, ref);
    // Canonical symbol recipes stay byte-identical at the configured origin.
    const openComponent = (id) => {
      const b = model.components[id], dx = b.origin.x - b.baseOrigin.x, dy = b.origin.y - b.baseOrigin.y;
      return dx || dy ? `<g transform="translate(${dx} ${dy})">` : '';
    };
    const closeComponent = (id) => {
      const b = model.components[id];
      return b.origin.x !== b.baseOrigin.x || b.origin.y !== b.baseOrigin.y ? '</g>' : '';
    };
    const portStub = (ref) => stub(...diagramStub(model, ref));
    const tankId = SPLIT ? 'hot-tank' : 'tank', bufferId = SPLIT ? 'buffer-tank' : 'tank';
    const { fl, stops, avg, col } = tankState(c, S, y_t);

    /* ---------- Heizstäbe ---------- */
    const { hso, hsu, HS, hs_on, hs_p, hs_hatP } = heaterState(c, L, S, NUM);

    /* ---------- Wärmepumpe ---------- */
    const { W, WP, wp, wp_sperre, wp_abtau, kuehl, wp_on, CW, CK, QT, vb, wpO, wpU, tO, tU } = heatPumpState(c, L, F, S, ON, NUM);

    /* ---------- Frischwassermodul / Trinkwasser ---------- */
    const ZK = !!c.zirkulationspumpe, FMx = c.fm, FM = !TT && !!(FMx || ZK);
    const TW = FM || TT;
    const dc = TW ? point(model.connections['domestic-cold'].from) : null, de = TW ? point(model.connections['domestic-cold'].to) : null;
    const dh = TW ? point(model.connections['domestic-hot'].from) : null, dw = TW ? point(model.connections['domestic-hot'].to) : null;
    const tk = TW ? dc.x : 0, tw = TW ? dw.x : 0, tyb = TW ? de.y : 0, tm = (tk + tw) / 2;
    const { zirk_on, zapf, fm_on, fmTempText, fmFlowText } = freshWaterState(c, FMx, ZK, S, ON, NUM);
    const { wpPowerText, wpCopText, wpStatus, wpTemperatures } = heatPumpDisplay(c, { W, WP, wp, wp_sperre, wp_abtau, kuehl, wp_on }, L, F, S, NUM);

    /* ---------- Zusatzwärme ---------- */
    const { K, kTyp, kName, kFeuerTyp, t_k, k_tr, k_warm, k_feuer, k_glut, k_pumpe, k_mod, kHell } = additionalHeatState(c, L, F, S, ON);

    /* ---------- Solar ---------- */
    const { SO, so_on } = solarState(c, ON, NUM);

    const x0 = K ? -240 : -85;

    /* ---------- Heizkreise ---------- */
    const W8 = !!c.weiche, dyw = W8 ? 70 : 0;
    const hkPos = c.heizkreise.map((_, i) => model.components[`heating-circuit-${i}`].origin.x + 22);
    const { hks, HK, hk_fl, akt, distributorSlots, distributorState, distributorRunning } = heatingCircuitState(c, hkPos, L, S, U, ON, NUM, CW, CK);

    const aktSupply = akt.map((i) => model.junctions[`manifold-supply-${i}`].x);
    const aktReturn = akt.map((i) => model.junctions[`manifold-return-${i}`].x);
    const td = `animation-duration:${r2(1 / Math.max(hk_fl, 0.04))}s`;
    const hkExtra = HK ? Math.max(0, ...hks.map((x) => x.zeilen.length * 12 + (x.typ ? 26 : 0))) : 0;
    const bx1 = HK ? model.components.manifolds.origin.x : 130;

    /* ---------- Bausteine ---------- */
    const pumpe = (x, y, d, on) => renderPumpe(x, y, d, on, F.aktiv);
    const mischer = (x, y, cl, a = null, cw = CW, ck = CK, d = 1) => renderMischer(x, y, cl, a, cw, ck, d);
    const chip = (icon, text, on, e) =>
      renderChip(icon, text, on, e, F.aktiv);

    /* ---------- Kopfzeile ---------- */
    let o = renderCardHeader({ chip, avg, col, titel, L, c, S, NUM, SO, so_on, K, kTyp, t_k, k_feuer, WP, W, kuehl, wp, wp_on, HS, hs_hatP, hs_p, hs_on });

    /* ---------- Abmessungen ---------- */
    const QS = WP && QT !== 'luft';
    const baseMinX = Math.min(0, K ? -160 : 0, SO ? x0 - 10 : 0, HK ? bx1 - 30 : 0);
    let unten = HK ? 574 + dyw + hkExtra : SO ? 412 : 400;
    if (distributorSlots) unten = Math.max(unten, model.components.manifolds.origin.y + 48,
      ...distributorSlots.map((_, i) => { const b = model.components[`distributor-slot-${i}`]; return b.origin.y + b.bounds.height + 16; }));
    if (QS) unten = Math.max(unten, 566);
    let minX = baseMinX, maxX = 486, minY = -30, maxY = unten;
    // Internal origin changes are used by tests and must not clip moved symbols.
    for (const b of Object.values(model.components)) {
      const dx = b.origin.x - b.baseOrigin.x, dy = b.origin.y - b.baseOrigin.y;
      if (dx || dy) {
        minX = Math.min(minX, baseMinX + dx); maxX = Math.max(maxX, 486 + dx);
        minY = Math.min(minY, -30 + dy); maxY = Math.max(maxY, unten + dy);
      }
    }
    // Experimental layouts fit the drawing to its content instead.
    const layoutRoutes = model.layoutRouting ? preparePipeRoutes({ model, FM, WP, SPLIT, tankId, fmTempText, fmFlowText, wpPowerText, wpCopText, wpTemperatures, wpStatus, L }) : undefined;
    if (model.layoutRouting) ({ minX, minY, maxX, maxY } = layoutViewBox(model, layoutRoutes, fl.length > 0, !!c.legionellen));
    o += `<svg viewBox="${minX} ${minY} ${maxX - minX} ${maxY - minY}"><defs>`;
    o += `<linearGradient id="wwTemp" gradientUnits="userSpaceOnUse" x1="0" y1="14" x2="0" y2="374"><stop offset="0" stop-color="${col(stops[0].wert)}"/>` +
      stops.map((st) => `<stop offset="${Math.round(((st.y - 14) / 360) * 1000) / 1000}" stop-color="${col(st.wert)}"/>`).join('') +
      `<stop offset="1" stop-color="${col(stops[stops.length - 1].wert)}"/></linearGradient>`;
    for (const id of new Set([tankId, bufferId])) {
      const tank = model.components[id], dy = tank.origin.y - tank.baseOrigin.y;
      if (dy) o += `<linearGradient id="wwTemp-${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${14 + dy}" x2="0" y2="${374 + dy}"><stop offset="0" stop-color="${col(stops[0].wert)}"/>` +
        stops.map((st) => `<stop offset="${Math.round(((st.y - 14) / 360) * 1000) / 1000}" stop-color="${col(st.wert)}"/>`).join('') +
        `<stop offset="1" stop-color="${col(stops[stops.length - 1].wert)}"/></linearGradient>`;
    }
    o += `<linearGradient id="wwCyl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".18" stop-color="#fff" stop-opacity=".12"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>`;
    o += `<linearGradient id="wwRed" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${F.geraet_hell}"/><stop offset="1" stop-color="${F.geraet_dunkel}"/></linearGradient>`;
    o += `<linearGradient id="wwBox" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".25" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>`;
    o += `<linearGradient id="wwLegend"><stop offset="0" stop-color="rgb(47,107,255)"/><stop offset=".5" stop-color="rgb(166,70,240)"/><stop offset="1" stop-color="rgb(255,59,48)"/></linearGradient>`;
    o += `<radialGradient id="wwHeat"><stop offset="0" stop-color="${F.aktiv}" stop-opacity=".75"/><stop offset="1" stop-color="${F.aktiv}" stop-opacity="0"/></radialGradient>`;
    o += `<linearGradient id="wwNut" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7dbe0"/><stop offset=".35" stop-color="#9aa1aa"/><stop offset=".55" stop-color="#6b727c"/><stop offset="1" stop-color="#3a3f46"/></linearGradient>`;
    if (K) {
      o += kHell
        ? `<linearGradient id="wwSteel"><stop offset="0" stop-color="#f1f3f5"/><stop offset=".5" stop-color="#d4d8dd"/><stop offset="1" stop-color="#9aa1aa"/></linearGradient>`
        : `<linearGradient id="wwSteel"><stop offset="0" stop-color="#5c626b"/><stop offset=".45" stop-color="#3d4249"/><stop offset="1" stop-color="#1c1f23"/></linearGradient>`;
      o += `<linearGradient id="wwFlue"><stop offset="0" stop-color="#7a818b"/><stop offset=".5" stop-color="#4a4f57"/><stop offset="1" stop-color="#2a2d33"/></linearGradient>`;
      o += `<radialGradient id="wwFire" cx=".5" cy="1" r=".95"><stop offset="0" stop-color="${kTyp === 'gas' ? '#7fb2ff' : '#ffb347'}" stop-opacity=".95"/><stop offset=".45" stop-color="${kTyp === 'gas' ? '#3d8bff' : '#ff5a1f'}" stop-opacity=".45"/><stop offset="1" stop-color="#ff3b1f" stop-opacity="0"/></radialGradient>`;
      o += `<radialGradient id="wwGlut"><stop offset="0" stop-color="#ff8c2a" stop-opacity=".95"/><stop offset="1" stop-color="#ff3b1f" stop-opacity="0"/></radialGradient>`;
      o += `<clipPath id="wwWin"><rect x="-136" y="218" width="62" height="76" rx="4"/></clipPath>`;
    }
    if (SO) o += `<linearGradient id="wwSol" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b4a8a"/><stop offset="1" stop-color="#0f1a33"/></linearGradient>`;
    if (W8) o += `<linearGradient id="wwW8" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${CW}"/><stop offset="1" stop-color="${CK}"/></linearGradient>`;
    o += `<pattern id="wwGrid" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 4L4 0M-1 1L1-1M3 5L5 3M0 0L4 4M-1 3L1 5M3-1L5 1" stroke="#fff" stroke-opacity=".55" stroke-width=".5"/></pattern>`;
    o += `<filter id="wwShadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#000" flood-opacity=".35"/></filter></defs>`;

    /* ---------- Rohre ---------- */
    const routes = layoutRoutes !== undefined ? layoutRoutes : preparePipeRoutes({ model, FM, WP, SPLIT, tankId, fmTempText, fmFlowText, wpPowerText, wpCopText, wpTemperatures, wpStatus, L });
    const primaryPipes = {};
    const primaryPipe = (id, legacyPath, color, on, duration, reverse) => {
      const svg = rohr(routes?.[id] ? routes[id].path : legacyPath, color, on, duration, reverse);
      if (routes?.[id]) { primaryPipes[id] = svg; return ''; }
      return svg;
    };
    o += renderPrimaryPipes({ primaryPipe, FM, WP, model, point, F, fm_on, c, SPLIT, y_bo, y_bu, CK, wpO, tO, wpU, tU, wp_on, y_ro, y_ru, CW, HK, QS, W, ON, QT });
    if (routes) {
      o += renderDomesticPipes({ TW, ZK, model, point, dc, de, dh, dw, F, zirk_on, zapf, primaryPipe });
      o += renderAdditionalAndSolarPipes({ K, SO, model, point, F, k_pumpe, so_on, primaryPipe });
      if (K && kTyp === 'fernwaerme') o += renderDistrictPipes({ model, point, F, k_feuer, primaryPipe });
      // These renderers still own fixed internal rails and pump passages.
      const heatingPipes = HK && renderHeatingPipes({ primaryPipe, WP, akt, distributorRunning, wpU, model, point, td, hk_fl, FM, W8, y_bu, y_m, y_ru, CK, CW, hks, aktReturn, aktSupply, y_rv: model.components.manifolds.origin.y + 28, y_vv: model.components.manifolds.origin.y });
      // Every routed pipe is painted from the same compiled batch and in its
      // order, so bridges and flow animation share one final path.
      for (const id of Object.keys(primaryPipes).sort((a,b) => (routes[a]?.paintOrder ?? 1e9) - (routes[b]?.paintOrder ?? 1e9))) o += primaryPipes[id];
      if (HK) o += heatingPipes;
    } else {
      o += renderDomesticPipes({ TW, ZK, model, point, dc, de, dh, dw, F, zirk_on, zapf });
    }
    o += renderDomesticWater({ TW, ZK, c, model, tk, tw, F, zirk_on, zapf, more, zaehlerSym, pumpe, L, TT, FMx, S, NUM, U, ON });
    if (!routes) o += renderAdditionalAndSolarPipes({ K, SO, model, point, F, k_pumpe, so_on });
    /* ---------- Heizkreisverteiler ---------- */
    const y_vv = HK ? point(model.connections['manifold-supply'].from).y : 420 + dyw, y_rv = HK ? point(model.connections['manifold-return'].from).y : 448 + dyw;
    const y_hm = 482 + dyw, y_he = 548 + dyw;
    if (HK) {
      if (!routes) o += renderHeatingPipes({ primaryPipe, WP, akt, distributorRunning, wpU, model, point, td, hk_fl, FM, W8, y_bu, y_m, y_ru, CK, CW, hks, aktReturn, aktSupply, y_rv, y_vv });
      o += `<text x="${bx1 - 8}" y="${y_vv + 3}" font-size="7.5" class="we ws" font-weight="600">VL</text><text x="${bx1 - 8}" y="${y_rv + 3}" font-size="7.5" class="we ws" font-weight="600">RL</text>`;
      o += renderHeatingCircuits({ W8, c, model, more, S, openComponent, closeComponent, hks, mischer, CW, L, y_hm, pumpe, y_he, F });
    }

    if (distributorSlots) o += renderDistributor(model, distributorSlots, distributorState, { pumpe, more, CW, CK, F, language: sprache(c, h) });

    /* Umschaltventil WP + T-Stücke */
    o += renderValve({ WP, W, model, more, mischer, CK, CW, vb, supply: WP && c.wp.ventil_position === 'vorlauf' });
    if (WP && model.junctions['return-junction']) o += tee(model.junctions['return-junction'].x, model.junctions['return-junction'].y);
    if (HK && WP) {
      const a = model.junctions[model.connections['wp-lower-supply'].via[0]], b = model.junctions[model.connections['wp-lower-return'].via[0]];
      o += tee(a.x, a.y) + tee(b.x, b.y);
    }
    if (TW && ZK) {
      const a = point(model.connections['circulation-cold'].to), b = point(model.connections['circulation-hot'].from);
      o += tee(a.x, a.y) + tee(b.x, b.y);
    }

    /* Wärmemengenzähler */
    o += renderHeatMeters({ WP, W, K, FM, SPLIT, model, point, y_ru, more, zaehlerSym, NUM, U, openComponent, closeComponent });

    /* Legende */
    o += renderTemperatureLegend({ fl, FM, WP, L, c, offset: model.legendOffset });

    /* ---------- Solar ---------- */
    o += renderSolarCollector({ SO, so_on, x0, model, F, L, S, U, NUM, more, pumpe, openComponent, closeComponent });

    /* ---------- Zusatzwärme ---------- */
    if (K) {
      o += renderAdditionalHeatFlue({ K, kTyp, L, S, openComponent, closeComponent });
      if (kTyp === 'fernwaerme') {
        o += (!routes ? renderDistrictPipes({ model, point, F, k_feuer }) : '') + openComponent('additional-heat') + `<text x="-105" y="-18" font-size="7.5" class="wc ws" font-weight="600">${esc(L.typ.fernwaerme.toUpperCase())}</text>` + closeComponent('additional-heat');
      }
      o += renderAdditionalHeatDevice({ K, kTyp, kName, kFeuerTyp, t_k, k_tr, k_warm, k_feuer, k_glut, kHell, L, F, S, NUM, more, openComponent, closeComponent });
      o += portStub(model.connections['additional-supply'].from) + portStub(c.kamin.pumpe ? model.connections['additional-return-device'].to : model.connections['additional-return'].to);
      o += renderAdditionalHeatControls({ K, model, more, pumpe, k_pumpe, k_mod, L, y_bu, openComponent, closeComponent });
    }

    /* ---------- Speicher ---------- */
    o += renderTank({ model, SPLIT, tankId, bufferId, L, c, TYP, y_t, point, col, fl, zapf, zirk_on, TT, TG, portStub, openComponent, closeComponent });
    o += renderSolarExchanger({ SO, so_on, model, F, point, bufferId, portStub, openComponent, closeComponent });
    if (FM) o += portStub(model.connections['fm-supply'].from);
    if (WP) o += portStub(model.connections['wp-upper-supply'].to) + portStub(model.connections['wp-upper-return'].from);
    if (WP || HK) o += WP ? portStub(model.connections['wp-lower-supply'].to) + portStub(model.connections['wp-lower-return'].from) : portStub(model.connections['hk-supply'].from) + portStub(model.connections['hk-return'].to);
    if (K) o += portStub(`${bufferId}.additional-supply`) + portStub(`${bufferId}.additional-return`);
    if (FM) o += portStub(model.connections['fm-return'].to);
    o += renderHeaters({ hso, hsu, geo, y_ru, y_bu, openComponent, closeComponent, F, c, more, S });
    o += renderTankSensors({ fl, col, more, openComponent, closeComponent, model });

    /* Legionellenschutz */
    o += renderLegionellaBadge({ c, L, F, S, ON, TT, tankId, openComponent, closeComponent });

    /* ---------- Frischwassermodul ---------- */
    o += renderFreshWaterModule({ FM, FMx, model, portStub, openComponent, closeComponent, c, more, zapf, F, fmTempText, fmFlowText });

    /* ---------- Wärmequelle Sole / Wasser ---------- */
    o += renderHeatSource({ QS, QT, W, model, portStub, openComponent, closeComponent, S });

    /* ---------- Wärmepumpe ---------- */
    o += renderHeatPump({ WP, W, model, portStub, openComponent, closeComponent, c, wpCopText, wp_abtau, F, wp_on, kuehl, QT, more, wpStatus, wpPowerText, wpTemperatures, S, L, wp_sperre });
    o += '</svg>';

    /* ---------- Tagesenergie ---------- */
    o += renderDailyEnergy({ c, F, NUM, U });
    return o;
  }
}

/* ======================================================================== */
/* Grafischer Editor / Visual editor                                        */
/* ======================================================================== */
const LBL = {
  de: {
    titel: 'Titel', hersteller: 'Hersteller-Schriftzug', name_wp: 'Name WP', name_fm: 'Name FM', sprache: 'Sprache',
    t_min: 'Farbskala min (°C)', t_max: 'Farbskala max (°C)', hs_stufen: 'Heizstab-Stufen', aussen: 'Außentemperatur', pv: 'PV-Leistung',
    zirkulationspumpe: 'Zirkulationspumpe', speicher: 'Speicher', typ: 'Typ', volumen: 'Volumen (l)', volumen_ww: 'Volumen Warmwasser (l)',
    trennung: 'Trennung / Boilerhöhe (%)', wp: 'Wärmepumpe', leistung: 'Leistung', schwelle: 'Schwelle (W)', betrieb: 'Betrieb',
    vorlauf: 'Vorlauf', ruecklauf: 'Rücklauf', waerme: 'Wärmeleistung', cop: 'COP', sperre: 'EVU-Sperre', abtauen: 'Abtauen',
    kuehlen: 'Kühlbetrieb', sg_ready: 'SG-Ready', ventil: 'Umschaltventil', ventil_position: 'Umschaltventil im', ruecklauf_anbindung: 'Rückläufe (bei Ventil im Vorlauf)', ventil_oben: 'Ventilwert für Warmwasser (oben)', ventil_unten: 'Ventilwert für Heizung (unten)', ventil_invertieren: 'Umschaltventil umkehren (oben ↔ unten)', quelle_ein: 'Quelle ein', quelle_aus: 'Quelle aus',
    quelle_pumpe: 'Quellenpumpe', wmz: 'Wärmemengenzähler (kWh)', heizstab_oben: 'Heizstab oben', heizstab_unten: 'Heizstab unten',
    name: 'Name', stufe: 'Stufe', temp: 'Temperatur', kamin: 'Zusatzwärme', pumpe: 'Pumpe', modus: 'Pumpenmodus (input_select)',
    brenner: 'Brenner / Betrieb', warm: 'Glut ab (°C)', feuer: 'Feuer ab (°C)', trend: 'Trend', abgas: 'Abgastemperatur',
    zuluft: 'Zuluftklappe', leistung_el: 'Elektrische Leistung', solar: 'Solarthermie', kollektor: 'Kollektortemperatur',
    fm: 'Frischwassermodul', anzeigen: 'Anzeigen (auch ohne Sensoren)', durchfluss: 'Durchfluss (l/min)', weiche: 'Hydraulische Weiche',
    trinkwasser: 'Trinkwasser', zaehler: 'Wasserzähler', enthaertung: 'Enthärtung', legionellen: 'Legionellenschutz',
    letzte: 'Letzte Aufheizung', aktiv: 'Läuft gerade', tage: 'Warnung nach Tagen', fuehler: 'Speicherfühler', entity: 'Entität',
    hoehe: 'Höhe (%)', heizkreise: 'Heizkreise', mischer: 'Mischer (-100…100)', vorlauf_soll: 'Vorlauf Soll', raum: 'Raumtemperatur',
    energie: 'Tagesenergie', icon: 'Symbol', farbe: 'Farbe', add: 'Hinzufügen', remove: 'Entfernen',
  },
  en: {
    titel: 'Title', hersteller: 'Manufacturer label', name_wp: 'Heat pump name', name_fm: 'FWM name', sprache: 'Language',
    t_min: 'Colour scale min (°C)', t_max: 'Colour scale max (°C)', hs_stufen: 'Heater steps', aussen: 'Outdoor temperature', pv: 'PV power',
    zirkulationspumpe: 'Circulation pump', speicher: 'Storage tank', typ: 'Type', volumen: 'Volume (l)', volumen_ww: 'Hot water volume (l)',
    trennung: 'Separation / boiler height (%)', wp: 'Heat pump', leistung: 'Power', schwelle: 'Threshold (W)', betrieb: 'Running',
    vorlauf: 'Flow', ruecklauf: 'Return', waerme: 'Heat output', cop: 'COP', sperre: 'Grid lock', abtauen: 'Defrost',
    kuehlen: 'Cooling', sg_ready: 'SG Ready', ventil: 'Diverter valve', ventil_position: 'Diverter valve location', ruecklauf_anbindung: 'Returns (when valve is in supply)', ventil_oben: 'Valve value for hot water (upper)', ventil_unten: 'Valve value for heating (lower)', ventil_invertieren: 'Invert diverter valve (upper ↔ lower)', quelle_ein: 'Source in', quelle_aus: 'Source out',
    quelle_pumpe: 'Source pump', wmz: 'Heat meter (kWh)', heizstab_oben: 'Heater top', heizstab_unten: 'Heater bottom',
    name: 'Name', stufe: 'Step', temp: 'Temperature', kamin: 'Additional heat source', pumpe: 'Pump', modus: 'Pump mode (input_select)',
    brenner: 'Burner / running', warm: 'Embers from (°C)', feuer: 'Fire from (°C)', trend: 'Trend', abgas: 'Flue gas temperature',
    zuluft: 'Air damper', leistung_el: 'Electrical power', solar: 'Solar thermal', kollektor: 'Collector temperature',
    fm: 'Fresh water module', anzeigen: 'Show (even without sensors)', durchfluss: 'Flow rate (l/min)', weiche: 'Hydraulic separator',
    trinkwasser: 'Drinking water', zaehler: 'Water meter', enthaertung: 'Softener', legionellen: 'Legionella protection',
    letzte: 'Last heat-up', aktiv: 'Running now', tage: 'Warn after days', fuehler: 'Tank sensors', entity: 'Entity',
    hoehe: 'Height (%)', heizkreise: 'Heating circuits', mischer: 'Mixer (-100…100)', vorlauf_soll: 'Flow target', raum: 'Room temperature',
    energie: 'Daily energy', icon: 'Icon', farbe: 'Colour', add: 'Add', remove: 'Remove',
  },
};
const OPT = {
  de: {
    sprache: [['auto', 'Automatisch'], ['de', 'Deutsch'], ['en', 'English']],
    speicher: [['trennblech', 'Trennblech (2 Kammern)'], ['schicht', 'Schichtspeicher'], ['kombi', 'Kombispeicher (Tank-in-Tank)'], ['hygiene', 'Hygienespeicher (Wellrohr)'], ['getrennt', 'Warmwasser + Puffer getrennt']],
    wp: [['luft', 'Luft'], ['sole', 'Sole / Erdsonde'], ['wasser', 'Wasser / Brunnen']],
    ventil_position: [['ruecklauf', 'Rücklauf'], ['vorlauf', 'Vorlauf']],
    ruecklauf_anbindung: [['gemeinsam', 'Gemeinsam'], ['getrennt', 'Getrennt']],
    kamin: [['kamin', 'Kaminofen'], ['holzvergaser', 'Holzvergaser'], ['pellet', 'Pellets'], ['gas', 'Gas'], ['oel', 'Öl'], ['fernwaerme', 'Fernwärme'], ['bhkw', 'BHKW']],
    hk: [['', '–'], ['fussboden', 'Fußbodenheizung'], ['heizkoerper', 'Heizkörper']],
  },
  en: {
    sprache: [['auto', 'Automatic'], ['de', 'Deutsch'], ['en', 'English']],
    speicher: [['trennblech', 'Baffle plate (2 zones)'], ['schicht', 'Stratified tank'], ['kombi', 'Combi tank (tank-in-tank)'], ['hygiene', 'Hygienic tank (coil)'], ['getrennt', 'Separate hot water + buffer']],
    wp: [['luft', 'Air'], ['sole', 'Brine / ground probe'], ['wasser', 'Water / well']],
    ventil_position: [['ruecklauf', 'Return'], ['vorlauf', 'Supply']],
    ruecklauf_anbindung: [['gemeinsam', 'Combined'], ['getrennt', 'Separate']],
    kamin: [['kamin', 'Stove'], ['holzvergaser', 'Wood boiler'], ['pellet', 'Pellets'], ['gas', 'Gas'], ['oel', 'Oil'], ['fernwaerme', 'District heating'], ['bhkw', 'CHP']],
    hk: [['', '–'], ['fussboden', 'Floor heating'], ['heizkoerper', 'Radiators']],
  },
};
const sel = {
  ent: { entity: {} }, txt: { text: {} }, bool: { boolean: {} }, icon: { icon: {} },
  num: (min, max) => ({ number: { min, max, mode: 'box' } }),
  opt: (list) => ({ select: { mode: 'dropdown', options: list.map(([value, label]) => ({ value, label })) } }),
};
const F_ = (name, selector) => ({ name, selector });
const E_ = (...names) => names.map((n) => F_(n, sel.ent));
const leer = (v) => v === '' || v === null || v === undefined || v === false || (typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0);
const aufraeumen = (o) => {
  if (Array.isArray(o)) return o.map(aufraeumen);
  if (o && typeof o === 'object') {
    const r = {};
    for (const [k, v] of Object.entries(o)) { const x = aufraeumen(v); if (!leer(x)) r[k] = x; }
    return r;
  }
  return o;
};

class WarmwasserSchemaCardEditor extends HTMLElement {
  setConfig(config) {
    const c = { ...config };
    if (Array.isArray(c.fuehler)) c.fuehler = c.fuehler.map((f) => (Array.isArray(f) ? aufraeumen({ name: f[0], entity: f[1], hoehe: f[2] }) : { ...f }));
    if (c.weiche === true) c.weiche = { anzeigen: true };
    if (c.fm === true) c.fm = { anzeigen: true };
    if (!c.wp && c.wp_leistung) { c.wp = aufraeumen({ leistung: c.wp_leistung, schwelle: c.wp_schwelle }); delete c.wp_leistung; delete c.wp_schwelle; }
    if (!c.kamin && c.zusatzwaerme) { c.kamin = c.zusatzwaerme; delete c.zusatzwaerme; }
    if (c.trennung !== undefined && !(c.speicher && c.speicher.trennung !== undefined)) {
      c.speicher = { ...(c.speicher || {}), ...(c.trennung === false ? { typ: 'schicht' } : { trennung: c.trennung }) };
      delete c.trennung;
    }
    const struktur = ['fuehler', 'heizkreise', 'energie'].map((k) => (Array.isArray(c[k]) ? c[k].length : 0)).join(',') + `|${!!c.verteiler}|${c.layout_editor_beta === true}`;
    this._config = c;
    if (this._forms && struktur === this._struktur) { this._sync(); this._ventilFelder(); }
    else { this._struktur = struktur; this._build(); }
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (this._forms) this._forms.forEach((f) => { f.hass = hass; });
    if (first && this._config) this._build();
    else if (this._preview) { this._preview.hass = hass; this._layoutHighlight(); }
  }

  _L() { return LBL[sprache(this._config, this._hass)]; }
  _hatVentil() { return !!(this._config && this._config.wp && this._config.wp.ventil); }
  // Which valve fields are shown: valve entity set, valve in the supply
  _ventilZustand() { return `${this._hatVentil()}|${!!(this._config && this._config.wp && this._config.wp.ventil_position === 'vorlauf')}`; }
  // Ventilfelder ein-/ausblenden, ohne den Editor neu aufzubauen (aufgeklappte Bereiche bleiben offen)
  _ventilFelder() {
    const hat = this._ventilZustand();
    if (this._mainForm && hat !== this._ventilSichtbar) { this._ventilSichtbar = hat; this._mainForm.schema = this._mainSchema(); }
  }
  _O() { return OPT[sprache(this._config, this._hass)]; }

  _mainSchema() {
    const L = this._L(), O = this._O();
    return [
      { type: 'grid', name: '', schema: [F_('titel', sel.txt), F_('hersteller', sel.txt), F_('name_wp', sel.txt), F_('name_fm', sel.txt), F_('sprache', sel.opt(O.sprache)), F_('hs_stufen', sel.num(1, 12)), F_('t_min', sel.num(0, 90)), F_('t_max', sel.num(0, 95))] },
      ...E_('aussen', 'pv', 'zirkulationspumpe'),
      { type: 'expandable', name: 'speicher', title: L.speicher, icon: 'mdi:water-boiler', schema: [F_('typ', sel.opt(O.speicher)), { type: 'grid', name: '', schema: [F_('volumen', sel.num(0, 100000)), F_('volumen_ww', sel.num(0, 100000)), F_('trennung', sel.num(35, 70))] }] },
      { type: 'expandable', name: 'wp', title: L.wp, icon: 'mdi:heat-pump', schema: [F_('typ', sel.opt(O.wp)), ...E_('leistung'), F_('schwelle', sel.num(0, 10000)), ...E_('betrieb', 'vorlauf', 'ruecklauf', 'waerme', 'wmz', 'cop'), F_('ventil_position', sel.opt(O.ventil_position)), ...(this._config && this._config.wp && this._config.wp.ventil_position === 'vorlauf' ? [F_('ruecklauf_anbindung', sel.opt(O.ruecklauf_anbindung))] : []), ...E_('ventil'), ...(this._hatVentil() ? [{ type: 'grid', name: '', schema: [F_('ventil_oben', sel.txt), F_('ventil_unten', sel.txt)] }, F_('ventil_invertieren', sel.bool)] : []), ...E_('kuehlen', 'sperre', 'abtauen', 'sg_ready', 'quelle_ein', 'quelle_aus', 'quelle_pumpe')] },
      { type: 'expandable', name: 'heizstab_oben', title: L.heizstab_oben, icon: 'mdi:heating-coil', schema: [F_('name', sel.txt), ...E_('stufe', 'leistung', 'temp')] },
      { type: 'expandable', name: 'heizstab_unten', title: L.heizstab_unten, icon: 'mdi:heating-coil', schema: [F_('name', sel.txt), ...E_('stufe', 'leistung', 'temp')] },
      { type: 'expandable', name: 'kamin', title: L.kamin, icon: 'mdi:fireplace', schema: [F_('typ', sel.opt(O.kamin)), F_('name', sel.txt), ...E_('temp', 'trend', 'pumpe', 'modus', 'brenner', 'leistung', 'leistung_el', 'wmz', 'abgas', 'zuluft'), { type: 'grid', name: '', schema: [F_('warm', sel.num(0, 100)), F_('feuer', sel.num(0, 100))] }] },
      { type: 'expandable', name: 'solar', title: L.solar, icon: 'mdi:solar-panel', schema: [F_('name', sel.txt), ...E_('kollektor', 'pumpe', 'leistung', 'wmz')] },
      { type: 'expandable', name: 'fm', title: L.fm, icon: 'mdi:water-pump', schema: [F_('anzeigen', sel.bool), ...E_('temp', 'durchfluss', 'pumpe')] },
      { type: 'expandable', name: 'trinkwasser', title: L.trinkwasser, icon: 'mdi:water', schema: E_('temp', 'zaehler', 'enthaertung') },
      { type: 'expandable', name: 'weiche', title: L.weiche, icon: 'mdi:pipe', schema: [F_('anzeigen', sel.bool), ...E_('temp')] },
      { type: 'expandable', name: 'legionellen', title: L.legionellen, icon: 'mdi:bacteria-outline', schema: [...E_('letzte', 'aktiv'), F_('tage', sel.num(1, 60))] },
    ];
  }

  _listen() {
    const O = this._O();
    return [
      { key: 'fuehler', icon: 'mdi:thermometer', schema: [{ type: 'grid', name: '', schema: [F_('name', sel.txt), F_('hoehe', sel.num(0, 100))] }, F_('entity', sel.ent)] },
      { key: 'heizkreise', icon: 'mdi:radiator', schema: [{ type: 'grid', name: '', schema: [F_('name', sel.txt), F_('typ', sel.opt(O.hk))] }, ...E_('pumpe', 'mischer', 'vorlauf', 'vorlauf_soll', 'raum', 'wmz')] },
      { key: 'energie', icon: 'mdi:lightning-bolt', schema: [{ type: 'grid', name: '', schema: [F_('name', sel.txt), F_('icon', sel.icon)] }, F_('entity', sel.ent), F_('farbe', sel.txt)] },
    ].filter(list => list.key !== 'heizkreise' || !this._config.verteiler);
  }

  _form(schema, getData, onChange) {
    const f = document.createElement('ha-form');
    f.hass = this._hass;
    f.schema = schema;
    f.data = getData();
    f._getData = getData;
    f.computeLabel = (s) => this._L()[s.name] || s.name;
    f.addEventListener('value-changed', (ev) => { ev.stopPropagation(); onChange(ev.detail.value); });
    this._forms.push(f);
    return f;
  }

  _sync() { this._forms.forEach((f) => { f.data = f._getData(); }); this._layoutPreview(); }

  /* ---------- Experimentelles Layout ---------- */
  _layoutDe() { return sprache(this._config, this._hass) === 'de'; }
  // Build a detached card to check a layout exactly as the card would draw it.
  _layoutProbe(config) {
    if (!this._hass) return { status: 'unsupported', code: 'no-hass' };
    const card = new WarmwasserSchemaCard();
    try { card.setConfig(config); card._hass = this._hass; card._renderWithLayout(); }
    catch (_) { return { status: 'invalid', code: 'invalid-configuration' }; }
    return { ...(card._layoutResult || { status: 'none' }), keys: layoutKeys(card._cfg, card._baseModel), card };
  }
  // The editor works with offsets from the canonical position; the layout
  // stores absolute origins (V2). A legacy V1 layout is replaced on first move.
  _layoutBase(id) { return this._preview?._baseModel?.components[id]?.baseOrigin || null; }
  _layoutOrigin(id) {
    const base = this._layoutBase(id), layout = this._config.layout, v = layout?.version === 2 && layoutObject(layout.components) ? layout.components[id] : null;
    if (!base) return null;
    if (layoutObject(v) && isNum(v.x) && isNum(v.y)) return { x: Math.round(Number(v.x)), y: Math.round(Number(v.y)) };
    // A component without its own entry may still be placed by the layout
    // (the valve follows the heat pump); start from where it is drawn.
    const drawn = this._preview?._drawnModel?.components[id]?.origin;
    return drawn ? { x: drawn.x, y: drawn.y } : { ...base };
  }
  _layoutWith(key, x, y) {
    const layout = this._config.layout, current = layout?.version === 2 && layoutObject(layout) ? layout : {};
    const components = { ...(layoutObject(current.components) ? current.components : {}) };
    const ids = layoutComponentIds(this._preview?._cfg, key), first = this._layoutCurrent(key);
    for (const id of ids) {
      const base = this._layoutBase(id), origin = this._layoutOrigin(id);
      if (!base) continue;
      // A group keeps the relative positions of its members.
      const nx = origin.x + x - first.x, ny = origin.y + y - first.y;
      const member = id === 'manifolds' && Object.values(this._preview._baseModel.components)
        .find(b => b.layoutId && Object.hasOwn(components,b.layoutId));
      if (member) components[member.layoutId] = { x:nx+member.baseOrigin.x-base.x, y:ny+member.baseOrigin.y-base.y };
      else if (nx === base.x && ny === base.y) delete components[id];
      else components[id] = { x: nx, y: ny };
    }
    const next = { version: 2, ...(Object.keys(components).length ? { components } : {}), ...(current.ports ? { ports: current.ports } : {}) };
    return Object.keys(next).length > 1 ? next : null;
  }
  _layoutConfig(layout) {
    const config = { ...this._config };
    if (layout) config.layout = layout; else delete config.layout;
    return config;
  }
  _layoutPreview(config = this._config) {
    if (!this._preview || !this._hass) return;
    this._preview.setConfig(config);
    this._preview.hass = this._hass;
    // A zoomed preview may exceed the card's maximum diagram height.
    const root = this._preview.shadowRoot;
    if (root && !root.querySelector('style[data-layout-preview]')) {
      const style = document.createElement('style');
      style.dataset.layoutPreview = ''; style.textContent = 'svg{max-height:none}';
      root.appendChild(style);
    }
    this._layoutApplyZoom();
    this._layoutControls();
  }
  // Commit a validated layout; an invalid one keeps the last valid position.
  _layoutSet(layout, record = true) {
    const result = this._layoutProbe(this._layoutConfig(layout));
    if (layout && result.status !== 'applied' && result.status !== 'none') {
      this._layoutPreview();
      this._layoutMessage(this._layoutReason(result.code, result.detail));
      return false;
    }
    if (record) { this._undo.push(this._config.layout ? JSON.parse(JSON.stringify(this._config.layout)) : null); this._redo.length = 0; }
    this._config = this._layoutConfig(layout);
    if (layout && result.status === 'applied') {
      const assign = entries => entries.map(entry => entry.layout_id != null || entry.id != null ? entry :
        { ...entry, layout_id: crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, '0')).join('') });
      const distributor = this._config.verteiler;
      if (distributor?.anschluesse) this._config.verteiler = { ...distributor, anschluesse: assign(distributor.anschluesse) };
      else if (this._config.heizkreise) this._config.heizkreise = assign(this._config.heizkreise);
    }
    this._layoutPreview();
    this._fire();
    return true;
  }
  _layoutReason(code, detail) {
    const de = this._layoutDe();
    // Name the overlapping parts when known, e.g. a sensor plate and the valve.
    if (code === 'collision' && detail?.a && detail?.b) {
      const a = layoutPartName(detail.a, de), b = layoutPartName(detail.b, de);
      return de ? `${a[0].toUpperCase()}${a.slice(1)} überlappt ${b}. Letzte gültige Position bleibt.` : `${a[0].toUpperCase()}${a.slice(1)} overlaps the ${b.toLowerCase()}. The last valid position is kept.`;
    }
    return code === 'collision' ? (de ? 'Bauteile würden sich überlappen. Letzte gültige Position bleibt.' : 'Components would overlap. The last valid position is kept.')
      : code === 'label-overflow' ? (de ? 'Ein Anzeigewert ist für diese Anordnung zu lang.' : 'A displayed value is too long for this arrangement.')
      : ['collision', 'label-overflow', 'unsupported-configuration'].includes(code) || !LAYOUT_NOTICE_CODES.includes(code) ? (de ? 'Kein freier Rohrweg gefunden. Letzte gültige Position bleibt.' : 'No clear pipe route found. The last valid position is kept.')
      : layoutNotice(code, de);
  }
  _layoutMessage(text) { if (this._layoutStatus) this._layoutStatus.textContent = text; }
  // Zoom scales only the drawing inside the preview card. The card frame keeps
  // the size it had at 100 % and the drawing scrolls within it.
  _layoutApplyZoom() {
    const root = this._preview?.shadowRoot, frame = root?.getElementById('c');
    if (!root) return;
    let style = root.querySelector('style[data-layout-zoom]');
    if (!style) { style = document.createElement('style'); style.dataset.layoutZoom = ''; root.appendChild(style); }
    if (this._zoom === 1) { style.textContent = ''; this._zoomFrame = null; return; }
    if (!this._zoomFrame && frame) this._zoomFrame = Math.round(frame.getBoundingClientRect().height);
    style.textContent = `#c{overflow:auto;${this._zoomFrame ? `height:${this._zoomFrame}px;` : ''}}` +
      `#c svg{width:${this._zoom * 100}%;max-width:none;margin:0 auto}`;
  }
  // Port groups of the selected component whose sides are declared in the
  // model. Ports of one group (e.g. supply and return) always share a side.
  _layoutPortGroups(key) {
    const model = this._preview?._baseModel, de = this._layoutDe();
    if (!model || !key || key === 'tanks') return [];
    const comp = model.components[key];
    if (!comp) return [];
    const refs = Object.entries(comp.ports).filter(([, port]) => port.sides).map(([name]) => `${key}.${name}`);
    if (!['hot-tank', 'buffer-tank', 'tank'].includes(key)) return refs.length ? [{ label: de ? 'Anschlüsse' : 'Ports', refs }] : [];
    const fm = refs.filter((ref) => ref.split('.')[1].startsWith('fm-')), wp = refs.filter((ref) => !fm.includes(ref));
    return [...(fm.length ? [{ label: de ? 'Frischwasser-Anschlüsse' : 'Fresh water ports', refs: fm }] : []),
      ...(wp.length ? [{ label: de ? 'Wärmepumpen-Anschlüsse' : 'Heat pump ports', refs: wp }] : [])];
  }
  _layoutPortValue(refs) {
    const ports = this._config.layout?.version === 2 && layoutObject(this._config.layout.ports) ? this._config.layout.ports : {};
    const sides = refs.map((ref) => ports[ref]?.mode === 'manual' ? ports[ref].side : 'auto');
    return sides.every((side) => side === sides[0]) ? sides[0] : 'mixed';
  }
  _layoutWithPorts(refs, side) {
    const layout = this._config.layout, current = layout?.version === 2 && layoutObject(layout) ? layout : {};
    const ports = { ...(layoutObject(current.ports) ? current.ports : {}) };
    for (const ref of refs) { if (side === 'auto') delete ports[ref]; else ports[ref] = { mode: 'manual', side }; }
    const next = { version: 2, ...(layoutObject(current.components) && Object.keys(current.components).length ? { components: current.components } : {}),
      ...(Object.keys(ports).length ? { ports } : {}) };
    return Object.keys(next).length > 1 ? next : null;
  }
  _layoutPortControls() {
    const host = this._portControls;
    if (!host) return;
    const de = this._layoutDe(), drawn = this._preview?._drawnModel, names = { left: de ? 'Links' : 'Left', right: de ? 'Rechts' : 'Right' };
    host.replaceChildren(...this._layoutPortGroups(this._selected).map(({ label, refs }) => {
      const wrapper = document.createElement('label'), select = document.createElement('select');
      wrapper.textContent = `${label} `;
      // Auto shows the side it resolved to in the current preview.
      const [id, name] = refs[0].split('.'), resolved = drawn?.components[id]?.ports[name]?.side;
      const value = this._layoutPortValue(refs);
      const options = [['auto', `Auto${resolved ? ` (${names[resolved].toLowerCase()})` : ''}`], ['left', names.left], ['right', names.right], ...(value === 'mixed' ? [['mixed', de ? 'Gemischt' : 'Mixed']] : [])];
      for (const [v, text] of options) { const o = document.createElement('option'); o.value = v; o.textContent = text; o.disabled = v === 'mixed'; select.appendChild(o); }
      select.value = value;
      // A side without a valid route is rejected; _layoutSet keeps the previous choice and explains why.
      select.addEventListener('change', () => this._layoutSet(this._layoutWithPorts(refs, select.value)));
      wrapper.appendChild(select);
      return wrapper;
    }));
  }
  _layoutCurrent(key) {
    const id = layoutComponentIds(this._preview?._cfg, key)[0], base = this._layoutBase(id), origin = this._layoutOrigin(id);
    return base ? { x: origin.x - base.x, y: origin.y - base.y } : { x: 0, y: 0 };
  }
  _layoutControls() {
    if (!this._layoutStatus) return;
    const de = this._layoutDe(), names = LAYOUT_LABELS[de ? 'de' : 'en'];
    const probe = this._preview?._cfg ? { keys: layoutKeys(this._preview._cfg, this._preview._baseModel), result: this._preview._layoutResult } : { keys: [], result: null };
    const keys = probe.keys;
    if (this._selected && !keys.includes(this._selected)) this._selected = null;
    const select = this._componentSelect;
    select.replaceChildren(...['', ...keys].map((key) => {
      const option = document.createElement('option');
      option.value = key; option.textContent = key ? names[key] : '–';
      return option;
    }));
    select.value = this._selected || '';
    for (const b of this._moveButtons) b.disabled = !this._selected;
    this._layoutPortControls();
    this._undoButton.disabled = !this._undo.length;
    this._redoButton.disabled = !this._redo.length;
    this._resetButton.disabled = !this._config.layout;
    this._layoutStatus.textContent = !keys.length
      ? (de ? 'Für diese Anlagenkonfiguration ist das Verschieben noch nicht verfügbar.' : 'Moving is not yet available for this system configuration.')
      : probe.result && !['applied', 'none'].includes(probe.result.status) ? this._layoutReason(probe.result.code, probe.result.detail)
      : this._selected ? (() => { const o = this._layoutOrigin(layoutComponentIds(this._preview._cfg, this._selected)[0]); return `${select.selectedOptions[0]?.textContent}: x ${o.x}, y ${o.y}`; })()
      : (de ? 'Bauteil in der Vorschau ziehen oder auswählen.' : 'Drag a component in the preview or select it.');
    this._layoutHighlight();
  }
  // Outline the selected component in the preview (editor-only markup).
  _layoutHighlight() {
    const svg = this._preview?.shadowRoot?.querySelector('svg'), model = this._preview?._drawnModel;
    svg?.querySelector('[data-layout-highlight]')?.remove();
    if (!svg || !model || !this._selected) return;
    const ns = 'http://www.w3.org/2000/svg', g = document.createElementNS(ns, 'g');
    g.setAttribute('data-layout-highlight', ''); g.setAttribute('pointer-events', 'none');
    for (const id of layoutComponentIds(this._preview._cfg, this._selected)) {
      const b = model.components[id], r = document.createElementNS(ns, 'rect');
      for (const [k, v] of Object.entries({ x: b.origin.x - 4, y: b.origin.y - 4, width: b.bounds.width + 8, height: b.bounds.height + 8, rx: 10, fill: 'none', stroke: 'var(--primary-color,#03a9f4)', 'stroke-width': 2, 'stroke-dasharray': '6 4' })) r.setAttribute(k, v);
      g.appendChild(r);
    }
    svg.appendChild(g);
  }
  // Map a pointer position to a movable layout key using the drawn model.
  _layoutHit(ev) {
    const svg = this._preview?.shadowRoot?.querySelector('svg'), model = this._preview?._drawnModel, matrix = svg?.getScreenCTM();
    if (!svg || !model || !matrix) return null;
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(matrix.inverse());
    const keys = layoutKeys(this._preview._cfg, this._preview._baseModel).filter((k) => k !== 'tanks');
    for (const key of keys) for (const id of layoutComponentIds(this._preview._cfg, key)) {
      const members = Object.values(model.components).filter((b) => { let r = b; while (r.parent) r = model.components[r.parent]; return (r.id === id || (id === 'manifolds' && r.id.startsWith('heating-circuit-'))) && !b.boundary; });
      if (members.some((b) => { const x = b.origin.x + b.bounds.x, y = b.origin.y + b.bounds.y;
        return p.x >= x && p.x <= x + b.bounds.width && p.y >= y && p.y <= y + b.bounds.height; })) return { key, matrix };
    }
    return null;
  }
  _layoutEditor(host) {
    const de = this._layoutDe();
    this._undo ||= []; this._redo ||= [];
    const box = document.createElement('details');
    box.className = 'layout-editor'; box.open = true;
    box.innerHTML = `<summary>${de ? 'Anlagenbild anordnen (Beta)' : 'Arrange diagram (beta)'}</summary>` +
      `<p>${de ? 'Bauteile mit der Maus ziehen oder auswählen und mit den Pfeilen verschieben (5er-Raster). Leitungen werden automatisch geführt.' : 'Drag components with the mouse, or select them and use the arrows (5-unit grid). Pipes are routed automatically.'}</p>` +
      `<div class="layout-zoom"><button type="button" data-cmd="zoom-out" aria-label="${de ? 'Verkleinern' : 'Zoom out'}">−</button>` +
      `<button type="button" data-cmd="zoom-reset" class="zoom-level" aria-label="${de ? 'Zoom zurücksetzen' : 'Reset zoom'}"></button>` +
      `<button type="button" data-cmd="zoom-in" aria-label="${de ? 'Vergrößern' : 'Zoom in'}">+</button></div>` +
      `<div class="preview"></div><label>${de ? 'Komponente' : 'Component'} <select class="component-select"></select></label><div class="layout-ports"></div><div class="layout-status" role="status" aria-live="polite"></div>` +
      `<div class="layout-buttons"><button type="button" data-cmd="left" aria-label="${de ? 'Nach links' : 'Move left'}">←</button><button type="button" data-cmd="right" aria-label="${de ? 'Nach rechts' : 'Move right'}">→</button>` +
      `<button type="button" data-cmd="up" aria-label="${de ? 'Nach oben' : 'Move up'}">↑</button><button type="button" data-cmd="down" aria-label="${de ? 'Nach unten' : 'Move down'}">↓</button>` +
      `<button type="button" data-cmd="undo">${de ? 'Rückgängig' : 'Undo'}</button><button type="button" data-cmd="redo">${de ? 'Wiederholen' : 'Redo'}</button><button type="button" data-cmd="reset">${de ? 'Zurücksetzen' : 'Reset'}</button></div>`;
    host.appendChild(box);
    const tag = String(this._config.type || 'custom:warmwasser-schema-card').replace(/^custom:/, '');
    this._preview = document.createElement(customElements.get(tag) ? tag : 'warmwasser-schema-card');
    box.querySelector('.preview').appendChild(this._preview);
    this._layoutStatus = box.querySelector('.layout-status');
    this._componentSelect = box.querySelector('.component-select');
    this._portControls = box.querySelector('.layout-ports');
    this._componentSelect.addEventListener('change', () => { this._selected = this._componentSelect.value || null; this._layoutControls(); });
    this._moveButtons = ['left', 'right', 'up', 'down'].map((cmd) => box.querySelector(`[data-cmd="${cmd}"]`));
    this._undoButton = box.querySelector('[data-cmd="undo"]');
    this._redoButton = box.querySelector('[data-cmd="redo"]');
    this._resetButton = box.querySelector('[data-cmd="reset"]');
    // Zoom applies to the editor preview only; the card is unchanged.
    const zooms = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3];
    this._zoom ||= 1;
    const zoomLevel = box.querySelector('.zoom-level');
    const applyZoom = () => {
      this._layoutApplyZoom();
      zoomLevel.textContent = `${Math.round(this._zoom * 100)} %`;
      box.querySelector('[data-cmd="zoom-out"]').disabled = this._zoom <= zooms[0];
      box.querySelector('[data-cmd="zoom-in"]').disabled = this._zoom >= zooms.at(-1);
    };
    applyZoom();
    box.addEventListener('click', (ev) => {
      const cmd = ev.target.closest?.('button')?.dataset.cmd;
      if (!cmd) return;
      if (cmd.startsWith('zoom-')) {
        const i = zooms.indexOf(this._zoom), scroller = this._preview.shadowRoot?.getElementById('c');
        const cx = scroller ? (scroller.scrollLeft + scroller.clientWidth / 2) / scroller.scrollWidth : 0.5;
        const cy = scroller ? (scroller.scrollTop + scroller.clientHeight / 2) / scroller.scrollHeight : 0.5;
        this._zoom = cmd === 'zoom-reset' ? 1 : zooms[Math.max(0, Math.min(zooms.length - 1, i + (cmd === 'zoom-in' ? 1 : -1)))];
        applyZoom();
        // Keep the visible centre in place.
        if (scroller) {
          scroller.scrollLeft = cx * scroller.scrollWidth - scroller.clientWidth / 2;
          scroller.scrollTop = cy * scroller.scrollHeight - scroller.clientHeight / 2;
        }
        this._layoutHighlight();
        return;
      }
      const step = { left: [-5, 0], right: [5, 0], up: [0, -5], down: [0, 5] }[cmd];
      if (step && this._selected) {
        const p = this._layoutCurrent(this._selected);
        this._layoutSet(this._layoutWith(this._selected, p.x + step[0], p.y + step[1]));
      } else if (cmd === 'reset' && this._config.layout) this._layoutSet(null);
      else if (cmd === 'undo' && this._undo.length) {
        const current = this._config.layout || null;
        if (this._layoutSet(this._undo.at(-1), false)) { this._undo.pop(); this._redo.push(current); this._layoutControls(); }
      } else if (cmd === 'redo' && this._redo.length) {
        const current = this._config.layout || null;
        if (this._layoutSet(this._redo.at(-1), false)) { this._redo.pop(); this._undo.push(current); this._layoutControls(); }
      }
    });
    let dragging = false;
    this._preview.addEventListener('pointermove', (ev) => { if (!dragging) this._preview.style.cursor = this._layoutHit(ev) ? 'grab' : ''; });
    this._preview.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0 || dragging) return;
      const hit = this._layoutHit(ev);
      ev.preventDefault(); ev.stopPropagation();
      if (!hit) return;
      this._selected = hit.key;
      const { key, matrix } = hit, origin = this._layoutCurrent(key), startX = ev.clientX, startY = ev.clientY, pointer = ev.pointerId;
      let last = { ...origin }, frame = null, pending = null;
      try { this._preview.setPointerCapture(pointer); } catch (_) { /* best effort */ }
      dragging = true; this._preview.style.cursor = 'grabbing';
      // Each step redraws the preview; paused flow animations avoid restarts.
      const calm = document.createElement('style');
      calm.textContent = 'svg *{animation:none!important}';
      this._preview.shadowRoot?.appendChild(calm);
      this._layoutControls();
      const paint = () => {
        frame = null; if (!pending) return;
        const x = Math.round((origin.x + (pending.x - startX) / matrix.a) / 5) * 5, y = Math.round((origin.y + (pending.y - startY) / matrix.d) / 5) * 5;
        pending = null;
        if (x === last.x && y === last.y) return;
        // Follow the pointer only through valid positions; otherwise stay put.
        // The preview itself validates, so a valid step renders only once.
        this._layoutPreview(this._layoutConfig(this._layoutWith(key, x, y)));
        const result = this._preview._layoutResult;
        if (!result || result.status === 'applied' || result.status === 'none') last = { x, y };
        else { this._layoutPreview(this._layoutConfig(this._layoutWith(key, last.x, last.y))); this._layoutMessage(this._layoutReason(result.code, result.detail)); }
      };
      const move = (e) => { if (e.pointerId !== pointer) return; pending = { x: e.clientX, y: e.clientY }; if (frame === null) frame = requestAnimationFrame(paint); };
      const finish = (e, commit) => {
        if (e.pointerId !== pointer) return;
        if (frame !== null) cancelAnimationFrame(frame);
        if (commit && pending) paint();
        for (const [name, fn] of handlers) this._preview.removeEventListener(name, fn);
        dragging = false; this._preview.style.cursor = 'grab'; calm.remove();
        if (commit && (last.x !== origin.x || last.y !== origin.y)) this._layoutSet(this._layoutWith(key, last.x, last.y));
        else this._layoutPreview();
      };
      const handlers = [['pointermove', move], ['pointerup', (e) => finish(e, true)], ['pointercancel', (e) => finish(e, false)]];
      for (const [name, fn] of handlers) this._preview.addEventListener(name, fn);
    }, true);
    // The preview must not open more-info dialogs or toggle devices.
    this._preview.addEventListener('click', (ev) => { ev.stopPropagation(); ev.preventDefault(); }, true);
    this._layoutPreview();
  }

  _fire() {
    const cfg = aufraeumen({ ...this._config });
    // YAML-only in this step: unrelated editor changes must preserve the exact
    // distributor data, including optional and unknown values.
    if (Object.prototype.hasOwnProperty.call(this._config, 'verteiler')) cfg.verteiler = this._config.verteiler;
    if (cfg.weiche && cfg.weiche.anzeigen && Object.keys(cfg.weiche).length === 1) cfg.weiche = true;
    if (cfg.fm && cfg.fm.anzeigen && Object.keys(cfg.fm).length === 1) cfg.fm = true;
    for (const k of ['fuehler', 'heizkreise', 'energie']) if (Array.isArray(this._config[k])) cfg[k] = this._config[k].map((x) => aufraeumen(x));
    cfg.type = this._config.type || 'custom:warmwasser-schema-card';
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: cfg }, bubbles: true, composed: true }));
  }

  _setList(key, arr) {
    this._config = { ...this._config, [key]: arr };
    this._struktur = ['fuehler', 'heizkreise', 'energie'].map((k) => (Array.isArray(this._config[k]) ? this._config[k].length : 0)).join(',') + `|${!!this._config.verteiler}|${this._config.layout_editor_beta === true}`;
  }

  _build() {
    if (!this._config) return;
    const L = this._L();
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    const root = this.shadowRoot;
    root.innerHTML = `<style>
      .sec{margin-top:18px}.kopf{display:flex;align-items:center;gap:8px;font-weight:500;margin-bottom:6px;color:var(--primary-text-color)}
      .item{border:1px solid var(--divider-color,#ddd);border-radius:10px;padding:8px 10px 4px;margin-bottom:8px}
      .row{display:flex;justify-content:flex-end}
      button{font:inherit;cursor:pointer;border:1px solid var(--divider-color,#ccc);background:var(--card-background-color,#fff);color:var(--primary-text-color);border-radius:8px;padding:6px 12px}
      button.rm{border:none;background:none;color:var(--error-color,#db4437);padding:2px 6px}
      button.add{color:var(--primary-color)}
      button:disabled{opacity:.45;cursor:default}
      .layout-editor{margin:0 0 16px;border:1px solid var(--divider-color,#ddd);border-radius:10px;padding:10px}
      .layout-editor summary{cursor:pointer;font-weight:600}.layout-editor p{font-size:13px;color:var(--secondary-text-color)}
      .layout-buttons{display:flex;gap:6px;flex-wrap:wrap}.layout-ports{display:flex;gap:12px;flex-wrap:wrap;margin-top:6px}.layout-status{margin:8px 0;min-height:1.4em}
      .preview{user-select:none}.preview>*{display:block;min-width:0}
      .layout-zoom{display:flex;gap:6px;justify-content:flex-end;margin-bottom:6px}.layout-zoom button{padding:4px 10px;min-width:36px}
    </style><div id="w"></div>`;
    const w = root.getElementById('w');
    this._preview = null; this._layoutStatus = null;
    // Hidden beta option; without it the editor is unchanged.
    if (this._config.layout_editor_beta === true) this._layoutEditor(w);
    if (this._config.verteiler) {
      const note = document.createElement('p');
      note.textContent = sprache(this._config, this._hass) === 'de'
        ? 'Der flexible Verteiler wird derzeit in YAML unter verteiler.anschluesse bearbeitet. Seine Einstellungen bleiben hier erhalten.'
        : 'Edit the flexible distributor in YAML under verteiler.anschluesse for now. Its settings are preserved here.';
      w.appendChild(note);
    }
    this._forms = [];
    this._ventilSichtbar = this._ventilZustand();
    this._mainForm = this._form(this._mainSchema(), () => this._config, (v) => { this._config = { ...this._config, ...v }; this._ventilFelder(); this._fire(); });
    w.appendChild(this._mainForm);
    for (const li of this._listen()) {
      const sec = document.createElement('div');
      sec.className = 'sec';
      sec.innerHTML = `<div class="kopf"><ha-icon icon="${li.icon}"></ha-icon>${L[li.key]}</div>`;
      const arr = Array.isArray(this._config[li.key]) ? this._config[li.key] : [];
      arr.forEach((_, i) => {
        const box = document.createElement('div');
        box.className = 'item';
        box.appendChild(this._form(li.schema, () => (this._config[li.key] || [])[i] || {}, (v) => {
          const n = [...(this._config[li.key] || [])], previous = { ...n[i] };
          for (const field of li.schema.flatMap(item => item.schema || [item])) delete previous[field.name];
          n[i] = { ...previous, ...v }; this._config = { ...this._config, [li.key]: n }; this._fire();
        }));
        const row = document.createElement('div');
        row.className = 'row';
        const rm = document.createElement('button');
        rm.className = 'rm'; rm.textContent = L.remove;
        rm.addEventListener('click', () => {
          const n = [...(this._config[li.key] || [])]; n.splice(i, 1); this._setList(li.key, n); this._build(); this._fire();
        });
        row.appendChild(rm); box.appendChild(row); sec.appendChild(box);
      });
      const add = document.createElement('button');
      add.className = 'add'; add.textContent = '+ ' + L.add;
      add.addEventListener('click', () => {
        this._setList(li.key, [...(this._config[li.key] || []), { name: '' }]); this._build(); this._fire();
      });
      sec.appendChild(add);
      w.appendChild(sec);
    }
  }
}

if (!customElements.get('warmwasser-schema-card')) customElements.define('warmwasser-schema-card', WarmwasserSchemaCard);
if (!customElements.get('warmwasser-schema-card-editor')) customElements.define('warmwasser-schema-card-editor', WarmwasserSchemaCardEditor);
window.customCards = window.customCards || [];
if (!window.customCards.some((x) => x.type === 'warmwasser-schema-card'))
  window.customCards.push({
    type: 'warmwasser-schema-card',
    name: 'Warmwasser Schema Card',
    description: 'Animated hydraulic diagram: tank, heat pump, fresh water module, solar, additional heat source, heating circuits',
    preview: true,
  });
console.info(`%c WARMWASSER-SCHEMA-CARD %c ${VERSION} `, 'background:#ff4b3e;color:#fff;font-weight:700', 'background:#333;color:#fff');
