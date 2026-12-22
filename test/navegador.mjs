// Arranca Chrome sin ventana, abre una URL y permite evaluar código en la página.
// Sin dependencias: usa el WebSocket que trae Node 22 y el protocolo de DevTools.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME_BIN || '/usr/bin/google-chrome';

export async function abrirNavegador({ puerto = 9333, perfil = null } = {}) {
  const dir = perfil || mkdtempSync(join(tmpdir(), 'rm-chrome-'));
  const proc = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run',
    '--disable-dev-shm-usage', '--hide-scrollbars',
    `--remote-debugging-port=${puerto}`, `--user-data-dir=${dir}`,
    '--window-size=1280,900', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = '';
  proc.stderr.on('data', (d) => { stderr += d.toString(); });

  const base = `http://127.0.0.1:${puerto}`;
  let version = null;
  for (let i = 0; i < 100; i++) {
    try { version = await (await fetch(`${base}/json/version`)).json(); break; }
    catch { await new Promise((r) => setTimeout(r, 150)); }
  }
  if (!version) throw new Error('Chrome no arrancó: ' + stderr.slice(0, 400));

  const targets = await (await fetch(`${base}/json/list`)).json();
  const page = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let id = 0;
  const pendientes = new Map();
  const consola = [];
  const errores = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pendientes.has(msg.id)) { pendientes.get(msg.id)(msg); pendientes.delete(msg.id); return; }
    if (msg.method === 'Runtime.consoleAPICalled') {
      const texto = (msg.params.args || []).map((a) => a.value ?? a.description ?? '').join(' ');
      consola.push({ tipo: msg.params.type, texto });
      if (msg.params.type === 'error') errores.push(texto);
    }
    if (msg.method === 'Page.javascriptDialogOpening') {
      ws.send(JSON.stringify({ id: ++id, method: 'Page.handleJavaScriptDialog', params: { accept: true } }));
      return;
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      errores.push(d.exception?.description || d.text || 'excepción');
    }
  };
  const enviar = (method, params = {}) => new Promise((res, rej) => {
    const mid = ++id;
    pendientes.set(mid, (m) => (m.error ? rej(new Error(method + ': ' + JSON.stringify(m.error))) : res(m.result)));
    ws.send(JSON.stringify({ id: mid, method, params }));
  });

  await enviar('Runtime.enable');
  await enviar('Page.enable');
  await enviar('Log.enable');

  const api = {
    consola, errores,
    async ir(url, { esperar = 'load' } = {}) {
      const listo = new Promise((res) => {
        const h = (ev) => { const m = JSON.parse(ev.data); if (m.method === 'Page.loadEventFired') { ws.removeEventListener('message', h); res(); } };
        ws.addEventListener('message', h);
      });
      await Promise.race([enviar('Page.navigate', { url }), new Promise((r) => setTimeout(r, 20000))]);
      if (esperar === 'load') await Promise.race([listo, new Promise((r) => setTimeout(r, 12000))]);
      await new Promise((r) => setTimeout(r, 400));
    },
    async evaluar(expr, { awaitPromise = true } = {}) {
      const r = await enviar('Runtime.evaluate', { expression: expr, awaitPromise, returnByValue: true, userGesture: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result?.value;
    },
    async esperar(expr, { intentos = 40, pausa = 150 } = {}) {
      for (let i = 0; i < intentos; i++) {
        try { if (await api.evaluar(expr)) return true; } catch {}
        await new Promise((r) => setTimeout(r, pausa));
      }
      return false;
    },
    async captura(path) {
      const { data } = await enviar('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
      writeFileSync(path, Buffer.from(data, 'base64'));
      return path;
    },
    async limpiarConsola() { consola.length = 0; errores.length = 0; },
    async cerrar() {
      try { ws.close(); } catch {}
      try { proc.kill('SIGKILL'); } catch {}
      if (!perfil) { try { rmSync(dir, { recursive: true, force: true }); } catch {} }
    },
  };
  return api;
}
