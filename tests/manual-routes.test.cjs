const { test } = require('node:test');
const assert = require('node:assert/strict');
const { card, manualRouteMatches } = require('./helpers/routing-harness.cjs');
const { scenarios } = require('./helpers/legacy-render.cjs');

const full = scenarios().find(s => s.name === 'full-system-schicht').config;
const large = {'additional-heat':{x:-200,y:20}, 'solar-collector':{x:-420,y:40}, manifolds:{x:130,y:920}};
const fm = {fm:{x:380,y:44}};
const point = (x,y) => ({kind:'point',x,y});
const segment = (x,y,u,v) => ({kind:'segment',from:{x,y},to:{x:u,y:v}});
const plain = value => JSON.parse(JSON.stringify(value));
const entry = (...constraints) => ({constraints});
const manual = connections => ({version:1,connections});
const locked = {anchors:['fm.return','hot-tank.fm-return'],...entry(segment(352,170,224,170))};
function render(routes, components=fm, extra={}, fields={}) {
  const layout = {version:2,components,...fields,...(routes === undefined ? {} : {routes})};
  const before = plain(layout);
  const c = card('getrennt',{layout_editor_beta:true,layout,...extra});
  const html = c._renderWithLayout();
  assert.deepEqual(plain(layout),before,'display and validation leave saved inputs untouched');
  return {html,model:c._drawnModel,result:c._layoutResult};
}
function load(connections, components=fm, extra={}, fields={}) {
  const data = manual(connections);
  const first = render(data,components,extra,fields);
  assert.equal(first.result.status,'applied',JSON.stringify(first.result));
  const second = render(plain(data),plain(components),plain(extra),plain(fields));
  assert.equal(first.html,second.html);
  for (const [id,config] of Object.entries(connections)) {
    const route = first.model.layoutRoutes[id];
    assert.ok(manualRouteMatches(route.points,config.constraints),id);
    assert.ok(first.html.includes(route.path),id);
  }
  return first.model;
}

test('FM return retains the original semantic ports, medium, direction and independent supply', () => {
  const base = render().model, edge = base.connections['fm-return'];
  assert.deepEqual([edge.from,edge.to,plain(edge.via)],['fm.return','hot-tank.fm-return',[]]);
  assert.equal(base.components.fm.ports.return.medium,'heating-water');
  assert.equal(base.components['hot-tank'].ports['fm-return'].medium,'heating-water');
  const route = base.layoutRoutes[edge.id];
  assert.deepEqual(plain(route.points),[{x:376,y:120},{x:358,y:120},{x:224,y:120},{x:224,y:149},{x:206,y:149}]);
  assert.equal(route.crossings.length,0);
  const supply = entry(point(280.5,46));
  const both = load({'fm-return':locked,'fm-supply':supply});
  assert.deepEqual(plain(both.connections[edge.id]),plain(edge));
  assert.deepEqual(plain(both.layoutRoutes[edge.id].points.at(-1)),{x:206,y:149});
  const reset = load({'fm-supply':supply});
  assert.deepEqual(plain(reset.layoutRoutes[edge.id]),plain(route));
  assert.equal(reset.layoutRoutes['fm-supply'].path,both.layoutRoutes['fm-supply'].path);
});

test('moving an endpoint reconnects free sections while a fixed segment stays absolute', () => {
  const moved = load({'fm-return':locked},{fm:{x:420,y:54}},{},{
    ports:{'fm.return':{mode:'manual',side:'left'}},locked:['fm']});
  assert.deepEqual(plain(moved.layoutRoutes['fm-return'].points[0]),{x:416,y:130});
  const failed = render(manual({'fm-return':entry(point(290,155.5),point(120,50))}));
  assert.equal(failed.result.code,'route-conflict');
  assert.deepEqual(plain(failed.result.detail),{route:'fm-return',index:1});
  assert.match(failed.html,/fm-return · Vorgabe 2/);
  assert.equal(failed.model.layoutRoutes,undefined);
});

test('routes alone, collinear waypoints, half units and intentional long detours survive reload', () => {
  load({'fm-return':entry(point(290,155.5))},{});
  load({'fm-return':entry(point(280,120))});
  load({'fm-return':entry(segment(330,490,260,490))});
  assert.equal(render(manual({'fm-return':entry(point(300,120),point(320,120))})).result.code,'route-conflict');
});

