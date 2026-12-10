const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { pathToFileURL } = require('url');

let mod;
before(async () => {
  mod = await import(pathToFileURL(path.join(__dirname, '..', 'src', 'templates', 'characterList.js')).href);
});

const rick = { id: 1, name: 'Rick Sanchez', image: 'https://x/1.jpeg' };

test('escapeHtml escapa los caracteres especiales de HTML', () => {
  assert.equal(mod.escapeHtml('<a href="x">&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
  assert.equal(mod.escapeHtml(undefined), '');
});

test('renderCharacterCard arma un único enlace al detalle con imagen de alt vacío y el nombre debajo', () => {
  const html = mod.renderCharacterCard(rick);
  assert.ok(html.includes('href="#/1/"'));
  assert.ok(html.includes('src="https://x/1.jpeg"'));
  assert.ok(html.includes('alt=""'));
  assert.ok(html.includes('<h2>Rick Sanchez</h2>'));
  assert.equal(html.match(/<a /g).length, 1);
  assert.ok(html.indexOf('<img') < html.indexOf('<h2>'));
});

test('renderCharacterCard escapa el nombre', () => {
  const html = mod.renderCharacterCard({ ...rick, name: '<b>Evil</b>' });
  assert.ok(html.includes('&lt;b&gt;Evil&lt;/b&gt;'));
  assert.ok(!html.includes('<b>'));
});

test('renderCharacterGrid muestra una tarjeta por personaje en el orden recibido', () => {
  const list = [
    { id: 1, name: 'Aaa', image: 'a' },
    { id: 2, name: 'Bbb', image: 'b' },
    { id: 3, name: 'Ccc', image: 'c' },
  ];
  const html = mod.renderCharacterGrid(list);
  assert.equal(html.match(/class="Character-item"/g).length, 3);
  assert.ok(html.startsWith('<div class="Characters">'));
  assert.ok(html.indexOf('Aaa') < html.indexOf('Bbb'));
  assert.ok(html.indexOf('Bbb') < html.indexOf('Ccc'));
});

test('renderStatus de carga muestra el indicador decorativo y el texto de carga', () => {
  const html = mod.renderStatus('loading');
  assert.ok(html.includes('class="Main-loading"'));
  assert.ok(html.includes('aria-hidden="true"'));
  assert.ok(html.includes('Cargando personajes…'));
});

test('renderStatus de éxito retira la carga y anuncia Personajes cargados.', () => {
  const html = mod.renderStatus('success');
  assert.ok(!html.includes('Main-loading'));
  assert.ok(!html.includes('Cargando'));
  assert.ok(html.includes('Personajes cargados.'));
  assert.ok(html.includes('visually-hidden'));
});

test('renderStatus de vacío y de error muestran sus mensajes sin la carga', () => {
  const empty = mod.renderStatus('empty');
  const error = mod.renderStatus('error');
  assert.ok(empty.includes('No hay personajes para mostrar.'));
  assert.ok(error.includes('No se pudieron cargar los personajes.'));
  for (const html of [empty, error]) {
    assert.ok(!html.includes('Main-loading'));
    assert.ok(!html.includes('Cargando'));
  }
});

test('renderStatus lanza con un estado desconocido', () => {
  assert.throws(() => mod.renderStatus('otro'));
});

test('renderHomeShell arranca en carga con una región de estado en español', () => {
  const html = mod.renderHomeShell();
  for (const s of ['role="status"', 'aria-live="polite"', 'lang="es"', 'data-home-status', 'data-home-list']) {
    assert.ok(html.includes(s), s);
  }
  assert.ok(!html.includes('Cargando'));
  assert.ok(html.includes('data-home-status></div>'));
});

test('resolveHomeView maneja éxito, vacío y error', () => {
  const ok = mod.resolveHomeView({ results: [rick] });
  assert.ok(ok.list.includes('Character-item'));
  assert.ok(ok.status.includes('Personajes cargados.'));
  const empty = mod.resolveHomeView({ results: [] });
  assert.equal(empty.list, '');
  assert.ok(empty.status.includes('No hay personajes para mostrar.'));
  for (const bad of [undefined, { error: 'x' }]) {
    const v = mod.resolveHomeView(bad);
    assert.equal(v.list, '');
    assert.ok(v.status.includes('No se pudieron cargar los personajes.'));
  }
});
