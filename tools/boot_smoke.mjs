import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const isMobile = args.includes('--mobile');
const outIdx = args.indexOf('--out');
const OUT_DIR = outIdx >= 0 && args[outIdx + 1]
  ? path.resolve(args[outIdx + 1])
  : path.join(ROOT, '.tmp_smoke');
fs.mkdirSync(OUT_DIR, { recursive: true });

const OBSCURA_PORT = 9240 + Math.floor(Math.random() * 40);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.TTF': 'font/ttf',
  '.otf': 'font/otf',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav'
};

const notFound = [];

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = urlPath === '/' ? 'DEVELOPING.html' : urlPath.replace(/^\/+/, '');
      const fullPath = path.join(ROOT, rel);
      if (!fullPath.startsWith(ROOT) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        notFound.push(rel);
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(fullPath)] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

async function waitForObscura(port) {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (r.ok) {
        const j = await r.json();
        if (j && j.webSocketDebuggerUrl) return j.webSocketDebuggerUrl;
      }
    } catch (_) {}
    await new Promise(r => setTimeout(r, 200));
  }
  throw new Error('Obscura CDP did not start');
}

function connectCDP(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();
    const errors = [];

    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        msg.error ? rej(new Error(msg.error.message || JSON.stringify(msg.error))) : res(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        const ex = msg.params && msg.params.exceptionDetails;
        const desc = (ex && ex.exception && (ex.exception.description || ex.exception.value)) || (ex && ex.text) || 'unknown';
        const loc = ex && ex.url ? ` @ ${ex.url}:${ex.lineNumber}:${ex.columnNumber}` : '';
        errors.push(`RuntimeException: ${desc}${loc}`);
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params && msg.params.type === 'error') {
        const txt = (msg.params.args || []).map(a => a.value ?? a.description ?? '').join(' ');
        errors.push(`ConsoleError: ${txt}`);
      }
    });

    ws.addEventListener('open', async () => {
      try {
        let sid = null;
        const call = (method, params = {}, s = sid) => new Promise((res, rej) => {
          const id = nextId++;
          pending.set(id, { res, rej });
          const payload = { id, method, params };
          if (s) payload.sessionId = s;
          ws.send(JSON.stringify(payload));
        });
        const ct = await call('Target.createTarget', { url: 'about:blank' }, null);
        const at = await call('Target.attachToTarget', { targetId: ct.targetId, flatten: true }, null);
        sid = at.sessionId;
        await call('Page.enable');
        await call('Runtime.enable');
        const evalExpr = async (expression) => {
          const out = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
          if (out && out.exceptionDetails) {
            const desc = out.exceptionDetails.exception?.description || out.exceptionDetails.text;
            errors.push(`EvalError: ${desc}`);
            return null;
          }
          return out && out.result ? out.result.value : undefined;
        };
        resolve({ ws, call, evalExpr, errors });
      } catch (e) {
        reject(e);
      }
    });
    ws.addEventListener('error', reject);
  });
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function shot(cdp, name) {
  const s = await cdp.call('Page.captureScreenshot', { format: 'png' });
  const fp = path.join(OUT_DIR, name);
  fs.writeFileSync(fp, Buffer.from(s.data, 'base64'));
  return fp;
}

async function run() {
  const { server, port } = await startStaticServer();
  const obscura = spawn('obscura.exe', [
    'serve',
    '--port', String(OBSCURA_PORT),
    '--allow-private-network',
    '--quiet',
    '--font-dir', path.join(ROOT, 'Fonts')
  ], { stdio: 'ignore', windowsHide: true });

  const prefix = isMobile ? 'mobile_' : 'desktop_';
  const shots = [];
  let cdp = null;
  let probes = {};

  try {
    const wsUrl = await waitForObscura(OBSCURA_PORT);
    cdp = await connectCDP(wsUrl);
    await cdp.call('Emulation.setDeviceMetricsOverride', {
      width: isMobile ? 390 : 1280,
      height: isMobile ? 844 : 720,
      deviceScaleFactor: 1,
      mobile: isMobile
    });

    await cdp.call('Page.navigate', { url: `http://127.0.0.1:${port}/DEVELOPING.html` });
    await sleep(1600);
    shots.push(await shot(cdp, `${prefix}01_title.png`));

    // Enter overworld cleanly via New Game -> skip cutscene -> enter(0)
    await cdp.evalExpr(`(() => {
      if (typeof MainMenu !== 'undefined' && MainMenu.close) MainMenu.close();
      if (typeof Cutscenes !== 'undefined' && Cutscenes.skip) Cutscenes.skip(true);
      if (typeof enter === 'function') enter(0);
      const okBtn = Array.from(document.querySelectorAll('#pn button')).find(b => b.textContent.trim() === 'OK');
      if (okBtn) okBtn.click();
    })()`);
    await sleep(700);
    shots.push(await shot(cdp, `${prefix}02_overworld.png`));

    // Open Pause Compass
    await cdp.evalExpr(`(() => { if (typeof MainMenu !== 'undefined' && MainMenu.openPause) MainMenu.openPause(); })()`);
    await sleep(500);
    shots.push(await shot(cdp, `${prefix}03_pause.png`));
    await cdp.evalExpr(`(() => { if (typeof MainMenu !== 'undefined' && MainMenu.close) MainMenu.close(); })()`);
    await sleep(300);

    // Open Buku (FieldWindow)
    await cdp.evalExpr(`(() => { if (typeof FieldWindow !== 'undefined' && FieldWindow.open) FieldWindow.open('codex'); })()`);
    await sleep(500);
    shots.push(await shot(cdp, `${prefix}04_buku.png`));
    await cdp.evalExpr(`(() => { if (typeof FieldWindow !== 'undefined' && FieldWindow.close) FieldWindow.close(null, true); })()`);
    await sleep(250);

    // Enter Dungeon & engage first enemy
    await cdp.evalExpr(`(() => {
      if (typeof S !== 'undefined') S.seenTutDungeon = 1;
      if (typeof go === 'function') go(0);
    })()`);
    await sleep(700);
    probes.combat = await cdp.evalExpr(`(() => {
      if (typeof DG === 'undefined' || !DG || !DG.en || !DG.en.length) return { ok: false, reason: 'no_enemies' };
      const e = DG.en[0];
      DG.px = e.x; DG.py = e.y;
      e.eng = true;
      DG.sel = e.id;
      if (typeof cardsR === 'function') cardsR();
      if (typeof ansR === 'function') ansR();
      const txt = document.querySelector('#ans')?.innerText || '';
      return { ok: txt.length > 10, len: txt.length };
    })()`);
    await sleep(400);
    shots.push(await shot(cdp, `${prefix}05_combat.png`));

    const result = {
      ok: cdp.errors.length === 0 && notFound.length === 0 && Boolean(probes.combat && probes.combat.ok),
      viewport: isMobile ? '390x844' : '1280x720',
      errors: cdp.errors,
      notFound,
      probes,
      shots
    };
    console.log(JSON.stringify(result, null, 2));
    cdp.ws.close();
    if (!result.ok) process.exitCode = 1;
  } catch (err) {
    console.error(JSON.stringify({ ok: false, fatal: String(err.stack || err), notFound }));
    process.exitCode = 1;
  } finally {
    obscura.kill();
    server.close();
  }
}

run();
