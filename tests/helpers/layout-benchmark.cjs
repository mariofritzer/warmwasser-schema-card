// Run from the repository root with an external Playwright installation.
// CHROMIUM_PATH optionally selects a specific browser binary.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const { scenarios } = require('./legacy-render.cjs');

async function measure({ scenario, repeats, exact, manual }) {
  Object.assign(hass.states, scenario.states);
  const { heizkreise, ...large } = scenario.config;
  large.layout_editor_beta = true;
  large.verteiler = { anschluesse: Array.from({ length: 12 }, (_, i) => ({
    id: 'slot' + i, richtung: i % 2 ? 'oben' : 'unten', typ: i % 2 ? 'fussboden' : 'heizkoerper',
    status: i === 2 ? 'blind' : 'aktiv', ...(i === 2 ? {} : { pumpe: 'sensor.pump' })
  })) };
  large.layout = { version: 2, components: {
    'additional-heat': { x: -200, y: 20 }, 'solar-collector': { x: -420, y: 40 }, manifolds: { x: 130, y: 920 }
  }};
  // Keep the movement and device set identical, but constrain two independent
  // pipes on the large fixture. The FM and WP cases remain untouched controls.
  if (manual) large.layout.routes = { version:1, connections:{
    'fm-return': {constraints:[{kind:'point',x:228,y:230}]},
    'solar-return-tank': {constraints:[{kind:'point',x:10,y:520}]}
  }};
  const wp = base('getrennt', { ...source('sole'), layout: { version: 2, components: { wp: { x: 330, y: 155 } } } });
  let metrics;
  function timed(fn, name) {
    return function(...args) {
      const t = performance.now();
      try { return fn.apply(this, args); }
      finally {
        metrics[name] = (metrics[name] || 0) + 1;
        metrics[name + 'Ms'] = (metrics[name + 'Ms'] || 0) + performance.now() - t;
      }
    };
  }
  diagramModel = timed(diagramModel, 'model');
  routeDiagramConnections = timed(routeDiagramConnections, 'route');
  compileLayoutBranches = timed(compileLayoutBranches, 'branches');
  const proto = customElements.get('warmwasser-schema-card').prototype;
  proto._render = timed(proto._render, 'render');
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  const rows = [];
  for (const [id, cfg, dx, dy, steps] of [
    ['fm', base('getrennt'), -520, 0, 26], ['wp', wp, 0, 155, 31], ['manifolds', large, 0, 80, 16]
  ]) {
    for (let run = 1; run <= repeats; run++) {
      const phase = async (name, action) => {
        metrics = {};
        const t = performance.now();
        action();
        await frame();
        const ms = performance.now() - t;
        rows.push({ id, run, name, ms, ...metrics });
      };
      await frame();
      await phase('load', () => install(cfg));
      const p = editor._preview, svg = p.shadowRoot.querySelector('svg'), m = svg.getScreenCTM();
      const b = p._drawnModel.components[id];
      const at = i => new DOMPoint(b.origin.x + b.bounds.width / 2 + dx * i / steps,
        b.origin.y + b.bounds.height / 2 + dy * i / steps).matrixTransform(m);
      const fire = (type, i) => {
        const {x, y} = at(i);
        p.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, pointerId: 7,
          button: 0, shiftKey: exact, isPrimary: true, clientX: x, clientY: y }));
      };
      if (editor._layoutHit({clientX:at(0).x,clientY:at(0).y})?.key !== id) throw Error('missed ' + id);
      fire('pointerdown', 0);
      for (let i = 1; i <= steps; i++) {
        // Dispatch in rAF. The editor paints on the next rAF, before the observation callback.
        await phase('drag', () => fire('pointermove', i));
      }
      await phase('save', () => fire('pointerup', steps));
      if (card._layoutResult?.status !== 'applied') throw Error(id + ' not applied');
      const target = config.layout.components[id];
      if (exact && (target.x !== b.origin.x + dx || target.y !== b.origin.y + dy)) throw Error(id + ' missed exact endpoint');
      rows.at(-1).target = target;
    }
  }
  return rows;
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
    page.on('pageerror', err => console.error(err));
    await page.goto(pathToFileURL(resolve(__dirname,'layout-beta.html')).href);
    const scenario = scenarios().find(s => s.name === 'full-system-schicht');
    const repeats = Number(process.argv[2] || 5);
    const exact = process.argv.includes('--exact');
    const manual = process.argv.includes('--manual');
    const rows = await page.evaluate(measure, { scenario, repeats, exact, manual });
    console.log(JSON.stringify({ browser: browser.version(), repeats, exact, manual, rows }));
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
