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

const VERSION = '3.4.0-rc.1';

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

// Distributor YAML validation is independent of rendering.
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
// Local ports connect by reference, never by position alone.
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
  if (wp && hk && c.wp.ventil_position === 'vorlauf') {
    tank.hkSupply = p(buffer, 'heating-supply', 206, ru + 18, 'right', 'supply', [198, ru + 12, 14, 12], 'heating-water', 'right');
    tank.hkReturn = p(buffer, 'heating-return', 206, bu - 18, 'right', 'return', [198, bu - 24, 14, 12], 'heating-water', 'right');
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

// Supply valve feeds either tank. Returns may join before the pump.
function buildSupplyValve(c, builder, geometry, tank, w, v, ws) {
  const { p, junction, connection } = builder;
  const { ym, bu } = geometry;
  if (c.verteiler && c.typ !== 'getrennt') throw new Error('wp.ventil_position: vorlauf erfordert beim flexiblen Verteiler getrennte Speicher / the flexible distributor requires separate tanks with a supply valve.');
  const separate = c.wp.ruecklauf_anbindung === 'getrennt', yr = ym + 26, ys = ym + 44;
  if (yr + 24 > bu) throw new Error('wp.ventil_position: vorlauf passt nicht bei dieser Trennung (speicher.trennung zu hoch) / does not fit this tank split (speicher.trennung too high).');
  const wr = p(w, 'return', 326, yr, 'left', 'return', [322, yr - 6, 10, 12], 'heating-water', 'left');
  const wr2 = separate ? p(w, 'return-lower', 326, ys, 'left', 'return', [322, ys - 6, 10, 12], 'heating-water', 'left') : null;
  const vo = p(v, 'upper', 262, ym - 14, 'top', 'supply');
  const vu = p(v, 'lower', 262, ym + 14, 'bottom', 'supply');
  const vw = p(v, 'wp', 277, ym, 'right', 'supply');
  connection('wp-valve-supply', ws, vw);
  if (c.wp.wmz) {
    const meter = builder.component('wp-meter', 319, 133, 12, 12, w);
    meter.connectionId = 'wp-valve-supply';
    builder.connections[meter.connectionId].via.push(junction('wp-meter-point', 325, 139, meter, 'heating-water', 'meter'));
  }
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
      meter.connectionId = 'wp-upper-supply';
      connections[meter.connectionId].via.push(junction('wp-meter-point', 300, 100, meter, 'heating-water', 'meter'));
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
      if (c.heizkreise[i].mischer && c.heizkreise[i].darstellung !== 'einfach') {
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
      if (c.heizkreise[i].pumpe && c.heizkreise[i].darstellung !== 'einfach') {
        const pump = component(`heating-pump-${i}`, x - 26, 504 + dy, 20, 20, branch);
        const a = p(pump, 'in', x - 16, 504 + dy, 'top', 'supply');
        const b = p(pump, 'out', x - 16, 524 + dy, 'bottom', 'supply');
        connections[c.heizkreise[i].mischer ? `heating-mixed-${i}` : `heating-supply-${i}`].to = a;
        connection(`heating-pump-through-${i}`, a, b);
        connection(`heating-pump-out-${i}`, b, bs);
      }
    });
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
    connection('hk-supply', tank.hkSupply || (wp ? 'supply-tee' : tank.lowerSupply), hs);
    connection('hk-return', hr, tank.hkReturn || (wp ? 'return-tee' : tank.lowerReturn));
  }
}

// Set the inlet ends of the classic manifold in a routed layout.
function setManifoldSide(model, side) {
  const rail = model.components.manifolds;
  const ports = rail.ports;
  // Both bars have the same endpoints; the legacy drawing has a staggered return.
  ports['return-right'].x = ports['supply-right'].x;
  for (const kind of ['supply', 'return']) {
    const edge = model.connections[`manifold-${kind}`];
    const primary = model.junctions[`manifold-primary-${kind}`];
    primary.x = rail.origin.x + ports[`${kind}-${side}`].x;
    primary.y = rail.origin.y + ports[`${kind}-${side}`].y;
    edge.via.sort((a, b) => model.junctions[a].x - model.junctions[b].x);
  }
  model.manifoldSide = side;
}

// Painted bodies and rails exclude circuit endpoints and text.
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
    // SVG implicitly closes filled paths, including bent rails.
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

// Endpoint geometry depends on the number of displayed rows.
function resolveHeatingEndpointGeometry(model, hks = []) {
  const areas = [];
  for (const [id, branch] of Object.entries(model.components)) {
    const match = /^heating-circuit-(\d+)$/.exec(id);
    if (!match) continue;
    const add = (kind, x, y, width, height) => areas.push({ owner:id, kind, x:branch.origin.x + x, y:branch.origin.y + y, width, height });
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

// Fixed distributor shapes only. Requires all normalized slots.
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
    // Icon bounds use the foreignObject viewport.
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
  // Standard routing still requires an external FM.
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

// Mirror only symmetric ports with two supported sides.
const PORT_SIDES = {
  'hot-tank': ['fm-supply', 'fm-return', 'wp-supply', 'wp-return'], 'buffer-tank': ['lower-supply', 'lower-return', 'heating-supply', 'heating-return'],
  tank: ['fm-supply', 'wp-supply', 'wp-return', 'lower-supply', 'lower-return', 'heating-supply', 'heating-return'], fm: ['supply', 'return'],
  wp: ['lower-supply', 'return', 'return-lower', 'valve-supply'], valve: ['wp'],
};
// Turning the valve also moves its upper and lower ports.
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
// Update anchor, stub, escape direction and obstacle together.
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

/* Layout V2 (layout_editor_beta). See docs/layout-editor-beta.md. */
const LAYOUT_LABELS = {
  de: { manifolds: 'Verteiler und Heizkreise', separator: 'Hydraulische Weiche', tanks: 'Beide Speicher', tank: 'Speicher', 'hot-tank': 'Warmwasserspeicher', 'buffer-tank': 'Pufferspeicher', fm: 'Frischwassermodul', wp: 'Wärmepumpe', valve: 'Umschaltventil', 'heat-source': 'Wärmequelle', 'additional-heat': 'Zusatzwärme', 'solar-collector': 'Solarkollektor' },
  en: { manifolds: 'Manifold and circuits', separator: 'Hydraulic separator', tanks: 'Both tanks', tank: 'Tank', 'hot-tank': 'Hot-water tank', 'buffer-tank': 'Buffer tank', fm: 'Fresh water module', wp: 'Heat pump', valve: 'Diverter valve', 'heat-source': 'Heat source', 'additional-heat': 'Additional heat', 'solar-collector': 'Solar collector' },
};
// Typo guard. Allow temporary positions far outside the drawing.
const LAYOUT_LIMIT = 5000;
const LAYOUT_NOTICE_CODES = ['duplicate-id', 'legacy-version', 'unsupported-version', 'invalid-routes', 'route-version', 'unknown-route', 'invalid-constraint', 'route-conflict', 'invalid-layout', 'unknown-id', 'unknown-port', 'invalid-position', 'invalid-mode', 'invalid-side', 'out-of-range'];
const vectors = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] };
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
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
// Only complete, externally compiled paths have editable centerlines.
// Pump internals, manifold rails and per-slot symbols move with their owner.
function manualPipeKey(model, id) {
  if (!model || !Object.hasOwn(model.connections, id)) return null;
  const edge = model.connections[id];
  return edge.routingPolicy === 'external' || primaryRouteIds(model).includes(id) ||
    id === 'separator-supply' || id === 'separator-return' ? edge.layoutId || id : null;
}

function manualPipeAnchors(model, id) {
  const edge = model.connections[id];
  return [edge.from, ...edge.via, edge.to];
}

// Distance along the unrounded centerline, including collinear interior points.
function manualPipeOffset(points, p) {
  let offset = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i-1], b = points[i];
    if (dist(a,p) + dist(p,b) === dist(a,b)) return offset + dist(a,p);
    offset += dist(a,b);
  }
  return -1;
}

function manualPipeSection(model, id, points, point) {
  const offset = manualPipeOffset(points, point);
  return model.connections[id].via.filter(ref => {
    const at = manualPipeOffset(points, model.junctions[ref]);
    return at >= 0 && at < offset;
  }).length;
}

// In pipe mode only, render the routed version of an untouched legacy card.
// The preview is private to the editor. Nothing is written to the HA config.
function manualPipePreview(card) {
  if (!card?._cfg || !card._baseModel) return null;
  if (!card._layout || card._layout.status === 'none') {
    const c = { ...card._cfg, layout:card._cfg.layout || {version:2} };
    const result = layoutDiagramModel(c, card._baseModel, true);
    if (result.status !== 'applied') return null;
    card._layout = result;
    card._key = null;
    card._update();
  }
  return card._drawnModel?.layoutRoutes ? card._drawnModel : null;
}

const MANUAL_ROUTE_LIMIT = 12;
function parseManualRoutes(saved, model) {
  const fail = (code, route, index) => ({ status:'invalid', code, detail:{route, index} });
  const only = (v, keys) => layoutObject(v) && Object.keys(v).every(k => keys.includes(k));
  if (!only(saved, ['version','connections']) || !layoutObject(saved.connections))
    return fail('invalid-routes');
  if (saved.version !== 1) return fail('route-version');
  // Resolve only against current semantic keys, never against a list position.
  const keys = new Map(), routes = {};
  for (const id of Object.keys(model.connections)) {
    const key = manualPipeKey(model, id);
    if (!key) continue;
    if (keys.has(key)) return fail('duplicate-id', key);
    keys.set(key, id);
  }
  const coord = n => Number.isFinite(n) && Math.abs(n) <= LAYOUT_LIMIT && Number.isInteger(n * 2);
  const point = p => only(p, ['x','y']) && coord(p.x) && coord(p.y);
  for (const [key, entry] of Object.entries(saved.connections)) {
    const id = keys.get(key);
    if (!id) return fail('unknown-route', key.slice(0,100));
    if (!only(entry, ['constraints','anchors']) || !Array.isArray(entry.constraints) ||
        !entry.constraints.length || entry.constraints.length > MANUAL_ROUTE_LIMIT) return fail('invalid-routes', key);
    const anchors = manualPipeAnchors(model,id);
    if (entry.anchors !== undefined && (!Array.isArray(entry.anchors) || entry.anchors.length !== anchors.length ||
        anchors.some((ref,i) => entry.anchors[i] !== ref))) return fail('unknown-route', key);
    let section = 0, last;
    for (const [i, rule] of entry.constraints.entries()) {
      if (!layoutObject(rule)) return fail('invalid-constraint', key, i);
      const n = rule.section === undefined ? 0 : rule.section;
      if (!Number.isInteger(n) || n < section || n > anchors.length-2) return fail('invalid-constraint', key, i);
      section = n;
      if (rule.kind === 'point') {
        if (!only(rule, ['kind','x','y','section']) || !coord(rule.x) || !coord(rule.y))
          return fail('invalid-constraint', key, i);
      } else if (rule.kind === 'segment') {
        if (!only(rule, ['kind','from','to','section']) || !point(rule.from) || !point(rule.to) ||
            (rule.from.x === rule.to.x) === (rule.from.y === rule.to.y)) return fail('invalid-constraint', key, i);
      } else return fail('invalid-constraint', key, i);
      if (last && !dist(last, rule.from || rule) && (!rule.from || !entry.constraints[i-1].to))
        return fail('invalid-constraint', key, i);
      last = rule.to || rule;
    }
    routes[id] = entry.constraints;
  }
  return {routes};
}

function parseLayout(c, model) {
  const layout = c.layout, fail = (status, code) => ({ status, code });
  if (!layoutObject(layout)) return fail('invalid', 'invalid-layout');
  if (layout.version === 1) return fail('invalid', 'legacy-version');
  if (layout.version !== 2) return fail('invalid', 'unsupported-version');
  if (Object.keys(layout).some((k) => !['version', 'components', 'ports', 'locked', 'routes', 'valve_upper'].includes(k))) return fail('invalid', 'invalid-layout');
  if (layout.valve_upper !== undefined && (!splitValve(model) ||
      !['auto', 'hot-tank', 'buffer-tank'].includes(layout.valve_upper))) return fail('invalid', 'invalid-layout');
  const valveUpper = layout.valve_upper === 'auto' ? undefined : layout.valve_upper;
  if (model.invalidListIds) return fail('invalid', 'duplicate-id');
  const movable = new Set(layoutKeys(c, model).flatMap((k) => layoutComponentIds(c, k)));
  const components = {}, ports = {};
  if (layout.locked !== undefined && (!Array.isArray(layout.locked) || new Set(layout.locked).size !== layout.locked.length || layout.locked.some(id => typeof id !== 'string' || !movable.has(id)))) return fail('invalid', 'invalid-layout');
  if (layout.components !== undefined && !layoutObject(layout.components)) return fail('invalid', 'invalid-layout');
  if ((layout.locked || []).some(id => !Object.hasOwn(layout.components || {}, id) &&
      !(id === 'manifolds' && Object.values(model.components).some(b => b.layoutId && Object.hasOwn(layout.components || {}, b.layoutId)))))
    return fail('invalid', 'invalid-layout');
  // Resolve a member anchor after reordering, before translating the rail.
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
    const x = Number(value.x) + base.x - anchor.x;
    const y = Number(value.y) + base.y - anchor.y;
    if ([x,y,value.x,value.y].some(n => Math.abs(n) > LAYOUT_LIMIT)) return fail('invalid', 'out-of-range');
    const followsMovedParent = (id === 'heat-source' && layout.components?.wp) ||
      (id === 'valve' && layout.components?.wp) ||
      (id === 'separator' && (layout.components?.manifolds || Object.values(model.components)
        .some(b => b.layoutId && Object.hasOwn(layout.components || {}, b.layoutId)))) ||
      (id === 'solar-collector' && layout.components?.['additional-heat']);
    if (x !== base.x || y !== base.y || layout.locked?.includes(id) || followsMovedParent) components[id] = { x, y };
  }
  if (layout.ports !== undefined && !layoutObject(layout.ports)) return fail('invalid', 'invalid-layout');
  for (const [ref, value] of Object.entries(layout.ports || {})) {
    const [id, name] = ref.split('.'), port = model.components[id]?.ports[name];
    if (!port?.sides || !movable.has(id)) return fail('invalid', 'unknown-port');
    if (!layoutObject(value) || !['auto', 'manual'].includes(value.mode)) return fail('invalid', 'invalid-mode');
    if (value.mode === 'manual' && !port.sides[value.side]) return fail('invalid', 'invalid-side');
    if (value.mode === 'manual') ports[ref] = value.side;
  }
  if (layout.routes !== undefined) {
    const parsed = parseManualRoutes(layout.routes, model);
    if (parsed.status) return parsed;
    return { components, ports, valveUpper, routes:parsed.routes };
  }
  return { components, ports, valveUpper };
}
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
    boxes.push({ group, id: 'domestic', x: bx - 60, y: by - 4, width: bw + 120, height: 20 });
    boxes.push({ group, id: 'domestic', x: bx - 5, y: by, width: 10, height: device.origin.y - by });
    boxes.push({ group, id: 'domestic', x: bx + bw - 5, y: by, width: 10, height: device.origin.y - by });
  }
  if (c.fuehler.length) {
    const d = model.legendOffset || { x: 0, y: 0 };
    boxes.push({ group: fm ? 'fm' : 'legend', id: 'legend', x: 362 + d.x, y: 112 + d.y, width: 88, height: 24 });
  }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (a.group !== b.group && a.x < b.x + b.width + margin && b.x < a.x + a.width + margin && a.y < b.y + b.height + margin && b.y < a.y + a.height + margin)
      return { a: { id: a.id, group: a.group }, b: { id: b.id, group: b.group } };
  }
  return null;
}
function layoutPartName(part, de) {
  const names = LAYOUT_LABELS[de ? 'de' : 'en'], owner = names[part.group] || part.group;
  if (part.id.startsWith('sensor-')) return de ? `Fühlerplatte am ${owner}` : `sensor plate of the ${owner.toLowerCase()}`;
  if (/-heater$/.test(part.id)) return de ? `Heizstab im ${owner}` : `heater of the ${owner.toLowerCase()}`;
  if (part.id === 'tank-feet') return de ? `Füße am ${owner}` : `feet of the ${owner.toLowerCase()}`;
  if (part.id === 'legend') return de ? 'Temperaturlegende' : 'temperature legend';
  if (part.id === 'domestic') return de ? 'Trinkwasser-Anschlüsse' : 'domestic water connections';
  return owner;
}
function layoutViewBox(model, routes, legend, legionella = false) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const add = (x, y, width = 0, height = 0) => { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x + width); maxY = Math.max(maxY, y + height); };
  for (const b of Object.values(model.components)) if (!b.boundary) add(b.origin.x + b.bounds.x, b.origin.y + b.bounds.y, b.bounds.width, b.bounds.height);
  for (const area of model.heatingAreas || []) add(area.x, area.y, area.width, area.height);
  if (model.manifoldSide) {
    const rail = model.components.manifolds;
    // Include the VL/RL labels on the free end even at the edge of the card.
    add(rail.origin.x + (model.manifoldSide === 'left' ? rail.ports['supply-right'].x + 20 : -20), rail.origin.y);
  }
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
function layoutNotice(code, de, detail) {
  const route = detail?.route || (de ? 'Rohrführung' : 'Pipe routing');
  const label = Number.isInteger(detail?.index)
    ? route + (de ? ' · Vorgabe ' : ' · constraint ') + (detail.index+1) : route;
  if (code === 'route-version') return de ? 'Diese Version der Rohrführung wird nicht unterstützt.' : 'Unsupported pipe routing version.';
  if (code === 'unknown-route') return de ? label + ' ist nicht mehr zugeordnet. Anschlüsse prüfen oder Leitung zurücksetzen.'
    : label + ' no longer matches. Check the connections or reset this pipe.';
  if (code === 'route-conflict') return de ? label + ' blockiert die Rohrführung. Vorgabe verschieben oder lösen.'
    : label + ' blocks routing. Move or release this constraint.';
  if (code === 'invalid-routes' || code === 'invalid-constraint') return de
    ? label + ' ist ungültig. Koordinaten und Reihenfolge prüfen oder zurücksetzen.'
    : label + ' is invalid. Check coordinates and order or reset.';
  const shown = de ? ' Die Standardansicht wird angezeigt.' : ' The standard diagram is shown.';
  if (code === 'duplicate-id') return (de ? 'Heizkreis- und Verteiler-IDs müssen eindeutig sein.' : 'Circuit and distributor IDs must be unique.') + shown;
  if (code === 'legacy-version') return (de ? 'Das gespeicherte Layout hat das alte Format (Version 1) und wird nicht mehr unterstützt. Im Editor „Zurücksetzen“ wählen und neu anordnen.' : 'The saved layout uses the old format (version 1), which is no longer supported. Choose “Reset” in the editor and arrange again.') + shown;
  if (code === 'unsupported-version') return (de ? 'Diese Layout-Version wird nicht unterstützt.' : 'This layout version is not supported.') + shown;
  if (['invalid-layout', 'unknown-id', 'unknown-port', 'invalid-position', 'invalid-mode', 'invalid-side', 'out-of-range'].includes(code))
    return (de ? `Das gespeicherte Layout enthält einen ungültigen Eintrag (${code}).` : `The saved layout contains an invalid entry (${code}).`) + shown;
  return (de ? 'Die gespeicherte Anordnung kann mit dieser Anlage derzeit nicht dargestellt werden.' : 'The saved arrangement cannot currently be displayed for this system.') + shown;
}
// Compare a pipe to an independent length-only search. Keep the actual ports,
// mandatory junctions and device clearances, but omit other pipes and plan guides.
function layoutReferenceLength(endpoints, obstacles, length, clearance = 13) {
  const { from, to, vias, fixedViaIndices } = endpoints;
  let lower = 0, prev = from;
  for (const p of vias) { lower += dist(prev, p); prev = p; }
  lower += dist(prev, to);
  if (length <= lower) return length;
  // Leaving the endpoint rectangle by d and coming back costs at least 2d.
  // Keep owner bodies for the port escapes, even outside that reach.
  const pad = clearance + 1 + (length - dist(from, to)) / 2;
  const left = Math.min(from.x, to.x) - pad, right = Math.max(from.x, to.x) + pad;
  const top = Math.min(from.y, to.y) - pad, bottom = Math.max(from.y, to.y) + pad;
  const nearby = obstacles.filter(b => (b.owner != null && (b.owner === from.owner || b.owner === to.owner)) ||
    (b.x <= right && b.x + b.width >= left && b.y <= bottom && b.y + b.height >= top));
  const result = routeOrthogonalConnection({ from, to, vias, fixedViaIndices, obstacles:nearby, clearance, lead:16, astar:true }, length);
  // A validated branch may use a shorter lead than the general search grid
  // allows. Never penalize it for the absence of an independent alternative.
  return Math.min(length, result.length ?? length);
}

function layoutRouteCost(routes, reference, canRetry = () => true) {
  let score = 0, worst = 0, longest, retry = false;
  for (const [id, r] of Object.entries(routes)) {
    const points = r.points.slice();
    normalizeDirectedPolyline(points, []);
    let length = 0;
    for (let i = 1; i < points.length; i++) length += dist(points[i - 1], points[i]);
    const features = 20 * (points.length - 2) + 60 * r.crossings.filter(c => c.bridge).length;
    score += length + features;
    // A validated route attaining the geometric lower bound is already shortest.
    if (length <= dist(points[0], points.at(-1))) continue;
    const excess = length - reference(id, points, length);
    if (excess > worst) { worst = excess; longest = id; }
    // Try more plans when the possible length saving outweighs the current
    // bends and bridges. This only affects search effort, never validity.
    if (excess > features && canRetry(id)) retry = true;
  }
  return { score: score + worst, retry, longest };
}

function layoutBatchCost(model, routes, geometry) {
  const { resolve, obstacles } = geometry;
  let branchObstacles;
  const direction = (a, b) => a.x === b.x ? (a.y < b.y ? 'bottom' : 'top') : (a.x < b.x ? 'right' : 'left');
  // Only the primary pipes can benefit from trying a different valve plan.
  const canRetry = id => id.startsWith('wp-') || id.startsWith('fm-');
  return layoutRouteCost(routes, (id, points, length) => {
    const edge = model.connections[id], from = resolve(edge.from), to = resolve(edge.to);
    from.direction = edge.startDirection || from.direction || direction(points[0], points[1]);
    to.direction = edge.endDirection || to.direction || direction(points.at(-1), points.at(-2));
    const requiredVias = edge.via.map(resolve);
    const constraints = model.manualRoutes?.[id];
    const endpoints = constraints ? {from, to, ...manualPipeVias(constraints, requiredVias)}
      : {from, to, vias:requiredVias};
    if (/^(hk|solar|separator)-/.test(id)) {
      // Branches are compiled with the heating bodies and five-unit half stroke.
      branchObstacles ??= [...obstacles, ...(model.heatingAreas || [])];
      return layoutReferenceLength(endpoints, branchObstacles, length, 5);
    }
    return layoutReferenceLength(endpoints, obstacles, length);
  }, canRetry);
}

