'use strict';

const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const { execSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const expected = ['main.js', 'index.html', 'styles.css'].map((f) => path.join(dist, f));

describe('build de producción', () => {
  before(() => {
    for (const file of expected) fs.rmSync(file, { force: true });
  });

  it('npm run build termina con código 0', () => {
    try {
      execSync('npm run build', { cwd: root, stdio: 'pipe', timeout: 180000 });
    } catch (err) {
      assert.fail(
        `npm run build falló\nstdout: ${err.stdout}\nstderr: ${err.stderr}`
      );
    }
  });

  it('el build genera main.js, index.html y styles.css en dist', () => {
    for (const file of expected) {
      assert.ok(fs.existsSync(file), `falta ${file}`);
      assert.ok(fs.statSync(file).size > 0, `${file} está vacío`);
    }
  });

  it('index.html referencia main.js', () => {
    const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
    assert.ok(html.includes('main.js'));
  });
});
