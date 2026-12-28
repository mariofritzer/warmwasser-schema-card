const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { cardClass } = require('./helpers/legacy-render.cjs');

// Hidden per-card beta: `layout_editor_beta: true` plus `layout: { version: 2 }`.
const Card = cardClass(fs.readFileSync(path.join(__dirname, '../warmwasser-schema-card.js'), 'utf8'));
const hass = { language: 'de', states: {
  'sensor.fm_temp': { state: '40.3' }, 'binary_sensor.fm': { state: 'on' }, 'sensor.ww': { state: '42.8' },
  'sensor.top': { state: '40.5' }, 'sensor.bottom': { state: '36.5' }, 'sensor.wp': { state: '1200' } } };
const config = (extra = {}, typ = 'getrennt') => ({ sprache: 'de', hersteller: 'M-TEC', speicher: { typ },
  fm: { temp: 'sensor.fm_temp', pumpe: 'binary_sensor.fm' },
  fuehler: [{ name: 'Warmwasser', entity: 'sensor.ww', hoehe: 20 }, { name: 'Puffer oben', entity: 'sensor.top', hoehe: 68 }, { name: 'Puffer unten', entity: 'sensor.bottom', hoehe: 90 }],
  ...extra });
// Canonical origins: fm (340,14), hot-tank and tank (72,14), buffer-tank (72,203) at 50 % split.
const at = (components, ports) => ({ layout_editor_beta: true, layout: { version: 2, components, ...(ports ? { ports } : {}) } });
// Objects come from the vm realm; compare plain data.
const plain = (value) => JSON.parse(JSON.stringify(value));
function render(cfg) {
  const card = new Card(); card.setConfig(cfg); card._hass = hass;
  const html = card._renderWithLayout();
  return { card, html };
}

test('the model declares left and right sides only for proven ports', () => {
  const { card } = render(config());
  const m = card._baseModel;
  assert.deepEqual(Object.keys(m.components.fm.ports.supply.sides).sort(), ['left', 'right']);
  assert.equal(m.components.fm.ports.supply.side, 'left');
  assert.equal(m.components['hot-tank'].ports['fm-supply'].side, 'right');
  assert.equal(m.components.fm.ports['cold-water'].sides, undefined);
  const single = render(config({}, 'schicht')).card._baseModel;
  assert.equal(single.components.tank.ports['fm-return'].sides, undefined);   // bottom connector stays fixed
  assert.ok(single.components.fm.ports.return.sides.left);
});

test('without the beta option a saved layout is ignored byte for byte', () => {
  const standard = render(config()).html;
  const saved = render({ ...config(), layout: { version: 2, components: { fm: { x: 380, y: 74 } } } });
  assert.equal(saved.html, standard);
  assert.equal(saved.card._layoutResult, null);
});

test('beta option without layout or with canonical positions renders the standard diagram', () => {
  const standard = render(config()).html;
  assert.equal(render(config({ layout_editor_beta: true })).html, standard);
  const same = render(config(at({ fm: { x: 340, y: 14 } })));
  assert.equal(same.html, standard);
  assert.equal(same.card._layoutResult.status, 'none');
});

test('a valid layout moves components, routes pipes and moves the legend with the module', () => {
  const { card, html } = render(config(at({ fm: { x: 380, y: 74 }, 'buffer-tank': { x: 222, y: 203 } })));
  assert.equal(card._layoutResult.status, 'applied');
  assert.deepEqual(plain(card._drawnModel.components.fm.origin), { x: 380, y: 74 });
  assert.equal(card._drawnModel.components['buffer-tank'].origin.x, 222);
  // Sensors and feet follow their tank.
  assert.equal(card._drawnModel.components['sensor-1'].origin.x, 152);
  assert.equal(card._drawnModel.components['tank-feet'].origin.x, 243);
  assert.match(html, /<text x="445" y="182"[^>]*>SPEICHER<\/text>/);
  assert.doesNotMatch(html, /layout-note/);
});

test('a single tank moves by its model id', () => {
  const { card } = render(config(at({ tank: { x: 32, y: 14 }, fm: { x: 360, y: 54 } }), 'schicht'));
  assert.equal(card._layoutResult.status, 'applied');
  assert.equal(card._drawnModel.components.tank.origin.x, 32);
});

test('overlapping components fall back to the standard diagram with a notice', () => {
  const standard = render(config()).html;
  const { card, html } = render(config(at({ fm: { x: 40, y: 74 } })));
  assert.equal(card._layoutResult.status, 'unsupported');
  assert.equal(card._layoutResult.code, 'collision');
  // The overlapping parts are named for the editor message.
  assert.deepEqual(plain(card._layoutResult.detail.a.group === 'fm' ? card._layoutResult.detail.b : card._layoutResult.detail.a).group, 'hot-tank');
  assert.ok(html.startsWith(standard));
  assert.match(html, /class="layout-note"/);
});

test('buffer sensor plates may not overlap the hot-water tank', () => {
  const { card } = render(config(at({ 'buffer-tank': { x: 132, y: 53 } })));
  assert.equal(card._layoutResult.code, 'collision');
});

test('a module above the tank can use the left face of both components', () => {
  const m = reloadLayout(config(at({ fm: { x: 0, y: -120 } })));
  assert.equal(m.components.fm.ports.supply.side, 'left');
  assert.equal(m.components['hot-tank'].ports['fm-return'].side, 'left');
  assert.ok(m.layoutRoutes['fm-return'].points[1].x < m.layoutRoutes['fm-supply'].points[1].x);
});

test('pinned opposing ports without a clear route fall back instead of throwing', () => {
  const left = { mode: 'manual', side: 'left' }, right = { mode: 'manual', side: 'right' };
  const { card, html } = render(config(at({ fm: { x: 0, y: -120 } }, {
    'fm.supply': right, 'fm.return': right, 'hot-tank.fm-supply': left, 'hot-tank.fm-return': left
  })));
  assert.equal(card._layoutResult.status, 'unsupported');
  assert.notEqual(card._layoutResult.code, 'collision');
  assert.match(html, /class="layout-note"/);
});

test('V1 layouts are rejected with an explanation', () => {
  const { card, html } = render(config({ layout_editor_beta: true, layout: { version: 1, fm: { x: 40, y: 60 } } }));
  assert.deepEqual(plain(card._layoutResult), { status: 'invalid', code: 'legacy-version' });
  assert.match(html, /das alte Format \(Version 1\)/);
});

test('invalid entries, versions, ranges and configurations are reported', () => {
  const code = (layout, extra = {}) => render(config({ layout_editor_beta: true, layout, ...extra })).card._layoutResult.code;
  assert.equal(code({ version: 3 }), 'unsupported-version');
  assert.equal(code({ version: 2, extra: {} }), 'invalid-layout');
  assert.equal(code({ version: 2, components: { pump: { x: 1, y: 1 } } }), 'unknown-id');
  assert.equal(code({ version: 2, components: { fm: { x: 'a', y: 1 } } }), 'invalid-position');
  assert.equal(code({ version: 2, components: { fm: { x: 9000, y: 14 } } }), 'out-of-range');
  assert.equal(code({ version: 2, components: { 'sensor-0': { x: 2, y: 80 } } }), 'unsupported-configuration');
  assert.equal(code({ version: 2, ports: { 'fm.cold-water': { mode: 'auto' } } }), 'unknown-port');
  assert.equal(code({ version: 2, ports: { 'fm.supply': { mode: 'manual', side: 'top' } } }), 'invalid-side');
  assert.equal(code({ version: 2, ports: { 'fm.supply': { mode: 'fixed' } } }), 'invalid-mode');
});

test('a long live value fits the display without moving the module', () => {
  const card = new Card(); card.setConfig(config(at({ fm: { x: 380, y: 74 } })));
  card._hass = { ...hass, states: { ...hass.states, 'sensor.fm_temp': { state: '123456.789' } } };
  assert.match(card._renderWithLayout(), /textLength="46" lengthAdjust="spacingAndGlyphs"/);
  assert.equal(card._layoutResult.status, 'applied');
  assert.equal(card._drawnModel.components.fm.origin.x, 380);
  card._hass = hass;
  card._renderWithLayout();
  assert.equal(card._layoutResult.status, 'applied');
});

