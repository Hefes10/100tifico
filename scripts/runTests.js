// Punto de entrada de `node --test test/`.
// En Node >= 21 los argumentos de `--test` son patrones glob y un directorio
// no se expande: Node lo carga como módulo y usa el "main" de test/package.json,
// que apunta acá. Este archivo carga todos los *.test.js de test/.
const fs = require('node:fs');
const path = require('node:path');

const testDir = path.join(__dirname, '..', 'test');

fs.readdirSync(testDir)
  .filter((file) => file.endsWith('.test.js'))
  .sort()
  .forEach((file) => require(path.join(testDir, file)));
