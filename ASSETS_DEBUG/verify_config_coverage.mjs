import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = 'c:\\.Skripsi\\game\\Auto_improve';
const OUT_DIR = 'C:\\Users\\Rafi\\.gemini\\antigravity\\brain\\1bd43648-b107-4963-b811-926ccf63b333\\scratch';
const OBSCURA_PORT = 9233;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ttf': 'font/ttf',
  '.TTF': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav'
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = urlPath === '/' ? 'ASSETS_DEBUG/index.html' : urlPath.replace(/^\/+/, '');
      const fullPath = path.join(ROOT, rel);
      if (!fullPath.startsWith(ROOT) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      const ext = path.extname(fullPath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

async function waitForObscuraVersion(port) {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (r.ok) {
        const info = await r.json();
        if (info && info.webSocketDebuggerUrl) return info.webSocketDebuggerUrl;
      }
    } catch (_) {}
    await new Promise(r => setTimeout(r, 200));
  }
  throw new Error('Obscura CDP endpoint did not become ready');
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
        if (msg.error) rej(new Error(`${msg.error.message || JSON.stringify(msg.error)}`));
        else res(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        const ex = msg.params && msg.params.exceptionDetails;
        const desc = (ex && ex.exception && (ex.exception.description || ex.exception.value)) || (ex && ex.text) || 'unknown';
        const loc = ex && ex.url ? ` @ ${ex.url}:${ex.lineNumber}:${ex.columnNumber}` : '';
        errors.push(`RuntimeException: ${desc}${loc}`);
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params && msg.params.type === 'error') {
        const args = (msg.params.args || []).map(a => a.value || a.description || '').join(' ');
        errors.push(`ConsoleError: ${args}`);
      }
    });

    ws.addEventListener('open', async () => {
      try {
        let sessionId = null;
        const call = (method, params = {}, sid = sessionId) => new Promise((res, rej) => {
          const id = nextId++;
          pending.set(id, { res, rej });
          const payload = { id, method, params };
          if (sid) payload.sessionId = sid;
          ws.send(JSON.stringify(payload));
        });
        const ct = await call('Target.createTarget', { url: 'about:blank' }, null);
        const at = await call('Target.attachToTarget', { targetId: ct.targetId, flatten: true }, null);
        sessionId = at.sessionId;
        const evalExpr = async (expr) => {
          const out = await call('Runtime.evaluate', {
            expression: expr,
            awaitPromise: true,
            returnByValue: true
          });
          if (out && out.exceptionDetails) {
            throw new Error(`EvalError: ${out.exceptionDetails.text || JSON.stringify(out.exceptionDetails)}`);
          }
          return out && out.result ? out.result.value : undefined;
        };
        resolve({ ws, call, evalExpr, errors });
      } catch (e) {
        reject(e);
      }
    });
    ws.addEventListener('error', (err) => reject(err));
  });
}

async function saveShot(cdp, name) {
  const shot = await cdp.call('Page.captureScreenshot', { format: 'png' });
  const filePath = path.join(OUT_DIR, name);
  fs.writeFileSync(filePath, Buffer.from(shot.data, 'base64'));
  return filePath;
}

const UI_PAGES = [
  'ui_compass_menu_debugger.html',
  'ui_hud_debugger.html',
  'ui_shop_debugger.html',
  'ui_social_hub_debugger.html',
  'ui_daily_quests_debugger.html',
  'ui_wardrobe_debugger.html',
  'ui_progression_debugger.html',
  'ui_theta_debugger.html',
  'ui_core_modals_debugger.html',
  'ui_global_config_debugger.html'
];

const { server, port } = await startStaticServer();
const obscuraProc = spawn('obscura.exe', [
  'serve',
  '--port', String(OBSCURA_PORT),
  '--allow-private-network',
  '--quiet',
  '--font-dir', path.join(ROOT, 'Fonts')
], { stdio: 'ignore', windowsHide: true });