test('the module can move to the left of the tanks; auto ports face each other', () => {
  const { card, html } = render(config(at({ fm: { x: -200, y: 14 } })));
  assert.equal(card._layoutResult.status, 'applied');
  const m = card._drawnModel;
  for (const name of ['fm-supply', 'fm-return']) assert.equal(m.components['hot-tank'].ports[name].side, 'left');
  for (const name of ['supply', 'return']) assert.equal(m.components.fm.ports[name].direction, 'right');
  // The drawing fits its content instead of growing by the full offset.
  const [x, , width] = html.match(/<svg viewBox="([^"]+)"/)[1].split(' ').map(Number);
  assert.ok(x > -260 && width < 560, `viewBox ${x} ${width}`);
});

test('a manual port side is kept even when auto would choose the other side', () => {
  const { card } = render(config(at({}, { 'fm.supply': { mode: 'manual', side: 'left' }, 'fm.return': { mode: 'auto' } })));
  assert.equal(card._layoutResult.status, 'applied');
  assert.equal(card._drawnModel.components.fm.ports.supply.side, 'left');
  // Auto may not override a manual side; such a layout is either drawn with it or rejected.
  const forced = render(config(at({ fm: { x: -200, y: 14 } }, { 'hot-tank.fm-supply': { mode: 'manual', side: 'right' } })));
  if (forced.card._layoutResult.status === 'applied') assert.equal(forced.card._drawnModel.components['hot-tank'].ports['fm-supply'].side, 'right');
  else assert.equal(forced.card._layoutResult.status, 'unsupported');
});

test('stacked FM and hot tank use short right lanes with one supply bridge, including after reload', () => {
  const components = { wp: { x: -300, y: 150 }, fm: { x: 337, y: 33 },
    'hot-tank': { x: 317, y: 263 }, 'buffer-tank': { x: 22, y: 263 } };
  const right = { mode: 'manual', side: 'right' };
  for (const pinned of [false, true]) for (const moved of [false, true]) {
    const cfg = withSupplyValve(components, { typ: 'sole', quelle_ein: 'sensor.ein', quelle_aus: 'sensor.aus' });
    if (pinned) cfg.layout.ports = { 'fm.supply': right, 'fm.return': right };
    if (moved) cfg.layout.routes = { version: 1, connections: {
      'fm-return': { constraints: [{ kind: 'segment', from: { x: 535, y: 109 }, to: { x: 535, y: 398 } }] }
    } };
    const m = reloadLayout(cfg);
    assert.equal(m.connections['wp-upper-supply'].from, 'valve.upper');
    assert.equal(m.layoutRoutes['wp-upper-supply'].crossings.length, 0);
    const supply = m.layoutRoutes['fm-supply'], ret = m.layoutRoutes['fm-return'];
    for (const name of ['supply', 'return']) {
      assert.equal(m.components.fm.ports[name].side, 'right');
      assert.equal(m.components['hot-tank'].ports['fm-' + name].side, 'right');
    }
    for (const { points } of [supply, ret]) {
      assert.equal(points.length, 4);
      assert.equal(points[0].y, points[1].y);
      assert.equal(points[1].x, points[2].x);
      assert.equal(points[2].y, points[3].y);
      assert.ok(points[1].x > Math.max(points[0].x, points[3].x));
    }
    assert.ok(supply.points[1].x < ret.points[1].x);
    if (moved) assert.equal(ret.points[1].x, 535);
    else assert.ok(ret.points[1].x - ret.points[0].x <= 50);
    assert.deepEqual(plain(supply.crossings), [{
      point: { x: supply.points[1].x, y: ret.points[0].y }, otherId: 'fm-return', bridge: true
    }]);
    assert.equal(ret.crossings.length, 1);
    assert.equal(ret.crossings[0].bridge, false);
  }
});

test('tanks below the module route both pipes without contact', () => {
  const { card } = render(config(at({ 'hot-tank': { x: -8, y: 114 }, 'buffer-tank': { x: -8, y: 303 } })));
  assert.equal(card._layoutResult.status, 'applied');
  assert.equal(card._drawnModel.components['hot-tank'].ports['fm-supply'].side, 'right');
});

test('sensor plates move to the tank side away from the module', () => {
  const { card, html } = render(config(at({ fm: { x: 125, y: 259 }, 'hot-tank': { x: 422, y: 84 }, 'buffer-tank': { x: 487, y: 353 } })));
  assert.equal(card._layoutResult.status, 'applied');
  const m = card._drawnModel;
  assert.equal(m.fmLeft, true);
  for (const id of ['sensor-0', 'sensor-1', 'sensor-2']) assert.equal(m.components[id].side, 'right');
  // Right-hand plate recipe: line from the tank edge, plate to its right.
  assert.match(html, /<line x1="202" y1="102" x2="214"/);
});

test('a module directly below the tank keeps the shorter side variant', () => {
  const { card } = render(config(at({ fm: { x: 260, y: 269 }, 'hot-tank': { x: 457, y: 79 }, 'buffer-tank': { x: 502, y: 353 } })));
  assert.equal(card._layoutResult.status, 'applied');
  assert.equal(card._drawnModel.fmLeft, true);
});

// Simple air-source heat pump: canonical wp (330,150), valve (228,268.5) at 50 % split.
const withWp = (components) => config({ wp: { leistung: 'sensor.wp' }, ...at(components) });

test('an air heat pump and its valve are movable; the meter follows the supply', () => {
  for (const [id, x, y] of [['wp', 450, 270], ['valve', 228, 428]]) assert.equal(render(withWp({ [id]: { x, y } })).card._layoutResult.status, 'applied', id);
  const meter = render(config({ wp: { leistung: 'sensor.wp', wmz: 'sensor.wp' }, ...at({ wp: { x: 450, y: 270 } }) }));
  assert.equal(meter.card._layoutResult.status, 'applied');
  assert.ok(meter.card._drawnModel.connections['wp-upper-supply'].via.includes('wp-meter-point'));
});

test('moving the heat pump routes all primary pipes with bridges where they cross', () => {
  const { card, html } = render(withWp({ wp: { x: 450, y: 270 } }));
  assert.equal(card._layoutResult.status, 'applied');
  assert.equal(Object.keys(card._drawnModel.layoutRoutes).length, 7);
  assert.match(html, /A6 6 0 0 [01]/);   // bridge arcs
});

test('the valve turns to face a heat pump on its left', () => {
  // Valve right of the heat pump: its side port faces left, the motor moves right.
  const { card, html } = render(withWp({ valve: { x: 380, y: 320 }, wp: { x: 330, y: 420 } }));
  assert.equal(card._layoutResult.status, 'applied');
  const v = card._drawnModel.components.valve;
  assert.equal(v.ports.wp.side, 'left');
  assert.equal(v.ports.upper.x, v.bounds.width - 34);
  const vx = v.origin.x + v.bounds.width - 34;
  assert.ok(html.includes(`<rect x="${vx + 18}" `), 'motor drawn on the right');
});

test('the valve symbol is mirrored together with its ports', () => {
  const { card } = render(withWp({}));
  const m = card._baseModel, v = m.components.valve;
  assert.equal(v.ports.wp.side, 'right');
  assert.deepEqual(plain(Object.keys(v.ports.wp.sides).sort()), ['left', 'right']);
  assert.equal(v.ports.wp.sides.left.x, 0);
  assert.equal(v.ports.wp.sides.left.siblings.upper, v.bounds.width - v.ports.upper.x);
  assert.equal(m.components.wp.ports['upper-supply'].sides, undefined);   // the top connector stays fixed
});

test('moving the valve down keeps the module pipes on the facing sides', () => {
  const { card } = render(withWp({ valve: { x: 228, y: 428 } }));
  assert.equal(card._layoutResult.status, 'applied');
  assert.equal(card._drawnModel.fmLeft, false);
  assert.equal(card._drawnModel.components['hot-tank'].ports['fm-supply'].side, 'right');
});

