// Run the full sweep explicitly with LAYOUT_MATRIX=all node --test tests/layout-matrix.test.cjs.
// LAYOUT_MATRIX=wp (or another component id) restricts that sweep to one component.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { cardClass } = require('./helpers/legacy-render.cjs');
const Card = cardClass(fs.readFileSync(path.join(__dirname, '../warmwasser-schema-card.js'), 'utf8'));
const heater = { leistung: 'sensor.heater' };
function setup(typ, pump, mode, trennung, heaters) {
  return { speicher: { typ, trennung }, layout_editor_beta: true, fm: { temp: 'sensor.fm' },
    fuehler: [20, 68, 90].map(hoehe => ({ name: 'Tank', entity: 'sensor.t', hoehe })),
    wp: { typ: pump, leistung: 'sensor.wp', ventil: 'sensor.valve',
      ...(mode === 'ruecklauf' ? {} : { ventil_position: 'vorlauf', ruecklauf_anbindung: mode }),
      ...(pump === 'luft' ? {} : { quelle_ein: 'sensor.in', quelle_aus: 'sensor.out' }) },
    heizstab_oben: heaters & 1 ? heater : undefined, heizstab_unten: heaters & 2 ? heater : undefined };
}
function move(cfg, id, x, y, required, ports, maxExcess = 400) {
  const card = new Card();
  card.setConfig({ ...cfg, layout: { version: 2, components: { [id]: { x, y } }, ...(ports ? {ports} : {}) } });
  card._hass = { language: 'de', states: {} };
  const html = card._renderWithLayout();
  const result = card._layoutResult;
  const label = JSON.stringify([cfg.speicher, cfg.wp, id, x, y, result]);
  assert.doesNotMatch(html, /NaN|Infinity|undefined/, label);
  if (required) assert.equal(result.status, 'applied', label);
  if (result.status !== 'applied') {
    assert.equal(result.status, 'unsupported', label);
    assert.ok(result.code && !['render-failed', 'unknown-id', 'unknown-reference', 'incomplete-batch'].includes(result.code), label);
    return result.code === 'collision' ? 'collision' : 'unrouted';
  }
  const m = card._drawnModel;
  assert.equal(m.components[id].origin.x, x, label);
  assert.equal(m.components[id].origin.y, y, label);
  let long = false;
  for (const [key, route] of Object.entries(m.layoutRoutes)) {
    const ps = route.points;
    const distance = (a,b) => Math.abs(a.x-b.x) + Math.abs(a.y-b.y);
    const length = ps.slice(1).reduce((n,p,i) => n + distance(p,ps[i]), 0);
    for (const [ref,p] of [[m.connections[key].from, ps[0]], [m.connections[key].to, ps.at(-1)]]) {
      const [owner,name] = ref.split('.'), c = m.components[owner];
      const port = c ? { x: c.origin.x + c.ports[name].x, y: c.origin.y + c.ports[name].y } : m.junctions[ref];
      assert.equal(distance(p,port), 0, label);
    }
    if (key === 'fm-return' && maxExcess < 400) {
      assert.equal(m.components.fm.ports.return.side, 'left');
      assert.ok(length - distance(ps[0],ps.at(-1)) <= maxExcess, label);
    }
    if (length > distance(ps[0],ps.at(-1)) + 400) long = true;
  }
  // Keep the historical quality check for required moves. The exploratory
  // sweep also counts valid long routes, including those with a supply valve.
  if (required) assert.equal(long, false, label);
  return long ? 'detour' : 'applied';
}
const types = ['schicht','trennblech','getrennt'], pumps = ['luft','sole','wasser'];
const modes = ['ruecklauf','gemeinsam','getrennt'];
for (const typ of types) for (const mode of modes) {
  test(`layout moves at low and normal splits: ${typ} / ${mode}`, () => {
    for (const pump of pumps) for (const trennung of [35,50]) {
      const cfg = setup(typ, pump, mode, trennung, trennung === 35 ? 3 : 0);
      for (const [id,x,y] of [['wp',370,150], ['fm',340,-26], ['fm',340,-25], ['wp',330,170], ['wp',330,190]])
        move(cfg, id, x, y, true);
    }
  });
}
const sweep = process.env.LAYOUT_MATRIX;
if (sweep) test('extended layout matrix', t => {
  const counts = { applied:0, collision:0, unrouted:0, detour:0, invalid:0 };
  for (const typ of types) for (const pump of pumps) for (const mode of modes)
    for (let split = 35; split <= 70; split += 5) for (let heaters = 0; heaters < 4; heaters++) {
      const cfg = setup(typ, pump, mode, split, heaters), base = new Card();
      const ids = ['wp','fm','valve', ...(typ === 'getrennt' ? ['hot-tank','buffer-tank'] : ['tank']),
        ...(pump === 'luft' ? [] : ['heat-source'])].filter(id => sweep === 'all' || id === sweep);
      if (mode !== 'ruecklauf' && split > (typ === 'getrennt' ? 50 : 55)) {
        assert.throws(() => base.setConfig(cfg), /Trennung/);
        counts.invalid += 12 * ids.length;
        continue;
      }
      base.setConfig(cfg);
      for (const id of ids) {
        const {x,y} = base._baseModel.components[id].origin;
        for (const d of [20,40,80]) for (const [dx,dy] of [[d,0],[-d,0],[0,d],[0,-d]])
          counts[move(cfg, id, Math.round(x+dx), Math.round(y+dy), false)]++;
      }
    }
  assert.ok(counts.applied > 0);
  t.diagnostic(JSON.stringify(counts));
});

