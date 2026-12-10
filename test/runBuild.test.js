const { test } = require('node:test');
const assert = require('node:assert/strict');
const os = require('os');
const {
  DEFAULT_BUILD_TIMEOUT_MS,
  getBuildTimeoutMs,
  runCommand,
  buildTimeoutError
} = require('../scripts/runBuild');

test('runCommand resuelve sin timeout cuando el comando termina', async () => {
  const result = await runCommand(process.execPath, ['-e', 'console.log("ok")'], {
    cwd: os.tmpdir(),
    timeoutMs: 5000
  });
  assert.equal(result.timedOut, false);
  assert.equal(result.status, 0);
  assert.ok(result.stdout.includes('ok'));
});

test(
  'runCommand corta por tiempo límite un proceso colgado y a sus hijos',
  { timeout: 10000, skip: process.platform === 'win32' },
  async () => {
    const start = Date.now();
    const result = await runCommand(
      process.execPath,
      [
        '-e',
        "require('child_process').spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'inherit' }); setInterval(() => {}, 1000)"
      ],
      { cwd: os.tmpdir(), timeoutMs: 300 }
    );
    assert.equal(result.timedOut, true);
    assert.ok(Date.now() - start < 5000);
  }
);

test('buildTimeoutError informa el tiempo límite', () => {
  const { message } = buildTimeoutError(1234, { stdout: 'a', stderr: 'b' });
  assert.ok(message.includes('tiempo límite'));
  assert.ok(message.includes('1234'));
});

test('getBuildTimeoutMs usa la variable de entorno o el valor por defecto', () => {
  assert.equal(getBuildTimeoutMs({ BUILD_TIMEOUT_MS: '5000' }), 5000);
  assert.equal(getBuildTimeoutMs({}), DEFAULT_BUILD_TIMEOUT_MS);
  assert.equal(getBuildTimeoutMs({ BUILD_TIMEOUT_MS: 'abc' }), DEFAULT_BUILD_TIMEOUT_MS);
  assert.equal(getBuildTimeoutMs({ BUILD_TIMEOUT_MS: '0' }), DEFAULT_BUILD_TIMEOUT_MS);
});

test('getBuildTimeoutMs descarta límites que desbordan los timers de Node', () => {
  // El límite más los 30000 ms de margen del hook tiene que entrar en 2^31 - 1.
  assert.equal(getBuildTimeoutMs({ BUILD_TIMEOUT_MS: '2147453647' }), 2147453647);
  assert.equal(getBuildTimeoutMs({ BUILD_TIMEOUT_MS: '2147453648' }), DEFAULT_BUILD_TIMEOUT_MS);
  assert.equal(getBuildTimeoutMs({ BUILD_TIMEOUT_MS: '2147483647' }), DEFAULT_BUILD_TIMEOUT_MS);
  assert.equal(getBuildTimeoutMs({ BUILD_TIMEOUT_MS: '2147483648' }), DEFAULT_BUILD_TIMEOUT_MS);
  assert.equal(getBuildTimeoutMs({ BUILD_TIMEOUT_MS: '99999999999999999999' }), DEFAULT_BUILD_TIMEOUT_MS);
});