// Compile branches together so crossings share a paint order.
function compileLayoutBranches(model, routes) {
  const edges = model.connections, parts = model.components, at = ref => diagramPort(model, ref);
  const batch = [], obstacles = [];
  for (const b of Object.values(parts)) for (const area of b.routingAreas || [])
    obstacles.push({ owner:b.id, x:b.origin.x+area.x, y:b.origin.y+area.y, width:area.width, height:area.height });
  obstacles.push(...(model.heatingAreas || []));
  // Check straight strokes here and curves in the compiler. Only outward leads may cross their owner.
  const owner = ref => {
    let b = parts[ref.split('.')[0]];
    while (b?.parent) b = parts[b.parent];
    return b?.id;
  };
  const obstacleOwners = obstacles.map(rect => owner(rect.owner));
  const clear = ({id, points}) => {
    const {from, to} = edges[id], fromOwner = owner(from), toOwner = owner(to);
    for (const [ref,p,q] of [[from, points[0], points[1]], [to, points.at(-1), points.at(-2)]]) {
      const [key, name] = ref.split('.');
      const dir = parts[key]?.ports[name]?.direction;
      if (!q || (dir && !{left:q.x<p.x, right:q.x>p.x, top:q.y<p.y, bottom:q.y>p.y}[dir])) return false;
    }
    for (let i=1; i<points.length; i++) {
      const p = points[i-1], q = points[i];
      for (let n = 0; n < obstacles.length; n++) {
        const rect = obstacles[n], root = obstacleOwners[n];
        if ((i === 1 && root === fromOwner) || (i === points.length-1 && root === toOwner)) continue;
        if (Math.max(p.x,q.x) >= rect.x-5 && Math.min(p.x,q.x) <= rect.x+rect.width+5 &&
            Math.max(p.y,q.y) >= rect.y-5 && Math.min(p.y,q.y) <= rect.y+rect.height+5) return false;
      }
    }
    return true;
  };
  // Keep the existing branch when it already satisfies the requested geometry.
  // Otherwise search between its real ports, with the same owners as clear().
  let branchBoxes;
  const branchPath = (id, points, constraints) => {
    const edge = edges[id];
    const port = (ref, p, q, direction) => {
      const [key, name] = ref.split('.');
      return { x:p.x, y:p.y, owner:owner(ref), direction:direction || parts[key]?.ports[name]?.direction ||
        (p.x === q.x ? (q.y < p.y ? 'top' : 'bottom') : (q.x < p.x ? 'left' : 'right')) };
    };
    const from = port(edge.from, points[0], points[1], edge.startDirection);
    const to = port(edge.to, points.at(-1), points.at(-2), edge.endDirection);
    branchBoxes ??= obstacles.map((b,i) => ({...b, owner:obstacleOwners[i]}));
    const request = { from, to, ...manualPipeVias(constraints, edge.via.map(at)),
      obstacles:branchBoxes, clearance:5, astar:true };
    for (const lead of [16, 6]) {
      const routed = routeOrthogonalConnection({...request, lead});
      if (routed.status !== 'routed' || !manualRouteMatches(routed.points, constraints)) continue;
      normalizeDirectedPolyline(routed.points, []);
      if (clear({id, points:routed.points})) return routed.points;
    }
    return null;
  };
  const compile = radius => {
    const invalid = batch.find(r => r.conflict !== undefined);
    if (invalid) return {status:'failed', code:'route-conflict', connectionIds:[invalid.id], index:invalid.conflict};
    const blocked = batch.find(r => !routes[r.id] && !clear(r));
    return blocked ? { status:'failed', code:'pipe-obstacle', connectionIds:[blocked.id] }
      : compilePipeRoutes(batch, {obstacles, radius});
  };
  const add = (id, points) => {
    const edge = edges[id];
    const nodes = [edge.from, ...edge.via, edge.to].map(ref => ({ref, x:at(ref).x, y:at(ref).y}));
    points = points.map(({x,y}) => ({x,y})).filter((p,i,a) => !i || p.x!==a[i-1].x || p.y!==a[i-1].y);
    normalizeDirectedPolyline(points, []);
    const constraints = model.manualRoutes?.[id];
    if (constraints && !routes[id] && !manualRouteMatches(points, constraints)) {
      const replacement = branchPath(id, points, constraints);
      if (!replacement) {
        batch.push({id, conflict:manualRouteConflictIndex(points, constraints)});
        return;
      }
      points = replacement;
    }
    batch.push({id, points, nodes, role:id.includes('supply') ? 'supply' : 'neutral'});
  };
  if (parts['solar-collector']) {
    const a = at(edges['solar-supply'].from), b = at(edges['solar-supply'].to);
    const id = parts['solar-pump'] ? 'solar-return-tank' : 'solar-return';
    const c = at(edges[id].from), d = at(edges[id].to);
    const bottom = Math.max(b.y+30, d.y+24, a.y+24, parts['additional-heat'] ? parts['additional-heat'].origin.y+436 : 0);
    const right = a.x > b.x;
    // Leave the outer solar lane free to follow a deliberately lowered inner
    // run. Both lanes are still checked against the entire branch batch.
    const inner = model.manualRoutes?.[right ? id : 'solar-supply'];
    const outer = inner ? Math.max(bottom, ...inner.flatMap(c => c.from ? [c.from.y,c.to.y] : [c.y])) + 24 : bottom + 24;
    const u = right ? outer : bottom, v = right ? bottom : outer;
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
  if (parts.manifolds && parts.wp && model.junctions['supply-tee']) {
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
  const buffer = parts['buffer-tank'] || parts.tank;
  // Try the facing end first. With horizontal overlap, compare both ends.
  const rail = parts.manifolds;
  if (!parts.separator && parts['heating-circuit-0'] && !parts['heating-circuit-0'].simple) {
    const left = rail.origin.x, right = left + rail.ports['supply-right'].x;
    const facing = left > buffer.origin.x + buffer.bounds.width ? 'left' : right < buffer.origin.x ? 'right' : null;
    const saved = [b.x, d.x, rail.ports['return-right'].x];
    const tee = !!model.junctions['supply-tee'];
    const outlet = ref => buffer.ports[ref.split('.')[1]]?.direction === 'left' ? -1 : 1;
    let best;
    for (const side of facing === 'left' ? ['left', 'right'] : ['right', 'left']) {
      setManifoldSide(model, side);
      const sign = side === 'left' ? -1 : 1;
      edges['hk-supply'].endDirection = edges['hk-return'].startDirection = side;
      const tryPair = (supply, ret) => {
        if ((supply.at(-2).x - b.x) * sign <= 0 || (ret[1].x - d.x) * sign <= 0) return;
        const count = batch.length;
        add('hk-supply', supply);
        add('hk-return', ret);
        const result = compile(5);
        batch.length = count;
        if (result.status !== 'routed') return;
        const { score } = layoutRouteCost(result.routes, (_, ps) => dist(ps[0], ps.at(-1)));
        if (!best || score < best.score) best = {side, result, score};
      };
      // A clear gap lets both pipes run straight across with a single offset.
      const gap = (a.x - b.x) * sign;
      if (!tee && gap >= 32 && (e.x - d.x) * sign >= 32) {
        const sx = b.x + sign * Math.round(gap * 0.6);
        const rx = d.x + sign * Math.round((e.x - d.x) * sign * 0.4);
        tryPair([a, {x:sx,y:a.y}, {x:sx,y:b.y}, b], [d, {x:rx,y:d.y}, {x:rx,y:e.y}, e]);
      }
      if (best && facing) break;
      // When both ends point the same way, keep both bends outside the pair.
      if (!tee && outlet(edges['hk-supply'].from) === sign && outlet(edges['hk-return'].to) === sign) {
        const outside = sign * Math.max(sign * a.x, sign * b.x);
        for (const gap of [24, 48, 80]) {
          const sx = outside + sign * (gap + (b.y > a.y ? 20 : 0));
          const rx = outside + sign * (gap + (b.y > a.y ? 0 : 20));
          tryPair([a,{x:sx,y:a.y},{x:sx,y:b.y},b], [d,{x:rx,y:d.y},{x:rx,y:e.y},e]);
        }
      }
      // Pass above or below the tank and approach the bars from outside.
      for (const offset of [18, 38]) {
        const sx = tee ? a.x : a.x + outlet(edges['hk-supply'].from) * (offset + 18);
        const rx = tee ? e.x : e.x + outlet(edges['hk-return'].to) * offset;
        const above = d.y < buffer.origin.y;
        const y = above ? buffer.origin.y - offset : buffer.origin.y + buffer.bounds.height + offset;
        const v = y + (above ? -18 : 18);
        const x = b.x + sign * 18, z = d.x + sign * 36;
        tryPair([a,{x:sx,y:a.y},{x:sx,y},{x,y},{x,y:b.y},b],
          [d,{x:z,y:d.y},{x:z,y:v},{x:rx,y:v},{x:rx,y:e.y},e]);
      }
      if (best && facing) break;
    }
    if (best) {
      setManifoldSide(model, best.side);
      edges['hk-supply'].endDirection = edges['hk-return'].startDirection = best.side;
      return best.result;
    }
    // Preserve the existing top approach for constrained layouts.
    setManifoldSide(model, 'right');
    [b.x, d.x, rail.ports['return-right'].x] = saved;
    edges['hk-supply'].endDirection = edges['hk-return'].startDirection = 'top';
    delete model.manifoldSide;
  }
  if (buffer?.ports['heating-supply']) {
    const branch = parts['heating-circuit-0'];
    if (branch?.simple && !parts['heating-circuit-1'] && !parts.separator &&
        branch.origin.x > a.x && branch.origin.y > e.y && buffer.ports['heating-supply'].side === 'right' &&
        buffer.ports['heating-return'].side === 'right') {
      // The upper supply must reach the outer port to avoid crossing the return.
      // Keep the group anchor for saved layouts and retry the old lanes if blocked.
      const count = batch.length, supply = edges['hk-supply'], ret = edges['hk-return'];
      const oldSupply = supply.to, oldReturn = ret.from;
      const { supply:inlet, return:outlet } = branch.ports;
      [inlet.x, outlet.x] = [outlet.x, inlet.x];
      supply.to = 'heating-circuit-0.supply';
      ret.from = 'heating-circuit-0.return';
      const target = at(supply.to), start = at(ret.from);
      add('hk-supply', [a, {x:target.x, y:a.y}, target]);
      add('hk-return', [start, {x:start.x, y:e.y}, e]);
      const direct = compile(5);
      if (direct.status === 'routed') return direct;
      batch.length = count;
      [inlet.x, outlet.x] = [outlet.x, inlet.x];
      supply.to = oldSupply;
      ret.from = oldReturn;
    }
    // Approach a circuit beside the buffer from above, otherwise pass below
    // the tank. Reverse the lane order when turning upwards.
    const lane = (name, distance) => buffer.ports[name].side === 'left' ? -distance : distance;
    const beside = parts.manifolds.origin.x > a.x && b.y <= a.y && !parts.separator;
    let failure;
    for (const gap of [18, 24, 42, 62, 82]) for (const drop of [18, 36, 54]) {
      const count = batch.length;
      const sx = a.x + lane('heating-supply', beside ? gap : gap + 18);
      const rx = e.x + lane('heating-return', beside ? gap + 18 : gap);
      const sy = beside ? b.y - drop - 18 : buffer.origin.y + buffer.bounds.height + drop, ry = sy + 18;
      const lead = parts.separator ? 24 : 0;
      add('hk-supply', [a, {x:sx,y:a.y}, {x:sx,y:sy}, {x:b.x-lead,y:sy}, {x:b.x-lead,y:b.y}, b]);
      add('hk-return', [d, {x:d.x-lead,y:d.y}, {x:d.x-lead,y:ry}, {x:rx,y:ry}, {x:rx,y:e.y}, e]);
      const result = compile(5);
      if (result.status === 'routed') return result;
      failure ??= result;
      batch.length = count;
    }
    return failure;
  }
  const y = Math.max(e.y+24,a.y+24);
  let failure;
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
function primaryRouteIds(model) {
  return [...fmRouteIds(model), ...(model.components.wp ? wpPrimaryIds(model) : []),
    ...(model.connections['source-in'] ? ['source-in', 'source-out'] : [])];
}

// A tee or meter can be placed after routing. Check section membership on
// the final centerline so a constraint cannot migrate across that junction.
function manualSectionConflict(points, junctions, constraints) {
  const limits = [0, ...junctions.map(j => manualPipeOffset(points,j)), Infinity];
  return constraints.findIndex(c => {
    const i = c.section || 0;
    return i + 1 >= limits.length || manualPipeOffset(points,c.from || c) < limits[i] ||
      manualPipeOffset(points,c.to || c) > limits[i+1];
  });
}

function splitValve(model) {
  if (!model?.components['hot-tank']) return null;
  if (model.connections['wp-valve-supply']) return 'supply';
  if (model.connections['wp-valve-return']) return 'return';
  return null;
}

function adjacentTanks(model) {
  const hot = model.components['hot-tank'], buffer = model.components['buffer-tank'];
  return hot && buffer && hot.origin.y < buffer.origin.y + buffer.bounds.height &&
    buffer.origin.y < hot.origin.y + hot.bounds.height;
}

// Keep IDs and manual paths attached to their tank. Only the valve end changes.
function swapValveBranches(model) {
  const supply = !!model.connections['wp-valve-supply'];
  const branch = supply ? 'supply' : 'return', end = supply ? 'from' : 'to';
  model.connections['wp-upper-' + branch][end] = 'valve.lower';
  model.connections['wp-lower-' + branch][end] = 'valve.upper';
  model.valveSwapped = true;
}

function layoutDiagramModel(c, base = diagramModel(c), force = false, placementOnly = false) {
  const parsed = parseLayout(c, base);
  if (parsed.status) return parsed;
  if (!force && !parsed.valveUpper && !Object.keys(parsed.components).length && !Object.keys(parsed.ports).length && !Object.keys(parsed.routes || {}).length) return { status: 'none' };
  if (placementOnly) {
    const model = layoutVariant(c, parsed, {});
    const overlap = layoutCollision(c, model);
    return overlap ? { status: 'unsupported', code: 'collision', detail: overlap } : { status: 'applied', model };
  }
  // Prefer facing ports. Try mirrored variants where positions overlap.
  let best = null, failure = null, detail = null;
  const routingIds = primaryRouteIds(base);
  for (const { id, routingPolicy } of Object.values(base.connections))
    if (routingPolicy === 'external' && !routingIds.includes(id) && !/^(hk|solar)-/.test(id)) routingIds.push(id);
  const evaluate = (flip, model = layoutVariant(c, parsed, flip)) => {
    const branch = splitValve(model);
    // Compare both orders for side-by-side tanks. A guided return plan
    // already specifies its inlet order. Manual choices always take priority.
    if (branch && !parsed.valveUpper && adjacentTanks(model) && !(branch === 'return' && flip.plan)) {
      // Meter placement and heating tees can mutate a candidate during evaluation.
      const other = layoutVariant(c, parsed, flip);
      swapValveBranches(other);
      evaluateRoutes(model);
      evaluateRoutes(other);
      return;
    }
    const swap = parsed.valveUpper ? parsed.valveUpper === 'buffer-tank'
      : branch === 'supply' ? model.components['buffer-tank'].origin.y < model.components['hot-tank'].origin.y
      : flip.plan?.swapReturns;
    if (swap) swapValveBranches(model);
    evaluateRoutes(model);
  };
  const evaluateRoutes = model => {
    const meter = model.components['wp-meter'];
    if (meter) meter.boundary = true;
    const overlap = layoutCollision(c, model);
    if (overlap) { if (!failure) { failure = 'collision'; detail = overlap; } return; }
    const geometry = routingGeometry(model, routingIds);
    const routes = routeDiagramConnections(model, routingIds, {}, geometry);
    if (Object.values(routes).every(r => r.status === 'routed') && (model.components.manifolds || model.components['solar-collector'])) {
      const joined = compileLayoutBranches(model, routes);
      if (joined.status !== 'routed') {
        const route = joined.connectionIds?.find(id => parsed.routes?.[id]);
        if (route) { failure = 'route-conflict'; detail = {route, index:joined.index}; }
        else if (!failure) { failure = joined.code; detail = { related: joined.connectionIds }; }
        return;
      }
      for (const [id, route] of Object.entries(joined.routes))
        routes[id] = { ...route, status:'routed', paintOrder:joined.paintOrder.indexOf(id) };
    }
    const bad = Object.values(routes).find((r) => r.status !== 'routed');
    if (bad) {
      if (!failure || bad.code === 'route-conflict') {
        failure = bad.code || bad.reason;
        const route = Object.keys(routes).find(id => routes[id] === bad);
        detail = bad.code === 'route-conflict' ? {route, index:bad.constraintIndex} : {route, related:bad.connectionIds};
      }
      return;
    }
    if (meter) {
      const meterRoute = meter.connectionId;
      const pipe = routes[meterRoute], points = pipe.points.slice();
      normalizeDirectedPolyline(points, []);
      meter.boundary = false;
      const j = model.junctions['wp-meter-point'];
      let placed = false;
      for (let i = 1; i < points.length && !placed; i++) {
        const a = points[i-1], b = points[i], length = Math.abs(b.x-a.x)+Math.abs(b.y-a.y);
        // On a horizontal valve feed, keep the full 48-unit label clear of the pump.
        const start = meterRoute === 'wp-valve-supply' && a.y === b.y ? 30 : 22;
        for (let n = start; n <= length-22; n += 5) {
          meter.origin.x = a.x + Math.sign(b.x-a.x)*n - 6; meter.origin.y = a.y + Math.sign(b.y-a.y)*n - 6;
          if (pipe.crossings.some(k => Math.hypot(k.point.x-j.x,k.point.y-j.y)<20)) continue;
          const constraints = parsed.routes?.[meterRoute];
          if (constraints && manualSectionConflict(points, [j], constraints) >= 0) continue;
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
            meter.label = { x:meter.baseOrigin.x + 6 + dx + 48, y:meter.baseOrigin.y + 6 + dy + 8 };
            placed = true; break;
          }
          if (placed) break;
        }
      }
      if (!placed) { failure ??= 'meter-clearance'; return; }
      model.connections[meterRoute].via.push(j.id);
    }
    if (parsed.routes) for (const [route, constraints] of Object.entries(parsed.routes)) {
      const points = routes[route]?.points;
      let index = points ? manualRouteConflictIndex(points, constraints) : 0;
      if (index < 0) index = manualSectionConflict(points, model.connections[route].via.map(geometry.resolve), constraints);
      if (index >= 0) { failure = 'route-conflict'; detail = {route,index}; return; }
    }
    const cost = layoutBatchCost(model, routes, geometry);
    model.layoutRouteScore = cost.score;
    model.layoutRoutes = routes;   // reused by the renderer
    if (!best || cost.score < best.cost.score) best = { model, cost };
  };
  const preferred = layoutVariant(c, parsed, {});
  const hot = preferred.components[c.typ === 'getrennt' ? 'hot-tank' : 'tank'];
  const overlaps = (id) => { const b = preferred.components[id]; return !!b && b.origin.x < hot.origin.x + hot.bounds.width && hot.origin.x < b.origin.x + b.bounds.width; };
  const fmFlip = overlaps('fm'), wpFlip = !!c.wp && overlaps('wp');
  // Vertically stacked modules can share the same outside face with the
  // hot tank. Mirroring a facing pair alone never tries these arrangements.
  const fm = preferred.components.fm;
  if (fmFlip && preferred.components['hot-tank'] && fm.origin.y + fm.bounds.height <= hot.origin.y) {
    const refs = ['fm.supply', 'fm.return', 'hot-tank.fm-supply', 'hot-tank.fm-return'];
    for (const side of ['right', 'left']) {
      if (refs.some(ref => parsed.ports[ref] && parsed.ports[ref] !== side)) continue;
      evaluate({ fm: side === 'left', fmSide: side, fmRefs: refs });
    }
    if (best && !best.cost.retry) return { status: 'applied', model: best.model };
  }
  if (preferred.components.wp &&
      (!preferred.components.fm || preferred.fmLeft === preferred.wpLeft)) {
    for (const plan of layoutPlans(preferred, parsed.components.valve)) {
      // Avoid raised valves when parallel runs fit.
      if (plan.valveSide && best && !best.cost.retry) continue;
      evaluate({ plan });
    }
  }
  if (!best || best.cost.retry) evaluate({}, preferred);
  // At high splits a higher pump outlet can free both lanes.
  if ((!best || best.cost.retry) && preferred.components.wp?.ports['lower-supply'] && !parsed.components.valve && base.geometry.yt >= 226) {
    for (const height of [32, 54, 18]) {
      const shifted = layoutVariant(c, parsed, { height });
      for (const plan of layoutPlans(shifted)) {
        evaluate({ height, plan });
        if (best && !best.cost.retry) break;
      }
      if (best && !best.cost.retry) break;
      evaluate({ height }, shifted);
      if (best && !best.cost.retry) break;
    }
  }
  // Mirror only ambiguous positions, never route around the far side.
  if (fmFlip) evaluate({ fm: !preferred.fmLeft });
  if (wpFlip) evaluate({ wp: !preferred.wpLeft });
  if (fmFlip && wpFlip) evaluate({ fm: !preferred.fmLeft, wp: !preferred.wpLeft });
  // Reversed inlets can require a turn below both returns. Keep room
  // for the 18-unit pump escape and the 16-unit valve escape.
  if (!best && parsed.valveUpper && !parsed.components.valve && splitValve(preferred) === 'return') {
    const returns = ['wp-upper-return', 'wp-lower-return'].map(id => diagramPort(preferred, preferred.connections[id].from).y);
    const pump = diagramPort(preferred, 'wp.return'), valve = preferred.components.valve;
    const gap = 18 + 16, y = Math.max(...returns) + 18;
    const x = preferred.wpLeft ? pump.x + gap : pump.x - gap - valve.bounds.width;
    const returnValve = { x, y }, lowered = layoutVariant(c, parsed, { returnValve });
    for (const plan of layoutPlans(lowered, true)) evaluate({ returnValve, plan });
    if (!best || best.cost.retry) evaluate({ returnValve }, lowered);
  }
  if (!best && failure !== 'collision' && failure !== 'route-conflict' && Object.keys(parsed.routes || {}).length) {
    const route = detail?.related?.find(id => parsed.routes[id]) || Object.keys(parsed.routes)[0];
    return { status:'unsupported', code:'route-conflict', detail:{route, related:detail?.related} };
  }
  return best ? { status: 'applied', model: best.model } : { status: 'unsupported', code: failure, ...(detail ? { detail } : {}) };
}
function layoutVariant(c, parsed, flip) {
  const model = diagramModel(c);
  for (const [id, p] of Object.entries(parsed.components)) Object.assign(model.components[id].origin, p);
  // Legacy collector and flue are only three units apart.
  const collector = model.components['solar-collector'];
  if (collector && model.components['additional-heat'] && !parsed.components['solar-collector'])
    collector.origin.x = Math.min(collector.origin.x, model.components['additional-heat'].origin.x - collector.bounds.width - 20);
  const meter = model.components['wp-meter'];
  if (meter) model.connections[meter.connectionId].via = [];
  // Unpinned valves follow the pump horizontally and tank returns vertically.
  const pump = model.components.wp, valve = model.components.valve;
  // In layouts, feed the supply valve from the pump side.
  const supplyValve = !!model.connections['wp-valve-supply'];
  if (supplyValve) {
    const y = model.geometry.ru - pump.baseOrigin.y;
    pump.ports['valve-supply'] = { id: 'valve-supply', x: -4, y, direction: 'left', medium: 'heating-water', role: 'supply', stub: { x: -8, y: y - 6, width: 10, height: 12 }, canonicalSide: 'left' };
    declarePortSides({ wp: pump });
    model.connections['wp-valve-supply'].from = 'wp.valve-supply';
  }
  if (pump && valve && (parsed.components.wp || flip.plan) && !parsed.components.valve) {
    const tank = model.components[c.typ === 'getrennt' ? 'hot-tank' : 'tank'];
    // The outlet projects 4 units. Leave 60 for a 48-unit reading and two 6-unit margins.
    const gap = supplyValve ? (c.wp.wmz ? 64 : 40) : pump.baseOrigin.x - (valve.baseOrigin.x + valve.bounds.width);
    const left = pump.origin.x + pump.bounds.width / 2 < tank.origin.x + tank.bounds.width / 2;
    valve.origin.x = left ? pump.origin.x + pump.bounds.width + gap : pump.origin.x - gap - valve.bounds.width;
    valve.origin.y = valve.baseOrigin.y + tank.origin.y - tank.baseOrigin.y;
    if (supplyValve) valve.origin.y = pump.origin.y + pump.ports['valve-supply'].y - valve.ports.wp.y;
    else if (adjacentTanks(model)) valve.origin.y = pump.origin.y + pump.ports.return.y - valve.ports.wp.y;
    if (flip.plan) Object.assign(valve.origin, flip.plan.valve);
  }
  if (flip.returnValve) Object.assign(valve.origin, flip.returnValve);
  model.layoutRouting = true;
  model.manualRoutes = parsed.routes || {};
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
    if (directHeatingCircuit(c.heizkreise) && !c.verteiler) model.components['heating-circuit-0'].simple = true;
    const rows = c.heizkreise.map(h => ({ typ:h.typ, zeilen:[h.vorlauf || h.vorlauf_soll, h.raum, h.wmz].filter(Boolean) }));
    model.heatingAreas = [...resolveHeatingGeometry(model).bodies, ...resolveHeatingEndpointGeometry(model, rows),
      ...(c.verteiler ? resolveDistributorGeometry(model, c.verteiler.anschluesse) : [])];
    if (!sep) {
      model.connections['hk-supply'].endDirection = 'top';
      model.connections['hk-return'].startDirection = 'top';
    }
    if (pump && model.junctions['supply-tee']) {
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
  // An unpinned source follows the pump to keep its pipes straight.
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
  const heatingSide = tank => {
    if (rail.origin.x > tank.origin.x + tank.bounds.width) return 'right';
    if (rail.origin.x + rail.bounds.width < tank.origin.x) return 'left';
    // Keep saved paths and the compact circuit on their original tank side.
    if (directHeatingCircuit(c.heizkreise) || model.manualRoutes['hk-supply'] || model.manualRoutes['hk-return'])
      return model.wpLeft ? 'left' : 'right';
    return wp && !model.wpLeft ? 'left' : 'right';
  };
  const auto = (id, name) => id === 'fm' ? (flip.fmSide ?? (model.fmLeft ? 'right' : 'left'))
    : id === 'wp' ? (model.wpLeft ? 'right' : 'left')
    : id === 'valve' ? parsed.ports[`${id}.${name}`] ?? flip.plan?.valveSide ?? (center(wp) < center(model.components.valve) ? 'left' : 'right')
    : rail && !c.verteiler && !c.weiche && (name.startsWith('heating-') || (!wp && name.startsWith('lower-'))) ? heatingSide(model.components[id])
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
  // Spread automatic ports to clear the heater terminal at low splits.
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
  // Only heater terminals protrude.
  for (const id of ['upper-heater', 'lower-heater']) if (model.components[id]) model.components[id].routingAreas = [{ x: 92, y: 2, width: 16, height: 22 }];
  // Place sensor plates opposite the heater or the busier port side.
  for (const [id, b] of Object.entries(model.components)) {
    if (!id.startsWith('sensor-')) continue;
    const tank = model.components[b.parent], sides = Object.values(tank.ports).filter((p) => p.sides).map((p) => p.side);
    const heater = Object.values(model.components).some((h) => /-heater$/.test(h.id) && h.parent === tank.id);
    // Keep probes clear of the two heating stubs when charging and draw use opposite sides.
    const draw = tank.ports['heating-supply'];
    const right = !heater && (draw && draw.side !== tank.ports['lower-supply'].side ? draw.side === 'left' : sides.length ? sides.filter((s) => s === 'left').length > sides.filter((s) => s === 'right').length
      : fmCenter < tank.origin.x + tank.bounds.width / 2);
    const dx = right ? tank.origin.x + tank.bounds.width - b.origin.x : 0;   // right plates start at the tank edge
    if (right) { b.side = 'right'; b.bounds = { ...b.bounds, x: dx }; }
    b.routingAreas = [{ x: dx - 1, y: 0, width: 76, height: 30 }];
  }
  for (const b of Object.values(model.components)) if (!b.boundary && /^(additional-|solar-)/.test(b.id) && !['solar-exchanger', 'additional-meter'].includes(b.id) && !b.routingAreas)
    b.routingAreas = [{ ...b.bounds }, ...Object.values(b.ports).filter(p => p.stub).map(p => ({ ...p.stub }))];
  if (model.connections['wp-valve-supply']) {
    model.connections['wp-valve-supply'].routingPolicy = 'external';
    // Join both returns at a free tee near the pump inlet.
    const junction = model.junctions['return-junction'];
    if (junction) {
      const port = model.components.wp.ports.return, origin = model.components.wp.origin, toward = port.direction === 'left' ? 'right' : 'left';
      // Prefer a straight approach from each tank.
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
        // The outside plan needs a shorter horizontal lead.
        const reach = flip.plan?.outside ? 20 : 40;
        const open = ['top', 'bottom', away].filter((d) => clear(x, y, x + vectors[d][0] * reach, y + vectors[d][1] * 40));
        if (flip.plan) {
          // Allow the lower leg to turn without doubling back.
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
    model.layoutGuides = flip.plan.guides;
    if (model.junctions['return-junction']) model.layoutGuides['wp-upper-return'].at(-1).y = model.junctions['return-junction'].y;
  }
  if (flip.fmSide) {
    // A 20-unit lane clears both the port escape and the bridge at
    // the return bend (8 bend + 6 bridge + 5 half stroke, plus 1).
    const sign = flip.fmSide === 'right' ? 1 : -1;
    const outer = Math.max(...flip.fmRefs.map(ref => sign * diagramPort(model, ref).x));
    model.fmLanes = { 'fm-supply': sign * (outer + 20), 'fm-return': sign * (outer + 40) };
  }
  const owner = fm || wp || hot;
  const offset = { x: owner.origin.x - owner.baseOrigin.x, y: owner.origin.y - owner.baseOrigin.y };
  // The standalone tank legend is centred at (280, 30) instead of (405, 122).
  if (!fm && !wp) { offset.x += 280 - 405; offset.y += 30 - 122; }
  model.legendOffset = flip.plan?.legend || offset;
  return model;
}

// Measure from the tank face to reuse plans on either side.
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
  // In narrow gaps the FM return can pass outside the valve.
  const narrow = max < min;
  if (width > 2 * parts.wp.bounds.width || (narrow && (forward || split || !fm))) return;
  const tight = forward && upper.y - supply.y < 86;
  // Compare compact and wide runs at different valve heights.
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
      // At low splits, cross above the FM feed if both bridges fit.
      const above = tight && (inlet.y === feed.y || feed.y - inlet.y > 38);
      const aboveY = inlet.y === feed.y ? feed.y - 20 : feed.y - Math.min(20, (feed.y - inlet.y) / 2);
      y = above ? aboveY
        : Math.max(tight ? supply.y : fm.y, supply.y + 20);
      // If the pump escape is low, cross the vertical FM leg.
      if (!forward) {
        const elbow = at('wp.upper-supply').y - 18;
        if (fm.y <= elbow - 20 && y > elbow - 17) y = Math.max(y, elbow + 20);
      }
      if (tight && !above) vy = y + 34;
      const tankEnd = at(edges['fm-return'].to);
      // Turn early to clear a raised tank return.
      const rise = split && !forward && tankEnd.y < y && upper.y - y < 14;
      if (rise) y = tankEnd.y;
      const bend = D(fm.x) - (rise ? 18 : tight ? 20 : 28);
      guides['fm-return'] = [point(bend, y), point(lane, y), point(lane, split ? tankEnd.y : lower.y + 20)];
      if (inlet.y > feed.y) guides['fm-supply'] = [point(D(inlet.x) - 18, feed.y)];
      else if (inlet.y < feed.y) guides['fm-supply'] = [point(lane + 32, inlet.y)];
    }
    if (pinned) vy = at('valve.wp').y;
    // A pinned valve may force a crossing over its horizontal feed.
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
      // Turn before the crossing and keep the tee inside the run.
      if (outside) guides['wp-valve-supply'] = [point(width - 18, vy)];
      const track = outside ? lane + 12 : lane + 24;
      guides['wp-upper-return'] = [point(track, upper.y), point(track, buffer.y + 24)];
      if (separate && end > lower.y - 18) guides['wp-upper-return'].push(point(track + 28, buffer.y + 24), point(track + 28, end));
      else guides['wp-upper-return'].push(point(track, end));
      if (upper.y < vy + 28) guides['wp-upper-return'].splice(0, 1, point(lane, upper.y), point(lane, vy + 30), point(track, vy + 30));
      if (separate) {
        // Leave bridge clearance for both independent heating pipes.
        const lowerTrack = parts.manifolds ? track + 18 : track;
        guides['wp-lower-return'] = [point(lowerTrack, lower.y), point(lowerTrack, at('wp.return-lower').y)];
      }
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
          // Two half strokes fit if the supply turns beyond the valve.
          if (low.y + 10 <= last) vy = last;
        }
      }
      const riser = !outside && upper.y - cross < 18 ? center + 18 : center;
      guides['wp-upper-supply'] = [{ x: top.x, y: cross }, point(riser, cross), point(riser, supply.y)];
      // Separate lowered buffer runs by the 18-unit lead plus 13 padding.
      const offset = buffer.y >= outlet.y - 10 ? 18 + 13 : 26;
      guides['wp-lower-supply'] = [point(width - offset, buffer.y)];
      if (fm && top.x >= 356 + model.legendOffset.x && top.x <= 474 + model.legendOffset.x && top.y < 169 + model.legendOffset.y)
        legend = {x: model.legendOffset.x + sign * 120, y: model.legendOffset.y};
    }
    yield { guides, legend, spread, outside, valve: { x: X(center) - (sign > 0 ? 34 : 15), y: vy - valve.bounds.height / 2 } };
  }
}