test('automatic ports face the tank after mirroring both devices', () => {
  for (const typ of ['schicht','getrennt']) for (const mode of modes) {
    const card = new Card();
    card.setConfig({ ...setup(typ, 'luft', mode, 50, 0), layout: { version: 2,
      components: { wp: { x: -176, y: 150 }, fm: { x: -176, y: 14 } } } });
    card._hass = { language: 'de', states: {} };
    card._renderWithLayout();
    assert.equal(card._layoutResult.status, 'applied', typ + mode);
    assert.equal(card._drawnModel.components.wp.ports.return.direction, 'right');
    assert.equal(card._drawnModel.components.fm.ports.supply.direction, 'right');
  }
});

test('pinned valve positions and independently moved sources survive routing', () => {
  for (const typ of types) for (const mode of modes) {
    const cfg = setup(typ, 'sole', mode, 50, 0);
    move(cfg, 'valve', 243, mode === 'ruecklauf' ? 250 : 126, true);
    move(cfg, 'heat-source', 520, 404, true);
  }
});

// Exercise the entire batch, including both source pipes when present.
// The same deep move must work with external and integrated hot water.
for (const typ of [...types, 'kombi', 'hygiene']) {
  test(`lowering the pump by 120 keeps short routes: ${typ}`, () => {
    for (const pump of pumps) for (const mode of modes) for (const trennung of [35, 50]) {
      const cfg = setup(typ, pump, mode, trennung, 3);
      if (types.includes(typ)) move(cfg, 'wp', 330, 270, true);
      move({ ...cfg, fm: undefined }, 'wp', 330, 270, true);
    }
  });
}

test('keep short runs when a heater blocks the inner lane', () => {
  for (const typ of ['schicht', 'trennblech']) for (const y of [270, 310]) {
    const cfg = setup(typ, 'sole', 'ruecklauf', 60, 3);
    move(cfg, 'wp', 330, y, true);
  }
});

// These are the 288 fixed-valve moves with long detours in the #42 sweep.
// Each move must retain the exact position and both ends of every pipe.
for (const typ of ['schicht', 'trennblech']) {
  test(`keep a short module return past a fixed return valve: ${typ}`, () => {
    for (const pump of pumps) for (let heaters = 0; heaters < 4; heaters++) {
      for (const split of [35, 40, 45, 50, 55]) {
        const cfg = setup(typ, pump, 'ruecklauf', split, heaters);
        const base = new Card();
        base.setConfig(cfg);
        const { x, y } = base._baseModel.components.valve.origin;
        const offsets = split === 35 ? [-40, -20, 20, 40] : split < 50 ? [-20, 20, 40] : [20];
        for (const dy of offsets) move(cfg, 'valve', x, Math.round(y + dy), true);
      }
    }
  });

  test(`tight pump gaps and displaced tank connections: ${typ}`, () => {
    for (const pump of pumps) {
      move(setup(typ, pump, 'ruecklauf', 50, 0), 'wp', 310, 150, true);
      move(setup(typ, pump, 'ruecklauf', 60, 3), 'wp', 330, 230, true);
      move(setup(typ, pump, 'ruecklauf', 65, 3), 'wp', 330, 190, true);
      for (const mode of ['gemeinsam', 'getrennt'])
        move(setup(typ, pump, mode, 50, 3), 'valve', 228, 126, true);
      for (const y of [34, 54, 94]) move(setup(typ, pump, 'ruecklauf', 50, 3), 'tank', 72, y, true);
    }
  });
}

test('raising the hot tank keeps its return clear of the upper supply', () => {
  for (const pump of pumps) move(setup('getrennt', pump, 'ruecklauf', 35, 0), 'hot-tank', 72, -6, true);
});

test('high splits keep the short pump routes and report all 768 outcomes', t => {
  const counts = { applied:0, collision:0, unrouted:0, detour:0 };
  for (const typ of [...types, 'kombi', 'hygiene']) for (const fm of types.includes(typ) ? [true,false] : [false]) {
    for (const split of [60,65,70]) {
      const cfg = setup(typ, 'sole', 'ruecklauf', split, 3);
      if (!fm) delete cfg.fm;
      for (let y = 155; y <= 310; y += 5) {
        const required = fm && typ !== 'getrennt' && split === 60 && y >= 210 && y <= 225;
        counts[move(cfg, 'wp', 330, y, required)]++;
      }
    }
  }
  t.diagnostic(JSON.stringify(counts));
  assert.equal(Object.values(counts).reduce((a,b) => a+b), 768);
  assert.equal(counts.detour, 0);
  assert.deepEqual(counts, { applied:640, collision:128, unrouted:0, detour:0 });
});

test('manual left module ports retain the short automatic return with both heaters', () => {
  const left = { mode:'manual', side:'left' };
  for (const typ of ['schicht','trennblech']) {
    const cfg = setup(typ, 'sole', 'ruecklauf', 50, 3);
    for (const ports of [undefined, {'fm.supply':left}, {'fm.return':left}, {'fm.supply':left,'fm.return':left}])
      move(cfg, 'wp', 330, 270, true, ports, 40);
  }
});
