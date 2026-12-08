const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

// Versión mínima segura por versión mayor, según los advisories de Dependabot.
const MINIMOS = {
  webpack: { 5: '5.94.0' },
  terser: { 5: '5.14.2' },
  json5: { 1: '1.0.2', 2: '2.2.3' },
  'loader-utils': { 1: '1.4.2', 2: '2.0.4', 3: '3.2.1' },
  'dns-packet': { 5: '5.4.0' }
};

function parseVersion(v) {
  const base = String(v).trim().replace(/^v/, '').split(/[-+]/)[0];
  const partes = base.split('.').map((n) => Number.parseInt(n, 10));
  return [0, 1, 2].map((i) => (Number.isFinite(partes[i]) ? partes[i] : 0));
}

function cumpleMinimo(version, minimos) {
  const actual = parseVersion(version);
  const minimo = minimos[actual[0]];
  if (minimo === undefined) return false;
  const req = parseVersion(minimo);
  for (let i = 0; i < 3; i++) {
    if (actual[i] !== req[i]) return actual[i] > req[i];
  }
  return true;
}

let lockCache;
function leerLock() {
  if (!lockCache) {
    lockCache = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
  }
  return lockCache;
}

function versionesResueltas(nombre) {
  const lock = leerLock();
  const sufijo = `node_modules/${nombre}`;
  return Object.entries(lock.packages || {})
    .filter(([ruta]) => ruta === sufijo || ruta.endsWith(`/${sufijo}`))
    .map(([ruta, info]) => ({ ruta, version: info.version }));
}

test('el lockfile es v2+ y tiene la sección packages', () => {
  const lock = leerLock();
  assert.ok(lock.lockfileVersion >= 2, `lockfileVersion es ${lock.lockfileVersion}`);
  assert.equal(typeof lock.packages, 'object');
  assert.notEqual(lock.packages, null);
});

for (const [nombre, minimos] of Object.entries(MINIMOS)) {
  test(`${nombre}: todas las versiones resueltas están fuera de los rangos vulnerables`, () => {
    const resueltas = versionesResueltas(nombre);
    assert.ok(resueltas.length > 0, `no se encontró ninguna versión resuelta de ${nombre}`);
    const malas = resueltas.filter(({ version }) => !cumpleMinimo(version, minimos));
    assert.deepEqual(
      malas,
      [],
      `versiones vulnerables de ${nombre}:\n` +
        malas.map(({ ruta, version }) => `  ${ruta}@${version}`).join('\n')
    );
  });
}

test('cumpleMinimo compara bien', () => {
  assert.equal(cumpleMinimo('1.4.0', { 1: '1.4.2' }), false);
  assert.equal(cumpleMinimo('1.4.2', { 1: '1.4.2' }), true);
  assert.equal(cumpleMinimo('2.2.1', { 1: '1.0.2', 2: '2.2.3' }), false);
  assert.equal(cumpleMinimo('5.100.0', { 5: '5.94.0' }), true);
  assert.equal(cumpleMinimo('4.0.0', { 5: '5.4.0' }), false);
  assert.deepEqual(parseVersion('5.94.0'), [5, 94, 0]);
  assert.deepEqual(parseVersion('5.94.0-beta.1'), [5, 94, 0]);
});

module.exports = { parseVersion, cumpleMinimo, versionesResueltas, MINIMOS };
