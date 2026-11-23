// tools/headless_inspector.js
// Headless UI Inspection tool supporting --snap <path.png>, --tree <path.json>, and --script <script.json>

const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9225;
const HTML_FILE = path.resolve(__dirname, '..', 'DEVELOPING.html');
const FILE_URL = 'file:///' + HTML_FILE.replace(/\\/g, '/');

function parseArgs() {
  const args = process.argv.slice(2);
  const opts = {
    snap: null,
    tree: null,
    script: null,
    size: '1280,720',
    delay: 1500
  };

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--snap' && args[i + 1]) opts.snap = path.resolve(process.cwd(), args[++i]);
    else if (args[i] === '--tree' && args[i + 1]) opts.tree = path.resolve(process.cwd(), args[++i]);
    else if (args[i] === '--script' && args[i + 1]) opts.script = path.resolve(process.cwd(), args[++i]);
    else if (args[i] === '--size' && args[i + 1]) opts.size = args[++i];
    else if (args[i] === '--delay' && args[i + 1]) opts.delay = parseInt(args[++i], 10);
  }
  return opts;
}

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
    console.log(`[Snap Captured] -> ${filePath}`);
  }

  close() {
    if (this.ws) this.ws.close();
  }
}

async function main() {
  const opts = parseArgs();
  const [width, height] = opts.size.split(',').map(s => parseInt(s.trim(), 10));

  console.log(`Starting Headless Inspector (${width}x${height})...`);
  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    `--window-size=${width},${height}`,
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

    if (!connected || !pages || !pages.length) {
      throw new Error('Failed to connect to Chrome DevTools port ' + PORT);
    }

    const targetPage = pages.find(p => p.type === 'page') || pages[0];
    client = new CDPClient(targetPage.webSocketDebuggerUrl);
    await client.connect();
    await client.send('Page.enable');
    await client.send('Runtime.enable');

    await sleep(opts.delay);

    // If script passed, execute scripted actions
    if (opts.script && fs.existsSync(opts.script)) {
      const scriptContent = fs.readFileSync(opts.script, 'utf8');
      const actions = JSON.parse(scriptContent);
      console.log(`Executing ${actions.length} scripted actions...`);
      for (const act of actions) {
        if (act.type === 'key') {
          await client.evaluate(`
            window.dispatchEvent(new KeyboardEvent('keydown', { key: '${act.name}', bubbles: true }));
          `);
        } else if (act.type === 'eval') {
          await client.evaluate(act.code);
        } else if (act.type === 'wait') {
          await sleep(act.ms || 500);
        }
        if (act.delay) await sleep(act.delay);
      }
      await sleep(500);
    }

    // Dump tree if requested
    if (opts.tree) {
      const tree = await client.evaluate(`
        (() => {
          function getDomTree(root = document.body) {
            const records = [];
            function traverse(el, path) {
              if (!el || el.nodeType !== 1) return;
              const rect = el.getBoundingClientRect();
              const style = window.getComputedStyle(el);
              if (style.display === 'none' || style.visibility === 'hidden') return;
              const role = el.getAttribute('role') || el.tagName.toLowerCase();
              const key = el.id ? ('#' + el.id) : (el.className ? ('.' + String(el.className).split(' ')[0]) : el.tagName.toLowerCase());
              const text = (el.childNodes.length === 1 && el.childNodes[0].nodeType === 3) ? el.textContent.trim() : '';
              const focusable = el.tabIndex >= 0 || ['button', 'input', 'select', 'textarea', 'a'].includes(el.tagName.toLowerCase());
              const focused = document.activeElement === el;
              
              records.push({
                path: path,
                role: role,
                rect: [Math.round(rect.left), Math.round(rect.top), Math.round(rect.width), Math.round(rect.height)],
                key: key,
                label: text || el.getAttribute('aria-label') || el.title || '',
                focusable: focusable,
                focused: focused,
                opacity: parseFloat(style.opacity) || 1
              });
              
              for (let i = 0; i < el.children.length; i++) {
                traverse(el.children[i], path + ' > ' + el.children[i].tagName.toLowerCase() + '[' + i + ']');
              }
            }
            traverse(root, 'body');
            return records;
          }
          return getDomTree();
        })()
      `);

      fs.writeFileSync(opts.tree, JSON.stringify(tree, null, 2));
      console.log(`[Tree Dumped] -> ${opts.tree} (${tree ? tree.length : 0} nodes)`);
    }

    // Capture snapshot if requested
    if (opts.snap) {
      await client.screenshot(opts.snap);
    }

  } finally {
    if (client) client.close();
    chromeProc.kill();
  }
}

main().catch(err => {
  console.error('[Inspector Error]:', err);
  process.exit(1);
});
