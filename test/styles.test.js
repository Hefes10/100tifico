const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const cssPath = path.resolve(__dirname, '..', 'src', 'styles', 'styles.css');
const css = fs.readFileSync(cssPath, 'utf8').replace(/\s+/g, ' ');

// Devuelve el contenido del primer bloque `{ ... }` que sigue al selector dado.
function bloque(selector) {
  const escapado = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = css.match(new RegExp(`${escapado}\\s*\\{([^}]*)\\}`));
  return match ? match[1] : null;
}

test('la grilla usa una columna por defecto y el contenedor mide el ancho disponible', () => {
  assert.match(css, /container-type:\s*inline-size/);
  assert.match(css, /\.Characters\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  assert.match(css, /\.Characters\s*\{[^}]*gap:\s*1\.5rem/);
});

test('la grilla pasa a dos columnas desde 600px y a tres desde 900px', () => {
  assert.match(
    css,
    /@container \(min-width: 600px\)\s*\{\s*\.Characters\s*\{\s*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/
  );
  assert.match(
    css,
    /@container \(min-width: 900px\)\s*\{\s*\.Characters\s*\{\s*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/
  );
});

test('el contenido principal puede achicarse sin desbordar', () => {
  assert.ok(css.includes('minmax(0, 976px)'));
  assert.ok(!css.includes('minmax(auto, 976px)'));
  assert.ok(css.includes('overflow-wrap: anywhere'));
});

test('la tarjeta tiene foco visible', () => {
  const bloqueFoco = bloque('.Character-item a:focus-visible');
  assert.ok(bloqueFoco !== null, 'falta el bloque .Character-item a:focus-visible');
  assert.match(bloqueFoco, /outline:/);
});

test('con movimiento reducido el indicador queda estático', () => {
  const idx = css.indexOf('@media (prefers-reduced-motion: reduce)');
  assert.ok(idx !== -1, 'falta el @media (prefers-reduced-motion: reduce)');
  const despues = css.slice(idx);
  assert.match(despues, /\.Main-loading\s*\{\s*animation:\s*none/);
});

test('existe la utilidad visually-hidden', () => {
  assert.ok(css.includes('.visually-hidden {'));
});
