const { test, before, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { pathToFileURL } = require('url');

let Home;
let clearCache;
const originalFetch = globalThis.fetch;
const originalLog = console.log;

before(async () => {
  Home = (await import(pathToFileURL(path.join(__dirname, '..', 'src', 'pages', 'Home.js')).href)).default;
  clearCache = (await import(pathToFileURL(path.join(__dirname, '..', 'src', 'utils', 'getData.js')).href)).clearCache;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  console.log = originalLog;
  clearCache();
});

function fakeContainer() {
  const status = { innerHTML: '' }; const list = { innerHTML: '' };
  return { status, list, querySelector: (sel) => sel === '[data-home-status]' ? status : sel === '[data-home-list]' ? list : null };
}

test('Home monta una región de estado vacía, sin mensaje de carga', async () => {
  const html = await Home();
  assert.ok(!html.includes('Cargando personajes…'));
  assert.ok(html.includes('role="status"'));
  assert.ok(html.includes('data-home-list'));
});

test('afterRender muestra una tarjeta por personaje y anuncia Personajes cargados.', async () => {
  globalThis.fetch = async () => ({ json: async () => ({ results: [{ id: 1, name: 'Rick Sanchez', image: 'a.jpeg' }, { id: 2, name: 'Morty Smith', image: 'b.jpeg' }] }) });
  const c = fakeContainer();
  await Home.afterRender(c);
  assert.equal(c.list.innerHTML.match(/Character-item/g).length, 2);
  assert.ok(c.list.innerHTML.indexOf('Rick Sanchez') < c.list.innerHTML.indexOf('Morty Smith'));
  assert.ok(c.status.innerHTML.includes('Personajes cargados.'));
  assert.ok(!c.status.innerHTML.includes('Cargando'));
  assert.ok(!c.status.innerHTML.includes('Main-loading'));
});

test('afterRender muestra el mensaje de vacío si no hay personajes', async () => {
  globalThis.fetch = async () => ({ json: async () => ({ results: [] }) });
  const c = fakeContainer();
  await Home.afterRender(c);
  assert.equal(c.list.innerHTML, '');
  assert.ok(c.status.innerHTML.includes('No hay personajes para mostrar.'));
});

test('afterRender muestra el mensaje de error si falla la consulta', async () => {
  console.log = () => {};
  globalThis.fetch = async () => { throw new Error('red'); };
  const c = fakeContainer();
  await Home.afterRender(c);
  assert.equal(c.list.innerHTML, '');
  assert.ok(c.status.innerHTML.includes('No se pudieron cargar los personajes.'));
  assert.ok(!c.status.innerHTML.includes('Cargando'));
});

test('afterRender muestra el mensaje de error si la API responde sin resultados', async () => {
  globalThis.fetch = async () => ({ json: async () => ({ error: 'There is nothing here' }) });
  const c = fakeContainer();
  await Home.afterRender(c);
  assert.ok(c.status.innerHTML.includes('No se pudieron cargar los personajes.'));
});

test('afterRender publica la carga en la región ya montada y luego el resultado', async () => {
  let release;
  globalThis.fetch = () => new Promise((r) => { release = () => r({ json: async () => ({ results: [{ id: 1, name: 'Rick', image: 'a.jpeg' }] }) }); });
  const c = fakeContainer();
  const done = Home.afterRender(c);
  await new Promise((r) => setTimeout(r, 0));
  assert.ok(c.status.innerHTML.includes('Cargando personajes…'));
  release();
  await done;
  assert.ok(c.status.innerHTML.includes('Personajes cargados.'));
  assert.ok(!c.status.innerHTML.includes('Cargando'));
});

test('afterRender inicia la consulta recién después de publicar el indicador de carga', async () => {
  const c = fakeContainer();
  let statusAtFetch;
  globalThis.fetch = async () => {
    statusAtFetch = c.status.innerHTML;
    return { json: async () => ({ results: [{ id: 1, name: 'Rick', image: 'a.jpeg' }] }) };
  };
  await Home.afterRender(c);
  assert.ok(statusAtFetch.includes('Cargando personajes…'));
  assert.ok(c.status.innerHTML.includes('Personajes cargados.'));
});
