const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9223;
const FILE_URL = 'file:///' + path.resolve(__dirname, '../DEVELOPING.html').replace(/\\/g, '/');

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function httpGetJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 1;
    this.callbacks = new Map();
  }

  async connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.wsUrl);
      this.ws.onopen = () => resolve();
      this.ws.onerror = reject;
      this.ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id && this.callbacks.has(msg.id)) {
          const cb = this.callbacks.get(msg.id);
          this.callbacks.delete(msg.id);
          if (msg.error) cb.reject(new Error(msg.error.message));
          else cb.resolve(msg.result);
        }
      };
    });
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.id++;
      this.callbacks.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true
    });
    return res.result ? res.result.value : null;
  }

  async screenshot(filePath) {
    const res = await this.send('Page.captureScreenshot', { format: 'png' });
    const buffer = Buffer.from(res.data, 'base64');
    fs.writeFileSync(filePath, buffer);
    console.log(`[Captured] -> ${filePath}`);
  }

  close() {
    if (this.ws) this.ws.close();
  }
}

async function run() {
  console.log('Launching headless Chrome on port ' + PORT + '...');
  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    '--window-size=1280,720',
    '--disable-gpu',
    '--no-sandbox',
    '--autoplay-policy=no-user-gesture-required',
    FILE_URL
  ], { stdio: 'ignore' });

  let client = null;
  try {
    let connected = false;
    let pages = null;
    for (let i = 0; i < 30; i++) {
      await sleep(200);
      try {
        pages = await httpGetJson(`http://127.0.0.1:${PORT}/json`);
        if (pages && pages.length) {
          connected = true;
          break;
        }
      } catch (e) {}
    }

    if (!connected || !pages || !pages.length) throw new Error('Cannot connect to Chrome DevTools');

    const targetPage = pages.find(p => p.type === 'page') || pages[0];
    client = new CDPClient(targetPage.webSocketDebuggerUrl);
    await client.connect();
    await client.send('Page.enable');
    await client.send('Runtime.enable');

    await sleep(1500);

    // 1. Play Act 1 of Cutscenes
    console.log('Capturing Cutscene Act 1...');
    await client.evaluate(`
      if (typeof Cutscenes !== 'undefined') {
        Cutscenes.play('act1');
      }
    `);
    await sleep(2000);
    await client.screenshot(path.resolve(__dirname, '../verify_cutscene_act1.png'));

    // 2. Jump to Act 4 (Cartography & Compass Rose)
    console.log('Capturing Cutscene Act 4...');
    await client.evaluate(`
      if (typeof Cutscenes !== 'undefined') {
        Cutscenes.play('act4');
      }
    `);
    await sleep(2000);
    await client.screenshot(path.resolve(__dirname, '../verify_cutscene_act4.png'));

    // 3. Jump to Act 6 (Phosphor Codex)
    console.log('Capturing Cutscene Act 6...');
    await client.evaluate(`
      if (typeof Cutscenes !== 'undefined') {
        Cutscenes.play('act6');
      }
    `);
    await sleep(2000);
    await client.screenshot(path.resolve(__dirname, '../verify_cutscene_act6.png'));

    // 4. Enter World Map to inspect Yggdrasil SVG Icon on Map
    console.log('Navigating to World Map...');
    await client.evaluate(`
      if (typeof Cutscenes !== 'undefined') Cutscenes.skip(true);
      const pInput = document.getElementById('pid');
      if (pInput) pInput.value = 'Rafi';
      if (typeof startG === 'function') startG();
      if (typeof Cutscenes !== 'undefined') Cutscenes.skip(true);
      if (typeof setScr === 'function') setScr('map');
    `);
    await sleep(2000);
    await client.screenshot(path.resolve(__dirname, '../verify_map_yggdrasil.png'));

    // 5. Enter Continent 0 Island to inspect Yggdrasil Tree on Island
    console.log('Entering Continent 0 Island to inspect Sacred Yggdrasil Tree...');
    await client.evaluate(`
      if (typeof S !== 'undefined' && S.c && S.c[0]) {
        S.c[0].cnt = 60000;
        S.c[0].act = 1;
      }
      if (typeof cl === 'function') cl();
      if (typeof enter === 'function') enter(0);
      if (typeof cl === 'function') cl();
      if (typeof EX !== 'undefined' && EX.en) {
        const pil = EX.en.find(e => e.t === 'pil');
        if (pil) {
          EX.x = pil.x;
          EX.y = pil.y - 1;
        }
      }
    `);
    await sleep(2500);
    await client.screenshot(path.resolve(__dirname, '../verify_sacred_yggdrasil.png'));

    console.log('All verification snapshots captured successfully!');
  } finally {
    if (client) client.close();
    chromeProc.kill();
  }
}

run().catch(err => {
  console.error('Error during capture:', err);
  process.exit(1);
});
