const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const registry = new Map();
const context = { HTMLElement: class {}, customElements: { get: n => registry.get(n), define: (n,c) => registry.set(n,c) }, window: {}, console: { info() {} } };
const source = ['../../warmwasser-schema-card.js', 'routing-experiments.js']
  .map(file => fs.readFileSync(path.join(__dirname, file), 'utf8')).join('\n');
vm.runInNewContext(source + '\nglobalThis.api = { manualPipeVias, manualRouteMatches, manualRouteConflictIndex, manualPipeOffset, sequentialLayoutRoutes, layoutRouteCost, layoutReferenceLength, diagramPortGeometry, routeDiagramConnections, routeOrthogonalConnection, routeDirectedJunctionConnection, validateDirectedFixedPolyline, compileDirectedJunctionBatch, compilePipeRoutes, resolveHeatingGeometry, resolveHeatingEndpointGeometry, resolveDistributorGeometry, resolveLegacyWpHeatingIncidences, heatingCircuitState };', context);
function card(type = 'getrennt', extra = {}) {
  const c = new (registry.get('warmwasser-schema-card'))();
  c.setConfig({ speicher: { typ:type }, fm:{ pumpe:'sensor.pump' }, ...extra });
  c._hass = { language:'de', states:{ 'sensor.pump':{ state:'on', attributes:{} } } };
  return c;
}
module.exports = { ...context.api, card, Card: registry.get('warmwasser-schema-card') };
