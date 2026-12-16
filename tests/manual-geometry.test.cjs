const { test } = require('node:test');
const assert = require('node:assert/strict');
const { manualPipeVias, manualRouteMatches, manualRouteConflictIndex, routeOrthogonalConnection,
  layoutReferenceLength, sequentialLayoutRoutes } = require('./helpers/routing-harness.cjs');
const from = { x:0, y:0, direction:'right' }, to = { x:200, y:0, direction:'left' };
const constraints = [{kind:'point', x:40, y:40}, {kind:'segment', from:{x:60,y:40}, to:{x:140,y:40}}];

test('fixed segment is routed straight and constraints retain their order', () => {
  const anchors = manualPipeVias(constraints, []);
  const route = routeOrthogonalConnection({from, to, ...anchors, obstacles:[], clearance:5, astar:true});
  assert.equal(route.status, 'routed');
  assert.ok(manualRouteMatches(route.points, constraints));
  assert.equal(manualRouteConflictIndex(route.points, [{kind:'point',x:40,y:40}, {kind:'point',x:999,y:999}]), 1);
  assert.equal(manualRouteMatches([{x:0,y:0},{x:60,y:0},{x:60,y:40},{x:100,y:40},{x:100,y:60},{x:140,y:60},{x:140,y:40}], [constraints[1]]), false);
});

test('reference length binds manual constraints without accepting extra detours', () => {
  const endpoints = {from, to, ...manualPipeVias(constraints, [])};
  const length = layoutReferenceLength(endpoints, [], 500, 5);
  assert.ok(length >= 280 && length < 500, `reference ${length}`);
});

test('sequential retry keeps a fixed segment while routing a neighbor', () => {
  const make = (id, a, b, manualConstraints) => {
    const anchors = manualPipeVias(manualConstraints, []);
    const route = routeOrthogonalConnection({from:a,to:b,...anchors,obstacles:[],clearance:13,astar:true});
    assert.equal(route.status, 'routed');
    return {id, role:'neutral', points:route.points, nodes:[{ref:id+'a',x:a.x,y:a.y},{ref:id+'b',x:b.x,y:b.y}], endpoints:{from:a,to:b,...anchors,manual:manualConstraints.length>0,constraints:manualConstraints}};
  };
  const fixed = [{kind:'segment',from:{x:60,y:40},to:{x:140,y:40}}];
  const first = make('fixed',from,to,fixed);
  const second = make('neighbor',{x:0,y:-100,direction:'right'},{x:200,y:50,direction:'left'},[]);
  const compiled = sequentialLayoutRoutes([first,second], []);
  assert.ok(compiled, 'neighbor routes around fixed pipe');
  assert.ok(manualRouteMatches(compiled.routes.fixed.points, fixed));
  assert.notEqual(JSON.stringify(compiled.routes.neighbor.points), JSON.stringify(second.points));
});
