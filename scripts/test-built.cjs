const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const built = path.join(root, 'dist', 'warmwasser-schema-card.js');
if (!fs.existsSync(built)) throw new Error('Run npm run build first');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'warmwasser-built-test-'));
try {
  fs.cpSync(path.join(root, 'tests'), path.join(tmp, 'tests'), { recursive: true });
  fs.copyFileSync(built, path.join(tmp, 'warmwasser-schema-card.js'));
  const files = fs.readdirSync(path.join(tmp, 'tests')).filter(f => f.endsWith('.test.cjs')).sort();
  const result = spawnSync(process.execPath, ['--test', ...files.map(f => path.join(tmp, 'tests', f))], { cwd: tmp, stdio: 'inherit' });
  if (result.error) throw result.error;
  process.exitCode = result.status === null ? 1 : result.status;
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