// Outside runs need bridge room across the valve outlet.
function* parallelReturnPlans(model, { guides, lane, width, cross, upper, lower, buffer, supply, top, low, outlet, point, D, sign }) {
  const { valve, fm } = model.components;
  const half = valve.bounds.height / 2, span = valve.bounds.width;
  const charge = width - 18, feed = charge - 12;
  const first = Math.max(upper.y + half + 16, buffer.y + half + 14);
  const last = lower.y - half - 16;
  if (first > last) return;
  // Stagger pump pipes to clear the heater, bridge and supply stub.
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
    // Reserve the motor or FM lane. The wall is four units behind the port.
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

// Test both ends of each free span before full collision checks.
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

// Raised valve tracks need 8 + 6 + 5 + 1 units from bridge to bend.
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

// Clearance includes stroke. Only escape segments may cross their owner.
function routeOrthogonalConnection(request, validatedLength) {
  const lengthOnly = validatedLength !== undefined;
  const fail = (code, reason) => ({ status: 'failed', code, reason });
  const finite = n => typeof n === 'number' && Number.isFinite(n);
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
    // Bridge clearance includes bend, arc and half stroke plus one unit.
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
  // Straight and one-bend paths that attain the bound need no grid.
  const leads = lengthOnly ? dist(request.from, start) + dist(end, request.to) : 0;
  if (lengthOnly && leads + dist(start, end) >= validatedLength)
    return { status:'routed', length:validatedLength };
  if (lengthOnly && !vias.length && (dist(start, end) || request.from.direction !== request.to.direction)) {
    const forward = (port, a, b) => {
      const [dx, dy] = vectors[port.direction];
      return dx * (b.x - a.x) + dy * (b.y - a.y) >= 0;
    };
    for (const bend of [{x:start.x, y:end.y}, {x:end.x, y:start.y}]) {
      if (!forward(request.from, start, dist(start, bend) ? bend : end) ||
          !forward(request.to, end, dist(end, bend) ? bend : start)) continue;
      if (!boxes.some(b => intersects(start, bend, b) || intersects(bend, end, b)))
        return { status:'routed', length:leads + dist(start, end) };
    }
  }
  // Try direct guided legs before grid search. Both use the same obstacles.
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
  // Cache obstacle tests per grid edge.
  const NX = X.length, NY = Y.length, S = target.length + 1, dirIndex = { left: 0, right: 1, top: 2, bottom: 3 };
  const key = (x, y, direction, stage) => ((x * NY + y) * 4 + dirIndex[direction]) * S + stage;
  const edges = new Int16Array(NX * NY * 4).fill(-1), bands = new Int8Array(NX * NY).fill(-1);
  // Mark all edges touching closed boxes, including their boundaries.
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
      // Cross placed pipes only at right angles away from endpoints.
      if (!intersects(a, b, pipe)) continue;
      const across = pipe.horizontal ? a.x === b.x : a.y === b.y, at = pipe.horizontal ? a.x : a.y;
      if (!across || at < pipe.from || at > pipe.to) { value = -2; break; }
      if (!inside(a, pipe)) value++;
    }
    return edges[i] = value;
  };
  // Check bridge room on both sides of the turn.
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
  // A* lower bound through all remaining mandatory anchors.
  const rest = new Float64Array(S);
  for (let k = target.length - 2; k >= 0; k--) rest[k] = rest[k + 1] + Math.abs(anchors[k].x - anchors[k + 1].x) + Math.abs(anchors[k].y - anchors[k + 1].y);
  const estimate = request.astar ? (x, y, stage) => stage >= target.length ? 0 : Math.abs(X[x] - anchors[stage].x) + Math.abs(Y[y] - anchors[stage].y) + rest[stage] : () => 0;
  const sx = target[0][0], sy = target[0][1], initialStage = advance(sx, sy, 1);
  // Target stages include the start escape ahead of the ordered via array.
  // Until a locked segment ends, only steps in its original direction are legal.
  const fixed = [];
  for (const i of request.fixedViaIndices || []) {
    const a = vias[i-1], b = vias[i];
    if (!a || !b || (a.x === b.x) === (a.y === b.y)) return fail('invalid-input','Invalid fixed segment.');
    fixed[i+1] = a.x === b.x ? (b.y > a.y ? 'bottom' : 'top') : (b.x > a.x ? 'right' : 'left');
  }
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
      if (fixed[cur.stage] && direction !== fixed[cur.stage]) continue;
      if (direction === opposite[cur.direction]) continue;
      const [dx, dy] = vectors[direction], x = cur.x + dx, y = cur.y + dy;
      if (x < 0 || x >= NX || y < 0 || y >= NY) continue;
      const crossings = edge(cur.x, cur.y, dirIndex[direction], x, y);
      if (crossings === -2) continue;
      if (crossable.length && direction !== cur.direction && (band(cur.x, cur.y) || nearBridge(cur, direction, crossings))) continue;
      const stage = advance(x, y, cur.stage), nextKey = key(x, y, direction, stage);
      const cost = cur.cost + Math.abs(X[cur.x] - X[x]) + Math.abs(Y[cur.y] - Y[y]) + (lengthOnly || direction === cur.direction ? 0 : 20) + crossings * 60;
      if (cost >= distance[nextKey]) continue;
      distance[nextKey] = cost; previous[nextKey] = cur.key;
      push({ x, y, direction, stage, cost, f: cost + estimate(x, y, stage), key: nextKey });
    }
  }
  if (finish < 0) return fail('no-route', 'No obstacle-free orthogonal route satisfies the ports and required vias.');
  if (lengthOnly) return { status:'routed', length:leads + distance[finish] };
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

// Preserve semantic vertices while removing only straight, forward helper points.
function normalizeDirectedPolyline(points, nodes) {
  for (let i = points.length - 2; i > 0; i--) {
    const a = points[i-1], p = points[i], b = points[i+1];
    if (nodes.some(n => n.x === p.x && n.y === p.y)) continue;
    if ((a.x === p.x && p.x === b.x && (p.y-a.y)*(b.y-p.y) > 0) ||
        (a.y === p.y && p.y === b.y && (p.x-a.x)*(b.x-p.x) > 0)) points.splice(i, 1);
  }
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
    // Treat short S-bends as one stroke only if direction is preserved.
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
        // Only the crossed segment is exempt from bridge clearance.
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

// Resolve model references without mutating geometry or confusing bounds with obstacles.
function routingGeometry(model, ids) {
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
  // Reserve straight leads at combined return junctions.
  if (model.layoutRouting) for (const ref of new Set(ids.flatMap(id => model.connections[id] ? [model.connections[id].from, model.connections[id].to] : []))) {
    const j = model.junctions[ref];
    if (j) obstacles.push({ id: ref, owner: ref, x: j.x - 6, y: j.y - 6, width: 12, height: 12 });
  }
  return { resolve, obstacles };
}

function manualPipeVias(constraints, requiredVias) {
  const vias = [], fixedViaIndices = [];
  for (let section = 0; section <= requiredVias.length; section++) {
    for (const constraint of constraints.filter(c => Math.min(c.section || 0, requiredVias.length) === section)) {
      if (constraint.kind === 'point') vias.push(constraint);
      else { vias.push(constraint.from, constraint.to); fixedViaIndices.push(vias.length - 1); }
    }
    if (requiredVias[section]) vias.push(requiredVias[section]);
  }
  return { vias, fixedViaIndices };
}

function manualRouteConflictIndex(points, constraints) {
  let cursor = 0;
  for (let i = 0; i < constraints.length; i++) {
    const c = constraints[i], start = manualPipeOffset(points, c.kind === 'point' ? c : c.from);
    if (start < cursor) return i;
    if (c.kind === 'point') cursor = start;
    else {
      const end = manualPipeOffset(points, c.to);
      if (end < 0 || end - start !== dist(c.from, c.to)) return i;
      cursor = end;
    }
  }
  return -1;
}
function manualRouteMatches(points, constraints) {
  return manualRouteConflictIndex(points, constraints) < 0;
}

function routeDiagramConnections(model, ids, options = {}, geometry) {
  const result = {}, candidates = [];
  const primary = [...fmRouteIds(model), ...wpPrimaryIds(model)];
  // The source pipes may accompany the primary batch (layouts only).
  const sourceIds = ['source-in', 'source-out'];
  if (model.components.wp && (model.components.fm || model.layoutRouting) && ids.some(id => primary.includes(id)) &&
      primary.some(id => !ids.includes(id))) {
    for (const id of ids) result[id] = { status:'unsupported', reason:'incomplete-batch' };
    return result;
  }
  const { resolve, obstacles } = geometry || routingGeometry(model, ids);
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
    const lane = model.fmLanes?.[id];
    const guided = !!model.layoutGuides || lane != null;
    const guides = lane == null ? model.layoutGuides?.[id] || []
      : [resolved[0], resolved.at(-1)].map(p => ({ x: lane, y: p.y }));
    const constraints = model.manualRoutes?.[id] || [];
    const {vias, fixedViaIndices} = constraints.length ? manualPipeVias(constraints, requiredVias)
      : {vias:[...guides, ...requiredVias.filter(v => !guides.some(g => g.x === v.x && g.y === v.y))]};
    const routed = routeOrthogonalConnection({ from: resolved[0], to: resolved.at(-1), guided: guided && !displacedSource && !constraints.length,
      vias, fixedViaIndices, obstacles, clearance:13, lead:16, ...(model.layoutRouting ? { astar: true } : {}) });
    if (constraints.length && (routed.status !== 'routed' || !manualRouteMatches(routed.points, constraints))) {
      let index = routed.status === 'routed' ? manualRouteConflictIndex(routed.points, constraints) : 0;
      if (routed.status !== 'routed') for (let n = 1; n <= constraints.length; n++) {
        const prefix = manualPipeVias(constraints.slice(0, n), requiredVias);
        const probe = routeOrthogonalConnection({ from:resolved[0], to:resolved.at(-1), ...prefix, obstacles, clearance:13, lead:16, astar:true });
        if (probe.status !== 'routed') { index = n - 1; break; }
      }
      return { [id]: { status:'unsupported', code:'route-conflict', constraintIndex:index } };
    }
    if (routed.status !== 'routed') {
      // A blocked port invalidates the whole layout batch.
      if (model.layoutRouting) return Object.fromEntries(ids.map(key => [key, routed]));
      result[id] = routed;
      continue;
    }
    const role = resolved[0].role === 'supply' && resolved.at(-1).role === 'supply' ? 'supply' : 'neutral';
    const nodes = resolved.map(p => ({ ref:p.ref, x:p.x, y:p.y }));
    // A crossing can lie on a straight escape lead or search waypoint.
    if (guided || constraints.length) normalizeDirectedPolyline(routed.points, nodes);
    candidates.push({ id, role, points:routed.points, nodes,
      ...(model.layoutRouting ? { endpoints: { from: resolved[0], to: resolved.at(-1), vias: constraints.length ? vias : resolved.slice(1,-1).map(p => ({ id:p.ref, x:p.x, y:p.y })), fixedViaIndices, manual:constraints.length > 0, constraints } } : {}) });
  }
  if (candidates.length) {
    // Route displaced sources together before checking the full batch.
    const source = candidates.filter(c => sourceIds.includes(c.id));
    if (model.layoutGuides && source.length === 2 && !source.some(c => model.manualRoutes?.[c.id]?.length) && source.some(c => c.endpoints.from.x !== c.endpoints.to.x)) {
      const pair = sequentialLayoutRoutes(source, obstacles);
      if (pair) for (const c of source) c.points = pair.routes[c.id].points;
    }
    const batchRoutes = model.layoutRouting ? candidates.map(({ endpoints, ...route }) => route) : candidates;
    const compile = radius => compilePipeRoutes(batchRoutes, { radius, bridgeRadius:6, halfWidth:5, obstacles });
    let compiled = compile(8);
    // A 5-unit bend allows a bridge 17 units away with unchanged clearance.
    if (model.layoutGuides && compiled.code === 'crossing-near-corner') {
      const compact = compile(5);
      if (compact.status === 'routed') compiled = compact;
    }
    // Retry overlapping independent routes with earlier pipes as obstacles.
    if (compiled.status !== 'routed' && model.layoutRouting && (!model.layoutGuides || Object.keys(model.manualRoutes || {}).length) && candidates.length > 1 && candidates.length === ids.length) {
      // Keep paired FM lanes in place when other pipes need a second pass.
      // Recompile the full batch to validate all crossings and clearances.
      const pending = model.fmLanes ? candidates.filter(c => model.fmLanes[c.id] == null) : candidates;
      const retry = pending.length && sequentialLayoutRoutes(pending, obstacles);
      if (retry && model.fmLanes) {
        for (const r of batchRoutes) if (retry.routes[r.id]) r.points = retry.routes[r.id].points;
        compiled = compile(8);
      } else if (retry) compiled = retry;
    }
    if (compiled.status !== 'routed' && Object.keys(model.manualRoutes || {}).length) {
      const id = compiled.connectionIds?.find(key => model.manualRoutes[key]?.length) || candidates.find(c => c.endpoints.manual)?.id;
      if (!id) return Object.fromEntries(candidates.map(c => [c.id, { status:'failed', code:compiled.code, connectionIds:compiled.connectionIds }]));
      return { [id]: { status:'unsupported', code:'route-conflict',
        constraintIndex:model.manualRoutes[id].length===1 ? 0 : undefined } };
    }
    if (compiled.status === 'routed') for (const [id, route] of Object.entries(compiled.routes)) result[id] = { status:'routed', ...route, paintOrder:compiled.paintOrder.indexOf(id) };
    else for (const c of candidates) result[c.id] = { status:'failed', code:compiled.code, reason:compiled.reason,
      ...(compiled.connectionIds ? { connectionIds: compiled.connectionIds } : {}) };
  }
  return result;
}

