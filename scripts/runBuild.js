const { spawn } = require('child_process');
const path = require('path');

const DEFAULT_BUILD_TIMEOUT_MS = 90000;
// Margen que el hook de las pruebas suma al límite del build.
const HOOK_TIMEOUT_MARGIN_MS = 30000;
// Máximo que aceptan los timers de Node (2^31 - 1); por encima, se disparan a 1 ms.
const MAX_TIMER_MS = 2147483647;

function getBuildTimeoutMs(env = process.env) {
  const raw = env.BUILD_TIMEOUT_MS;
  if (typeof raw === 'string' && /^\d+$/.test(raw.trim())) {
    const value = Number(raw.trim());
    if (
      Number.isSafeInteger(value) &&
      value > 0 &&
      value + HOOK_TIMEOUT_MARGIN_MS <= MAX_TIMER_MS
    ) {
      return value;
    }
  }
  return DEFAULT_BUILD_TIMEOUT_MS;
}

function runCommand(command, args, { cwd, timeoutMs }) {
  return new Promise((resolve, reject) => {
    let child;
    try {
      child = spawn(command, args, {
        cwd,
        stdio: ['ignore', 'pipe', 'pipe'],
        detached: process.platform !== 'win32',
        shell: process.platform === 'win32'
      });
    } catch (err) {
      reject(err);
      return;
    }

    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let settled = false;

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });

    const timer = setTimeout(() => {
      timedOut = true;
      if (process.platform === 'win32') {
        try { child.kill('SIGKILL'); } catch (_) { /* ya terminó */ }
      } else {
        try {
          process.kill(-child.pid, 'SIGKILL');
        } catch (_) {
          try { child.kill('SIGKILL'); } catch (__) { /* ya terminó */ }
        }
      }
      // Un nieto que siga vivo no debe bloquear el cierre de los pipes.
      child.stdout.destroy();
      child.stderr.destroy();
    }, timeoutMs);

    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });

    child.on('close', (code, signal) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ status: code, signal, stdout, stderr, timedOut });
    });
  });
}

function runBuild(outputPath, { cwd, timeoutMs } = {}) {
  return runCommand('npm', ['run', 'build', '--', '--output-path', outputPath], {
    cwd: cwd ?? path.resolve(__dirname, '..'),
    timeoutMs: timeoutMs ?? getBuildTimeoutMs()
  });
}

function buildTimeoutError(timeoutMs, result) {
  return new Error(
    `El build superó el tiempo límite de ${timeoutMs} ms y se cortó.\n${result.stdout}${result.stderr}`
  );
}

module.exports = {
  DEFAULT_BUILD_TIMEOUT_MS,
  getBuildTimeoutMs,
  runCommand,
  runBuild,
  buildTimeoutError
};
