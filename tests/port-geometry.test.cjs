const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Card, diagramPortGeometry } = require('./helpers/routing-harness.cjs');
function model(typ) {
  const card = new Card();
  card.setConfig({ speicher: { typ }, fm: true, wp: { typ: 'sole', betrieb: 'binary_sensor.wp' }, solar: { pumpe: 'switch.solar' }, kamin: { typ: 'holz', pumpe: 'switch.kamin' }, heizkreise: [{ pumpe: 'switch.pump' }] });
  return card._model;
}

test('canonical connector geometry is resolved for all five tank types', () => {
  for (const typ of ['getrennt', 'trennblech', 'schicht', 'kombi', 'hygiene']) {
    const m = model(typ), tank = typ === 'getrennt' ? 'hot-tank' : 'tank';
    for (const [ref, side] of [[`${tank}.wp-supply`, 'right'], ['wp.upper-supply', 'top'], ['wp.source-in', 'bottom']]) {
      const g = diagramPortGeometry(m, ref);
      assert.equal(g.side, side, `${typ}: ${ref}`);
      assert.ok(g.stub, `${typ}: ${ref}`);
      assert.ok(Number.isFinite(g.anchor.x) && Number.isFinite(g.anchor.y));
    }
    const buffer = typ === 'getrennt' ? 'buffer-tank' : 'tank';
    for (const [ref, side] of [[`${buffer}.solar-supply`, 'bottom'], [`${buffer}.solar-return`, 'bottom'], [`${buffer}.additional-supply`, 'left'], [`${buffer}.additional-return`, 'left'], ['additional-heat.supply', 'right'], ['additional-heat.return', 'right']]) {
      const geometry = diagramPortGeometry(m, ref);
      assert.equal(geometry.side, side, `${typ}: ${ref}`);
      assert.ok(geometry.stub, `${typ}: ${ref}`);
    }
    for (const component of Object.values(m.components)) for (const port of Object.values(component.ports)) {
      if (port.stub) assert.ok(diagramPortGeometry(m, `${component.id}.${port.id}`).side, `${typ}: ${component.id}.${port.id}`);
    }
    if (m.components.fm) {
      assert.equal(diagramPortGeometry(m, 'fm.return').side, typ === 'getrennt' ? 'left' : 'right');
      assert.equal(diagramPortGeometry(m, `${tank}.fm-return`).side, typ === 'getrennt' ? 'right' : 'bottom');
    }
  }
});

test('geometry follows live parent movement without asserting boundary sides', () => {
  const m = model('schicht'), parent = m.components.fm;
  const before = diagramPortGeometry(m, 'domestic-boundary.cold');
  const stubBefore = diagramPortGeometry(m, 'fm.supply');
  assert.equal(before.side, null);
  assert.equal(before.stub, null);
  parent.origin.x += 23; parent.origin.y -= 11;
  const after = diagramPortGeometry(m, 'domestic-boundary.cold');
  const stubAfter = diagramPortGeometry(m, 'fm.supply');
  assert.equal(after.anchor.x, before.anchor.x + 23);
  assert.equal(after.anchor.y, before.anchor.y - 11);
  assert.equal(stubAfter.anchor.x, stubBefore.anchor.x + 23);
  assert.equal(stubAfter.stub[0], stubBefore.stub[0] + 23);
  assert.equal(stubAfter.stub[1], stubBefore.stub[1] - 11);
  assert.equal(stubAfter.side, 'left');
  assert.equal(diagramPortGeometry(m, 'heat-source.in').side, null);
  assert.throws(() => diagramPortGeometry(m, 'fm.missing'), /Unknown port/);
});
