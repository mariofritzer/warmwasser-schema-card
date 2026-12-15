// Loaded by routing-harness.cjs in the same VM as the card.
// Only sides backed by the existing drawn connector geometry are declared here.
// Other port directions may describe routing or boundaries, not a symbol side.
function diagramPortGeometry(model, reference) {
  const anchor = diagramPort(model, reference);
  const [id, name] = reference.split('.'), component = model.components[id];
  const port = component && component.ports[name];
  if (!port) throw new Error(`Unknown port: ${reference}`);
  return { anchor, stub: port.stub ? diagramStub(model, reference) : null, side: port.canonicalSide || null };
}

// Candidates are private to this runtime and must retain their search policy.
const directedRouteProvenance = new WeakMap();
function directedPolicy(options) {
  return JSON.stringify({ radius: options.radius ?? 8, bridgeRadius: options.bridgeRadius ?? 6,
    halfWidth: options.halfWidth ?? 5, obstacles: (options.obstacles ?? []).map(o => [o.x,o.y,o.width,o.height,o.owner ?? null]) });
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