try {
  const wsUrl = await waitForObscuraVersion(OBSCURA_PORT);
  const cdp = await connectCDP(wsUrl);
  await cdp.call('Page.enable');
  await cdp.call('Runtime.enable');
  await cdp.call('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false
  });

  let totalFailures = 0;
  let totalScenesChecked = 0;

  for (const file of UI_PAGES) {
    cdp.errors.length = 0;
    await cdp.call('Page.navigate', { url: `http://127.0.0.1:${port}/ASSETS_DEBUG/${file}` });
    for (let i = 0; i < 40; i++) {
      const ready = await cdp.evalExpr(`document.readyState === 'complete'`);
      if (ready) break;
      await new Promise(r => setTimeout(r, 100));
    }
    await new Promise(r => setTimeout(r, 350));

    const scenes = await cdp.evalExpr(`Array.from(document.querySelectorAll('#view-bar button')).map(b => b.dataset.scene || b.textContent)`);
    const sceneControlSets = {};

    for (const sceneId of scenes) {
      totalScenesChecked++;
      await cdp.evalExpr(`(() => {
        const b = Array.from(document.querySelectorAll('#view-bar button')).find(x => (x.dataset.scene || x.textContent) === ${JSON.stringify(sceneId)});
        if (b) b.click();
      })()`);
      await new Promise(r => setTimeout(r, 200));

      const audit = await cdp.evalExpr(`(() => {
        const st = document.getElementById('st');
        const selector = 'button, h1, h2, h3, p, span, b, small, canvas, input, select, .card, .hud-panel, .sub-btn, .menu-node, .ui-fixed-panel, .spotlight-card, .unlock-ach-toast, .theta-dock-card, .compass-dial-svg g[data-ui-el], .constellation-svg g[data-ui-el]';
        const nodes = Array.from(st.querySelectorAll(selector));
        let total = 0;
        let covered = 0;
        const uncovered = [];

        function isVisible(n) {
          if (!n || n.id === 'cv' || n.id === 'dbg-el-highlight') return false;
          if (n.tagName === 'STYLE' || n.tagName === 'SCRIPT') return false;
          let cur = n;
          while (cur && cur !== st) {
            const cs = getComputedStyle(cur);
            if (!cs || cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false;
            cur = cur.parentElement;
          }
          const r = n.getBoundingClientRect();
          if (r.width >= 2 && r.height >= 2) return true;
          if (n instanceof SVGElement && n.getBBox) {
            try { const bb = n.getBBox(); return bb.width > 0 && bb.height > 0; } catch (_) {}
          }
          return false;
        }

        for (const n of nodes) {
          if (!isVisible(n)) continue;
          total++;
          const tagged = n.closest('[data-ui-el]');
          const key = tagged ? tagged.getAttribute('data-ui-el') : '';
          if (!key) {
            uncovered.push(n.tagName + (n.id ? '#' + n.id : '') + (n.className ? '.' + String(n.className).trim().replace(/\\s+/g, '.') : ''));
            continue;
          }
          const parts = key.split('.');
          const modKey = parts[0], elId = parts[1];
          const cfgExists = Boolean(UILayoutConfig.CONFIG.ELEMENTS[modKey] && UILayoutConfig.CONFIG.ELEMENTS[modKey][elId]);
          const meta = UILayoutConfig.getElementMeta(modKey, elId);
          const sceneOk = Boolean(meta && Array.isArray(meta.scenes) && (meta.scenes.includes('*') || meta.scenes.includes(${JSON.stringify(sceneId)})));
          if (cfgExists && sceneOk) {
            covered++;
          } else {
            uncovered.push(key + (!cfgExists ? ' (missing CONFIG)' : ' (missing scene ' + ${JSON.stringify(sceneId)} + ')'));
          }
        }

        const panelCards = Array.from(document.querySelectorAll('#panel-body .dbg-el-card[data-el-key]'));
        const cardKeys = panelCards.map(c => c.dataset.elKey);
        const hiddenLeaks = cardKeys.filter(k => !st.querySelector('[data-ui-el="' + k + '"]'));

        const btnEl = document.getElementById('btn-copy-el');
        const btnScene = document.getElementById('btn-copy-scene');
        const btnMod = document.getElementById('btn-copy-module');
        const btnDiff = document.getElementById('btn-copy-diff');
        const btnDl = document.getElementById('btn-download-json');
        const preview = document.getElementById('dbg-export-preview');
        const exportOk = Boolean(btnEl && btnScene && btnMod && btnDiff && btnDl && preview && preview.value.startsWith('// PASTE INTO:'));

        // Pick a visible element card whose node inside #st is on-screen and test live +30 x movement
        let liveMove = { ok: false, reason: 'no testable element' };
        for (const card of panelCards) {
          const k = card.dataset.elKey;
          const node = st.querySelector('[data-ui-el="' + k + '"]');
          if (!node) continue;
          const nr = node.getBoundingClientRect();
          if (nr.width < 4 || nr.height < 4) continue;
          const head = card.querySelector('.dbg-el-head');
          if (!card.querySelector('.dbg-el-body') && head) head.click();
          const xNum = card.querySelector('input[type="number"][data-el-prop="' + k + '.x"]');
          if (!xNum) continue;
          const oldVal = Number(xNum.value);
          const beforeLeft = node.getBoundingClientRect().left;
          xNum.value = String(oldVal + 30);
          xNum.dispatchEvent(new Event('input', { bubbles: true }));
          const afterLeft = node.getBoundingClientRect().left;
          const movedPx = Number((afterLeft - beforeLeft).toFixed(2));
          const dotOn = Boolean(xNum.parentElement && xNum.parentElement.querySelector('.dbg-mod-dot.is-modified'));
          const diffOk = btnDiff ? /diff - [1-9]\\d* changes/.test(btnDiff.textContent) : false;
          const rst = xNum.parentElement ? xNum.parentElement.querySelector('.dbg-row-reset') : null;
          if (rst) rst.click();
          const restoredLeft = node.getBoundingClientRect().left;
          const restoreErr = Math.abs(restoredLeft - beforeLeft);
          liveMove = {
            key: k,
            movedPx,
            dotOn,
            diffOk,
            restoreErr: Number(restoreErr.toFixed(2)),
            ok: movedPx > 10 && dotOn && diffOk && restoreErr < 1.5
          };
          break;
        }

        return {
          total,
          covered,
          uncovered: uncovered.slice(0, 8),
          panelCardCount: cardKeys.length,
          cardKeys,
          hiddenLeaks,
          exportOk,
          liveMove
        };
      })()`);

      sceneControlSets[sceneId] = audit.cardKeys;
      const sceneFailed = audit.uncovered.length > 0 || audit.hiddenLeaks.length > 0 || !audit.exportOk || !audit.liveMove.ok;
      if (sceneFailed) totalFailures++;

      console.log(
        `${file} [${sceneId}]: coverage=${audit.covered}/${audit.total}, panelCards=${audit.panelCardCount}, ` +
        `uncovered=${JSON.stringify(audit.uncovered)}, hiddenLeaks=${JSON.stringify(audit.hiddenLeaks)}, ` +
        `exportOk=${audit.exportOk}, liveMove=${JSON.stringify(audit.liveMove)}`
      );
    }

    // Verify scene scoping changes card keys on key multi-scene pages
    const distinctSets = new Set(Object.values(sceneControlSets).map(arr => arr.join(',')));
    if (scenes.length >= 2 && file === 'ui_compass_menu_debugger.html' && distinctSets.size < 4) {
      totalFailures++;
      console.log(`FAIL ${file}: expected >=4 distinct scene control lists, got ${distinctSets.size}`);
    }
    if (cdp.errors.length) {
      totalFailures++;
      console.log(`PAGE ERRORS ${file}:`, JSON.stringify(cdp.errors));
    }
  }

  // Capture verification screenshots
  // 1-4: Compass Menu scenes + highlight + export preview
  await cdp.call('Page.navigate', { url: `http://127.0.0.1:${port}/ASSETS_DEBUG/ui_compass_menu_debugger.html` });
  await new Promise(r => setTimeout(r, 450));
  await cdp.evalExpr(`(() => {
    const b = document.querySelector('#view-bar button[data-scene="pause_idle"]');
    if (b) b.click();
  })()`);
  await new Promise(r => setTimeout(r, 200));
  await cdp.evalExpr(`(() => {
    const target = document.querySelector('#st [data-ui-el="mainMenu.sector_map"]');
    if (target) target.click();
  })()`);
  await new Promise(r => setTimeout(r, 150));
  await saveShot(cdp, 'cov_compass_pause.png');

  await cdp.evalExpr(`(() => {
    const b = document.querySelector('#view-bar button[data-scene="pause_relic_shop"]');
    if (b) b.click();
  })()`);
  await new Promise(r => setTimeout(r, 250));
  await saveShot(cdp, 'cov_compass_shop.png');

  await cdp.evalExpr(`(() => {
    const b = document.querySelector('#view-bar button[data-scene="title_idle"]');
    if (b) b.click();
  })()`);
  await new Promise(r => setTimeout(r, 250));
  await saveShot(cdp, 'cov_compass_title.png');

  await cdp.evalExpr(`(() => {
    const b = document.querySelector('#view-bar button[data-scene="pause_idle"]');
    if (b) b.click();
  })()`);
  await new Promise(r => setTimeout(r, 200));
  await cdp.evalExpr(`(() => {
    const h = document.querySelector('.dbg-el-card[data-el-key="mainMenu.quickSfx"] .dbg-el-head');
    if (h) h.click();
    const xInp = document.querySelector('.dbg-el-card[data-el-key="mainMenu.quickSfx"] input[type="number"][data-el-prop="mainMenu.quickSfx.x"]');
    if (xInp) {
      xInp.value = '24';
      xInp.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const diffBtn = document.getElementById('btn-copy-diff');
    if (diffBtn) diffBtn.click();
    const eb = document.getElementById('dbg-export-box');
    if (eb && eb.scrollIntoView) eb.scrollIntoView({ block: 'end' });
  })()`);
  await new Promise(r => setTimeout(r, 200));
  await saveShot(cdp, 'cov_export_preview.png');

  // 5-6: HUD Overworld & Dungeon Combat
  await cdp.call('Page.navigate', { url: `http://127.0.0.1:${port}/ASSETS_DEBUG/ui_hud_debugger.html` });
  await new Promise(r => setTimeout(r, 450));
  await cdp.evalExpr(`(() => {
    const b = document.querySelector('#view-bar button[data-scene="overworld"]');
    if (b) b.click();
  })()`);
  await new Promise(r => setTimeout(r, 200));
  await cdp.evalExpr(`(() => {
    const el = document.querySelector('#st [data-ui-el="overworldHud.questPanel"]');
    if (el) el.click();
  })()`);
  await new Promise(r => setTimeout(r, 150));
  await saveShot(cdp, 'cov_hud_overworld.png');

  await cdp.evalExpr(`(() => {
    const b = document.querySelector('#view-bar button[data-scene="dungeon_combat"]');
    if (b) b.click();
  })()`);
  await new Promise(r => setTimeout(r, 200));
  await saveShot(cdp, 'cov_hud_dungeon.png');

  console.log('COVERAGE_TOTAL_SCENES:', totalScenesChecked);
  console.log('COVERAGE_FAILURES:', totalFailures);
  if (totalFailures > 0) process.exitCode = 1;
} finally {
  try { server.close(); } catch (_) {}
  try { obscuraProc.kill('SIGTERM'); } catch (_) {}
}
