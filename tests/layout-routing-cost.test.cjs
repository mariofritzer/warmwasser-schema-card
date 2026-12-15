const { test } = require('node:test');
const assert = require('node:assert/strict');
const { layoutRouteCost, layoutReferenceLength, routeOrthogonalConnection } = require('./helpers/routing-harness.cjs');

const from = { x:0, y:0, direction:'right' }, to = { x:200, y:0, direction:'left' };
const endpoints = { from, to, vias:[] };
const wall = { x:70, y:-250, width:60, height:500 };

test('independent reference respects port directions and required junctions', () => {
  assert.equal(layoutReferenceLength(endpoints, [], 700), 200);
  assert.equal(layoutReferenceLength({
    from:{...from, direction:'top'}, to:{...to, direction:'top'}, vias:[]
  }, [], 700), 232);
  assert.equal(layoutReferenceLength({ ...endpoints, vias:[{ x:100, y:70.5 }] }, [], 700), 341);
});

test('the shortest path can exceed the old cutoff due to a single obstacle', () => {
  // 250 units to the edge, 13 units clearance, one more to leave the closed box.
  assert.equal(layoutReferenceLength(endpoints, [wall], 900), 728);
  assert.equal(layoutReferenceLength(endpoints, [wall], 900, 5), 712);
  assert.equal(layoutReferenceLength(endpoints, [wall, {...wall,x:5000}], 900), 728);
});

test('the reference uses the shortest length even when the planner prefers fewer bends', () => {
  const obstacles = [{x:50,y:-30,width:15,height:31}, {x:130,y:-1,width:15,height:31}];
  const { points } = routeOrthogonalConnection({ ...endpoints, obstacles, clearance:13, lead:16, astar:true });
  const length = points.slice(1).reduce((sum,p,i) =>
    sum + Math.abs(p.x-points[i].x) + Math.abs(p.y-points[i].y), 0);
  assert.equal(length, 288); // One lane around both obstacles at y = ±44.
  assert.equal(layoutReferenceLength(endpoints, obstacles, length), 260); // Switch lanes from +15 to -15.
});

function pipe(y) {
  return { points:[from, {x:20,y:0}, {x:20,y}, {x:180,y}, {x:180,y:0}, to], crossings:[] };
}

test('score counts all lengths, bends and bridges, plus only the worst avoidable excess', () => {
  const routes = { a:pipe(264), b:pipe(310) };
  routes.a.crossings.push({bridge:true});
  routes.b.crossings.push({bridge:false});
  const reference = (_, points, length) => layoutReferenceLength(endpoints, [wall], length);
  const first = layoutRouteCost({a:routes.a}, reference);
  assert.equal(first.score, 728 + 4*20 + 60);
  assert.equal(first.retry, false);
  const both = layoutRouteCost(routes, reference);
  assert.equal(both.score, first.score + 820 + 4*20 + 92);
  assert.equal(both.retry, true);
  assert.equal(both.longest, 'b');
  const fixed = layoutRouteCost(routes, reference, id => id === 'a');
  assert.equal(fixed.score, both.score);
  assert.equal(fixed.retry, false);
  assert.equal(layoutRouteCost(routes, () => 200).score, first.score + 820 + 4*20 + 620);
});

test('a short validated lead remains usable if the independent planner needs more room', () => {
  const short = { from, to:{x:26,y:0,direction:'left'}, vias:[] };
  assert.equal(layoutReferenceLength(short, [], 30), 30);
});
