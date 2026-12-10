const { test, before, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { pathToFileURL } = require('url');

let getData;
let clearCache;
let calls;
const originalFetch = globalThis.fetch;
const originalLog = console.log;

const rick = { id: 1, name: 'Rick Sanchez' };
const morty = { id: 2, name: 'Morty Smith' };

before(async () => {
  const mod = await import(pathToFileURL(path.join(__dirname, '..', 'src', 'utils', 'getData.js')).href);
  getData = mod.default;
  clearCache = mod.clearCache;
});

beforeEach(() => {
  clearCache();
  calls = [];
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  console.log = originalLog;
});

test('repetir una consulta exitosa devuelve los mismos datos sin otro pedido a la API', async () => {
  globalThis.fetch = async (url) => { calls.push(url); return { ok: true, json: async () => rick }; };
  assert.deepEqual(await getData(1), rick);
  assert.deepEqual(await getData(1), rick);
  assert.equal(calls.length, 1);
});

test('repetir la consulta del listado no vuelve a pedir a la API', async () => {
  const listado = { results: [rick, morty] };
  globalThis.fetch = async (url) => { calls.push(url); return { ok: true, json: async () => listado }; };
  assert.deepEqual(await getData(), listado);
  assert.deepEqual(await getData(), listado);
  assert.equal(calls.length, 1);
});

test('una consulta distinta que no está en caché hace su propio pedido y devuelve sus datos', async () => {
  globalThis.fetch = async (url) => {
    calls.push(url);
    return { ok: true, json: async () => (url.endsWith('/1') ? rick : morty) };
  };
  assert.deepEqual(await getData(1), rick);
  assert.deepEqual(await getData(2), morty);
  assert.equal(calls.length, 2);
  assert.equal(calls[1], 'https://rickandmortyapi.com/api/character/2');
  assert.deepEqual(await getData(1), rick);
  assert.equal(calls.length, 2);
});

test('si una consulta falla, repetirla hace un nuevo pedido a la API', async () => {
  console.log = () => {};
  globalThis.fetch = async (url) => { calls.push(url); throw new Error('red'); };
  assert.equal(await getData(1), undefined);
  globalThis.fetch = async (url) => { calls.push(url); return { ok: true, json: async () => rick }; };
  assert.deepEqual(await getData(1), rick);
  assert.equal(calls.length, 2);
  assert.deepEqual(await getData(1), rick);
  assert.equal(calls.length, 2);
});

test('una respuesta con error de la API no se guarda en caché', async () => {
  const err = { error: 'Character not found' };
  globalThis.fetch = async (url) => { calls.push(url); return { ok: false, json: async () => err }; };
  assert.deepEqual(await getData(999), err);
  assert.deepEqual(await getData(999), err);
  assert.equal(calls.length, 2);
});