// Heaters belong to their tank; only the terminal box protrudes on the right.
const withHeaters = (extra, components) => config({ heizstab_oben: { leistung: 'sensor.wp' }, heizstab_unten: { leistung: 'sensor.wp' }, ...extra, ...at(components) });

test('cards with heaters are movable and heaters follow their tank', () => {
  const { card, html } = render(withHeaters({}, { 'hot-tank': { x: 32, y: 14 }, fm: { x: 380, y: 54 } }));
  assert.equal(card._layoutResult.status, 'applied');
  const m = card._drawnModel;
  assert.equal(m.components['upper-heater'].origin.x, 66);
  assert.ok(m.components['upper-heater'].routingAreas.length === 1);
  assert.match(html, /Heizstab oben/);
  const wp = render(withHeaters({ wp: { leistung: 'sensor.wp' } }, { wp: { x: 450, y: 270 } }));
  assert.equal(wp.card._layoutResult.status, 'applied');
});

test('a tank with a heater keeps its sensor plates on the left', () => {
  const { card } = render(withHeaters({}, { fm: { x: -200, y: 14 } }));
  assert.equal(card._layoutResult.status, 'applied');
  assert.equal(card._drawnModel.components['hot-tank'].ports['fm-supply'].side, 'left');
  for (const id of ['sensor-0', 'sensor-1', 'sensor-2']) assert.notEqual(card._drawnModel.components[id].side, 'right');
});

test('pipes keep clear of the heater terminal box', () => {
  const { card } = render(withHeaters({ wp: { leistung: 'sensor.wp' } }, { wp: { x: 450, y: 270 } }));
  const m = card._drawnModel, h = m.components['upper-heater'], area = h.routingAreas[0];
  const box = { x: h.origin.x + area.x, y: h.origin.y + area.y, width: area.width, height: area.height };
  for (const route of Object.values(m.layoutRoutes)) for (let i = 1; i < route.points.length; i++) {
    const a = route.points[i - 1], b = route.points[i];
    const hit = Math.max(a.x, b.x) >= box.x - 5 && Math.min(a.x, b.x) <= box.x + box.width + 5 && Math.max(a.y, b.y) >= box.y - 5 && Math.min(a.y, b.y) <= box.y + box.height + 5;
    assert.ok(!hit, `segment ${JSON.stringify([a, b])} touches the heater terminal`);
  }
});

test('without its own position the valve follows the heat pump to the tank-facing side', () => {
  const left = render(withWp({ wp: { x: -260, y: 150 } }));
  assert.equal(left.card._layoutResult.status, 'applied');
  const m = left.card._drawnModel, pump = m.components.wp, valve = m.components.valve;
  assert.ok(valve.origin.x > pump.origin.x + pump.bounds.width, 'valve right of a heat pump on the left');
  assert.equal(valve.origin.y, valve.baseOrigin.y);
  assert.equal(valve.ports.wp.side, 'left');
  // An explicit valve position wins.
  const fixed = render(withWp({ wp: { x: 450, y: 270 }, valve: { x: 228, y: 428 } }));
  assert.deepEqual(plain(fixed.card._drawnModel.components.valve.origin), { x: 228, y: 428 });
});

test('a collision names the overlapping parts', () => {
  // Heat pump left of the buffer with the valve pinned right: the buffer's
  // sensor plates move right onto the valve.
  const { card } = render(withWp({ wp: { x: -200, y: 200 }, valve: { x: 228, y: 268 } }));
  assert.equal(card._layoutResult.code, 'collision');
  const parts = [card._layoutResult.detail.a, card._layoutResult.detail.b].map((p) => p.id).sort();
  assert.deepEqual(plain(parts), ['sensor-1', 'valve']);
});

// Brine and water heat pumps with a heat source. Canonical: heat pump (330,150),
// heat source (382,404); its pipes leave the heat pump at the bottom.
const withSource = (typ, components, wp = {}) => config({ wp: { leistung: 'sensor.wp', typ, quelle_ein: 'sensor.fm_temp', quelle_aus: 'sensor.fm_temp', ...wp }, ...at(components) });

test('brine and water heat pumps offer the heat source; air heat pumps do not', () => {
  for (const typ of ['sole', 'wasser']) {
    const { card } = render(withSource(typ, { 'heat-source': { x: 560, y: 330 } }));
    assert.equal(card._layoutResult.status, 'applied', typ);
    assert.deepEqual(plain(card._drawnModel.components['heat-source'].origin), { x: 560, y: 330 });
  }
  assert.equal(render(withWp({ 'heat-source': { x: 560, y: 330 } })).card._layoutResult.code, 'unknown-id');
  const meter = render(withSource('sole', { wp: { x: 450, y: 270 } }, { wmz: 'sensor.wp' }));
  assert.equal(meter.card._layoutResult.status, 'applied');
  assert.ok(meter.card._drawnModel.connections['wp-upper-supply'].via.includes('wp-meter-point'));
});

test('without its own position the heat source follows the heat pump and its pipes run straight', () => {
  for (const typ of ['sole', 'wasser']) {
    const { card } = render(withSource(typ, { wp: { x: 450, y: 270 } }));
    assert.equal(card._layoutResult.status, 'applied', typ);
    const m = card._drawnModel;
    assert.deepEqual(plain(m.components['heat-source'].origin), { x: 502, y: 524 });
    // Nine pipes: two for the module, five for the heat pump, two for the source.
    assert.equal(Object.keys(m.layoutRoutes).length, 9);
    for (const id of ['source-in', 'source-out']) {
      const route = m.layoutRoutes[id];
      assert.equal(route.status, 'routed');
      assert.ok(route.points.every((point) => point.x === route.points[0].x), `${typ} ${id} is a straight vertical line`);
    }
  }
});

test('brine draws the ground loop, well water reverses the flow animation', () => {
  const sole = render(withSource('sole', { wp: { x: 450, y: 270 } }));
  // The loop joins the source ports (520,660) and (550,660) and dips by 12 units.
  assert.ok(sole.html.includes('M520 660Q520 672 535 672Q550 672 550 660'), 'ground loop');
  assert.ok(!sole.html.includes('animation-direction:reverse'));
  const water = render(withSource('wasser', { wp: { x: 450, y: 270 } }));
  assert.ok(!water.html.includes('M520 660Q520 672'));
  assert.ok(water.html.includes('animation-direction:reverse'), 'well water flows against the connection direction');
});

test('an explicit heat source position wins and the pipes route around the heat pump', () => {
  const { card } = render(withSource('wasser', { 'heat-source': { x: 560, y: 330 } }));
  assert.equal(card._layoutResult.status, 'applied');
  assert.ok(card._drawnModel.layoutRoutes['source-in'].points.length > 2);
  assert.deepEqual(plain(card._drawnModel.components.wp.origin), { x: 330, y: 150 });
});

test('the heat pump and its source can move to the left of the tanks', () => {
  for (const typ of ['sole', 'wasser']) {
    const { card } = render(withSource(typ, { wp: { x: -260, y: 150 } }));
    assert.equal(card._layoutResult.status, 'applied', typ);
    const m = card._drawnModel;
    assert.equal(m.components['heat-source'].origin.x, -208);
    assert.equal(m.components.valve.ports.wp.side, 'left');
  }
});

test('an overlap with the heat source names it', () => {
  const { card } = render(withSource('sole', { 'buffer-tank': { x: 382, y: 390 } }));
  assert.equal(card._layoutResult.code, 'collision');
  const ids = [card._layoutResult.detail.a.id, card._layoutResult.detail.b.id];
  assert.ok(ids.includes('heat-source'), JSON.stringify(plain(ids)));
});

