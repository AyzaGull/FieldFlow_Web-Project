// Local demonstration only. Never create, reset or seed a database here.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { setTimeout as pause } from 'node:timers/promises';

const api = fileURLToPath(new URL('./backend/FieldFlow.API/', import.meta.url));
const ui = fileURLToPath(new URL('./frontend/fieldflow-angular/', import.meta.url));
const cli = ui + 'node_modules/@angular/cli/bin/ng.js';
const children = new Set();
let stopping = false;

function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) child.kill('SIGINT');
}
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => stop(0));

function run(cwd, command, args) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit' });
  if (result.status !== 0) throw result.error ?? Error(command + ' failed. See output above.');
}
function serve(cwd, command, args, env) {
  const child = spawn(command, args, { cwd, stdio: 'inherit', env });
  children.add(child);
  child.once('error', error => { console.error(error.message); stop(1); });
  child.once('exit', () => {
    children.delete(child);
    if (!stopping) {
      console.error('Server stopped. Check the output and free ports 5080 and 4200.');
      stop(1);
    }
  });
}
async function waitFor(url) {
  for (let i = 0; i < 90 && !stopping; i++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(2500) });
      if (response.status === 503) break;
      if (response.ok && (await response.json()).data.database === 'Connected') return;
    } catch { /* The server may still be compiling. */ }
    await pause(1000);
  }
  if (!stopping) throw Error('Health check failed. Check MySQL, ports and the three database scripts in README.md.');
}

async function main() {
  run(api, 'dotnet', ['build']);
  if (!existsSync(cli)) {
    if (process.platform === 'win32') run(ui, 'cmd.exe', ['/d', '/c', 'npm ci']);
    else run(ui, 'npm', ['ci']);
  }
  serve(api, 'dotnet', ['bin/Debug/net10.0/FieldFlow.API.dll'], {
    ...process.env, ASPNETCORE_ENVIRONMENT: 'Development', ASPNETCORE_URLS: 'http://localhost:5080'
  });
  await waitFor('http://localhost:5080/api/health');
  if (stopping) return;
  serve(ui, process.execPath, [cli, 'serve'], { ...process.env, NG_CLI_ANALYTICS: 'false' });
  await waitFor('http://localhost:4200/api/health');
  if (!stopping) console.info('FieldFlow is ready. Open http://localhost:4200 or http://localhost:5080/swagger. Press Ctrl+C to stop.');
}
main().catch(error => { console.error(error.message); stop(1); });