// Try every order for up to three pipes.
function sequentialLayoutRoutes(candidates, obstacles) {
  const span = (c) => dist(c.endpoints.from, c.endpoints.to);
  const lead = (p, length, owner) => {
    const [dx, dy] = vectors[p.direction] || [0, 0];
    return segment(p, { x: p.x + dx * length, y: p.y + dy * length }, owner);
  };
  const segment = (a, b, owner) => ({ owner, x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) });
  const attempt = (order, crossing) => {
    const placed = [], extra = [], crossable = [];
    for (const candidate of order) {
      const from = candidate.endpoints.from, to = candidate.endpoints.to;
      // With crossings, protect placed leads and pending escapes. Otherwise block entire pipes.
      const others = crossing ? order.slice(order.indexOf(candidate) + 1) : candidates.filter((other) => other !== candidate);
      // Pad the actual escape length, including the stub.
      const escapeLead = (first, second) => Math.max(crossing ? 16 : 22, dist(first, second) + (crossing ? 0 : 6));
      const leads = others.flatMap((other) => [
        lead(other.endpoints.from, escapeLead(other.points[0], other.points[1]), crossing || other.endpoints.from.junction ? other.endpoints.from.owner : undefined),
        lead(other.endpoints.to, escapeLead(other.points.at(-1), other.points.at(-2)), crossing || other.endpoints.to.junction ? other.endpoints.to.owner : undefined)]);
      const routed = routeOrthogonalConnection({ from, to, vias: candidate.endpoints.vias, fixedViaIndices:candidate.endpoints.fixedViaIndices, obstacles: [...obstacles, ...extra, ...leads], crossable, clearance:13, lead:16, astar: true });
      if (routed.status !== 'routed' || (candidate.endpoints.manual && !manualRouteMatches(routed.points, candidate.endpoints.constraints))) return { failed: candidate.id };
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
  const reference = (id, points, length) => {
    const { endpoints } = candidates.find(c => c.id === id);
    return layoutReferenceLength(endpoints, obstacles, length);
  };
  // Prefer short routes without crossings.
  for (const crossing of [false, true]) {
    let order = [...candidates].sort((a, b) => Number(b.endpoints.manual) - Number(a.endpoints.manual) || span(a) - span(b));
    const seen = new Set();
    // Larger batches usually need bridges. Retry the failed route first.
    const limit = !crossing && candidates.length > 3 ? 1 : candidates.length + 1;
    for (let tries = 0; tries < limit; tries++) {
      const signature = order.map((c) => c.id).join();
      if (seen.has(signature)) break;
      seen.add(signature);
      const result = attempt(order, crossing);
      if (result.compiled) {
        const cost = layoutRouteCost(result.compiled.routes, reference);
        if (!cost.retry) return result.compiled;
        // Give the longest detour first choice once and keep the cheaper valid batch.
        const first = order.find(c => c.id === cost.longest);
        if (first && first !== order[0]) {
          const retry = attempt([first, ...order.filter(c => c !== first)], true);
          if (retry.compiled && layoutRouteCost(retry.compiled.routes, reference).score < cost.score) return retry.compiled;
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

function preparePipeRoutes({ model, FM, WP, SPLIT, tankId, fmTempText, fmFlowText, wpPowerText, wpCopText, wpTemperatures, wpStatus, L }) {
  if (model.layoutRoutes) return model.layoutRoutes;
  const ids = [tankId, ...(SPLIT ? ['buffer-tank'] : []), 'fm', ...(WP ? ['wp', 'valve'] : [])];
  if (!FM || !ids.some(id => {
    const { origin, baseOrigin } = model.components[id];
    return origin.x !== baseOrigin.x || origin.y !== baseOrigin.y;
  })) return null;
  const routes = routeDiagramConnections(model, primaryRouteIds(model));
  for (const [id, route] of Object.entries(routes)) if (route.status !== 'routed') {
    const error = new Error(`Pipe routing ${route.status}: ${id}: ${route.code || route.reason}`);
    error.code = route.code || route.reason; throw error;
  }
  if ([fmTempText.length > 7, fmFlowText.length > 10,
    wpPowerText.length > 10, wpCopText.length > 12, wpTemperatures.length > 20,
    wpStatus && ![L.wpAn, L.wpAus, L.sperre, L.abtauen, L.kuehlen].includes(wpStatus[0]) && String(wpStatus[0]).length > 14].some(Boolean)) {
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
    // Custom valve values take precedence (comma-separated, case-insensitive).
    const eigen = (v) => v !== undefined && v !== null && String(v).split(',').map((x) => x.trim().toLowerCase()).filter(Boolean).includes(sl.trim());
    if (eigen(W.ventil_oben)) vb = 1;
    else if (eigen(W.ventil_unten)) vb = 0;
    else if (isNum(s)) vb = clamp(Number(s) > 1 ? Number(s) / 100 : Number(s), 0, 1);
    else if (sl === 'on' || /warm|ww|dhw|trink|oben|upper|hot/.test(sl)) vb = 1;
    else if (sl === 'off' || /heiz|puffer|unten|lower|heat|buffer|hz/.test(sl)) vb = 0;
    if (vb !== null && W.ventil_invertieren === true) vb = 1 - vb;
  }
  const wpO = wp_on && (vb === null || vb > 0.04), wpU = wp_on && (vb === null || vb < 0.96);
  const tO = vb === null ? 1 : 1 / Math.max(vb, 0.04), tU = vb === null ? 1 : 1 / Math.max(1 - vb, 0.04);

  return { W, WP, wp, wp_sperre, wp_abtau, kuehl, wp_on, CW, CK, QT, vb, wpO, wpU, tO, tU };
}

function renderSourcePipes({ model, point, F, W, ON, QT, wp_on, primaryPipe }) {
  let o = '';
    const qon = sourcePumpState(W, wp_on, ON);
    const ia = point(model.connections['source-in'].from), ib = point(model.connections['source-in'].to);
    const oa = point(model.connections['source-out'].from), ob = point(model.connections['source-out'].to);
    if (model.layoutRouting && primaryPipe) {
      // Well water flows opposite to brine.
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

function renderSupplyValvePipes({ primaryPipe, FM, model, point, SPLIT, y_bo, y_bu, y_ro, y_ru, CK, CW, wpO, tO, wpU, tU, wp_on }) {
  let o = '';
  const k = model.connections, separate = !k['wp-return'], y_m = model.geometry.ym;
  const upperReturn = point(k['wp-upper-return'].to), lowerReturn = point(k['wp-lower-return'].to);
  o += primaryPipe('wp-upper-return', `M206 ${y_bo}H302Q310 ${y_bo} 310 ${y_bo + 8}V${upperReturn.y}${separate ? 'H326' : ''}`, CK, wpO, tO);
  o += primaryPipe('wp-lower-return', separate
    ? `M206 ${y_bu}H312Q320 ${y_bu} 320 ${y_bu - 8}V${lowerReturn.y}H326`
    : `M206 ${y_bu}H302Q310 ${y_bu} 310 ${y_bu - 8}V${lowerReturn.y}`, CK, wpU, tU);
  if (!separate) {
    const rj = model.junctions['return-junction'], wr = point(k['wp-return'].to);
    o += primaryPipe('wp-return', model.layoutRouting ? `M${rj.x} ${rj.y}H${wr.x}` : `M310 ${upperReturn.y}H326`, CK, wp_on);
  }
  // Valve to the hot-water tank (upper): bridges over the fresh-water return and the tank return.
  const fmY = FM && SPLIT ? point(k['fm-return'].to).y : y_bo - 14;
  const crossings = [...(FM && SPLIT ? [fmY] : []), y_bo].filter(y => y > y_ro + 8 && y < y_m - 18).sort((a, b) => b - a);
  o += primaryPipe('wp-upper-supply', `M262 ${y_m - 14}H258Q250 ${y_m - 14} 250 ${y_m - 22}` + crossings.map(y => `V${y + 4}A4 4 0 0 0 250 ${y - 4}`).join('') + `V${y_ro + 8}Q250 ${y_ro} 242 ${y_ro}H206`, CW, wpO, tO);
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
    // Separate tanks return FM water to the hot tank.
    const radius = Math.min(8, Math.max(0, (ft.y - fr.y) / 2));
    const simpleReturn = WP && ft.y > 108 && ft.y <= 147 && !c.wp.wmz;
    // With the valve in the supply the heat pump supply runs down at x=325; keep clear of it.
    const returnX = WP && c.wp.ventil_position === 'vorlauf' ? 300 : simpleReturn ? 280 : WP && (ft.y > 108 || c.wp.wmz) ? 322 : 315;
    // Cross on the straight leg, detouring below its meter if needed.
    const returnDetour = WP && c.wp.ventil_position !== 'vorlauf' && ft.y <= 147 && !!c.wp.wmz;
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
    // Tees are explicit via nodes on continuous pipes.
    const lowerBridge = FM && SPLIT ? 'H268A6 6 0 0 0 256' : 'H270A8 8 0 0 0 254';
    o += primaryPipe('wp-lower-supply', `M${wl.x} ${wl.y}${sj && sj.y !== wl.y ? `V${sj.y}` : ''}${lowerBridge} ${sj ? sj.y : y_ru}H${wlt.x}${wlt.y !== (sj ? sj.y : y_ru) ? `V${wlt.y}` : ''}`, CW, wpU, tU);
    if (QS) o += renderSourcePipes({ model, point, F, W, ON, QT, wp_on, primaryPipe });
  }
  return o;
}

// Circulation and boiler returns share the same horizontal pump passage.
function pumpReturn(model, point, first, middle, last, color, on, primaryPipe) {
  const a = point(first.from), pin = point(first.to), m1 = point(middle.from), m2 = point(middle.to);
  const pout = point(last.from), b = point(last.to);
  const passage = `H${m1.x}V${m1.y}H${m2.x}V${m2.y}H${pout.x}`;
  if (model.layoutRouting) {
    const inlet = `M${a.x} ${a.y}H${pin.x}`;
    return (primaryPipe ? primaryPipe(first.id, inlet, color, on) : rohr(inlet, color, on)) +
      rohr(`M${pin.x} ${pin.y}${passage}`, color, on) + rohr(`M${pout.x} ${pout.y}H${b.x}`, color, on);
  }
  const straight = pin.y === a.y && pout.y === a.y && pin.x > pout.x && !dist(m1,pin) && !dist(m2,pout);
  const via = straight ? '' : `H${pin.x}V${pin.y}${passage}V${pout.y}V${b.y}`;
  return rohr(`M${a.x} ${a.y}${via}H${b.x}${straight && b.y !== a.y ? `V${b.y}` : ''}`, color, on);
}

function renderAdditionalAndSolarPipes({ K, SO, model, point, F, k_pumpe, so_on, primaryPipe }) {
  let o = '';
  if (K) {
    const edges = model.connections, supply = edges['additional-supply'];
    if (K.pumpe) {
      o += pumpReturn(model, point, edges['additional-return-tank'], edges['additional-pump-through'],
        edges['additional-return-device'], F.kalt, k_pumpe, primaryPipe);
    } else {
      const edge = edges['additional-return'], a = point(edge.from), b = point(edge.to);
      o += primaryPipe(edge.id, `M${a.x} ${a.y}H${b.x}${b.y !== a.y ? `V${b.y}` : ''}`, F.kalt, k_pumpe);
    }
    const e = point(supply.from), b = point(supply.to), meter = model.junctions[supply.via[0]];
    const detour = meter && (meter.y !== e.y || meter.x < Math.min(e.x, b.x) || meter.x > Math.max(e.x, b.x)) ? `H${meter.x}V${meter.y}` : '';
    o += primaryPipe(supply.id, `M${e.x} ${e.y}${detour}H${b.x}${(detour ? meter.y : e.y) !== b.y ? `V${b.y}` : ''}`, F.warm, k_pumpe);
  }
  if (SO) {
    const supply = model.connections['solar-supply'], a = point(supply.to), cs = point(supply.from);
    const first = model.connections[SO.pumpe ? 'solar-return-tank' : 'solar-return'];
    const last = model.connections[SO.pumpe ? 'solar-return-collector' : 'solar-return'];
    const b = point(first.from), cr = point(last.to);
    const feet = model.components['tank-feet'], lane = feet ? feet.origin.y + feet.bounds.height + 21 : 405;
    const solarSupplyPath = `M${cs.x} ${cs.y}V${lane - 18}Q${cs.x} ${lane - 10} ${cs.x + 8} ${lane - 10}H${a.x - 8}Q${a.x} ${lane - 10} ${a.x} ${lane - 18}V${a.y}`;
    o += primaryPipe('solar-supply', solarSupplyPath, F.warm, so_on);
    const middle = SO.pumpe ? model.connections['solar-pump-through'] : null;
    const pin = SO.pumpe ? point(first.to) : null, m1 = middle ? point(middle.from) : null, m2 = middle ? point(middle.to) : null, pout = SO.pumpe ? point(last.from) : null;
    const through = pin && (pin.x !== cr.x || pout.x !== cr.x || pin.y <= pout.y || m1.x !== pin.x || m1.y !== pin.y || m2.x !== pout.x || m2.y !== pout.y) ? `V${pin.y}H${pin.x}V${m1.y}H${m1.x}V${m2.y}H${m2.x}V${pout.y}H${pout.x}H${cr.x}` : '';
    if (model.layoutRouting && SO.pumpe) {
      o += primaryPipe(first.id, `M${b.x} ${b.y}V${lane}H${pin.x}V${pin.y}`, F.kalt, so_on);
      o += rohr(`M${pin.x} ${pin.y}V${m1.y}H${m1.x}V${m2.y}H${m2.x}V${pout.y}`, F.kalt, so_on);
      o += rohr(`M${pout.x} ${pout.y}V${cr.y}H${cr.x}`, F.kalt, so_on);
    } else o += primaryPipe(first.id, `M${b.x} ${b.y}V${lane - 8}Q${b.x} ${lane} ${b.x - 8} ${lane}H${cr.x + 8}Q${cr.x} ${lane} ${cr.x} ${lane - 8}${through}V${cr.y}`, F.kalt, so_on);
  }

  return o;
}

function directHeatingCircuit(hks) {
  return hks.length === 1 && hks[0].darstellung === 'einfach';
}

function renderHeatingPipes({ primaryPipe, WP, akt, distributorRunning, wpU, model, point, td, hk_fl, FM, W8, y_bu, y_m, y_ru, CK, CW, hks, aktReturn, aktSupply, y_rv, y_vv }) {
  let o = '';
  const direct = directHeatingCircuit(hks);
  const verteiler = (edge, cl) => {
    const from = point(edge.from), to = point(edge.to);
    const points = edge.via.map((id) => model.junctions[id]);
    const route = (offset) => {
      if (to.y === from.y && points.every((j) => j.y === from.y && j.x >= Math.min(from.x, to.x) && j.x <= Math.max(from.x, to.x))) return `M${from.x} ${from.y + offset}H${to.x}`;
      return `M${from.x} ${from.y + offset}` + points.map((j) => `H${j.x}V${j.y + offset}`).join('') + `H${to.x}V${to.y + offset}`;
    };
    if (direct) {
      const supply = edge.id === 'manifold-supply';
      const a = point(supply ? 'manifold-primary-supply' : 'manifold-return-0');
      const b = point(supply ? 'manifold-supply-0' : 'manifold-primary-return');
      return rohr(`M${a.x} ${a.y}H${b.x}V${b.y}`, cl);
    }
    return `<path d="${route(0)}" stroke="#000" stroke-opacity=".35" stroke-width="18"/><path d="${route(0)}" stroke="${cl}" stroke-width="14"/>` +
      `<path d="${route(-3)}" stroke="#fff" stroke-opacity=".25" stroke-width="3"/>` +
      `<rect x="${from.x - 5}" y="${from.y - 10}" width="5" height="20" rx="1.5" class="wk"/><rect x="${to.x}" y="${to.y - 10}" width="5" height="20" rx="1.5" class="wk"/>`;
  };
  if (WP && model.junctions['supply-tee'] && (akt.length || distributorRunning) && !wpU) {
    const supply = model.connections['wp-lower-supply'], ret = model.connections['wp-lower-return'];
    const a = point(supply.to), b = point(ret.from), sj = model.junctions[supply.via[0]], rj = model.junctions[ret.via[0]];
    if (model.layoutRoutes) {
      // With the pump off, reverse flow only between tank and tees, including bridges.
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
    if (hs.to === 'heating-circuit-0.supply') return o;
  } else if (hs.from.endsWith('.heating-supply')) {
    // Cross the two valve branches and the charging return without joining them.
    const sx = 295, rx = 268;
    const sharedFM = FM && !!model.components.tank;
    const turn = W8 ? 380 : sharedFM ? 409 : 400;
    const crossFM = x => sharedFM ? `V381A9 9 0 0 0 ${x} 399` : '';
    const supplyEnd = crossFM(sx) + (W8 ? `V${sink.y}H306A6 6 0 0 1 318 ${sink.y}H${sink.x}` : `V${sink.y}`);
    const up = x => sharedFM ? `V399A9 9 0 0 1 ${x} 381` : '';
    const returnStart = W8 ? `H312${up(312)}V${turn}` : `V${turn}`;
    o += rohr(`M${back.x} ${back.y}${returnStart}H${sx + 6}A6 6 0 0 1 ${sx - 6} ${turn}H${rx}${W8 ? '' : up(rx)}V${y_bu + 6}A6 6 0 0 1 ${rx} ${y_bu - 6}V${backEnd.y}H${backEnd.x}`, CK, fl1, tf);
    o += rohr(`M${source.x} ${source.y}H219A6 6 0 0 1 231 ${source.y}H244A6 6 0 0 1 256 ${source.y}H${sx}V${y_bu - 6}A6 6 0 0 1 ${sx} ${y_bu + 6}${supplyEnd}`, CW, fl1, tf);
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
  const farthest = model.manifoldSide === 'left' ? Math.max : Math.min;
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
    const i = akt[aktReturn.indexOf(farthest(...aktReturn))], from = model.junctions[`manifold-return-${i}`], to = model.junctions['manifold-primary-return'];
    o += `<path d="${railAnimation(from, to, model.connections['manifold-return'], y_rv)}" class="w3" style="${td}"/>`;
  }
  for (const [i, x] of hks.entries()) {
    const edge = model.connections[`heating-supply-${i}`], a = point(edge.from);
    const b = point(!x.MIX && x.pumpeSymbol ? model.connections[`heating-pump-out-${i}`].to : edge.to);
    const sx = a.x, jump = direct ? `M${sx} ${a.y}` : `M${sx} ${a.y}V${y_rv - 11}A11 11 0 0 1 ${sx} ${y_rv + 11}`;
    const throughPump = (start, target, inlet) => {
      if (!x.pumpeSymbol) return `V${target.y}${target.x !== start.x ? `H${target.x}` : ''}`;
      const outlet = point(model.connections[`heating-pump-out-${i}`].from), pump = model.components[`heating-pump-${i}`];
      const middle = model.connections[`heating-pump-through-${i}`], m1 = point(middle.from), m2 = point(middle.to);
      const standard = inlet.x === start.x && outlet.x === start.x && inlet.y === pump.baseOrigin.y && outlet.y === pump.baseOrigin.y + 20 && m1.x === inlet.x && m1.y === inlet.y && m2.x === outlet.x && m2.y === outlet.y;
      return standard ? `V${target.y}${target.x !== start.x ? `H${target.x}` : ''}` : `V${inlet.y}H${inlet.x}V${m1.y}H${m1.x}V${m2.y}H${m2.x}V${outlet.y}H${outlet.x}V${target.y}${target.x !== outlet.x ? `H${target.x}` : ''}`;
    };
    if (x.MIX) {
      const mixed = model.connections[`heating-mixed-${i}`], d = point(mixed.from), e = point(x.pumpeSymbol ? model.connections[`heating-pump-out-${i}`].to : mixed.to);
      o += rohr(`${jump}V${b.y}${b.x !== sx ? `H${b.x}` : ''}`, CW, x.on && x.a > 0.04, 1 / Math.max(x.a, 0.04));
      o += rohr(`M${d.x} ${d.y}${throughPump(d, e, point(mixed.to))}`, x.c, x.on);
    } else o += rohr(`${jump}${throughPump(a, b, point(edge.to))}`, CW, x.on);
  }
  o += verteiler(model.connections['manifold-supply'], CW);
  if (akt.length) {
    const i = akt[aktSupply.indexOf(farthest(...aktSupply))], from = model.junctions['manifold-primary-supply'], to = model.junctions[`manifold-supply-${i}`];
    o += `<path d="${railAnimation(from, to, model.connections['manifold-supply'], y_vv)}" class="w3" style="${td}"/>`;
  }
  return o;
}

function renderDistrictPipes({ model, point, F, k_feuer }) {
  const pipe = (id, color) => {
    const edge = model.connections[id], a = point(edge.from), b = point(edge.to);
    return rohr(`M${a.x} ${a.y}V${b.y}${b.x !== a.x ? `H${b.x}` : ''}`, color, k_feuer);
  };
  return pipe('district-supply', F.warm) + pipe('district-return', F.kalt);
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

function renderDomesticPipes({ TW, ZK, model, point, dc, de, dh, dw, F, zirk_on, zapf }) {
  let o = '';
  if (TW) {
    if (ZK) {
      const edges = model.connections;
      o += pumpReturn(model, point, edges['circulation-hot'], edges['circulation-pump-through'], edges['circulation-cold'], F.tw_warm, zirk_on);
    }
    const domesticPath = (a, b, edge) => {
      const points = edge.via.map((id) => model.junctions[id]);
      if (points.every((j) => j.x === a.x && j.y >= Math.min(a.y, b.y) && j.y <= Math.max(a.y, b.y))) return `M${a.x} ${a.y}V${b.y}${b.x !== a.x ? `H${b.x}` : ''}`;
      return `M${a.x} ${a.y}` + points.map((j) => `V${j.y}H${j.x}`).join('') + `V${b.y}H${b.x}`;
    };
    const coldPath = domesticPath(dc, de, model.connections['domestic-cold']), hotPath = domesticPath(dh, dw, model.connections['domestic-hot']);
    o += rohr(coldPath, F.tw_kalt) + rohr(hotPath, F.tw_warm);
    if (zapf) o += `<path d="${coldPath}${hotPath}" class="w3"/>`;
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
    o += TWc && TWc.zaehler
      ? `<g${more(TWc.zaehler)}>${zaehlerSym(model.components['domestic-meter'].origin.x + 6, model.components['domestic-meter'].origin.y + 6)}</g>`
      : `<path d="M${tk - 4}${-23 + domesticOffset >= 0 ? ' ' : ''}${-23 + domesticOffset}l4 4 4-4" class="wa"/>`;
    o += `<path d="M${tw - 4}${-19 + domesticOffset >= 0 ? ' ' : ''}${-19 + domesticOffset}l4-4 4 4" class="wa"/>`;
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
const renderMischer = (x, y, cl, a, cw, ck, d = 1, verticalOutlets = false) =>
  `<line x1="${x}" y1="${y}" x2="${x - 18 * d}" y2="${y}" stroke="#8a9099" stroke-width="2"/>` +
  `<rect x="${d > 0 ? x - 34 : x + 18}" y="${y - 9}" width="16" height="18" rx="3" class="wm"/>` +
  `<text x="${x - 26 * d}" y="${y + 3}" font-size="8" class="wc wt" fill="#cfd4da">M</text>` +
  `<path d="M${x - 9} ${y - 14}H${x + 9}L${x} ${y}ZM${x - 9} ${y + 14}H${x + 9}L${x} ${y}ZM${x + 15 * d} ${y - 9}V${y + 9}L${x} ${y}Z" fill="#1f2329" stroke="${cl}" stroke-width="1.6" stroke-linejoin="round"/>` +
  (a !== null ? `<path d="M${x - 9} ${y - 14}H${x + 9}L${x} ${y}Z" fill="${cw}" fill-opacity="${r2(0.1 + 0.8 * a)}"/><path d="${verticalOutlets ? `M${x - 9} ${y + 14}H${x + 9}` : `M${x + 15 * d} ${y - 9}V${y + 9}`}L${x} ${y}Z" fill="${ck}" fill-opacity="${r2(0.9 - 0.8 * a)}"/>` : '') +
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
    const MIX = !!hk.mischer && hk.darstellung !== 'einfach', m = MIX ? S(hk.mischer) : 'x';
    const a = MIX && isNum(m) ? (clamp(Number(m), -100, 100) + 100) / 200 : 1;
    const zeilen = [];
    if (hk.vorlauf || hk.vorlauf_soll)
      zeilen.push({ t: 'VL ' + [hk.vorlauf ? fmt(S(hk.vorlauf)) : '', hk.vorlauf_soll ? '→ ' + fmt(S(hk.vorlauf_soll)) : ''].filter(Boolean).join(' '), e: hk.vorlauf || hk.vorlauf_soll });
    if (hk.raum) zeilen.push({ t: L.raum + ' ' + fmt(S(hk.raum)), e: hk.raum });
    if (hk.wmz) zeilen.push({ t: r1(NUM(hk.wmz)) + ' ' + U(hk.wmz, 'kWh'), e: hk.wmz });
    return {
      ...hk, pumpeSymbol: hk.darstellung !== 'einfach' && !!hk.pumpe, name: hk.name || `${L.hk} ${i + 1}`, MIX, m, a, x: hkPos[i], zeilen,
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
    const meter = model.components['wp-meter'];
    const label = meter.label || (meter.connectionId === 'wp-valve-supply'
      ? { x:355, y:118 }
      : { x:292, y:FM && SPLIT ? Math.min(103, point(model.connections['fm-return'].to).y - 15) : 103 });
    const value = `${r1(NUM(W.wmz))} ${esc(U(W.wmz, 'kWh'))}`;
    o += openComponent('wp-meter') + `<g${more(W.wmz)}>${zaehlerSym(meter.baseOrigin.x + 6, meter.baseOrigin.y + 6)}<text x="${label.x}" y="${label.y}" font-size="8" class="we wt wv"${fitLabel(model, value, 9, 48)}>${value}</text></g>` + closeComponent('wp-meter');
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
function gradient(id, stops, attrs = '', type = 'linear') {
  const colors = stops.map(([offset, color, opacity]) =>
    `<stop offset="${offset}" stop-color="${color}"${opacity == null ? '' : ` stop-opacity="${opacity}"`}/>`);
  return `<${type}Gradient id="${id}"${attrs}>${colors.join('')}</${type}Gradient>`;
}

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
    if (x.pumpeSymbol) {
      const b = model.components[`heating-pump-${i}`];
      o += `<g${more(x.pumpe)}>${pumpe(b.origin.x + 10, b.origin.y + 10, 'd', x.on)}</g>`;
    }
    o += openComponent(`heating-circuit-${i}`);
    const inletX = branch.baseOrigin.x + branch.ports.supply.x, outletX = branch.baseOrigin.x + branch.ports.return.x;
    o += `<path d="M${inletX - 4} ${y_he - 9}l4 4 4-4M${outletX - 4} ${y_he - 5}l4-4 4 4" class="wa"/>`;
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

function renderValve({ WP, W, model, more, CK, CW, vb, supply }) {
  if (!WP) return '';
  if (supply) CK = CW;   // in the supply the valve takes the supply colour
  const v = model.components.valve, d = v.ports.wp.side === 'left' ? -1 : 1;
  const vx = v.origin.x + (d > 0 ? 34 : v.bounds.width - 34), vy = v.origin.y + v.bounds.height / 2;
  // Swapped outlets (layouts): the upper outlet feeds the buffer.
  if (model.valveSwapped && vb !== null) vb = 1 - vb;
  // On the split supply valve the side port is the common pump inlet.
  const symbol = renderMischer(vx, vy, CK, W.ventil ? vb : null, CW, CK, d, model.layoutRouting && !!splitValve(model));
  return W.ventil ? `<g${more(W.ventil)}>${symbol}</g>` : symbol;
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
    c.heizkreise = (config.heizkreise || []).filter(h => hasEnt(h) || (h && h.darstellung === 'einfach' && h.typ)).slice(0, 6);
    c.verteiler = normalizeDistributor(config.verteiler, config.heizkreise);
    c.energie = (config.energie || []).filter((e) => e && isEnt(e.entity));
    this._cfg = c;
    this._model = this._baseModel = diagramModel(c);
    this._layout = config.layout_editor_beta === true && config.layout !== undefined ? layoutDiagramModel(c, this._baseModel, false, this._placementOnly === true) : null;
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

  _update(preparedHtml = null) {
    if (!this._cfg || !this._hass) return;
    const key = sprache(this._cfg, this._hass) + '|' + this._ents.map((e) => this._hass.states[e]?.state).join('|');
    if (key === this._key) return;
    this._key = key;
    if (!this._box) this._init();
    const tpl = document.createElement('template');
    tpl.innerHTML = preparedHtml ?? this._renderWithLayout();
    if (this._box.firstChild && sameShape(this._box, tpl.content)) patch(this._box, tpl.content);
    else this._box.replaceChildren(tpl.content);
    this._fitDistributorText();
  }

  // Fall back to the standard diagram if a saved layout fails.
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
      html += `<div class="layout-note" role="status">${esc(layoutNotice(this._layoutResult.code, de, this._layoutResult.detail))}</div>`;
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
    const routes = this._placementOnly ? null : preparePipeRoutes({ model, FM, WP, SPLIT, tankId, fmTempText, fmFlowText, wpPowerText, wpCopText, wpTemperatures, wpStatus, L });
    if (model.layoutRouting) ({ minX, minY, maxX, maxY } = layoutViewBox(model, routes, fl.length > 0, !!c.legionellen));
    o += `<svg viewBox="${minX} ${minY} ${maxX - minX} ${maxY - minY}"><defs>`;
    const tempStops = [[0, col(stops[0].wert)],
      ...stops.map(st => [Math.round((st.y - 14) / 360 * 1000) / 1000, col(st.wert)]),
      [1, col(stops.at(-1).wert)]];
    const tankGradient = (id, dy) => gradient(id, tempStops, ` gradientUnits="userSpaceOnUse" x1="0" y1="${14+dy}" x2="0" y2="${374+dy}"`);
    o += tankGradient('wwTemp', 0);
    for (const id of new Set([tankId, bufferId])) {
      const tank = model.components[id], dy = tank.origin.y - tank.baseOrigin.y;
      if (dy) o += tankGradient('wwTemp-' + id, dy);
    }
    const vertical = ' x1="0" y1="0" x2="0" y2="1"', diagonal = ' x1="0" y1="0" x2="1" y2="1"';
    o += gradient('wwCyl', [[0,'#fff','.3'],['.18','#fff','.12'],['.42','#fff',0],['.62','#000',0],[1,'#000','.45']], ' x1="0" y1="0" x2="1" y2="0"');
    o += gradient('wwRed', [[0,F.geraet_hell],[1,F.geraet_dunkel]], diagonal);
    o += gradient('wwBox', [[0,'#fff','.22'],['.25','#fff',0],[1,'#000','.28']], vertical);
    o += gradient('wwLegend', [[0,'rgb(47,107,255)'],['.5','rgb(166,70,240)'],[1,'rgb(255,59,48)']]);
    o += gradient('wwHeat', [[0,F.aktiv,'.75'],[1,F.aktiv,0]], '', 'radial');
    o += gradient('wwNut', [[0,'#d7dbe0'],['.35','#9aa1aa'],['.55','#6b727c'],[1,'#3a3f46']], vertical);
    if (K) {
      o += gradient('wwSteel', kHell ? [[0,'#f1f3f5'],['.5','#d4d8dd'],[1,'#9aa1aa']] : [[0,'#5c626b'],['.45','#3d4249'],[1,'#1c1f23']]);
      o += gradient('wwFlue', [[0,'#7a818b'],['.5','#4a4f57'],[1,'#2a2d33']]);
      const gas = kTyp === 'gas';
      o += gradient('wwFire', [[0,gas ? '#7fb2ff' : '#ffb347','.95'],['.45',gas ? '#3d8bff' : '#ff5a1f','.45'],[1,'#ff3b1f',0]], ' cx=".5" cy="1" r=".95"', 'radial');
      o += gradient('wwGlut', [[0,'#ff8c2a','.95'],[1,'#ff3b1f',0]], '', 'radial');
      o += `<clipPath id="wwWin"><rect x="-136" y="218" width="62" height="76" rx="4"/></clipPath>`;
    }
    if (SO) o += gradient('wwSol', [[0,'#2b4a8a'],[1,'#0f1a33']], diagonal);
    if (W8) o += gradient('wwW8', [[0,CW],[1,CK]], vertical);
    o += `<pattern id="wwGrid" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 4L4 0M-1 1L1-1M3 5L5 3M0 0L4 4M-1 3L1 5M3-1L5 1" stroke="#fff" stroke-opacity=".55" stroke-width=".5"/></pattern>`;
    o += `<filter id="wwShadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#000" flood-opacity=".35"/></filter></defs>`;

    /* ---------- Rohre ---------- */
    const primaryPipes = {};
    const primaryPipe = (id, legacyPath, color, on, duration, reverse) => {
      const svg = rohr(routes?.[id] ? routes[id].path : legacyPath, color, on, duration, reverse);
      if (routes?.[id]) { primaryPipes[id] = svg; return ''; }
      return svg;
    };
    o += renderPrimaryPipes({ primaryPipe, FM, WP, model, point, F, fm_on, c, SPLIT, y_bo, y_bu, CK, wpO, tO, wpU, tU, wp_on, y_ro, y_ru, CW, HK, QS, W, ON, QT });
    o += renderDomesticPipes({ TW, ZK, model, point, dc, de, dh, dw, F, zirk_on, zapf });
    const extra = renderAdditionalAndSolarPipes({ K, SO, model, point, F, k_pumpe, so_on, primaryPipe });
    const district = K && kTyp === 'fernwaerme' ? renderDistrictPipes({ model, point, F, k_feuer }) : '';
    const y_vv = HK ? point(model.connections['manifold-supply'].from).y : 420 + dyw, y_rv = HK ? point(model.connections['manifold-return'].from).y : 448 + dyw;
    const heating = HK ? renderHeatingPipes({ primaryPipe, WP, akt, distributorRunning, wpU, model, point, td, hk_fl, FM, W8, y_bu, y_m, y_ru, CK, CW, hks, aktReturn, aktSupply, y_rv, y_vv }) : '';
    if (routes) {
      // Paint in compiler order so animation follows each bridge.
      o += extra + district;
      for (const id of Object.keys(primaryPipes).sort((a,b) => routes[a].paintOrder - routes[b].paintOrder)) o += primaryPipes[id];
      o += heating;
    }
    o += renderDomesticWater({ TW, ZK, c, model, tk, tw, F, zirk_on, zapf, more, zaehlerSym, pumpe, L, TT, FMx, S, NUM, U, ON });
    if (!routes) o += extra + heating;
    if (HK) {
      const y_hm = 482 + dyw, y_he = 548 + dyw;
      if (!directHeatingCircuit(hks)) {
        const labelX = model.manifoldSide === 'left' ? point('manifolds.supply-right').x + 8 : bx1 - 8;
        const anchor = model.manifoldSide === 'left' ? 'ws' : 'we ws';
        o += `<text x="${labelX}" y="${y_vv + 3}" font-size="7.5" class="${anchor}" font-weight="600">VL</text><text x="${labelX}" y="${y_rv + 3}" font-size="7.5" class="${anchor}" font-weight="600">RL</text>`;
      }
      o += renderHeatingCircuits({ W8, c, model, more, S, openComponent, closeComponent, hks, mischer, CW, L, y_hm, pumpe, y_he, F });
    }

    if (distributorSlots) o += renderDistributor(model, distributorSlots, distributorState, { pumpe, more, CW, CK, F, language: sprache(c, h) });

    /* Umschaltventil WP + T-Stücke */
    o += renderValve({ WP, W, model, more, CK, CW, vb, supply: WP && c.wp.ventil_position === 'vorlauf' });
    if (WP && model.junctions['return-junction']) o += tee(model.junctions['return-junction'].x, model.junctions['return-junction'].y);
    if (HK && WP && model.junctions['supply-tee']) {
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
        o += (routes ? '' : district) + openComponent('additional-heat') + `<text x="-105" y="-18" font-size="7.5" class="wc ws" font-weight="600">${esc(L.typ.fernwaerme.toUpperCase())}</text>` + closeComponent('additional-heat');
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
    if (WP || HK) {
      if (WP) o += portStub(model.connections['wp-lower-supply'].to) + portStub(model.connections['wp-lower-return'].from);
      if (HK && (!WP || model.components[bufferId].ports['heating-supply'])) o += portStub(model.connections['hk-supply'].from) + portStub(model.connections['hk-return'].to);
    }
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
    hoehe: 'Höhe (%)', heizkreise: 'Heizkreise', darstellung: 'Darstellung', mischer: 'Mischer (-100…100)', vorlauf_soll: 'Vorlauf Soll', raum: 'Raumtemperatur',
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
    hoehe: 'Height (%)', heizkreise: 'Heating circuits', darstellung: 'Display', mischer: 'Mixer (-100…100)', vorlauf_soll: 'Flow target', raum: 'Room temperature',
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
    darstellung: [['', 'Standard'], ['einfach', 'Einfach']],
    hk: [['', '–'], ['fussboden', 'Fußbodenheizung'], ['heizkoerper', 'Heizkörper']],
  },
  en: {
    sprache: [['auto', 'Automatic'], ['de', 'Deutsch'], ['en', 'English']],
    speicher: [['trennblech', 'Baffle plate (2 zones)'], ['schicht', 'Stratified tank'], ['kombi', 'Combi tank (tank-in-tank)'], ['hygiene', 'Hygienic tank (coil)'], ['getrennt', 'Separate hot water + buffer']],
    wp: [['luft', 'Air'], ['sole', 'Brine / ground probe'], ['wasser', 'Water / well']],
    ventil_position: [['ruecklauf', 'Return'], ['vorlauf', 'Supply']],
    ruecklauf_anbindung: [['gemeinsam', 'Combined'], ['getrennt', 'Separate']],
    kamin: [['kamin', 'Stove'], ['holzvergaser', 'Wood boiler'], ['pellet', 'Pellets'], ['gas', 'Gas'], ['oel', 'Oil'], ['fernwaerme', 'District heating'], ['bhkw', 'CHP']],
    darstellung: [['', 'Standard'], ['einfach', 'Simple']],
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
    this._cancelLayoutDrag?.();
    this._endOptimization?.();
    const c = { ...config };
    if (this._placementDirty && JSON.stringify(c.layout ?? null) === JSON.stringify(this._publishedLayout ?? null)) {
      if (this._config.layout) c.layout = this._config.layout; else delete c.layout;
    }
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
    else if (this._preview) { this._preview.hass = hass; this._layoutHighlight(); if (this._layoutMode === 'pipes' && !this._cancelLayoutDrag) this._pipeControls(); if (this._layoutVisual) this._layoutGuides(...this._layoutVisual); }
  }

  _L() { return LBL[sprache(this._config, this._hass)]; }
  _hatVentil() { return !!(this._config && this._config.wp && this._config.wp.ventil); }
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
      { key: 'heizkreise', icon: 'mdi:radiator', schema: [{ type: 'grid', name: '', schema: [F_('name', sel.txt), F_('typ', sel.opt(O.hk)), F_('darstellung', sel.opt(O.darstellung))] }, ...E_('pumpe', 'mischer', 'vorlauf', 'vorlauf_soll', 'raum', 'wmz')] },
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
  _layoutProbe(config, placementOnly = this._showRoutes === false) {
    if (!this._hass) return { status: 'unsupported', code: 'no-hass' };
    const card = new WarmwasserSchemaCard();
    try {
      card._placementOnly = placementOnly;
      card.setConfig(config); card._hass = this._hass;
      const state = card._layout;
      if (state && !['applied', 'none'].includes(state.status))
        return { status:state.status, code:state.code, detail:state.detail, card };
      const html = card._renderWithLayout();
      return { ...(card._layoutResult || { status:'none' }),
        keys:layoutKeys(card._cfg, card._baseModel), card, html };
    } catch (_) { return { status: 'invalid', code: 'invalid-configuration' }; }
  }
  // The editor moves by offsets. V2 stores absolute origins.
  _layoutBase(id) { return this._preview?._baseModel?.components[id]?.baseOrigin || null; }
  _layoutOrigin(id) {
    const base = this._layoutBase(id), layout = this._config.layout, v = layout?.version === 2 && layoutObject(layout.components) ? layout.components[id] : null;
    if (!base) return null;
    if (layoutObject(v) && isNum(v.x) && isNum(v.y)) return { x: Number(v.x), y: Number(v.y) };
    // Start unpinned components at their drawn position.
    const drawn = this._preview?._drawnModel?.components[id]?.origin;
    return drawn ? { x: drawn.x, y: drawn.y } : { ...base };
  }
  _layoutIds() {
    return [...new Set([...(this._selection || []), ...(this._selected ? [this._selected] : [])].flatMap(key => layoutComponentIds(this._preview?._cfg, key)))];
  }
  _layoutLocked(ids = this._layoutIds()) { return ids.some(id => (Array.isArray(this._config.layout?.locked) && this._config.layout.locked.includes(id))); }
  _layoutWithDelta(ids, origins, dx, dy) {
    const current = this._config.layout?.version === 2 ? this._config.layout : {};
    const components = { ...(current.components || {}) };
    for (const id of ids) {
      const base = this._layoutBase(id), origin = origins[id];
      if (!base || !origin) continue;
      const nx = origin.x + dx, ny = origin.y + dy;
      const member = id === 'manifolds' && Object.values(this._preview._baseModel.components).find(b => b.layoutId && Object.hasOwn(components, b.layoutId));
      if (member) components[member.layoutId] = { x: nx + member.baseOrigin.x - base.x, y: ny + member.baseOrigin.y - base.y };
      else if (nx === base.x && ny === base.y && !(Array.isArray(current.locked) && current.locked.includes(id)) &&
        !(['heat-source', 'valve'].includes(id) && ids.includes('wp')) &&
        !(id === 'separator' && ids.includes('manifolds')) &&
        !(id === 'solar-collector' && ids.includes('additional-heat'))) delete components[id];
      else components[id] = { x: nx, y: ny };
    }
    const next = { ...current, version: 2 };
    if (Object.keys(components).length) next.components = components; else delete next.components;
    return Object.keys(next).length > 1 ? next : null;
  }
  _layoutWith(key, x, y) {
    const ids = layoutComponentIds(this._preview?._cfg, key), first = this._layoutCurrent(key);
    return this._layoutWithDelta(ids, Object.fromEntries(ids.map(id => [id, this._layoutOrigin(id)])), x - first.x, y - first.y);
  }
  _layoutToggleLock() {
    const ids = this._layoutIds(); if (!ids.length) return;
    const current = this._config.layout?.version === 2 ? this._config.layout : {};
    const locked = new Set(Array.isArray(current.locked) ? current.locked : []), remove = ids.every(id => locked.has(id));
    const components = { ...(current.components || {}) };
    for (const id of ids) {
      if (remove) locked.delete(id);
      else {
        locked.add(id);
        const origin = this._layoutOrigin(id), base = this._layoutBase(id);
        const member = id === 'manifolds' && Object.values(this._preview._baseModel.components)
          .find(b => b.layoutId && Object.hasOwn(components, b.layoutId));
        if (origin && member) components[member.layoutId] = {
          x:origin.x + member.baseOrigin.x - base.x, y:origin.y + member.baseOrigin.y - base.y
        };
        else if (origin) components[id] = { ...origin };
      }
    }
    const next = { ...current, version: 2 };
    if (locked.size) next.locked = [...locked].sort(); else delete next.locked;
    if (Object.keys(components).length) next.components = components; else delete next.components;
    this._layoutSet(Object.keys(next).length > 1 ? next : null);
  }
  _layoutSnap(ids, origins, dx, dy, matrix) {
    const model = this._preview?._drawnModel;
    if (!model) return { dx, dy, guides: [] };
    const moving = new Set(ids), positions = this._config.layout?.components || {};
    for (const [parent, child] of [['wp','heat-source'], ['wp','valve'], ['manifolds','separator'], ['additional-heat','solar-collector']]) {
      if (moving.has(parent) && !Object.hasOwn(positions, child)) moving.add(child);
    }
    const keys = layoutKeys(this._preview._cfg, this._preview._baseModel);
    const targets = Object.entries(model.components)
      .filter(([id, b]) => !moving.has(id) && !b.parent && !b.boundary && keys.includes(id))
      .sort(([a], [b]) => a.localeCompare(b));
    const candidates = { x: [], y: [] }, scale = { x: Math.hypot(matrix.a, matrix.b), y: Math.hypot(matrix.c, matrix.d) };
    const connections = new Set();
    for (const { from, to } of Object.values(model.connections)) {
      connections.add(JSON.stringify([from, to])); connections.add(JSON.stringify([to, from]));
    }
    for (const id of ids) {
      const b = model.components[id], origin = origins[id]; if (!b || !origin) continue;
      for (const [otherId, other] of targets) for (const axis of ['x','y']) {
        const size = axis === 'x' ? 'width' : 'height', delta = axis === 'x' ? dx : dy;
        const from = [origin[axis] + b.bounds[axis], origin[axis] + b.bounds[axis] + b.bounds[size]/2, origin[axis] + b.bounds[axis] + b.bounds[size]];
        const to = [other.origin[axis] + other.bounds[axis], other.origin[axis] + other.bounds[axis] + other.bounds[size]/2, other.origin[axis] + other.bounds[axis] + other.bounds[size]];
        for (const [sourceFeature, a] of from.entries()) for (const [targetFeature, z] of to.entries()) {
          const d = z - a - delta;
          if (Math.abs(d) * scale[axis] <= 11)
            candidates[axis].push({ d, at:z, id:otherId, from:id, sourceFeature, targetFeature });
        }
        for (const p of Object.values(b.ports || {})) for (const q of Object.values(other.ports || {})) {
          const connected = connections.has(JSON.stringify([`${id}.${p.id}`, `${otherId}.${q.id}`]));
          const portAxis = ['left', 'right'].includes(p.direction) ? 'y' : 'x';
          const targetAxis = ['left', 'right'].includes(q.direction) ? 'y' : 'x';
          if (!connected || portAxis !== axis || targetAxis !== axis || p.medium !== q.medium ||
              !Number.isFinite(p[axis]) || !Number.isFinite(q[axis])) continue;
          const z = other.origin[axis]+q[axis], d = z-origin[axis]-p[axis]-delta;
          if (Math.abs(d)*scale[axis] <= 11) candidates[axis].push({ d, at:z, id:otherId, from:id, port:true, sourceFeature:p.id, targetFeature:q.id });
        }
      }
    }
    const guides = [];
    for (const axis of ['x','y']) {
      candidates[axis].sort((a,b) => Math.abs(a.d)-Math.abs(b.d) || Number(!!b.port)-Number(!!a.port) || a.id.localeCompare(b.id) || a.at-b.at);
      const active = this._snapActive?.[axis];
      const best = candidates[axis].find(c => active && c.id === active.id && c.from === active.from &&
        c.sourceFeature === active.sourceFeature && c.targetFeature === active.targetFeature &&
        !!c.port === !!active.port) || candidates[axis].find(c => Math.abs(c.d) * scale[axis] <= 7);
      if (best) { if (axis === 'x') dx += best.d; else dy += best.d; guides.push({ axis, at:best.at, from:best.from, to:best.id }); }
      this._snapActive ||= {}; this._snapActive[axis] = best || null;
    }
    if (!guides.some(guide => guide.axis === 'x')) dx = Math.round(dx / 5) * 5;
    if (!guides.some(guide => guide.axis === 'y')) dy = Math.round(dy / 5) * 5;
    for (const guide of guides) {
      const a = model.components[guide.from], b = model.components[guide.to], o = origins[guide.from];
      const axis = guide.axis === 'x' ? 'y' : 'x', size = axis === 'x' ? 'width' : 'height';
      const lo = o[axis] + a.bounds[axis] + (axis === 'x' ? dx : dy), hi = lo + a.bounds[size];
      const otherLo = b.origin[axis] + b.bounds[axis], otherHi = otherLo + b.bounds[size];
      const gap = Math.max(otherLo - hi, lo - otherHi, 0);
      if (gap) guide.gap = { value:gap, at:(Math.min(hi, otherHi) + Math.max(lo, otherLo)) / 2 };
    }
    return { dx, dy, guides };
  }
  _layoutGuides(guides, invalid = null) {
    this._layoutVisual = guides.length || invalid?.length ? [guides, invalid] : null;
    const svg = this._preview?.shadowRoot?.querySelector('svg'); if (!svg) return;
    svg.querySelector('[data-layout-guides]')?.remove(); svg.querySelector('[data-layout-invalid]')?.remove();
    if (!guides.length && !invalid?.length) return;
    const ns = 'http://www.w3.org/2000/svg', vb = svg.viewBox.baseVal, g = document.createElementNS(ns, 'g');
    g.setAttribute(invalid ? 'data-layout-invalid' : 'data-layout-guides', ''); g.setAttribute('pointer-events','none');
    for (const guide of guides) {
      const line = document.createElementNS(ns, 'line');
      const attrs = guide.axis === 'x' ? { x1:guide.at,x2:guide.at,y1:vb.y,y2:vb.y+vb.height }
        : { y1:guide.at,y2:guide.at,x1:vb.x,x2:vb.x+vb.width };
      for (const [k,v] of Object.entries({ ...attrs, stroke:'#0288d1', 'stroke-width':1, 'stroke-dasharray':'4 3' })) line.setAttribute(k,v);
      g.appendChild(line);
      if (guide.gap) {
        const label = document.createElementNS(ns, 'text');
        label.setAttribute('x', guide.axis === 'x' ? guide.at + 4 : guide.gap.at);
        label.setAttribute('y', guide.axis === 'x' ? guide.gap.at : guide.at - 4);
        label.setAttribute('fill', '#003b57'); label.setAttribute('font-size', '10');
        label.setAttribute('paint-order', 'stroke'); label.setAttribute('stroke', 'white'); label.setAttribute('stroke-width', '3');
        if (guide.axis === 'y') label.setAttribute('text-anchor', 'middle');
        label.textContent = `${this._layoutDe() ? 'Abstand' : 'Gap'}: ${Math.round(guide.gap.value * 10) / 10} SVG`;
        g.appendChild(label);
      }
    }
    if (invalid) for (const b of invalid) {
      if (!b) continue;
      const rect = document.createElementNS(ns,'rect');
      for (const [k,v] of Object.entries({ x:b.x, y:b.y, width:b.width, height:b.height,
        fill:'rgba(220,0,0,.1)', stroke:'#c00', 'stroke-width':3, 'stroke-dasharray':'5 3' })) rect.setAttribute(k,v);
      g.appendChild(rect);
    }
    svg.appendChild(g);
  }
  _layoutConfig(layout) {
    const config = { ...this._config };
    if (layout) config.layout = layout; else delete config.layout;
    return config;
  }
  _layoutPreview(config = this._config, prepared = null, dragging = false) {
    if (!this._preview || !this._hass) return;
    const key = JSON.stringify(config) + '|' + (this._showRoutes !== false);
    this._preview._placementOnly = this._showRoutes === false || this._routeDraftInvalid === true;
    if (prepared) {
      for (const field of ['_cfg', '_model', '_baseModel', '_layout', '_ents', '_drawnModel', '_layoutResult']) this._preview[field] = prepared.card[field];
      this._preview._key = null;
    } else if (key !== this._layoutPreviewKey) this._preview.setConfig(config);
    this._layoutPreviewKey = key;
    const svg = this._preview.shadowRoot?.querySelector('svg');
    svg?.querySelector('[data-layout-highlight]')?.remove();
    svg?.querySelector('[data-layout-guides]')?.remove();
    svg?.querySelector('[data-layout-invalid]')?.remove();
    if (prepared) { this._preview._hass = this._hass; this._preview._update(prepared.html); }
    else this._preview.hass = this._hass;
    const root = this._preview.shadowRoot;
    if (root && !root.querySelector('style[data-layout-preview]')) {
      const style = document.createElement('style');
      style.dataset.layoutPreview = ''; style.textContent = 'svg{max-height:none;touch-action:none}';
      root.appendChild(style);
    }
    const previewStyle = root?.querySelector('style[data-layout-preview]');
    if (previewStyle) previewStyle.textContent = 'svg{max-height:none;touch-action:none}' +
      (this._showRoutes === false || this._routeDraftInvalid ? '.w0,.w1,.w2,.w3,.wa{display:none}' : '');
    const previewSvg = root?.querySelector('svg');
    previewSvg?.querySelector('[data-placement-ports]')?.remove();
    if (previewSvg && (this._showRoutes === false || this._routeDraftInvalid)) {
      const model = this._preview._drawnModel, ns = 'http://www.w3.org/2000/svg';
      const group = document.createElementNS(ns, 'g');
      group.setAttribute('data-placement-ports', ''); group.setAttribute('pointer-events', 'none');
      const failed = this._showRoutes && model?.connections?.[this._failedPipe];
      if (failed) {
        const a = diagramPort(model, failed.from), b = diagramPort(model, failed.to);
        const line = document.createElementNS(ns, 'line');
        for (const [k,v] of Object.entries({x1:a.x, y1:a.y, x2:b.x, y2:b.y, stroke:'#d32f2f',
          'stroke-width':2, 'stroke-dasharray':'6 4', 'data-failed-pipe':failed.id})) line.setAttribute(k,v);
        group.appendChild(line);
      }
      const refs = new Set(Object.values(model?.connections || {}).flatMap(c => [c.from, c.to]));
      for (const ref of refs) {
        let point; try { point = diagramPort(model, ref); } catch (_) { continue; }
        if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) continue;
        const dot = document.createElementNS(ns, 'circle');
        for (const [k,v] of Object.entries({cx:point.x, cy:point.y, r:3, fill:'#fff', stroke:failed && [failed.from, failed.to].includes(ref) ? '#d32f2f' : '#146b98', 'stroke-width':1.5})) dot.setAttribute(k,v);
        group.appendChild(dot);
      }
      previewSvg.appendChild(group);
    }
    this._layoutApplyZoom();
    if (dragging) {
      const id = layoutComponentIds(this._preview._cfg, this._selected)[0];
      const origin = this._preview._drawnModel?.components[id]?.origin;
      if (origin) {
        const names = LAYOUT_LABELS[this._layoutDe() ? 'de' : 'en'];
        this._layoutMessage(`${names[this._selected] || this._selected}: x ${origin.x}, y ${origin.y}`);
      }
      this._layoutHighlight();
    } else this._layoutControls();
  }
  _checkPlacementResult(result) {
    this._routeDraftInvalid = !['applied', 'none'].includes(result.status);
    this._failedPipe = this._routeDraftInvalid ? result.detail?.route : undefined;
  }
  _placementNotice(de) {
    if (!this._showRoutes) return de ? 'Entwurf: Vor dem Speichern Leitungswege anzeigen.' : 'Draft: Show pipe routes before saving.';
    const id = this._failedPipe ? ' (' + this._failedPipe + ')' : '';
    return de ? 'Kein freier Leitungsweg' + id + '. Entwurf verschieben oder rückgängig machen.'
      : 'No clear pipe route' + id + '. Move devices or undo to fix the draft.';
  }
  _layoutSet(layout, record = true) {
    const candidate = this._layoutConfig(layout), result = this._layoutProbe(candidate, this._showRoutes === false || this._routeDraftInvalid === true);
    // An explicit repair can have an invalid saved predecessor in history.
    // Undo must be able to restore it verbatim, including an orphaned pipe.
    const restoring = !record && layout?.routes && ['route-conflict','invalid-constraint','unknown-route','invalid-routes','route-version'].includes(result.code);
    if (!restoring && layout && result.status !== 'applied' && result.status !== 'none') {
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
    this._layoutPreview(this._config, !restoring && JSON.stringify(candidate) === JSON.stringify(this._config) ? result : null);
    if (this._showRoutes === false) {
      this._routeDraftInvalid = true; this._placementDirty = true;
      this._layoutMessage(this._placementNotice(this._layoutDe()));
    }
    else if (restoring && !this._placementDirty) this._fire();
    else {
      const routed = this._routeDraftInvalid ? this._layoutProbe(this._config, false) : result;
      this._checkPlacementResult(routed);
      if (!this._routeDraftInvalid) {
        const option = this.shadowRoot?.querySelector('[data-layout-mode] option[value="pipes"]');
        if (option) option.disabled = false;
        if (this._placementDirty) { this._layoutPreviewKey = null; this._layoutPreview(); }
        this._placementDirty = false;
        this._fire();
      }
      else if (this._placementDirty) this._layoutPreview();
    }
    return true;
  }
  _layoutReason(code, detail) {
    const de = this._layoutDe();
    if (code === 'collision' && detail?.a && detail?.b) {
      const a = layoutPartName(detail.a, de), b = layoutPartName(detail.b, de);
      return de ? `${a[0].toUpperCase()}${a.slice(1)} überlappt ${b}. Letzte gültige Position bleibt.` : `${a[0].toUpperCase()}${a.slice(1)} overlaps the ${b.toLowerCase()}. The last valid position is kept.`;
    }
    return code === 'collision' ? (de ? 'Bauteile würden sich überlappen. Letzte gültige Position bleibt.' : 'Components would overlap. The last valid position is kept.')
      : code === 'label-overflow' ? (de ? 'Ein Anzeigewert ist für diese Anordnung zu lang.' : 'A displayed value is too long for this arrangement.')
      : ['collision', 'label-overflow', 'unsupported-configuration'].includes(code) || !LAYOUT_NOTICE_CODES.includes(code) ? (de ? 'Kein freier Rohrweg gefunden. Letzte gültige Position bleibt.' : 'No clear pipe route found. The last valid position is kept.')
      : layoutNotice(code, de, detail);
  }
  _layoutMessage(text) { if (this._layoutStatus) this._layoutStatus.textContent = text; }
  // Zoom the preview inside a fixed scroll frame.
  _layoutApplyZoom() {
    const root = this._preview?.shadowRoot, frame = root?.getElementById('c');
    if (!root) return;
    let style = root.querySelector('style[data-layout-zoom]');
    if (!style) { style = document.createElement('style'); style.dataset.layoutZoom = ''; root.appendChild(style); }
    if (this._preview.closest('dialog[open]')) {
      const size = this._zoom * 100;
      style.textContent = `ha-card,#c{display:block;height:100%;box-sizing:border-box}
        #c{display:flex;flex-direction:column;overflow:auto;overscroll-behavior:contain}
        #c>:not(svg){display:none}
        #c svg{flex:none;width:${size}%;height:${size}%;max-width:none;margin:auto;padding:12px}`;
      return;
    }
    if (this._zoom === 1) { style.textContent = ''; this._zoomFrame = null; return; }
    if (!this._zoomFrame && frame) this._zoomFrame = Math.round(frame.getBoundingClientRect().height);
    style.textContent = `#c{overflow:auto;${this._zoomFrame ? `height:${this._zoomFrame}px;` : ''}}` +
      `#c svg{width:${this._zoom * 100}%;max-width:none;margin:0 auto}`;
  }
  // All ports in a group share one side.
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
    const next = { ...current, version: 2, ports };
    if (!Object.keys(ports).length) delete next.ports;
    return Object.keys(next).length > 1 ? next : null;
  }
  _layoutValveControl() {
    const select = this._valveUpper;
    const branch = splitValve(this._preview?._baseModel);
    const target = this._layoutMode === 'pipes'
      ? this._pipeKey === 'wp-upper-' + branch || this._pipeKey === 'wp-lower-' + branch
      : this._selected === 'valve';
    select.parentElement.hidden = !target || !branch;
    if (select.parentElement.hidden) return;
    const de = this._layoutDe(), hot = de ? 'Warmwasser' : 'Hot water', buffer = de ? 'Puffer' : 'Buffer';
    select.previousElementSibling.textContent = branch === 'return'
      ? (de ? 'Oberer Ventileingang' : 'Upper valve inlet')
      : (de ? 'Oberer Ventilausgang' : 'Upper valve outlet');
    const current = this._preview._drawnModel?.valveSwapped ? buffer : hot;
    const value = this._config.layout?.valve_upper || 'auto';
    select.options[0].text = value === 'auto' ? `Auto (${current})` : 'Auto';
    select.value = value;
  }
  _layoutPortControls() {
    const host = this._portControls;
    if (!host) return;
    const de = this._layoutDe(), drawn = this._preview?._drawnModel, names = { left: de ? 'Links' : 'Left', right: de ? 'Rechts' : 'Right' };
    host.replaceChildren(...this._layoutPortGroups(this._selected).map(({ label, refs }) => {
      const wrapper = document.createElement('label'), select = document.createElement('select');
      wrapper.textContent = `${label} `;
      const [id, name] = refs[0].split('.'), resolved = drawn?.components[id]?.ports[name]?.side;
      const value = this._layoutPortValue(refs);
      const options = [['auto', `Auto${resolved ? ` (${names[resolved].toLowerCase()})` : ''}`], ['left', names.left], ['right', names.right], ...(value === 'mixed' ? [['mixed', de ? 'Gemischt' : 'Mixed']] : [])];
      for (const [v, text] of options) { const o = document.createElement('option'); o.value = v; o.textContent = text; o.disabled = v === 'mixed'; select.appendChild(o); }
      select.value = value;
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
    this._selection = new Set([...(this._selection || [])].filter(key => keys.includes(key)));
    if (this._selected) this._selection.add(this._selected);
    if (this._selectionHost) {
      const entries = keys.filter(k => k !== 'tanks'), signature = entries.join('|') + (de ? '|de' : '|en');
      if (this._selectionHost.dataset.signature !== signature) {
        this._selectionHost.dataset.signature = signature;
        this._selectionHost.replaceChildren(...entries.map(key => {
          const label = document.createElement('label'), input = document.createElement('input'); input.type = 'checkbox'; input.dataset.layoutSelect = key;
          input.addEventListener('change', () => { if (input.checked) this._selection.add(key); else this._selection.delete(key); this._selected = [...this._selection].at(-1) || null; this._layoutControls(); });
          label.append(input, document.createTextNode(' ' + names[key])); return label;
        }));
      }
      for (const input of this._selectionHost.querySelectorAll('input')) {
        const id = input.dataset.layoutSelect; input.checked = this._selection.has(id);
        const locked = this._layoutLocked([id]); input.parentNode.lastChild.textContent = ' ' + names[id] + (locked ? (de ? ' 🔒 fixiert' : ' 🔒 locked') : '');
      }
    }
    if (this._lockButton) {
      const ids = this._layoutIds(), all = ids.length && ids.every(id => this._layoutLocked([id]));
      this._lockButton.disabled = !ids.length;
      this._lockButton.textContent = all ? (de ? '🔓 Entsperren' : '🔓 Unlock') : (de ? '🔒 Fixieren' : '🔒 Lock');
      this._lockButton.setAttribute('aria-pressed', String(!!all));
    }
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
    this._layoutStatus.textContent = this._placementDirty && this._routeDraftInvalid
      ? this._placementNotice(de)
      : !keys.length
      ? (de ? 'Für diese Anlagenkonfiguration ist das Verschieben noch nicht verfügbar.' : 'Moving is not yet available for this system configuration.')
      : probe.result && !['applied', 'none'].includes(probe.result.status) ? this._layoutReason(probe.result.code, probe.result.detail)
      : this._selected ? (() => { const o = this._layoutOrigin(layoutComponentIds(this._preview._cfg, this._selected)[0]); return `${select.selectedOptions[0]?.textContent}: x ${o.x}, y ${o.y}`; })()
      : (de ? 'Bauteil in der Vorschau ziehen oder auswählen.' : 'Drag a component in the preview or select it.');
    this._layoutHighlight(); this._pipeControls();
  }
  _layoutHighlight() {
    const svg = this._preview?.shadowRoot?.querySelector('svg'), model = this._preview?._drawnModel;
    svg?.querySelector('[data-layout-highlight]')?.remove();
    if (!svg || !model || !this._selected || this._layoutMode === 'pipes') return;
    const ns = 'http://www.w3.org/2000/svg', g = document.createElementNS(ns, 'g');
    g.setAttribute('data-layout-highlight', ''); g.setAttribute('pointer-events', 'none');
    for (const id of this._layoutIds()) {
      const b = model.components[id], r = document.createElementNS(ns, 'rect');
      for (const [k, v] of Object.entries({ x: b.origin.x - 4, y: b.origin.y - 4, width: b.bounds.width + 8, height: b.bounds.height + 8, rx: 10, fill: 'none', stroke: 'var(--primary-color,#03a9f4)', 'stroke-width': 2, 'stroke-dasharray': '6 4' })) r.setAttribute(k, v);
      g.appendChild(r);
    }
    svg.appendChild(g);
  }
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
  _pipeLayout(constraints) {
    const current = this._config.layout || {version:2}, key = this._pipeKey;
    const saved = current.routes || {version:1}, connections = {...saved.connections};
    if (constraints.length) {
      const anchors = manualPipeAnchors(this._preview._baseModel, this._pipeEntry.id);
      connections[key] = {anchors, constraints};
    } else delete connections[key];
    const next = {...current};
    if (Object.keys(connections).length) next.routes = {...saved, connections};
    else delete next.routes;
    return Object.keys(next).length > 1 ? next : null;
  }
  _pipeConstraints() {
    if (!this._pipeKey) return [];
    const rules = this._config.layout?.routes?.connections?.[this._pipeKey]?.constraints;
    return Array.isArray(rules) ? rules : [];
  }
  // Divide each straight run at real junctions and user anchors. Reserve space
  // for the automatic connection to each port, including on a straight pipe.
  _pipeSegments(model, entry, rules = this._pipeConstraints()) {
    const points = entry.route.points.slice();
    normalizeDirectedPolyline(points, []);
    const stops = model.connections[entry.id].via.map(ref => model.junctions[ref]);
    const cuts = [...stops, ...rules.flatMap(c => c.from ? [c.from,c.to] : [c])];
    const result = [];
    for (let i=1; i<points.length; i++) {
      const a = points[i-1], b = points[i], length = dist(a,b);
      const dx = Math.sign(b.x-a.x), dy = Math.sign(b.y-a.y);
      const at = n => ({x:a.x+dx*n, y:a.y+dy*n});
      const offsets = [0, ...cuts.filter(p => dist(a,p)+dist(p,b) === length)
        .map(p => dist(a,p)).sort((x,y) => x-y), length];
      for (let j=1; j<offsets.length; j++) {
        const lo = offsets[j-1], hi = offsets[j];
        if (hi <= lo) continue;
        const index = rules.findIndex(c => c.from && !dist(c.from,at(lo)) && !dist(c.to,at(hi)));
        const trim = n => stops.some(p => !dist(at(n),p)) || (i===1 && !n) ||
          (i===points.length-1 && n===length) ? 24 : 0;
        const l = index < 0 ? lo+trim(lo) : lo, r = index < 0 ? hi-trim(hi) : hi;
        if (index < 0 && r-l < 10) continue;
        const from = at(l), to = at(r), center = at((l+r)/2);
        // Keep edited coordinates representable even for fractional device geometry.
        if (![from.x,from.y,to.x,to.y].every(n => Number.isInteger(n*2))) continue;
        const section = manualPipeSection(model,entry.id,points,center);
        const constraint = {kind:'segment',from,to,...(section ? {section} : {})};
        const offset = manualPipeOffset(points,center);
        const next = rules.findIndex(c => manualPipeOffset(points,c.from || c) > offset);
        result.push({constraint, center, index, insert:next<0 ? rules.length : next});
      }
    }
    return result;
  }
  _pipeSelect(key) {
    this._pipeKey = key;
    this._pipeIndex = this._pipePart = 0;
    this._pipeControls();
  }
  _pipeControls() {
    if (!this._pipeHost) return;
    const host = this._pipeHost, de = this._layoutDe(), mode = this._layoutMode === 'pipes';
    host.hidden = !mode;
    for (const el of [this._componentSelect.parentElement,this._selectionHost,this._lockButton,
        this._portControls,...this._moveButtons]) el.hidden = mode;
    this._preview.shadowRoot?.querySelector('[data-pipe-overlay]')?.remove();
    if (!mode) return this._layoutValveControl();
    const model = manualPipePreview(this._preview);
    const entries = Object.entries(model?.layoutRoutes || {}).map(([id,route]) =>
      ({id, route, key:manualPipeKey(model,id)})).filter(e => e.key);
    const saved = this._config.layout?.routes?.connections;
    const keys = new Set(entries.map(e => e.key));
    if (layoutObject(saved)) for (const key of Object.keys(saved)) if (!keys.has(key)) entries.push({key});
    const result = this._preview._layoutResult;
    // Empty string means explicitly deselected. Only preselect a broken
    // connection for repair on initial entry, never the first valid pipe.
    if (this._pipeKey !== '' && !entries.some(e => e.key === this._pipeKey)) {
      this._pipeKey = result?.detail?.route || '';
      this._pipeIndex = this._pipePart = 0;
    }
    const fill = (selector, options, value) => {
      const select = host.querySelector(selector);
      select.replaceChildren(...options.map(([id,text]) => new Option(text,String(id))));
      select.disabled = !options.length;
      select.value = String(value);
    };
    const names = LAYOUT_LABELS[de ? 'de' : 'en'];
    const label = ref => names[ref.split('.')[0]] || ref;
    this._layoutValveControl();
    const options = entries.map(({key,id}) => {
      const edge = model?.connections[id];
      return [key,edge ? key+' · '+label(edge.from)+' → '+label(edge.to) : key];
    });
    options.unshift(['', de ? 'Keine Auswahl' : 'No selection']);
    fill('[data-pipe-select]', options, this._pipeKey);
    const entry = this._pipeEntry = entries.find(e => e.key === this._pipeKey);
    host.toggleAttribute('data-empty', !entry);
    const rules = this._pipeConstraints();
    const parts = this._pipeParts = entry?.route ? this._pipeSegments(model,entry) : [];
    this._pipePart = Math.max(0,Math.min(this._pipePart || 0,parts.length-1));
    this._pipeIndex = Math.max(0,Math.min(this._pipeIndex || 0,rules.length-1));
    const coords = p => '('+p.x+', '+p.y+')';
    const segment = c => coords(c.from)+' → '+coords(c.to);
    fill('[data-pipe-run]',parts.map((p,i) => [i,(p.index>=0?'◆ ':'')+segment(p.constraint)]),this._pipePart);
    fill('[data-pipe-constraint]',rules.slice(0,MANUAL_ROUTE_LIMIT).map((c,i) => [i,(i+1)+' · '+
      (c?.kind==='point' ? (de?'Wegpunkt ':'Waypoint ')+coords(c) :
       c?.from && c?.to ? segment(c) : (de?'Ungültig':'Invalid'))]),this._pipeIndex);
    const part = parts[this._pipePart];
    for (const action of ['add','lock','remove','reset']) {
      const button = host.querySelector('[data-pipe-action="'+action+'"]');
      button.disabled = !entry || (action==='reset' ? !saved || !Object.hasOwn(saved,this._pipeKey) :
        action==='remove' ? !entry?.route || !rules.length :
        !part || part.index>=0 || rules.length>=MANUAL_ROUTE_LIMIT);
      if (action==='remove') button.textContent = rules[this._pipeIndex]?.kind==='segment'
        ? (de?'Fixierung lösen':'Unlock segment') : (de?'Wegpunkt entfernen':'Remove waypoint');
    }
    if (!model) {
      this._layoutMessage(result?.code ? layoutNotice(result.code,de,result.detail) :
        de ? 'Keine gültige Rohrführung verfügbar.' : 'No valid pipe layout available.');
      return;
    }
    this._layoutMessage(entry ? (de ? 'Griff ziehen oder zum Abwählen auf eine freie Stelle tippen.' :
      'Drag a handle or tap empty space to clear the selection.') :
      entries.length ? (de ? 'Leitung im Schema oder in der Liste auswählen.' : 'Select a pipe in the diagram or list.') :
      (de?'Keine bearbeitbare Leitung.':'No editable pipe.'));
    this._pipeOverlay(entries);
  }
  _pipeOverlay(entries, parts = this._pipeParts, rules = this._pipeConstraints()) {
    const svg = this._preview.shadowRoot?.querySelector('svg');
    if (!svg) return;
    svg.querySelector('[data-pipe-overlay]')?.remove();
    const group = document.createElementNS(svg.namespaceURI,'g');
    group.dataset.pipeOverlay = '';
    const draw = (tag,attrs) => {
      const el = document.createElementNS(svg.namespaceURI,tag);
      for (const [k,v] of Object.entries(attrs)) el.setAttribute(k,v);
      group.appendChild(el);
      return el;
    };
    for (const {key,route} of entries) if (route) {
      const selected = key===this._pipeKey;
      const path = draw('path',{d:route.path,fill:'none',stroke:selected?'#21bdff':'transparent',
        'stroke-opacity':selected ? .65 : 0,'stroke-width':12,'data-pipe-hit':key,cursor:'pointer'});
      path.addEventListener('pointerdown',e => {
        e.preventDefault(); e.stopPropagation();
        this._pipeSelect(key);
      });
    }
    const scale = Math.max(.1,Math.hypot(svg.getScreenCTM()?.a || 1,svg.getScreenCTM()?.b || 0));
    const grip = (p,attrs,selected) => draw('circle',{cx:p.x,cy:p.y,r:Math.max(4,7/scale),
      stroke:selected?'#ffcd58':'#fff','stroke-width':2/scale, ...attrs});
    parts.forEach((part,i) => {
      const c = part.constraint;
      if (part.index>=0) draw('line',{x1:c.from.x,y1:c.from.y,x2:c.to.x,y2:c.to.y,
        stroke:'#083c84','stroke-width':4,'pointer-events':'none'});
      const handle = grip(part.center,{'data-pipe-segment':i,fill:part.index>=0?'#083c84':'#0398d4',
        cursor:c.from.y===c.to.y?'ns-resize':'ew-resize'},i===this._pipePart);
      handle.addEventListener('pointerdown',e => {
        this._pipePart = i;
        if (part.index>=0) this._pipeIndex = part.index;
        this._pipeDrag(e,part);
      });
    });
    rules.forEach((rule,index) => {
      if (rule.kind!=='point') return;
      const handle = grip(rule,{'data-pipe-point':index,fill:'#fff',stroke:'#0077ba',cursor:'move'},false);
      handle.addEventListener('pointerdown',e => {
        this._pipeIndex = index;
        this._pipeDrag(e,{constraint:rule,index});
      });
    });
    svg.appendChild(group);
  }
  _pipeEdit(part, dx, dy, point = false) {
    const rules = this._pipeConstraints().slice(), c = part.constraint;
    const moved = p => ({x:p.x+dx,y:p.y+dy});
    let next;
    if (point) next = {kind:'point',x:Math.round(2*part.center.x)/2,y:Math.round(2*part.center.y)/2,
      ...(c.section ? {section:c.section} : {})};
    else if (c.kind==='point') next = {...c,...moved(c)};
    else {
      if (c.from.y===c.to.y) dx=0; else dy=0;
      next = {...c,from:moved(c.from),to:moved(c.to)};
    }
    const index = part.index<0 ? part.insert : part.index;
    rules.splice(index,part.index<0 ? 0 : 1,next);
    return {layout:this._pipeLayout(rules),index};
  }
  _pipeAction(action) {
    if (!this._pipeEntry) return;
    const rules = this._pipeConstraints().slice();
    if (action==='reset') return this._layoutSet(this._pipeLayout([]));
    if (action==='remove') {
      rules.splice(this._pipeIndex,1);
      return this._layoutSet(this._pipeLayout(rules));
    }
    const part = this._pipeParts[this._pipePart];
    if (!part || part.index>=0) return;
    const edit = this._pipeEdit(part,0,0,action==='add');
    this._pipeIndex = edit.index;
    this._layoutSet(edit.layout);
  }
  _pipeDrag(ev,part) {
    if (ev.button!==0 || this._cancelLayoutDrag) return;
    ev.preventDefault(); ev.stopPropagation();
    const preview = this._preview, svg = preview.shadowRoot.querySelector('svg');
    const inverse = svg.getScreenCTM()?.inverse();
    if (!inverse) return;
    const local = e => new DOMPoint(e.clientX,e.clientY).matrixTransform(inverse);
    const start = local(ev), pointer = ev.pointerId, c = part.constraint;
    let frame, pending;
    const editAt = e => {
      const p = local(e), step = e.shiftKey || this._fine.checked ? 1 : 5;
      const delta = d => Math.round(d/step)*step;
      const dx = c.from && c.from.y===c.to.y ? 0 : delta(p.x-start.x);
      const dy = c.from && c.from.x===c.to.x ? 0 : delta(p.y-start.y);
      return dx || dy ? this._pipeEdit(part,dx,dy) : null;
    };
    const paint = () => {
      frame = null;
      const edit = editAt(pending);
      if (!edit) { this._layoutPreview(); return; }
      const config = this._layoutConfig(edit.layout), result = this._layoutProbe(config);
      if (result.status==='applied') {
        this._layoutPreview(config,result,true);
        const route = result.card._drawnModel.layoutRoutes[this._pipeEntry.id];
        if (route) {
          const entry = {...this._pipeEntry,route}, rules = edit.layout.routes.connections[this._pipeKey].constraints;
          this._pipeOverlay([entry],this._pipeSegments(result.card._drawnModel,entry,rules),rules);
        }
        this._layoutMessage(this._layoutDe()?'Vorschau · Loslassen zum Speichern':'Preview · Release to save');
      } else {
        this._layoutMessage(this._layoutReason(result.code,result.detail));
        const active = preview.shadowRoot.querySelector('svg');
        active.querySelector('[data-layout-invalid]')?.remove();
        const rule = edit.layout.routes.connections[this._pipeKey].constraints[edit.index];
        const node = document.createElementNS(active.namespaceURI,rule.from?'line':'circle');
        const attrs = rule.from ? {x1:rule.from.x,y1:rule.from.y,x2:rule.to.x,y2:rule.to.y} : {cx:rule.x,cy:rule.y,r:8};
        for (const [k,v] of Object.entries({...attrs,stroke:'#ff5353','stroke-width':5,
          'data-layout-invalid':'','pointer-events':'none',fill:'none'})) node.setAttribute(k,v);
        active.appendChild(node);
      }
    };
    const move = e => {
      if (e.pointerId!==pointer) return;
      pending = e;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const finish = (e,commit) => {
      if (e.pointerId!==pointer) return;
      if (frame) cancelAnimationFrame(frame);
      for (const [name,fn] of handlers) preview.removeEventListener(name,fn);
      window.removeEventListener('keydown',escape);
      this._cancelLayoutDrag = null;
      const edit = commit && editAt(e);
      if (edit) { this._pipeIndex = edit.index; this._layoutSet(edit.layout); }
      else this._layoutPreview();
    };
    const escape = e => { if (e.key==='Escape') this._cancelLayoutDrag?.(); };
    this._cancelLayoutDrag = () => finish({pointerId:pointer},false);
    const handlers = [['pointermove',move],['pointerup',e=>finish(e,true)],
      ['pointercancel',e=>finish(e,false)],['lostpointercapture',e=>finish(e,false)]];
    for (const [name,fn] of handlers) preview.addEventListener(name,fn);
    window.addEventListener('keydown',escape);
    try { preview.setPointerCapture(pointer); } catch (_) {} // Synthetic pointer events have no native capture.
  }
  // Use the browser's top layer above the HA dialog. Move the same editor
  // so switching views never copies config, commits a draft or resets history.
  _layoutFullscreen(box, applyZoom) {
    const dialog = box.querySelector('.layout-full'), slot = box.querySelector('.layout-slot');
    const workspace = box.querySelector('.layout-workspace'), button = box.querySelector('[data-cmd=fullscreen]');
    const history = box.querySelector('.layout-history'), de = this._layoutDe();
    const label = () => {
      button.textContent = dialog.open ? (de ? 'Vollbild beenden' : 'Exit full screen') : (de ? 'Vollbild' : 'Full screen');
    };
    label();
    let inline;
    const toggle = () => {
      this._cancelLayoutDrag?.();
      const frame = this._preview.shadowRoot?.getElementById('c');
      if (!dialog.open) {
        inline = { zoom:this._zoom, left:frame?.scrollLeft, top:frame?.scrollTop };
        slot.style.height = slot.offsetHeight + 'px';
        dialog.append(workspace);
        workspace.querySelector('.layout-zoom').before(history);
        this._zoom = 1;
        dialog.showModal();
      } else {
        dialog.close();
        slot.append(workspace);
        slot.style.height = '';
        this._resetButton.before(history);
        this._zoom = inline.zoom;
      }
      label();
      applyZoom();
      if (frame) frame.scrollTo(dialog.open ? 0 : inline.left, dialog.open ? 0 : inline.top);
      if (this._layoutMode === 'pipes') this._pipeControls();
      button.focus({preventScroll:true});
    };
    button.addEventListener('click', toggle);
    const escape = e => {
      e.preventDefault();
      e.stopPropagation();
      if (this._endOptimization) this._endOptimization();
      else if (this._cancelLayoutDrag) this._cancelLayoutDrag();
      else toggle();
    };
    dialog.addEventListener('cancel', escape);
    dialog.addEventListener('keydown', e => { if (e.key === 'Escape') escape(e); });
  }
  async _optimizeLayout(move, active, status) {
    const current = this._preview._drawnModel;
    const de = this._layoutDe(), components = current.components;
    let bestScore = current.layoutRouteScore, best = null, bestResult = null;
    const originalLayout = this._config.layout;
    const locked = new Set(originalLayout.locked || []);
    const candidates = [], seen = new Set([JSON.stringify(originalLayout)]);
    const candidate = (changes = {}, ports = {}) => {
      const layout = JSON.parse(JSON.stringify(originalLayout));
      layout.version = 2;
      for (const [id, point] of Object.entries(changes)) {
        if (locked.has(id) || !components[id] || !point) continue;
        layout.components ||= {};
        // A member anchor already represents the manifold group.
        if (id === 'manifolds' && Object.values(components).some(b => b.layoutId && Object.hasOwn(layout.components, b.layoutId))) continue;
        layout.components[id] = point;
      }
      if (Object.keys(ports).length) layout.ports = {...layout.ports, ...ports};
      const key = JSON.stringify(layout);
      if (!seen.has(key)) { seen.add(key); candidates.push(layout); }
    };
    const pump = components.wp, hot = components['hot-tank'], buffer = components['buffer-tank'];
    const right = c => c.origin.x + c.bounds.x + c.bounds.width;
    const left = c => c.origin.x + c.bounds.x;
    const bottom = c => c.origin.y + c.bounds.y + c.bounds.height;
    // Keep the valve on the pump side facing the buffer, with room for a meter.
    const facingRight = pump && buffer && pump.origin.x < buffer.origin.x;
    const valves = pump && buffer && components.valve ? [85, 30].map(gap => ({
      x: facingRight ? right(pump)+gap : left(pump)-components.valve.bounds.width-gap,
      y: buffer.origin.y-30
    })) : [];
    for (const valve of valves) candidate({valve});
    if (move) {
      // Place the module outside the tank pair, leaving the space between them for pipes.
      const fm = hot && components.fm && {
        x: !buffer || hot.origin.x >= buffer.origin.x ? right(hot)+80 : left(hot)-components.fm.bounds.width-80,
        y: hot.origin.y
      };
      const manifolds = buffer && components.manifolds && {
        x: facingRight ? right(buffer)+8 : left(buffer)-components.manifolds.bounds.width-8,
        y: bottom(buffer)+56
      };
      if (fm) candidate({fm});
      if (manifolds) candidate({manifolds});
      if (fm && manifolds) candidate({fm,manifolds});
      if (valves.length && (fm || manifolds)) candidate({fm,manifolds,valve:valves[0]});
    }
    for (const id of ['fm','wp']) {
      if (locked.has(id)) continue;
      const refs = Object.entries(components[id]?.ports || {}).filter(([,p]) => p.sides?.left && p.sides?.right).map(([name]) => `${id}.${name}`);
      if (!refs.length || refs.some(ref => originalLayout.ports?.[ref]?.mode === 'manual')) continue;
      for (const side of ['left','right']) {
        if (refs.every(ref => components[id].ports[ref.split('.')[1]].side === side)) continue;
        candidate({}, Object.fromEntries(refs.map(ref => [ref,{mode:'manual',side}])));
      }
    }
    for (const [i, layout] of candidates.entries()) {
      status.textContent = (de ? 'Prüfe Variante ' : 'Checking option ') + (i + 1) + ' / ' + candidates.length;
      await new Promise(resolve => setTimeout(resolve, 0));
      if (!active()) return;
      const result = this._layoutProbe(this._layoutConfig(layout));
      const value = result.card?._drawnModel?.layoutRouteScore;
      if (result.status === 'applied' && value < bestScore) {
        bestScore = value; best = layout; bestResult = result;
      }
    }
    if (!best) return;
    const metrics = model => {
      let length = 0, bends = 0, bridges = 0;
      for (const route of Object.values(model.layoutRoutes)) {
        const points = route.points.slice();
        normalizeDirectedPolyline(points, []);
        for (let i = 1; i < points.length; i++) length += dist(points[i-1], points[i]);
        bends += points.length - 2;
        bridges += route.crossings.filter(c => c.bridge).length;
      }
      return [Math.round(length), bends, bridges];
    };
    const before = metrics(current), after = metrics(bestResult.card._drawnModel);
    const labels = de ? ['Länge (SVG)', 'Bögen', 'Kreuzungen'] : ['Length (SVG)', 'Bends', 'Crossings'];
    status.textContent = (de ? 'Vorschau' : 'Preview') + '\n' +
      labels.map((label,i) => label + '  ' + before[i] + ' → ' + after[i]).join('\n');
    this._layoutPreview(this._layoutConfig(best), bestResult);
    return best;
  }

  _optimizerControls(box, de) {
    const start = box.querySelector('[data-optimize]'), move = box.querySelector('[data-optimize-move]');
    const accept = box.querySelector('[data-optimize-accept]'), cancel = box.querySelector('[data-optimize-cancel]');
    const status = box.querySelector('[data-optimize-status]');
    const busy = on => {
      start.hidden = on;
      move.disabled = on;
      cancel.hidden = !on;
      accept.hidden = true;
      for (const node of box.querySelectorAll('.preview,.layout-history,.pipe-mode,.layout-options > :not(.optimizer)')) node.inert = on;
    };
    start.addEventListener('click', async () => {
      this._cancelLayoutDrag?.();
      if (!Number.isFinite(this._preview._drawnModel?.layoutRouteScore)) {
        status.textContent = de ? 'Zuerst ein gültiges Layout anordnen.' : 'Arrange a valid layout first.';
        return;
      }
      const original = JSON.stringify(this._config);
      let draft;
      const finish = (message = '') => {
        this._endOptimization = null;
        accept.onclick = null;
        busy(false);
        status.textContent = message;
        if (draft) this._layoutPreview();
      };
      this._endOptimization = finish;
      const active = () => this._endOptimization === finish && box.isConnected && JSON.stringify(this._config) === original;
      busy(true);
      cancel.focus();
      try {
        draft = await this._optimizeLayout(move.checked, active, status);
        if (!active()) {
          if (this._endOptimization === finish) finish();
          return;
        }
        if (!draft) return finish(de ? 'Keine bessere gültige Variante gefunden.' : 'No better valid option found.');
        accept.hidden = false;
        accept.onclick = () => {
          if (!active()) return finish();
          const layout = draft;
          draft = null;
          finish();
          this._layoutSet(layout);
        };
      } catch (error) {
        if (active()) finish(de ? 'Optimierung fehlgeschlagen.' : 'Optimization failed.');
        console.error(error);
      }
    });
    cancel.addEventListener('click', () => this._endOptimization?.());
  }

  _layoutEditor(host) {
    const de = this._layoutDe();
    this._undo ||= []; this._redo ||= [];
    const box = document.createElement('details');
    box.className = 'layout-editor'; box.open = true;
    box.innerHTML = `<summary>${de ? 'Anlagenbild anordnen (Beta)' : 'Arrange diagram (beta)'}</summary>` +
      `<p>${de
        ? 'Bauteile ziehen oder mit Pfeilen verschieben. Strg/Cmd-Klick oder Kontrollkästchen wählen mehrere. Fixieren sperrt die Auswahl. Umschalt oder Feinschritt bewegt in einzelnen SVG-Einheiten. Im Modus „Leitungen“ lassen sich Rohrwege bearbeiten.'
        : 'Drag components or move them with the arrows. Ctrl/Cmd-click or checkboxes select several. Lock protects the selection. Shift or Fine movement uses single SVG units. Select Pipes to edit routes.'}</p>` +
      `<div class="layout-slot"><div class="layout-workspace"><div class="layout-toolbar">` +
      `<div class="layout-zoom"><button type="button" data-cmd="zoom-out" aria-label="${de ? 'Verkleinern' : 'Zoom out'}">−</button>` +
      `<button type="button" data-cmd="zoom-reset" class="zoom-level" aria-label="${de ? 'Zoom zurücksetzen' : 'Reset zoom'}"></button>` +
      `<button type="button" data-cmd="zoom-in" aria-label="${de ? 'Vergrößern' : 'Zoom in'}">+</button>` +
      `<button type="button" data-cmd="fullscreen" aria-haspopup="dialog"></button></div>` +
      `<label><input type="checkbox" data-show-routes checked> ${de ? 'Leitungswege anzeigen' : 'Show pipe routes'}</label>` +
      `<label class="pipe-mode">${de?'Bearbeiten':'Edit'} <select data-layout-mode><option value="devices">${de?'Bauteile':'Devices'}</option><option value="pipes">${de?'Leitungen':'Pipes'}</option></select></label></div>` +
      `<div class="preview"></div><div class="layout-options">` +
      `<div class="optimizer"><button type="button" data-optimize>${de?'Leitungswege optimieren':'Optimize pipe routes'}</button>` +
      `<label><input type="checkbox" data-optimize-move> ${de?'Auch Frischwassermodul und Heizkreisgruppe verschieben':'Also move the fresh water module and heating group'}</label>` +
      `<div role="status" data-optimize-status></div>` +
      `<button type="button" data-optimize-accept hidden>${de?'Übernehmen':'Accept'}</button> ` +
      `<button type="button" data-optimize-cancel hidden>${de?'Abbrechen':'Cancel'}</button></div>` +
      `<div data-pipe-controls hidden>` +
      `<label>${de?'Leitung':'Pipe'} <select data-pipe-select></select></label>` +
      `<label>${de?'Gerade':'Run'} <select data-pipe-run></select></label>` +
      `<div><button type="button" data-pipe-action="add">${de?'Wegpunkt setzen':'Add waypoint'}</button>` +
      `<button type="button" data-pipe-action="lock">${de?'Gerade fixieren':'Lock segment'}</button></div>` +
      `<label>${de?'Vorgabe':'Constraint'} <select data-pipe-constraint></select></label>` +
      `<div><button type="button" data-pipe-action="remove"></button>` +
      `<button type="button" data-pipe-action="reset">${de?'Diese Leitung automatisch führen':'Route this pipe automatically'}</button></div>` +
      `<p>${de?'Vorgabe mit Pfeiltasten bewegen. Umschalt für Feinschritte. Escape bricht das Ziehen ab.':'Use arrow keys to move a constraint. Hold Shift for fine steps. Escape cancels a drag.'}</p></div>` +
      `<label>${de ? 'Komponente' : 'Component'} <select class="component-select"></select></label>` +
      `<div class="layout-selection"></div><label><input type="checkbox" data-layout-fine> ${de ? 'Feinschritt (1 Einheit)' : 'Fine movement (1 unit)'}</label>` +
      `<button type="button" data-cmd="lock"></button><div class="layout-ports"></div>` +
      `<label class="valve-upper" hidden><span></span> <select data-valve-upper>` +
      `<option value="auto">Auto</option><option value="hot-tank">${de ? 'Warmwasser' : 'Hot water'}</option>` +
      `<option value="buffer-tank">${de ? 'Puffer' : 'Buffer'}</option></select></label>` +
      `<div class="layout-status" role="status" aria-live="polite"></div>` +
      `<div class="layout-buttons"><button type="button" data-cmd="left" aria-label="${de ? 'Nach links' : 'Move left'}">←</button><button type="button" data-cmd="right" aria-label="${de ? 'Nach rechts' : 'Move right'}">→</button>` +
      `<button type="button" data-cmd="up" aria-label="${de ? 'Nach oben' : 'Move up'}">↑</button><button type="button" data-cmd="down" aria-label="${de ? 'Nach unten' : 'Move down'}">↓</button>` +
      `<div class="layout-history"><button type="button" data-cmd="undo">${de ? 'Rückgängig' : 'Undo'}</button><button type="button" data-cmd="redo">${de ? 'Wiederholen' : 'Redo'}</button></div><button type="button" data-cmd="reset">${de ? 'Zurücksetzen' : 'Reset'}</button></div></div></div></div>` +
      `<dialog class="layout-full" aria-label="${de ? 'Anlagenbild bearbeiten' : 'Edit diagram'}"></dialog>`;
    host.appendChild(box);
    const tag = String(this._config.type || 'custom:warmwasser-schema-card').replace(/^custom:/, '');
    this._preview = document.createElement(customElements.get(tag) ? tag : 'warmwasser-schema-card');
    box.querySelector('.preview').appendChild(this._preview);
    this._layoutStatus = box.querySelector('.layout-status');
    this._pipeHost = box.querySelector('[data-pipe-controls]');
    const routeToggle = box.querySelector('[data-show-routes]');
    routeToggle.checked = this._showRoutes !== false;
    const mode = box.querySelector('[data-layout-mode]');
    const updateRouteMode = () => {
      mode.querySelector('option[value="pipes"]').disabled = this._showRoutes === false || this._routeDraftInvalid === true;
      if (mode.querySelector('option[value="pipes"]').disabled) { mode.value = 'devices'; this._layoutMode = 'devices'; }
    };
    mode.value = this._layoutMode || 'devices';
    updateRouteMode();
    routeToggle.addEventListener('change', () => {
      this._cancelLayoutDrag?.();
      this._showRoutes = routeToggle.checked;
      if (!this._showRoutes && !this._placementDirty) this._publishedLayout = this._config.layout ? JSON.parse(JSON.stringify(this._config.layout)) : null;
      if (this._showRoutes && this._placementDirty) {
        const routed = this._layoutProbe(this._config, false);
        this._checkPlacementResult(routed);
      }
      updateRouteMode();
      this._layoutPreviewKey = null;
      this._layoutPreview();
      if (this._showRoutes && !this._routeDraftInvalid && this._placementDirty) { this._placementDirty = false; this._fire(); }
    });
    mode.addEventListener('change', () => {
      this._cancelLayoutDrag?.();
      this._layoutMode = mode.value;
      this._pipeKey = undefined;
      this._layoutPreviewKey = null;
      this._layoutPreview();
    });
    this._pipeHost.querySelector('[data-pipe-select]').addEventListener('change',e => this._pipeSelect(e.target.value));
    this._pipeHost.querySelector('[data-pipe-run]').addEventListener('change',e => {
      this._pipePart = Number(e.target.value);
      const index = this._pipeParts[this._pipePart]?.index;
      if (index >= 0) this._pipeIndex = index;
      this._pipeControls();
    });
    const constraints = this._pipeHost.querySelector('[data-pipe-constraint]');
    constraints.addEventListener('change',e => { this._pipeIndex = Number(e.target.value); this._pipeControls(); });
    this._pipeHost.addEventListener('click',e => {
      if (e.target.dataset.pipeAction) this._pipeAction(e.target.dataset.pipeAction);
    });
    constraints.addEventListener('keydown',e => {
      const delta = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if (!delta || !this._pipeEntry?.route || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const index = this._pipeIndex, constraint = this._pipeConstraints()[index];
      if (!constraint) return;
      const step = e.shiftKey || this._fine.checked ? 1 : 5;
      if (constraint.from && (constraint.from.y===constraint.to.y ? !delta[1] : !delta[0])) return;
      this._layoutSet(this._pipeEdit({index,constraint},delta[0]*step,delta[1]*step).layout);
    });
    this._componentSelect = box.querySelector('.component-select');
    this._portControls = box.querySelector('.layout-ports');
    this._valveUpper = box.querySelector('[data-valve-upper]');
    this._valveUpper.addEventListener('change', () => {
      const layout = { version:2, ...this._config.layout };
      if (this._valveUpper.value === 'auto') delete layout.valve_upper;
      else layout.valve_upper = this._valveUpper.value;
      this._layoutSet(Object.keys(layout).length > 1 ? layout : null);
    });
    this._selectionHost = box.querySelector('.layout-selection'); this._lockButton = box.querySelector('[data-cmd=lock]'); this._fine = box.querySelector('[data-layout-fine]');
    this._componentSelect.addEventListener('change', () => {
      const key = this._componentSelect.value || null;
      this._selection = new Set(key ? layoutComponentIds(this._preview?._cfg, key) : []);
      this._selected = key === 'tanks' ? 'hot-tank' : key; this._layoutControls();
    });
    this._moveButtons = ['left', 'right', 'up', 'down'].map((cmd) => box.querySelector(`[data-cmd="${cmd}"]`));
    this._undoButton = box.querySelector('[data-cmd="undo"]');
    this._redoButton = box.querySelector('[data-cmd="redo"]');
    this._resetButton = box.querySelector('[data-cmd="reset"]');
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
    this._optimizerControls(box, de);
    this._layoutFullscreen(box, applyZoom);
    box.addEventListener('click', (ev) => {
      const cmd = ev.target.closest?.('button')?.dataset.cmd;
      if (!cmd) return;
      if (cmd.startsWith('zoom-')) {
        const i = zooms.indexOf(this._zoom), scroller = this._preview.shadowRoot?.getElementById('c');
        const cx = scroller ? (scroller.scrollLeft + scroller.clientWidth / 2) / scroller.scrollWidth : 0.5;
        const cy = scroller ? (scroller.scrollTop + scroller.clientHeight / 2) / scroller.scrollHeight : 0.5;
        this._zoom = cmd === 'zoom-reset' ? 1 : zooms[Math.max(0, Math.min(zooms.length - 1, i + (cmd === 'zoom-in' ? 1 : -1)))];
        applyZoom();
        if (scroller) {
          scroller.scrollLeft = cx * scroller.scrollWidth - scroller.clientWidth / 2;
          scroller.scrollTop = cy * scroller.scrollHeight - scroller.clientHeight / 2;
        }
        this._layoutHighlight();
        if (this._layoutMode === 'pipes') this._pipeControls();
        return;
      }
      const step = { left: [-5, 0], right: [5, 0], up: [0, -5], down: [0, 5] }[cmd];
      if (step && this._selected) {
        const ids = this._layoutIds();
        if (this._layoutLocked(ids)) { const names = LAYOUT_LABELS[de ? 'de' : 'en']; this._layoutMessage((de ? 'Fixiert: ' : 'Locked: ') + ids.filter(id => this._layoutLocked([id])).map(id => names[id] || id).join(', ')); return; }
        const scale = this._fine.checked || ev.shiftKey ? 0.2 : 1, origins = Object.fromEntries(ids.map(id => [id, this._layoutOrigin(id)]));
        this._layoutSet(this._layoutWithDelta(ids, origins, step[0] * scale, step[1] * scale));
      } else if (cmd === 'lock') this._layoutToggleLock();
      else if (cmd === 'reset' && this._config.layout) this._layoutSet(null);
      else if (cmd === 'undo' && this._undo.length) {
        const current = this._config.layout || null;
        if (this._layoutSet(this._undo.at(-1), false)) { this._undo.pop(); this._redo.push(current); this._layoutControls(); }
      } else if (cmd === 'redo' && this._redo.length) {
        const current = this._config.layout || null;
        if (this._layoutSet(this._redo.at(-1), false)) { this._redo.pop(); this._undo.push(current); this._layoutControls(); }
      }
    });
    let dragging = false;
    // Pipe hits and handles consume pointerdown before it reaches the background.
    box.querySelector('.preview').addEventListener('pointerdown', ev => {
      if (this._layoutMode === 'pipes' && this._pipeKey && !this._cancelLayoutDrag && ev.button === 0)
        this._pipeSelect('');
    });
    this._preview.addEventListener('pointermove', (ev) => { if (!dragging) this._preview.style.cursor = this._layoutMode !== 'pipes' && this._layoutHit(ev) ? 'grab' : ''; });
    this._preview.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0 || dragging || this._layoutMode === 'pipes') return;
      const hit = this._layoutHit(ev);
      ev.preventDefault(); ev.stopPropagation();
      if (!hit) return;
      if (ev.ctrlKey || ev.metaKey) {
        this._selection ||= new Set();
        if (this._selection.has(hit.key)) this._selection.delete(hit.key); else this._selection.add(hit.key);
        this._selected = [...this._selection].at(-1) || null; this._layoutControls(); return;
      }
      const wasSelected = this._selection?.has(hit.key), multiple = this._selection?.size > 1;
      if (!wasSelected) this._selection = new Set([hit.key]);
      this._selected = hit.key;
      const ids = this._layoutIds();
      if (this._layoutLocked(ids)) {
        this._layoutControls(); const names = LAYOUT_LABELS[de ? 'de' : 'en'];
        this._layoutMessage((de ? 'Fixiert: ' : 'Locked: ') + ids.filter(id => this._layoutLocked([id]))
          .map(id => names[id] || id).join(', '));
        return;
      }
      const origins = Object.fromEntries(ids.map(id => [id, this._layoutOrigin(id)]));
      const { key, matrix } = hit, origin = this._layoutCurrent(key), startX = ev.clientX, startY = ev.clientY, pointer = ev.pointerId;
      let last = { ...origin }, frame = null, pending = null, moved = false, attempted = null;
      this._snapActive = {};
      try { this._preview.setPointerCapture(pointer); } catch (_) { /* best effort */ }
      dragging = true; this._preview.style.cursor = 'grabbing';
      // Each step redraws the preview; paused flow animations avoid restarts.
      const calm = document.createElement('style');
      calm.textContent = 'svg *{animation:none!important}';
      this._preview.shadowRoot?.appendChild(calm);
      this._layoutControls();
      const paint = () => {
        frame = null; if (!pending) return;
        const fine = pending.fine || this._fine.checked;
        const rawX = (pending.x - startX) / matrix.a, rawY = (pending.y - startY) / matrix.d;
        const grid = fine ? 1 : 5;
        const snap = fine ? { dx:rawX, dy:rawY, guides:[] } : this._layoutSnap(ids, origins, rawX, rawY, matrix);
        let x = origin.x + (snap.guides.some(g => g.axis === 'x') ? snap.dx : Math.round(rawX / grid) * grid);
        let y = origin.y + (snap.guides.some(g => g.axis === 'y') ? snap.dy : Math.round(rawY / grid) * grid);
        pending = null;
        const attempt = `${x},${y},${fine}`;
        if (attempt === attempted) return;
        attempted = attempt;
        if (x === last.x && y === last.y) {
          this._layoutGuides(snap.guides); this._layoutControls(); return;
        }
        const layout = this._layoutWithDelta(ids, origins, x - origin.x, y - origin.y);
        const result = this._layoutProbe(this._layoutConfig(layout), this._showRoutes === false || this._routeDraftInvalid === true);
        if (!result || result.status === 'applied' || result.status === 'none') {
          this._layoutPreview(this._layoutConfig(layout), result, true);
          last = { x, y }; this._layoutGuides(snap.guides);
        } else {
          const detail = result.detail;
          const boxes = ids.map(id => {
            const b = this._preview._drawnModel?.components[id], o = origins[id];
            return b && o ? { x:o.x+x-origin.x+b.bounds.x, y:o.y+y-origin.y+b.bounds.y,
              width:b.bounds.width, height:b.bounds.height } : null;
          });
          if (detail?.a) for (const part of [detail.a, detail.b]) {
            if (ids.includes(part.group)) continue;
            const b = this._preview._drawnModel?.components[part.id];
            if (b) boxes.push({ x:b.origin.x+b.bounds.x, y:b.origin.y+b.bounds.y,
              width:b.bounds.width, height:b.bounds.height });
          }
          this._layoutGuides([], boxes); this._layoutMessage(this._layoutReason(result.code, detail));
        }
      };
      const move = (e) => {
        if (e.pointerId !== pointer) return;
        if (Math.hypot(e.clientX-startX, e.clientY-startY) > 3) moved = true;
        pending = { x: e.clientX, y: e.clientY, fine: e.shiftKey };
        if (frame === null) frame = requestAnimationFrame(paint);
      };
      const finish = (e, commit) => {
        if (e.pointerId !== pointer) return;
        if (frame !== null) cancelAnimationFrame(frame);
        if (commit && Number.isFinite(e.clientX) && Number.isFinite(e.clientY) && (moved || Math.hypot(e.clientX-startX, e.clientY-startY) > 3)) { moved = true; pending = { x:e.clientX, y:e.clientY, fine:e.shiftKey }; }
        if (commit && pending) paint();
        for (const [name, fn] of handlers) this._preview.removeEventListener(name, fn);
        window.removeEventListener('keydown', cancelKey);
        dragging = false; this._cancelLayoutDrag = null; this._preview.style.cursor = 'grab'; calm.remove();
        this._layoutGuides([]); this._snapActive = null;
        if (commit && !moved && wasSelected && multiple) { this._selection = new Set([key]); this._selected = key; }
        if (commit && (last.x !== origin.x || last.y !== origin.y)) this._layoutSet(this._layoutWithDelta(ids, origins, last.x - origin.x, last.y - origin.y));
        else this._layoutPreview();
      };
      this._cancelLayoutDrag = () => finish({ pointerId: pointer }, false);
      const cancelKey = e => { if (e.key === 'Escape') this._cancelLayoutDrag?.(); };
      const handlers = [['pointermove', move], ['pointerup', (e) => finish(e, true)], ['pointercancel', (e) => finish(e, false)], ['lostpointercapture', (e) => finish(e, false)]];
      window.addEventListener('keydown', cancelKey);
      for (const [name, fn] of handlers) this._preview.addEventListener(name, fn);
    }, true);
    // The preview must not open more-info dialogs or toggle devices.
    this._preview.addEventListener('click', (ev) => { ev.stopPropagation(); ev.preventDefault(); }, true);
    this._layoutPreview();
  }

  _fire() {
    this._endOptimization?.();
    const cfg = aufraeumen({ ...this._config });
    // Do not clean up or silently drop invalid user constraints during unrelated edits.
    if (this._routeDraftInvalid) {
      if (this._publishedLayout) cfg.layout = this._publishedLayout; else delete cfg.layout;
    } else if (Object.hasOwn(this._config,'layout')) cfg.layout = this._config.layout;
    // Preserve unknown distributor YAML fields.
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
    this._endOptimization?.();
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
      .layout-editor [hidden]{display:none!important}
      .layout-editor select{max-width:100%;font:inherit;background:var(--card-background-color,#fff);color:inherit;border:1px solid var(--divider-color,#aaa);border-radius:6px;padding:5px}
      .pipe-mode{display:flex;align-items:center;gap:8px;margin-bottom:8px}
      [data-pipe-controls]{display:grid;gap:8px;margin:10px 0}
      [data-pipe-controls] label{display:grid;align-items:center;grid-template-columns:5em minmax(0,1fr)}
      [data-pipe-controls] div{display:flex;gap:6px;flex-wrap:wrap}
      [data-pipe-controls] p{margin:0}.layout-editor [data-cmd=lock]{margin:6px}
      .layout-selection{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.layout-selection label{white-space:nowrap}
      .layout-buttons{display:flex;gap:6px;flex-wrap:wrap}.layout-ports{display:flex;gap:12px;flex-wrap:wrap;margin-top:6px}
      .valve-upper{display:block;margin-top:10px}
      .optimizer{padding-bottom:12px;margin-bottom:12px;border-bottom:1px solid var(--divider-color,#ccc)}
      .optimizer label{display:block;font-size:14px;line-height:1.4;margin-top:8px}
      .optimizer [role=status]{white-space:pre-line;line-height:1.5;font-size:14px;font-variant-numeric:tabular-nums}
      .optimizer [role=status]:not(:empty){margin:10px 0}
      .optimizer [data-optimize],.optimizer [data-optimize-accept]{color:var(--primary-color,#03a9f4)}
      .layout-status{margin:8px 0;min-height:1.4em}
      .preview{user-select:none}.preview>*{display:block;min-width:0}
      .layout-zoom{display:flex;gap:6px;justify-content:flex-end;margin-bottom:6px}.layout-zoom button{padding:4px 10px;min-width:36px}
      .layout-history{display:flex;flex-wrap:wrap;gap:6px}
      .layout-toolbar{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:8px}
      .layout-toolbar .pipe-mode{order:-2;margin:0}
      .layout-toolbar .layout-zoom{margin:0;align-items:center;flex-wrap:wrap}
      [data-cmd=fullscreen]::before{content:'⛶';margin-inline-end:6px}
      .layout-full{position:fixed;inset:0;box-sizing:border-box;width:100%;height:100%;height:100dvh;
        max-width:none;max-height:none;padding:0;margin:0;border:0;color:var(--primary-text-color);
        background:var(--primary-background-color,var(--card-background-color,#fff));font:inherit;overscroll-behavior:contain}
      .layout-full::backdrop{background:var(--primary-background-color,#181818)}
      .layout-full .layout-workspace{display:grid;height:100%;grid-template-columns:minmax(0,1fr) 310px;
        grid-template-rows:auto minmax(0,1fr);grid-template-areas:"tools tools" "schema options"}
      .layout-full .layout-toolbar{grid-area:tools;gap:10px;padding:10px 16px;margin:0;border-bottom:1px solid var(--divider-color,#ccc)}
      .layout-full .layout-history{order:-1}
      .layout-full .preview{grid-area:schema;min-height:0;padding:12px}
      .layout-full .preview>*{height:100%}
      .layout-full .layout-options{grid-area:options;overflow:auto;overscroll-behavior:contain;padding:16px;
        background:var(--card-background-color,#fff);border-inline-start:1px solid var(--divider-color,#ccc)}
      .layout-full .layout-options>label,.layout-full .layout-selection,.layout-full .layout-ports{display:grid;gap:8px;margin:0 0 16px}
      .layout-full .layout-options>label:has(input){display:block}
      .layout-full .layout-ports label,.layout-full [data-pipe-controls] label{display:grid;grid-template-columns:minmax(0,1fr);gap:5px}
      .layout-full .layout-selection label{white-space:normal}
      .layout-full [data-pipe-controls]{margin-top:0;gap:14px}
      .layout-full [data-pipe-controls][data-empty]>:not(:first-child){display:none}
      .layout-full [data-cmd=lock]{margin:0 0 12px}
      .layout-full .layout-status{font-size:14px;line-height:1.45;color:var(--secondary-text-color);margin:14px 0}
      .layout-full [data-cmd=reset]{margin-inline-start:auto}
      .layout-full .layout-buttons{gap:4px}
      .layout-full .layout-buttons button{padding:6px 9px}
      .layout-full [data-cmd=fullscreen]{border-color:var(--primary-color,#0398d4)}
      @media(max-width:760px){
        .layout-full .layout-workspace{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) 32%;
          grid-template-areas:"tools" "schema" "options"}
        .layout-full .layout-toolbar{padding:6px;gap:5px}
        .layout-full .layout-options{border-inline-start:none;border-top:1px solid var(--divider-color,#ccc);padding:10px}
        .layout-full .layout-selection{display:flex}
        .layout-full .preview{padding:4px}
        .layout-full .layout-zoom{flex:1 0 100%;justify-content:flex-start}
        .layout-full [data-cmd=fullscreen]{margin-inline-start:auto}
        .layout-full .layout-history button{padding:5px}
        .layout-full .pipe-mode{font-size:0;gap:0}
        .layout-full .pipe-mode select{font-size:16px}
      }
    </style><div id="w"></div>`;
    const w = root.getElementById('w');
    this._preview = null; this._layoutPreviewKey = null; this._layoutStatus = null;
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