test('versioned routes reject invalid input and preserve the original configuration', () => {
  for (const data of [null,[],{version:1}, {version:1,connections:[],extra:true}])
    assert.equal(render(data).result.code,'invalid-routes');
  assert.equal(render({version:2,connections:{}}).result.code,'route-version');
  for (const rule of [null,{},point(0.1,1),point('3',1),point(5001,0),point(Infinity,0),point(NaN,1),
    {...point(290,150),section:1},segment(1,1,1,1),segment(1,1,2,2),{...point(1,1),via:'fake'}]) {
    const {result} = render(manual({'fm-return':entry(rule)}));
    assert.equal(result.code,'invalid-constraint');
    assert.equal(result.detail.index,0);
  }
  for (const constraints of [[],Array.from({length:13},(_,i)=>point(310-i,120))])
    assert.equal(render(manual({'fm-return':{constraints}})).result.code,'invalid-routes');
  assert.equal(render(manual({'fm-return':entry(point(310,120),point(310,120))})).result.code,'invalid-constraint');
  assert.equal(render(manual({'fm-return':locked}),fm,{speicher:{typ:'schicht'}}).result.code,'unknown-route');
});

test('fixed rails, internals, deleted connections and arbitrary keys never retarget by index', () => {
  for (const id of ['heating-supply-0','heating-return:deleted','manifold-supply','solar-coil',
    'solar-pump-through','__proto__','constructor','<img src=x>']) {
    const {result,html}=render(manual({[id]:entry(point(0,0))}),large,full);
    assert.equal(result.code,'unknown-route',id);
    assert.equal(result.detail.route,id);
    assert.ok(!html.includes('<img src=x>'));
  }
  const gone = render(manual({'hk-return':entry(point(290,550))}),fm);
  assert.equal(gone.result.code,'unknown-route');
  const duplicate = render(manual({'fm-return':locked}),fm,{heizkreise:[{id:'one',pumpe:'sensor.pump'},{id:'one',pumpe:'sensor.pump'}]});
  assert.equal(duplicate.result.code,'duplicate-id');
});

test('real tees, meter and crossing bridges keep their identities in a mixed system', () => {
  const config = {'fm-return':entry(point(228,230)),'solar-return-tank':entry(point(10,520)),
    'hk-supply':entry(point(305,560))};
  const {heizkreise,...cfg} = full;
  const slots = Array.from({length:12},(_,i)=>({id:'slot'+i,richtung:i%2?'oben':'unten',
    typ:i%2?'fussboden':'heizkoerper',status:i===2?'blind':'aktiv',...(i===2?{}:{pumpe:'sensor.pump'})}));
  for (const options of [full,{...cfg,verteiler:{anschluesse:slots}},{...cfg,verteiler:{anschluesse:slots.slice().reverse()}}]) {
    const m = load(config,large,options);
    assert.deepEqual(plain(m.connections['wp-lower-return'].via),['return-tee']);
    assert.equal(m.connections['hk-return'].to,'return-tee');
    assert.deepEqual(plain(m.connections['wp-upper-supply'].via),['wp-meter-point']);
    assert.deepEqual(plain(m.connections['fm-return'].via),[]);
    assert.ok(m.layoutRoutes['fm-return'].crossings.length);
    assert.ok(Object.values(m.layoutRoutes).some(r=>r.crossings.some(k=>k.bridge)));
  }
  const moved = load({'solar-supply':entry(segment(-368,530,110,530)),
    'separator-supply':entry(point(356,880))},large,full);
  assert.ok(moved.layoutRoutes['solar-return-tank'].points.some(p=>p.y>530),'free return follows the fixed solar supply');
  load({'wp-lower-return':entry({...point(265,340),section:1})},large,full);
  assert.equal(render(manual({'wp-lower-return':entry(point(265,340))}),large,full).result.code,'route-conflict');
  load({'wp-upper-supply':entry({...point(275,70),section:1})},large,full);
});

test('combined supply valve returns keep the common junction and shared pipe', () => {
  const model = load({'fm-return':entry(point(290,149))},{wp:{x:500,y:150}},
    {wp:{leistung:'sensor.wp',ventil_position:'vorlauf'}});
  for (const id of ['wp-upper-return','wp-lower-return']) assert.equal(model.connections[id].to,'return-junction');
  assert.equal(model.connections['wp-return'].from,'return-junction');
});

test('automatic and non-beta cards keep their output when no manual constraints apply', () => {
  for (const [components,extra] of [[fm,{}],[large,full],[{},{}]])
    assert.equal(render(manual({}),components,extra).html,render(undefined,components,extra).html);
  assert.equal(render(manual({'fm-return':locked}),fm,{layout_editor_beta:false}).html,
    render(undefined,{}, {layout_editor_beta:false}).html);
});
