const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const registry = new Map();
const context = { setTimeout, HTMLElement: class {}, customElements: { get: (n) => registry.get(n), define: (n, c) => registry.set(n, c) }, window: {}, console: { info() {} } };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../warmwasser-schema-card.js'), 'utf8'), context);
const Editor = registry.get('warmwasser-schema-card-editor');

test('optimizer preserves locks, port overrides and manual constraints in every candidate', async () => {
  const editor = new Editor();
  const part = (x,y) => ({ origin:{x,y}, bounds:{x:0,y:0,width:100,height:100} });
  const fm = part(330,15);
  fm.ports = { supply:{side:'left',sides:{left:{},right:{}}} };
  const components = { wp:part(-250,150), 'hot-tank':part(380,203), 'buffer-tank':part(72,203),
    valve:part(-66,213), fm, manifolds:part(130,420) };
  editor._preview = { _drawnModel:{components,layoutRouteScore:100} };
  const layout = { version:2, components:{valve:components.valve.origin}, locked:['valve'],
    ports:{'fm.supply':{mode:'manual',side:'left'}}, valve_upper:'hot-tank',
    routes:{version:1,connections:{'fm-supply':{constraints:[{kind:'point',x:250,y:45}]}}} };
  editor._config = {layout, sprache:'de'};
  const before = JSON.stringify(layout), seen = [];
  editor._layoutProbe = cfg => {
    seen.push(JSON.parse(JSON.stringify(cfg.layout)));
    return {status:'applied',card:{_drawnModel:{layoutRouteScore:100}}};
  };
  editor._layoutPreview = () => assert.fail('an equal score must not trigger preview');
  await editor._optimizeLayout(false, () => true, {});
  assert.equal(seen.length,0);
  await editor._optimizeLayout(true, () => true, {});
  assert.ok(seen.length > 0);
  for (const candidate of seen) {
    assert.deepEqual(candidate.components.valve, layout.components.valve);
    assert.deepEqual(candidate.locked, layout.locked);
    assert.deepEqual(candidate.ports, layout.ports);
    assert.deepEqual(candidate.routes, layout.routes);
    assert.equal(candidate.valve_upper, layout.valve_upper);
  }
  assert.equal(JSON.stringify(layout),before);
});