test('cards with a source but without layout are drawn as before', () => {
  const standard = render(config({ wp: { leistung: 'sensor.wp', typ: 'sole', quelle_ein: 'sensor.fm_temp' } })).html;
  assert.equal(render(config({ wp: { leistung: 'sensor.wp', typ: 'sole', quelle_ein: 'sensor.fm_temp' }, layout_editor_beta: true })).html, standard);
  assert.match(standard, /V381A9 9 0 0 1 400 399/);   // the fixed legacy source pipe
});
// Diverter valve in the supply: the heat pump feeds the valve (wp-valve-supply).
const withSupplyValve = (components, wp = {}) => config({ wp: { leistung: 'sensor.wp', ventil_position: 'vorlauf', ...wp }, ...at(components) });
test('the valve in the supply is routed with combined returns through a moved tee', () => {
  for (const [x, y] of [[500, 150], [-215, 150]]) {
    const { card, html } = render(withSupplyValve({ wp: { x, y } }));
    assert.equal(card._layoutResult.status, 'applied', `${x},${y}`);
    const m = card._drawnModel, tee = m.junctions['return-junction'], port = m.components.wp.ports.return;
    assert.deepEqual(Object.keys(m.layoutRoutes).sort(), ['fm-return', 'fm-supply', 'wp-lower-return', 'wp-lower-supply', 'wp-return', 'wp-upper-return', 'wp-upper-supply', 'wp-valve-supply']);
    // The tee sits on the heat pump's return side, 40 to 60 units in front of it.
    const gap = (m.components.wp.origin.x + port.x - tee.x) * (port.direction === 'left' ? 1 : -1);
    assert.ok(gap >= 40 && gap <= 60, `gap ${gap}`);
    for (const id of ['wp-upper-return', 'wp-lower-return']) assert.deepEqual(plain(m.layoutRoutes[id].points.at(-1)), { x: tee.x, y: tee.y });
    assert.deepEqual(plain(m.layoutRoutes['wp-return'].points[0]), { x: tee.x, y: tee.y });
    assert.ok(html.includes(`cx="${tee.x}" cy="${tee.y}"`), 'tee drawn at the moved junction');
    // In line with the return port: the pipe to the heat pump is straight.
    assert.ok(m.layoutRoutes['wp-return'].points.every((p) => p.y === tee.y));
    // The valve is fed straight from the side outlet, not over the top.
    assert.equal(m.connections['wp-valve-supply'].from, 'wp.valve-supply');
    assert.ok(m.layoutRoutes['wp-valve-supply'].points.every((p) => p.y === m.layoutRoutes['wp-valve-supply'].points[0].y));
  }
});
test('a valid long return around other components survives a reload', () => {
  // Heat pump close to the tanks: only one pipe fits between valve and tanks.
  const model = reloadLayout(withSupplyValve({ wp: { x: -175, y: 150 } }));
  const points = model.layoutRoutes['wp-upper-return'].points;
  const dist = (a,b) => Math.abs(a.x-b.x) + Math.abs(a.y-b.y);
  const length = points.slice(1).reduce((sum,p,i) => sum + dist(points[i],p), 0);
  assert.ok(length - dist(points[0],points.at(-1)) > 400, 'exceeds the former cutoff');
});
test('the valve in the supply is routed with separate returns and with a brine source', () => {
  assert.equal(render(withSupplyValve({ wp: { x: 500, y: 150 } }, { ruecklauf_anbindung: 'getrennt' })).card._layoutResult.status, 'applied');
  const { card } = render(withSupplyValve({ wp: { x: -215, y: 150 } }, { typ: 'sole', quelle_ein: 'sensor.fm_temp', quelle_aus: 'sensor.fm_temp' }));
  assert.equal(card._layoutResult.status, 'applied');
  assert.equal(Object.keys(card._drawnModel.layoutRoutes).length, 10);
});
test('cards with the valve in the supply but without layout are drawn as before', () => {
  const cfg = config({ wp: { leistung: 'sensor.wp', ventil_position: 'vorlauf' } });
  assert.equal(render({ ...cfg, layout_editor_beta: true }).html, render(cfg).html);
  assert.ok(render(cfg).html.includes('M310 '), 'legacy combined return');
});
test('components may be parked far out while rearranging', () => {
  // The bound is absolute (±5000), not relative to the standard position (340,14).
  const { card } = render(config(at({ fm: { x: 2500, y: 14 } })));
  assert.equal(card._layoutResult.status, 'applied');
  assert.equal(render(config(at({ fm: { x: 5001, y: 14 } }))).card._layoutResult.code, 'out-of-range');
  assert.equal(render(config(at({ fm: { x: 340, y: -5001 } }))).card._layoutResult.code, 'out-of-range');
});
test('side-by-side tanks use the cheaper supply outlet order in either direction', () => {
  for (const right of [false, true]) {
    const cfg = withSupplyValve({ wp: { x: -300, y: 150 }, valve: { x: -140, y: 213 },
      'hot-tank': { x: right ? 317 : 22, y: 263 }, 'buffer-tank': { x: right ? 22 : 317, y: 263 } });
    delete cfg.fm;
    const m = reloadLayout(cfg);
    assert.equal(m.connections['wp-upper-supply'].from, right ? 'valve.upper' : 'valve.lower');
    assert.equal(m.connections['wp-lower-supply'].from, right ? 'valve.lower' : 'valve.upper');
    assert.equal(m.layoutRoutes['wp-upper-supply'].crossings.length, 0);
    assert.equal(m.layoutRoutes['wp-lower-supply'].crossings.length, 0);
    assert.deepEqual(plain(m.components.valve.origin), cfg.layout.components.valve);
  }
});

test('outlet override preserves the charged tank, flow animation and valve indicator', () => {
  const cfg = withSupplyValve({ wp: { x: -300, y: 150 }, fm: { x: 337, y: 33 },
    'hot-tank': { x: 317, y: 263 }, 'buffer-tank': { x: 22, y: 263 } },
    { typ: 'sole', quelle_ein: 'sensor.ein', quelle_aus: 'sensor.aus', ventil: 'binary_sensor.fm', betrieb: 'binary_sensor.fm' });
  for (const upper of ['auto','buffer-tank','hot-tank']) {
    cfg.layout.valve_upper = upper;
    const m = reloadLayout(cfg);
    const top = upper !== 'buffer-tank';
    assert.equal(m.connections['wp-upper-supply'].from, top ? 'valve.upper' : 'valve.lower');
    assert.equal(m.connections['wp-upper-supply'].to, 'hot-tank.wp-supply');
    assert.equal(m.connections['wp-lower-supply'].from, top ? 'valve.lower' : 'valve.upper');
    assert.equal(m.connections['wp-lower-supply'].to, 'buffer-tank.lower-supply');
    for (const invert of [false, true]) {
      const {html} = render({...cfg, wp:{...cfg.wp, ventil_invertieren:invert}});
      const flowing = id => html.includes('d="' + m.layoutRoutes[id].path + '" class="w3"');
      assert.equal(flowing('wp-upper-supply'), !invert);
      assert.equal(flowing('wp-lower-supply'), invert);
      const y = top !== invert ? 213 : 241;
      assert.match(html, new RegExp('d="M-134 ' + y + 'H-116L-125 227Z" fill="[^"]+" fill-opacity="0.9"'));
    }
  }
});

