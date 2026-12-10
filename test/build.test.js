const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { runBuild, getBuildTimeoutMs, buildTimeoutError } = require('../scripts/runBuild');

const root = path.resolve(__dirname, '..');
let tmpDir;
let result;

const BUILD_TIMEOUT_MS = getBuildTimeoutMs();

before(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cientifico-build-'));
  result = await runBuild(tmpDir, { timeoutMs: BUILD_TIMEOUT_MS });
  if (result.timedOut) throw buildTimeoutError(BUILD_TIMEOUT_MS, result);
}, { timeout: BUILD_TIMEOUT_MS + 30000 });

after(() => {
  if (tmpDir) fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('npm run build termina con código 0', { timeout: BUILD_TIMEOUT_MS + 30000 }, () => {
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('copia styles.css a la salida del build', { timeout: BUILD_TIMEOUT_MS + 30000 }, () => {
  const out = path.join(tmpDir, 'styles.css');
  assert.equal(fs.existsSync(out), true);
  assert.equal(
    fs.readFileSync(out, 'utf8'),
    fs.readFileSync(path.join(root, 'src', 'styles', 'styles.css'), 'utf8')
  );
});

test('genera index.html y main.js', { timeout: BUILD_TIMEOUT_MS + 30000 }, () => {
  assert.equal(fs.existsSync(path.join(tmpDir, 'main.js')), true);
  const htmlPath = path.join(tmpDir, 'index.html');
  assert.equal(fs.existsSync(htmlPath), true);
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.ok(html.includes('styles.css'));
  assert.ok(html.includes('main.js'));
});
