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

function sufijoPreliminar(v) {
  const sinBuild = String(v).trim().replace(/^v/, '').split('+')[0];
  const i = sinBuild.indexOf('-');
  return i === -1 ? null : sinBuild.slice(i + 1);
}

function esPreliminar(v) {
  return sufijoPreliminar(v) !== null;
}

function compararVersiones(a, b) {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1;
  }
  const sa = sufijoPreliminar(a);
  const sb = sufijoPreliminar(b);
  if (sa === null && sb === null) return 0;
  if (sa !== null && sb === null) return -1;
  if (sa === null && sb !== null) return 1;
  const ia = sa.split('.');
  const ib = sb.split('.');
  const n = Math.min(ia.length, ib.length);
  for (let i = 0; i < n; i++) {
    const x = ia[i];
    const y = ib[i];
    const nx = /^\d+$/.test(x);
    const ny = /^\d+$/.test(y);
    if (nx && ny) {
      const dx = Number(x);
      const dy = Number(y);
      if (dx !== dy) return dx < dy ? -1 : 1;
    } else if (nx !== ny) {
      return nx ? -1 : 1;
    } else if (x !== y) {
      return x < y ? -1 : 1;
    }
  }
  if (ia.length === ib.length) return 0;
  return ia.length < ib.length ? -1 : 1;
}

function cumpleMinimo(version, minimos) {
  const minimo = minimos[parseVersion(version)[0]];
  if (minimo === undefined) return false;
  return compararVersiones(version, minimo) >= 0;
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

test('una versión preliminar se ordena por debajo de la estable con los mismos números', () => {
  assert.ok(compararVersiones('5.94.0-beta.1', '5.94.0') < 0);
  assert.ok(compararVersiones('5.94.0', '5.94.0-beta.1') > 0);
  assert.ok(compararVersiones('1.4.2-rc.0', '1.4.2') < 0);
  assert.equal(cumpleMinimo('5.94.0-beta.1', { 5: '5.94.0' }), false);
  assert.equal(cumpleMinimo('2.2.3-alpha', { 1: '1.0.2', 2: '2.2.3' }), false);
});

test('compararVersiones ordena números y preliminares entre sí', () => {
  assert.equal(compararVersiones('5.94.0', '5.94.0'), 0);
  assert.equal(compararVersiones('5.94.0+build.1', '5.94.0'), 0);
  assert.ok(compararVersiones('5.95.0-beta.1', '5.94.0') > 0);
  assert.ok(compararVersiones('1.0.0-alpha', '1.0.0-beta') < 0);
  assert.ok(compararVersiones('1.0.0-beta.2', '1.0.0-beta.11') < 0);
  assert.ok(compararVersiones('1.0.0-alpha', '1.0.0-alpha.1') < 0);
  assert.ok(compararVersiones('1.0.0-1', '1.0.0-alpha') < 0);
});

test('esPreliminar detecta el sufijo de prerelease', () => {
  assert.equal(esPreliminar('5.94.0-beta.1'), true);
  assert.equal(esPreliminar('5.94.0'), false);
  assert.equal(esPreliminar('5.94.0+build.5'), false);
  assert.equal(esPreliminar('v1.0.0-rc.1'), true);
});

module.exports = {
  parseVersion,
  cumpleMinimo,
  compararVersiones,
  esPreliminar,
  versionesResueltas,
  MINIMOS
};