test('return inlets use the cheaper order beside the brine pump and respect a manual top connection', () => {
  const cfg = withWp({ wp:{x:-300,y:150}, fm:{x:337,y:33},
    'hot-tank':{x:317,y:263}, 'buffer-tank':{x:22,y:263} });
  Object.assign(cfg.wp, {typ:'sole', quelle_ein:'sensor.ein', quelle_aus:'sensor.aus',
    ventil:'binary_sensor.fm', betrieb:'binary_sensor.fm'});
  for (const upper of ['auto','hot-tank','buffer-tank']) {
    cfg.layout.valve_upper = upper;
    const m = reloadLayout(cfg), hotTop = upper === 'hot-tank';
    assert.equal(m.connections['wp-upper-return'].to, hotTop ? 'valve.upper' : 'valve.lower');
    assert.equal(m.connections['wp-lower-return'].to, hotTop ? 'valve.lower' : 'valve.upper');
    assert.equal(m.connections['wp-upper-return'].from, 'hot-tank.wp-return');
    assert.equal(m.connections['wp-lower-return'].from, 'buffer-tank.lower-return');
    assert.equal(m.connections['wp-valve-return'].from, 'valve.wp');
    assert.equal(m.connections['wp-upper-supply'].from, 'wp.upper-supply');
    if (!hotTop) assert.equal(m.layoutRoutes['wp-upper-return'].crossings.length, 0);
    for (const invert of [true,false]) {
      const {html} = render({...cfg, wp:{...cfg.wp,ventil_invertieren:invert}});
      const flowing = id => html.includes('d="' + m.layoutRoutes[id].path + '" class="w3"');
      assert.equal(flowing('wp-upper-return'), !invert);
      assert.equal(flowing('wp-lower-return'), invert);
      const {x,y} = m.layoutRoutes[invert ? 'wp-lower-return' : 'wp-upper-return'].points.at(-1);
      assert.match(html, new RegExp('d="M'+(x-9)+' '+y+'H'+(x+9)+'L'+x+' [^"]+Z" fill="[^"]+" fill-opacity="0.9"'));
    }
  }
  cfg.wp.wmz = 'sensor.wp';
  cfg.layout.valve_upper = 'auto';
  const metered = reloadLayout(cfg);
  assert.deepEqual(plain(metered.connections['wp-upper-supply'].via), ['wp-meter-point']);
});

test('manual inlet assignment preserves pinned valve and tank-specific return waypoint', () => {
  const cfg = withWp({ wp:{x:-300,y:150}, valve:{x:-127,y:310}, fm:{x:337,y:33},
    'hot-tank':{x:317,y:263}, 'buffer-tank':{x:22,y:263} });
  cfg.layout.routes = {version:1,connections:{'wp-upper-return':{
    anchors:['hot-tank.wp-return','valve.upper'],constraints:[{kind:'point',x:200,y:412}]}}};
  for (const upper of ['hot-tank','buffer-tank']) {
    cfg.layout.valve_upper = upper;
    const m = reloadLayout(cfg);
    assert.deepEqual(plain(m.components.valve.origin),cfg.layout.components.valve);
    assert.equal(m.connections['wp-upper-return'].to, upper === 'hot-tank' ? 'valve.upper' : 'valve.lower');
    assert.ok(m.layoutRoutes['wp-upper-return'].points.some((b,i,ps) =>
      i && b.y===412 && ps[i-1].y===412 && b.x<=200 && ps[i-1].x>=200));
  }
});

test('upper connection is limited to two tanks with a valve and works without component positions', () => {
  const cfg = withSupplyValve({});
  cfg.layout.valve_upper = 'hot-tank';
  assert.equal(render(cfg).card._layoutResult.status, 'applied');
  for (const upper of ['hot-tank','buffer-tank']) {
    const m = reloadLayout({...cfg, wp:{leistung:'sensor.wp'}, layout:{version:2,valve_upper:upper}});
    assert.equal(m.connections['wp-upper-return'].to, upper === 'hot-tank' ? 'valve.upper' : 'valve.lower');
  }
  assert.equal(render({...cfg, wp:undefined}).card._layoutResult.code, 'invalid-layout');
  assert.equal(render({...cfg, speicher:{typ:'schicht'}}).card._layoutResult.code, 'invalid-layout');
  cfg.layout.valve_upper = 'left';
  assert.equal(render(cfg).card._layoutResult.code, 'invalid-layout');
  cfg.layout.valve_upper = 'auto';
  assert.equal(render(cfg).card._layoutResult.status, 'none');
});

test('a buffer above the hot-water tank takes the valve outlet on top', () => {
  const layout = { wp: { x: -175, y: 150 }, 'buffer-tank': { x: 120, y: -40 }, 'hot-tank': { x: 380, y: 260 }, fm: { x: 620, y: 200 } };
  const { card } = render(withSupplyValve(layout, { ventil: 'sensor.top' }));
  assert.equal(card._layoutResult.status, 'applied');
  const m = card._drawnModel;
  assert.equal(m.valveSwapped, true);
  assert.equal(m.connections['wp-lower-supply'].from, 'valve.upper');
  // Straight up to the buffer height, one bend into its port.
  assert.equal(m.layoutRoutes['wp-lower-supply'].points.length, 5);
  // The standard arrangement keeps the upper outlet for the hot-water tank.
  assert.equal(render(withSupplyValve({ wp: { x: 500, y: 150 } })).card._drawnModel.valveSwapped, undefined);
});

// A shared tank has a bottom FM return, crossing the heat pump pipes.
for (const typ of ['schicht', 'trennblech']) for (const pump of ['luft', 'sole']) {
  test(`supply valve: moving the pump or FM alone keeps a short bottom return (${typ}, ${pump})`, () => {
    const wp = { typ: pump, ventil_position: 'vorlauf', leistung: 'sensor.wp',
      ...(pump === 'sole' ? { quelle_ein: 'sensor.top', quelle_aus: 'sensor.bottom' } : {}) };
    for (const [id, position] of [['wp', { x: 370, y: 150 }], ['fm', { x: 340, y: -26 }]]) {
      const { card } = render(config({ wp, ...at({ [id]: position }) }, typ));
      assert.equal(card._layoutResult.status, 'applied', id);
      const m = card._drawnModel;
      assert.deepEqual(plain(m.components[id].origin), position);
      assert.ok(m.layoutRoutes['fm-return'].points.every(p => p.x >= m.components.tank.origin.x && p.y >= 0));
      assert.deepEqual(plain(m.layoutRoutes['wp-upper-return'].points.at(-1)),
        plain(m.layoutRoutes['wp-return'].points[0]));
    }
  });
}

test('lowering a brine pump beside a stratified tank keeps the FM return on the near side', () => {
  const steps = Array.from({ length: 32 }, (_, i) => 155 + 5 * i);
  let previous;
  for (const [ventil_position, positions] of [['vorlauf', [170, 190]], ['ruecklauf', steps]]) for (const y of positions) {
    const wp = { typ: 'sole', ventil_position, quelle_ein: 'sensor.top', quelle_aus: 'sensor.bottom' };
    const cfg = withHeaters({ wp, speicher: { typ: 'schicht' } }, { wp: { x: 330, y } });
    const { card } = render(cfg);
    assert.equal(card._layoutResult.status, 'applied', `${ventil_position} y=${y}`);
    const m = card._drawnModel;
    const points = m.layoutRoutes['fm-return'].points;
    assert.equal(m.components.wp.origin.y, y);
    if (ventil_position === 'ruecklauf') {
      assert.equal(m.components['heat-source'].origin.y, y + 254);
      assert.equal(Object.keys(m.layoutRoutes).length, 9);
      if (previous) assert.deepEqual(plain(points), previous, 'FM route stays stable while lowering the pump');
      previous = plain(points);
    }
    for (let i = 1; i < points.length; i++) {
      assert.ok(points[i].x <= points[i-1].x && points[i].y >= points[i-1].y || i === points.length - 1,
        'only the final approach to the bottom connector may turn upwards');
    }
  }
});

for (const typ of ['kombi', 'hygiene', 'schicht', 'trennblech', 'getrennt']) {
  test(`layouts without a fresh water module: ${typ}`, () => {
    const tank = typ === 'getrennt' ? 'hot-tank' : 'tank';
    for (const pump of ['luft', 'sole', 'wasser']) for (const mode of ['ruecklauf', 'gemeinsam', 'getrennt']) {
      const wp = { typ: pump, leistung: 'sensor.wp',
        ...(mode === 'ruecklauf' ? {} : { ventil_position: 'vorlauf', ruecklauf_anbindung: mode }),
        ...(pump === 'luft' ? {} : { quelle_ein: 'sensor.top', quelle_aus: 'sensor.bottom' }) };
      for (const [id, position] of [['wp', { x: 370, y: 150 }], [tank, { x: 32, y: 14 }]]) {
        const { card, html } = render(config({ fm: undefined, wp, ...at({ [id]: position }) }, typ));
        assert.equal(card._layoutResult.status, 'applied', JSON.stringify([typ,pump,mode,id,card._layoutResult]));
        const m = card._drawnModel;
        assert.deepEqual(plain(m.components[id].origin), position);
        assert.equal(m.components.fm, undefined);
        assert.ok(!m.layoutRoutes['fm-return'] && !m.layoutRoutes['fm-supply']);
        assert.ok(m.layoutRoutes['wp-upper-return'] && m.layoutRoutes['wp-lower-supply']);
        assert.ok(html.includes(m.layoutRoutes['wp-upper-return'].path));
        assert.doesNotMatch(html, /undefined|NaN|Infinity/);
        if (pump !== 'luft') assert.ok(m.layoutRoutes['source-in'] && m.layoutRoutes['source-out']);
      }
    }
  });
}

for (const typ of ['kombi','hygiene']) {
  test(`${typ}: domestic pipes and internal exchanger follow a moved tank without a pump`, () => {
    const { card, html } = render(config({ fm: undefined, ...at({ tank: { x: 112, y: 54 } }) }, typ));
    assert.equal(card._layoutResult.status, 'applied');
    const m = card._drawnModel;
    for (const id of ['domestic-inner','domestic-boundary','tank-feet']) {
      const b = m.components[id];
      assert.equal(b.origin.x, b.baseOrigin.x + 40);
      assert.equal(b.origin.y, b.baseOrigin.y + 40);
    }
    assert.ok(html.includes('M150 14V58'));
    assert.deepEqual(plain(m.layoutRoutes), {});
    assert.equal(render(config(at({ fm: { x: 380, y: 14 } }), typ)).card._layoutResult.code, 'unknown-id');
  });
  test(`${typ}: valve and heat source can be positioned independently`, () => {
    for (const mode of ['gemeinsam','getrennt','ruecklauf']) {
      const wp = { typ: 'sole', quelle_ein: 'sensor.top', quelle_aus: 'sensor.bottom',
        ...(mode === 'ruecklauf' ? {} : { ventil_position: 'vorlauf', ruecklauf_anbindung: mode }) };
      for (const [id,pos] of [['valve',{x:240,y:126}],['heat-source',{x:520,y:404}]]) {
        const { card } = render(config({ fm: undefined, wp, ...at({ [id]: pos }) }, typ));
        assert.equal(card._layoutResult.status, 'applied', JSON.stringify([typ,id,mode,card._layoutResult]));
        assert.deepEqual(plain(card._drawnModel.components[id].origin), pos);
      }
    }
  });
}

test('a tank-only layout ignores unused module labels and routes solar and heating groups', () => {
  const cfg = config({ fm: undefined, name_fm: 'Unused', ...at({ tank: {x: 112, y: 54} }) }, 'schicht');
  assert.equal(render(cfg).card._layoutResult.status, 'applied');
  assert.equal(render({ ...cfg, wp: { wmz: 'sensor.meter' } }).card._layoutResult.code, 'collision');
  const solar = render({ ...cfg, wp: { typ: 'luft', leistung: 'sensor.wp' }, solar: { pumpe: 'sensor.pump', kollektor: 'sensor.top' }, layout: {
    version: 2, components: { 'solar-collector': { x: -180, y: 40 } } } });
  assert.equal(solar.card._layoutResult.status, 'applied');
  assert.deepEqual(plain(solar.card._drawnModel.components['solar-collector'].origin), { x: -180, y: 40 });
  const pumpIn = solar.card._drawnModel.components['solar-pump'].ports.in;
  const pumpX = solar.card._drawnModel.components['solar-pump'].origin.x + pumpIn.x;
  const pipe = solar.card._drawnModel.layoutRoutes['solar-return-tank'];
  assert.equal(pipe.points.at(-1).x, pumpX);
  assert.ok(solar.html.includes(pipe.path));
  const lane = Math.max(...pipe.points.map(p => p.y));
  const viewBox = solar.html.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
  assert.ok(viewBox[1] + viewBox[3] > lane, 'lower solar return stays in the viewBox');
  assert.doesNotMatch(solar.html, /undefined|NaN|Infinity/);
  const lowerTank = render({ ...cfg, solar: { pumpe: 'sensor.pump', kollektor: 'sensor.top' },
    layout: { version: 2, components: { tank: { x: 72, y: 114 }, 'solar-collector': { x: -180, y: 40 } } } });
  assert.equal(lowerTank.card._layoutResult.status, 'applied');
  assert.ok(lowerTank.card._drawnModel.layoutRoutes['solar-return-tank'].points.some(p => p.y > lane));
  const right = render({ ...cfg, solar: { kollektor: 'sensor.top' }, ...at({ 'solar-collector': {x:350,y:40} }) });
  assert.equal(right.card._layoutResult.status, 'applied');
  assert.ok(right.html.includes(right.card._drawnModel.layoutRoutes['solar-supply'].path));
});

test('all additional heat types move with their pump and keep the external pipes routed', () => {
  for (const typ of ['kamin', 'holzvergaser', 'pellet', 'gas', 'oel', 'fernwaerme', 'bhkw']) {
    const cfg = config({ wp: { typ: 'luft', leistung: 'sensor.wp' },
      kamin: { typ, temp: 'sensor.top', pumpe: 'sensor.pump' },
      ...at({ 'additional-heat': { x: -200, y: 20 } }) });
    const { card, html } = render(cfg);
    assert.equal(card._layoutResult.status, 'applied', `${typ}: ${card._layoutResult.code}`);
    assert.deepEqual(plain(card._drawnModel.components['additional-heat'].origin), { x: -200, y: 20 });
    assert.deepEqual(plain(card._drawnModel.components['additional-pump'].origin), { x: -84, y: 380 });
    for (const id of ['additional-supply', 'additional-return-tank']) assert.ok(card._drawnModel.layoutRoutes[id], `${typ} ${id}`);
    assert.doesNotMatch(html, /undefined|NaN|Infinity/);
  }
  const district = render(config({ fm: undefined, wp: { typ: 'luft', leistung: 'sensor.wp' },
    kamin: { typ: 'fernwaerme', temp: 'sensor.top', pumpe: 'sensor.pump', wmz: 'sensor.meter' },
    ...at({ 'additional-heat': { x: -200, y: 20 } }) }));
  assert.equal(district.card._layoutResult.status, 'applied', district.card._layoutResult.code);
  assert.match(district.html, /FERNWÄRME/);
  assert.ok(district.html.includes('<g transform="translate(-50 50)"><rect x="-146" y="362"'));
});

test('a moved tank keeps the legionella badge inside the fitted viewBox', () => {
  const { card } = render(config({ fm: undefined, legionellen: { aktiv: 'binary_sensor.leg' },
    ...at({ tank: { x: 72, y: -100 } }) }, 'schicht'));
  card._hass.states['binary_sensor.leg'] = { state: 'on', attributes: {} };
  const rerendered = card._renderWithLayout();
  assert.equal(card._layoutResult.status, 'applied');
  assert.match(rerendered, /Legionellenschutz läuft|Legionella protection running/i);
  const viewBox = rerendered.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
  assert.ok(viewBox[1] <= -140 && viewBox[1] + viewBox[3] > -124);
});

test('a circulation pump follows the fresh water module created by circulation config', () => {
  const { card, html } = render(config({ fm: undefined, zirkulationspumpe: 'switch.circ',
    ...at({ fm: { x: 380, y: 74 } }) }, 'schicht'));
  assert.equal(card._layoutResult.status, 'applied');
  assert.ok(card._drawnModel.components.fm);
  assert.deepEqual(plain(card._drawnModel.components['circulation-pump'].origin), { x: 425, y: 44 });
  assert.doesNotMatch(html, /undefined|NaN|Infinity/);
});

function reloadLayout(cfg) {
  const first = render(cfg);
  assert.equal(first.card._layoutResult.status, 'applied', JSON.stringify(first.card._layoutResult));
  const second = render(plain(cfg));
  assert.equal(second.card._layoutResult.status, 'applied');
  assert.equal(second.html, first.html);
  assert.doesNotMatch(first.html, /NaN|Infinity|undefined/);
  const model = first.card._drawnModel;
  const point = ref => {
    const [id, name] = ref.split('.');
    if (!name) return model.junctions[id];
    const part = model.components[id], port = part.ports[name];
    return { x:part.origin.x + port.x, y:part.origin.y + port.y };
  };
  for (const [id, route] of Object.entries(model.layoutRoutes)) {
    const edge = model.connections[id];
    for (const [ref,p] of [[edge.from,route.points[0]], [edge.to,route.points.at(-1)]]) {
      const expected = point(ref);
      assert.deepEqual([p.x,p.y], [expected.x,expected.y], id);
    }
    assert.ok(first.html.includes(route.path), id);
  }
  return model;
}

test('a manifold follows the facing tank ports without crossing the tank', () => {
  for (const [typ,id,y] of [['schicht','tank',14], ['getrennt','buffer-tank',203]]) {
    const m = reloadLayout({ speicher:{typ}, heizkreise:[{ pumpe:'sensor.pump', mischer:'sensor.mixer' }],
      ...at({ [id]:{ x:472,y } }) });
    assert.equal(m.manifoldSide, 'right');
    for (const key of ['hk-supply','hk-return'])
      assert.ok(m.layoutRoutes[key].points.every(p => p.x < 472));
  }
});

for (const typ of ['getrennt','trennblech','schicht','kombi','hygiene']) {
  test('standard manifold changes ends when dragged across ' + typ, () => {
    const split = typ === 'getrennt';
    const tanks = split ? { 'hot-tank':{x:287,y:-31}, 'buffer-tank':{x:287,y:208} } : {tank:{x:287,y:14}};
    const heizkreise = [{pumpe:'binary_sensor.fm',typ:'heizkoerper'}, {pumpe:'sensor.wp',typ:'fussboden'}];
    const cfg = config({ heizkreise, ...(['kombi','hygiene'].includes(typ) ? {fm:undefined} : {}) }, typ);
    for (const [x,side] of [[525,'left'],[-120,'right']]) {
      const components = { ...tanks, manifolds:{x,y:230}, ...(cfg.fm ? {fm:{x:530,y:29}} : {}) };
      for (const wp of [undefined, { typ:'sole', betrieb:'sensor.wp', ventil:'sensor.valve',
          quelle_ein:'sensor.in', quelle_aus:'sensor.out', ventil_position:'vorlauf' }]) {
        const m = reloadLayout({...cfg,wp,...at({...components,...(wp ? {wp:{x:x>0 ? -80 : 800,y:140}} : {})})});
        const rail = m.components.manifolds;
        assert.equal(m.manifoldSide,side);
        assert.equal(rail.ports['supply-right'].x,rail.ports['return-right'].x);
        for (const role of ['supply','return']) {
          const points = m.layoutRoutes['hk-' + role].points;
          const end = role === 'supply' ? points.at(-1) : points[0];
          assert.equal(end.x,x + rail.ports[role + '-' + side].x);
          const via = m.connections['manifold-' + role].via;
          assert.equal(side === 'left' ? via[0] : via.at(-1),'manifold-primary-' + role);
        }
      }
    }
  });
}

test('standard manifold below the tank and a saved waypoint beside it survive reload', () => {
  for (const typ of ['getrennt','trennblech']) {
    const tanks = typ === 'getrennt' ? { 'hot-tank':{x:287,y:-31}, 'buffer-tank':{x:287,y:208} } : {tank:{x:287,y:14}};
    const cfg = config({ wp:{typ:'sole', betrieb:'sensor.wp', ventil:'sensor.valve', ventil_position:'vorlauf',
        quelle_ein:'sensor.in', quelle_aus:'sensor.out'}, heizkreise:[{pumpe:'binary_sensor.fm',typ:'heizkoerper'}],
      ...at({...tanks, wp:{x:-80,y:140}, fm:{x:530,y:29}, manifolds:{x:200,y:480}}) }, typ);
    assert.equal(reloadLayout(cfg).manifoldSide,'right');
    cfg.layout.components.manifolds = {x:525,y:230};
    cfg.layout.routes = {version:1,connections:{'hk-supply':{constraints:[{kind:'point',x:470,y:210}]}}};
    const m = reloadLayout(cfg);
    assert.equal(m.manifoldSide,'left');
    assert.ok(m.layoutRoutes['hk-supply'].points.some((p,i,ps) => {
      if (!i) return false;
      const q = ps[i-1];
      return (p.x-470)*(q.x-470) <= 0 && (p.y-210)*(q.y-210) <= 0;
    }));
  }
});

test('a brine pump and a direct radiator can face opposite sides of the buffer', () => {
  const m = reloadLayout(config({
    wp: { typ:'sole', betrieb:'sensor.wp', ventil:'sensor.valve', quelle_ein:'sensor.in', quelle_aus:'sensor.out',
      ventil_position:'vorlauf', ruecklauf_anbindung:'gemeinsam' },
    heizkreise: [{ typ:'heizkoerper', darstellung:'einfach', pumpe:'binary_sensor.fm', vorlauf_soll:'sensor.top' }],
    ...at({ wp:{x:-80,y:140}, 'hot-tank':{x:287,y:-31}, 'buffer-tank':{x:287,y:208},
      fm:{x:530,y:29}, manifolds:{x:525,y:230} })
  }));
  const ports = m.components['buffer-tank'].ports;
  for (const role of ['supply', 'return']) {
    assert.equal(ports['lower-' + role].side, 'left');
    assert.equal(ports['heating-' + role].side, 'right');
    const route = m.layoutRoutes['hk-' + role];
    const points = role === 'supply' ? route.points : [...route.points].reverse();
    const radiator = m.components['heating-circuit-0'];
    const end = radiator.ports[role];
    assert.equal(points.length, 3, 'one bend between the buffer and the radiator');
    assert.equal(points[1].y, points[0].y);
    assert.equal(points[1].x, radiator.origin.x + end.x);
    assert.equal(points[2].x, points[1].x);
    assert.equal(points[2].y, radiator.origin.y + end.y);
    assert.equal(route.crossings.length, 0);
  }
});

test('a simple buffer circuit moves and reloads with a manual supply waypoint', () => {
  for (const ruecklauf_anbindung of ['gemeinsam', 'getrennt']) {
    const cfg = config({
      wp: { typ:'sole', leistung:'sensor.wp', quelle_ein:'sensor.in', quelle_aus:'sensor.out',
        ventil_position:'vorlauf', ruecklauf_anbindung },
      heizkreise: [{ layout_id:'k1', typ:'heizkoerper', darstellung:'einfach',
        pumpe:'binary_sensor.fm', vorlauf_soll:'sensor.top' }],
      ...at({ manifolds:{ x:180, y:470 } })
    });
    cfg.layout.routes = { version:1, connections:{ 'hk-supply':{
      anchors:['buffer-tank.heating-supply','manifold-primary-supply'],
      constraints:[{ kind:'point', x:260, y:410 }]
    } } };
    const m = reloadLayout(cfg);
    assert.equal(m.components.manifolds.origin.y,470);
    assert.ok(m.layoutRoutes['hk-supply'].points.some((p,i,ps) =>
      i && p.y === 410 && ps[i-1].y === 410 && ps[i-1].x <= 260 && p.x >= 260));
    assert.ok(m.layoutRoutes['hk-return']);
  }
});

test('one to six classic heating circuits and the separator move and reload', () => {
  for (let count=1; count<=6; count++) for (const weiche of [true,false]) {
    const heizkreise = Array.from({length:count}, (_,i) => ({ layout_id:'k'+i, pumpe:'binary_sensor.fm',
      typ:i%2 ? 'fussboden' : 'heizkoerper', mischer:'sensor.top', wmz:'sensor.wp' }));
    const cfg = config({ heizkreise, weiche, wp:count%2 ? { leistung:'sensor.wp' } : undefined }, 'schicht');
    const {x,y} = render(cfg).card._baseModel.components.manifolds.origin;
    const m = reloadLayout({ ...cfg, ...at({ manifolds:{ x,y:y+50 } }) });
    assert.equal(m.components['heating-circuit-0'].layoutId, 'heating:k0');
    assert.equal(m.connections['heating-supply-0'].layoutId, 'heating-supply:k0');
    assert.equal(m.components['heating-pump-0'].origin.y, m.components['heating-pump-0'].baseOrigin.y+50);
  }
  const m = reloadLayout({ speicher:{typ:'schicht'}, heizkreise:[{pumpe:'sensor.wp'}], weiche:true,
    ...at({separator:{x:310,y:410}}) });
  assert.equal(m.components.separator.origin.x,310);
});

test('flexible distributor preserves blind ports and stable IDs across reordering', () => {
  for (const count of [8,12]) for (const weiche of [true,false]) {
    const slots = Array.from({length:count}, (_,i) => ({id:'slot'+i, richtung:i%2?'oben':'unten',
      typ:i%2?'fussboden':'heizkoerper', status:i===2?'blind':'aktiv', ...(i===2?{}:{pumpe:'sensor.wp'})}));
    const cfg = config({ weiche, wp:{leistung:'sensor.wp'}, verteiler:{anschluesse:slots} }, 'schicht');
    const {x,y} = render(cfg).card._baseModel.components.manifolds.origin;
    const moved = { ...cfg,...at({manifolds:{x,y:y+50}}) };
    const m = reloadLayout(moved);
    assert.ok(m.components['distributor-slot-2'].ports.supply.closed);
    assert.ok(!m.components['distributor-pump-2']);
    const reversed = reloadLayout({...moved, verteiler:{anschluesse:[...slots].reverse()}});
    assert.equal(reversed.components['distributor-slot-0'].layoutId, 'distributor:slot'+(count-1));
    assert.equal(reversed.connections['distributor-return-0'].layoutId, 'distributor-return:slot'+(count-1));
    const dup = [...slots, slots[0]];
    dup.splice(1,1);
    assert.equal(render({...moved, verteiler:{anschluesse:dup}}).card._layoutResult.code,'duplicate-id');
    assert.equal(render({...moved, ...at({'distributor:missing':{x,y}})}).card._layoutResult.code,'unknown-id');
  }
});

test('mixed solar, boiler, brine pump, meter, separator and heating layouts reload on all tanks', () => {
  const cfg = require('./helpers/legacy-render.cjs').scenarios().find(s => s.name === 'full-system-schicht').config;
  for (const typ of ['schicht','trennblech','getrennt','kombi','hygiene']) {
    const m = reloadLayout({ ...cfg, speicher:{typ}, ...at({ 'additional-heat':{x:-200,y:20},
      'solar-collector':{x:-420,y:40}, manifolds:{x:130,y:540} }) });
    assert.deepEqual(plain(m.connections['wp-lower-return'].via), ['return-tee']);
    assert.equal(m.connections['hk-return'].to, 'return-tee');
    const j = m.junctions['wp-meter-point'], ps = m.layoutRoutes['wp-upper-supply'].points;
    assert.ok(ps.slice(1).some((b,i) => (j.x-ps[i].x)*(j.x-b.x)<=0 && (j.y-ps[i].y)*(j.y-b.y)<=0));
  }
});

test('a saved circuit or slot anchors its group by ID across list edits', () => {
  for (const flex of [false,true]) {
    const entries = ['a','b'].map(id => ({ id, typ:'heizkoerper', pumpe:'sensor.wp', richtung:'unten', status:'aktiv' }));
    const group = list => flex ? { verteiler:{anschluesse:list} } : { heizkreise:list };
    const key = flex ? 'distributor:b' : 'heating:b';
    const cfg = { speicher:{typ:'schicht'}, ...group(entries) };
    const base = Object.values(render(cfg).card._baseModel.components).find(b => b.layoutId === key);
    const pos = { x:base.origin.x, y:base.origin.y+80 };
    const layout = at({ [key]:pos });
    for (const list of [entries,[...entries].reverse()]) {
      const m = reloadLayout({ ...cfg,...group(list),...layout });
      const part = Object.values(m.components).find(b => b.layoutId === key);
      assert.deepEqual(plain(part.origin),pos);
    }
    assert.equal(render({...cfg,...group(entries.slice(0,1)),...layout}).card._layoutResult.code,'unknown-id');
    assert.equal(render({...cfg,...at({[key]:pos,manifolds:pos})}).card._layoutResult.code,'invalid-layout');
  }
});


test('locked IDs validate and survive a render at fractional positions', () => {
  const base = render(config({ layout_editor_beta: true, wp: { typ: 'luft', leistung: 'sensor.wp' } })).card;
  const origin = base._baseModel.components.valve.origin;
  const locked = render(config({ layout_editor_beta: true, wp: { typ: 'luft', leistung: 'sensor.wp' }, layout: { version: 2,
    components: { valve: { ...origin } }, locked: ['valve'] } })).card;
  assert.ok(['none', 'applied'].includes(locked._layoutResult.status));
  assert.deepEqual(plain(locked._drawnModel.components.valve.origin), plain(origin));
  for (const bad of [{ valve: true }, ['tanks'], ['valve', 'valve'], ['missing']]) {
    const card = render(config({ layout_editor_beta: true, wp: { typ: 'luft', leistung: 'sensor.wp' }, layout: { version: 2, locked: bad } })).card;
    assert.equal(card._layoutResult.code, 'invalid-layout');
  }
});

test('locking a following source keeps it in place when the pump moves', () => {
  const cfg = { speicher: { typ: 'getrennt' }, fm: true, layout_editor_beta: true, wp: { typ: 'sole', leistung: 'sensor.wp' } };
  const base = render(cfg).card;
  const source = plain(base._baseModel.components['heat-source'].origin);
  const pump = base._baseModel.components.wp.origin;
  const card = render({ ...cfg, layout: { version: 2, locked: ['heat-source'], components: {
    'heat-source': source, wp: { x: pump.x + 120, y: pump.y - 40 } } } }).card;
  assert.equal(card._layoutResult.status, 'applied');
  assert.deepEqual(plain(card._drawnModel.components['heat-source'].origin), source);
});

test('supply valve meter follows the shared pipe in a moved heating layout', () => {
  const cfg = config({wp:{typ:'sole', betrieb:'sensor.wp', ventil:'sensor.valve', ventil_position:'vorlauf', wmz:'sensor.meter', quelle_ein:'sensor.in', quelle_aus:'sensor.out'},
    heizkreise:[{pumpe:'binary_sensor.fm',typ:'heizkoerper'}],
    ...at({wp:{x:-80,y:140},'hot-tank':{x:287,y:-31},'buffer-tank':{x:287,y:208},fm:{x:530,y:29},manifolds:{x:525,y:230}})});
  const m = reloadLayout(cfg), j = m.junctions['wp-meter-point'], ps = m.layoutRoutes['wp-valve-supply'].points;
  assert.ok(m.connections['wp-valve-supply'].via.includes('wp-meter-point'));
  assert.ok(ps.slice(1).some((b,i) => (j.x-ps[i].x)*(j.x-b.x)<=0 && (j.y-ps[i].y)*(j.y-b.y)<=0));
});

test('supply meter clears the pump and valve on either side with both return variants', () => {
  for (const x of [-215, 500]) for (const ruecklauf_anbindung of ['gemeinsam', 'getrennt']) {
    const m = reloadLayout(withSupplyValve({ wp: { x, y: 150 } }, { wmz: 'sensor.wp', ruecklauf_anbindung }));
    const { wp, valve, 'wp-meter': meter } = m.components;
    const [left, right] = x < 0 ? [wp, valve] : [valve, wp];
    const labelLeft = meter.origin.x + meter.bounds.x;
    assert.ok(labelLeft >= left.origin.x + left.bounds.width + 6);
    assert.ok(labelLeft + meter.bounds.width <= right.origin.x - 6);
    assert.deepEqual(plain(m.connections['wp-valve-supply'].via), ['wp-meter-point']);
    assert.ok(!m.connections['wp-upper-supply'].via.includes('wp-meter-point'));
  }
});
