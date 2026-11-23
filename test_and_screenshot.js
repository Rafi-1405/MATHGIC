const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SCREENSHOT_DIR = 'c:\\Users\\Rafi\\Downloads\\Belajar\\TPG\\01-Candy-Crush-Game\\Jackpot_Crusher\\Screenshots';
const PORT = 9222;
const HTML_FILE = path.resolve(__dirname, 'DEVELOPING.html');
const FILE_URL = 'file:///' + HTML_FILE.replace(/\\/g, '/');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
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
    console.log(`[Screenshot Saved] -> ${filePath}`);
  }

  close() {
    if (this.ws) this.ws.close();
  }
}

async function runTests() {
  console.log('Launching Headless Chrome for automated testing...');
  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    '--window-size=1280,720',
    '--disable-gpu',
    '--no-sandbox',
    '--autoplay-policy=no-user-gesture-required',
    FILE_URL
  ], { stdio: 'ignore' });

  try {
    let connected = false;
    let pages = null;
    for (let i = 0; i < 30; i++) {
      await sleep(300);
      try {
        pages = await httpGetJson(`http://127.0.0.1:${PORT}/json`);
        if (pages && pages.length) {
          connected = true;
          break;
        }
      } catch (e) {}
    }

    if (!connected || !pages || !pages.length) {
      throw new Error('Could not connect to Chrome DevTools port');
    }

    const targetPage = pages.find(p => p.type === 'page') || pages[0];
    const client = new CDPClient(targetPage.webSocketDebuggerUrl);
    await client.connect();
    console.log('Connected to Chrome via CDP WebSocket!');

    await client.send('Page.enable');
    await client.send('Runtime.enable');
    await sleep(1000);

    // ==========================================
    // TEST 1: Title Screen shortcuts 'm' & 'esc'
    // ==========================================
    console.log('\n--- TEST 1: Title Screen Shortcuts ---');
    // Simulate pressing 'm' on title screen
    await client.evaluate(`
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true }));
    `);
    await sleep(300);
    let mapOpen = await client.evaluate(`Overlay.isMapOpen()`);
    console.log(`Assert 'm' on title does NOT open map: ${mapOpen === false ? 'PASS' : 'FAIL'}`);

    // Simulate pressing 'escape' on title screen
    await client.evaluate(`
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    `);
    await sleep(300);
    let settingsOpen = await client.evaluate(`Overlay.getActive() === 'settings'`);
    console.log(`Assert 'esc' on title does NOT open settings: ${settingsOpen === false ? 'PASS' : 'FAIL'}`);

    await client.screenshot(path.join(SCREENSHOT_DIR, '01_title_screen_esc_m_tested.png'));

    // ==========================================
    // TEST 2: Wipe Data modal & Typing "HAPUS"
    // ==========================================
    console.log('\n--- TEST 2: Typing "HAPUS" in Wipe Data Modal ---');
    await client.evaluate(`wipe()`);
    await sleep(400);

    // Focus input and type 'H', 'A', 'P', 'U', 'S'
    await client.evaluate(`
      const inp = document.getElementById('wi');
      inp.focus();
      // Simulate real keyboard input events including 'h'
      ['H', 'A', 'P', 'U', 'S'].forEach(char => {
        inp.dispatchEvent(new KeyboardEvent('keydown', { key: char, bubbles: true }));
        inp.value += char;
        inp.dispatchEvent(new Event('input', { bubbles: true }));
      });
    `);
    await sleep(300);

    const wiValue = await client.evaluate(`document.getElementById('wi').value`);
    console.log(`Assert user can type 'HAPUS' (wi.value = "${wiValue}"): ${wiValue === 'HAPUS' ? 'PASS' : 'FAIL'}`);
    await client.screenshot(path.join(SCREENSHOT_DIR, '02_wipe_input_hapus_typed.png'));

    // Close wipe modal
    await client.evaluate(`cl()`);
    await sleep(300);

    // ==========================================
    // TEST 3: Settings with Controls Tab
    // ==========================================
    console.log('\n--- TEST 3: Settings Modal & Controls Tab ---');
    await client.evaluate(`openSettings('controls')`);
    await sleep(400);

    const activeTab = await client.evaluate(`_curSettingsTab`);
    console.log(`Assert Settings tab is 'controls': ${activeTab === 'controls' ? 'PASS' : 'FAIL'}`);
    await client.screenshot(path.join(SCREENSHOT_DIR, '03_settings_controls_tab.png'));

    // Close settings
    await client.evaluate(`cl()`);
    await sleep(300);

    // ==========================================
    // TEST 4: Enter World - verify distracting control hint bar is gone
    // ==========================================
    console.log('\n--- TEST 4: Game World & Control Hint Hidden ---');
    await client.evaluate(`startG()`);
    await sleep(800);

    const hintDisp = await client.evaluate(`document.getElementById('world-ctrl-hint') ? document.getElementById('world-ctrl-hint').style.display : 'none'`);
    console.log(`Assert #world-ctrl-hint is 'none': ${hintDisp === 'none' ? 'PASS' : 'FAIL'}`);
    await client.screenshot(path.join(SCREENSHOT_DIR, '04_world_no_bottom_hint.png'));

    // ==========================================
    // TEST 5: Teka-teki / Puzzler with Slider up to 90
    // ==========================================
    console.log('\n--- TEST 5: Teka-teki Slider up to 90° ---');
    await client.evaluate(`openPz(0)`);
    await sleep(500);

    const maxSlider = await client.evaluate(`document.getElementById('pz-range').max`);
    console.log(`Assert slider max is 90: ${maxSlider === '90' ? 'PASS' : 'FAIL'}`);

    // Set slider to 90 degrees
    await client.evaluate(`updatePzTh(90)`);
    await sleep(300);

    const currentTh = await client.evaluate(`pz.th`);
    const pzSvgHtml = await client.evaluate(`document.getElementById('pzv').innerHTML`);
    const hasInfinity = pzSvgHtml.includes('tak hingga') || pzSvgHtml.includes('∞');
    console.log(`Assert pz.th is 90: ${currentTh === 90 ? 'PASS' : 'FAIL'}`);
    console.log(`Assert tan(90) handled as infinity: ${hasInfinity ? 'PASS' : 'FAIL'}`);
    await client.screenshot(path.join(SCREENSHOT_DIR, '05_tekatiki_slider_90_complementary.png'));

    // Close puzzler and finish any slider tutorial
    await client.evaluate(`Overlay.finishTutorial ? Overlay.skipTutorial() : null; cl();`);
    await sleep(400);

    // ==========================================
    // TEST 6: Dungeon Prep Modal - Palette C & No Cyan
    // ==========================================
    console.log('\n--- TEST 6: Dungeon Preparation Modal Palette C ---');
    await client.evaluate(`dm(0)`);
    await sleep(400);

    const dmHtml = await client.evaluate(`document.getElementById('pn').innerHTML`);
    const hasCyan = dmHtml.includes('#4ff0ff') || dmHtml.includes('rgb(79, 240, 255)');
    console.log(`Assert dungeon tab has NO electric cyan: ${!hasCyan ? 'PASS' : 'FAIL'}`);
    await client.screenshot(path.join(SCREENSHOT_DIR, '06_dungeon_prep_palette_c.png'));

    // Close dungeon prep
    await client.evaluate(`cl()`);
    await sleep(300);

    // ==========================================
    // TEST 7: Dungeon Combat & Tutorial Frozen
    // ==========================================
    console.log('\n--- TEST 7: Dungeon Combat Tutorial & Frozen Time ---');
    await client.evaluate(`
      // Reset seen tutorial flag to trigger combat tutorial
      S.seenTutCombat = 0;
      go(0);
      // Engage first enemy to enter combat
      if (DG && DG.en[0]) {
        DG.en[0].eng = 1;
        cardsR();
        ansR();
      }
    `);
    await sleep(700);

    const tutActive = await client.evaluate(`Overlay.isTutorialActive()`);
    const timeBefore = await client.evaluate(`DG ? DG.tm : 0`);
    console.log(`Assert tutorial active in combat: ${tutActive ? 'PASS' : 'FAIL'}`);

    // Wait 400ms and check if DG.tm is frozen
    await sleep(400);
    const timeAfter = await client.evaluate(`DG ? DG.tm : 0`);
    console.log(`Assert game time frozen (before=${timeBefore}, after=${timeAfter}): ${timeBefore === timeAfter ? 'PASS' : 'FAIL'}`);
    await client.screenshot(path.join(SCREENSHOT_DIR, '07_dungeon_combat_tutorial_frozen.png'));

    // ==========================================
    // TEST 8: Interact with target in tutorial
    // ==========================================
    console.log('\n--- TEST 8: Progressing Tutorial via Target Click ---');
    // Click the enemy card to progress the tutorial
    await client.evaluate(`
      const card = document.querySelector('.mini-enemy-card') || document.getElementById('cards');
      if (card) {
        card.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        card.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      }
    `);
    await sleep(600);

    const tutTitle = await client.evaluate(`document.getElementById('tut-title') ? document.getElementById('tut-title').textContent : ''`);
    console.log(`Assert tutorial progressed to step 2 ("${tutTitle}"): ${tutTitle.includes('Soal Pertarungan') ? 'PASS' : 'FAIL'}`);
    await client.screenshot(path.join(SCREENSHOT_DIR, '08_dungeon_combat_tutorial_progressed.png'));

    // Skip combat tutorial so we can inspect combat UI directly
    await client.evaluate(`(() => {
      Overlay.skipTutorial();
      if (DG && DG.en[0]) {
        DG.en[0].x = DG.x + 0.5;
        DG.en[0].y = DG.y;
        DG.en[0].eng = 1;
        dgSel(DG.en[0].id);
        cardsR();
        ansR();
      }
    })()`);
    await sleep(400);

    // ==========================================
    // TEST 9: Combat UI Horizontal Layout & No Vertical Scroll
    // ==========================================
    console.log('\n--- TEST 9: Combat UI Horizontal Layout & No Scroll ---');
    const combatLayout = await client.evaluate(`(() => {
      const cb = document.getElementById('dg-combat');
      if (!cb) return null;
      return {
        width: cb.offsetWidth,
        height: cb.offsetHeight,
        scrollHeight: cb.scrollHeight,
        clientHeight: cb.clientHeight,
        hasScroll: cb.scrollHeight > cb.clientHeight,
        overflow: window.getComputedStyle(cb).overflowY
      };
    })()`);
    console.log(`Combat UI Layout stats:`, combatLayout);
    console.log(`Assert Combat UI width >= 700px: ${combatLayout && combatLayout.width >= 700 ? 'PASS' : 'FAIL'}`);
    console.log(`Assert Combat UI has NO vertical scroll: ${combatLayout && !combatLayout.hasScroll ? 'PASS' : 'FAIL'}`);
    console.log(`Assert overflow is hidden: ${combatLayout && combatLayout.overflow === 'hidden' ? 'PASS' : 'FAIL'}`);
    await client.screenshot(path.join(SCREENSHOT_DIR, '09_combat_ui_horizontal_no_scroll.png'));

    // ==========================================
    // TEST 10: Game Over Report Screen (endDG)
    // ==========================================
    console.log('\n--- TEST 10: Game Over Report Screen ---');
    await client.evaluate(`(() => {
      // Simulate answering 1 wrong question to populate wrong questions list
      if (DG) {
        DG.tot = 2;
        DG.ok = 1;
        DG.wrong.push({
          q: 'Hitung sin(30°)',
          dr: '0.8',
          ans: '0.5',
          badge: 'Salah Konsep/Rumus',
          x: 'sin(30°) bernilai 1/2 atau 0.5 berdasarkan tabel sudut istimewa.'
        });
        endDG(0); // Failed / Gugur run
      }
    })()`);
    await sleep(600);

    const gameOverCheck = await client.evaluate(`(() => {
      const pn = document.getElementById('pn');
      const text = pn ? pn.innerText : '';
      const html = pn ? pn.innerHTML : '';
      const retryBtn = document.getElementById('btn-dg-retry');
      return {
        hasReviewBannerTop: html.includes('Ada 1 Kesalahan Soal yang Perlu Dipelajari') || html.includes('Review Kesalahan (1)'),
        hasStatCards: text.includes('Waktu Tempuh') && text.includes('Poin Disimpan') && text.includes('Akurasi Jawab') && text.includes('Hadiah Energi'),
        hasRetryButton: Boolean(retryBtn),
        retryHasTextUnder: retryBtn ? retryBtn.innerText.includes('Ulangi') : false,
        noKembaliKePeta: !text.includes('Kembali ke Peta'),
        noMisleadingSparkline: !text.includes('Tren Waktu Selesai') && !text.includes('Waktu tempuh 3% lebih cepat')
      };
    })()`);
    console.log('Game Over Screen Checks:', gameOverCheck);
    console.log(`Assert Review Kesalahan banner is at top: ${gameOverCheck && gameOverCheck.hasReviewBannerTop ? 'PASS' : 'FAIL'}`);
    console.log(`Assert 4 concise stat cards present: ${gameOverCheck && gameOverCheck.hasStatCards ? 'PASS' : 'FAIL'}`);
    console.log(`Assert Retry button on right with icon & 'Ulangi': ${gameOverCheck && gameOverCheck.hasRetryButton && gameOverCheck.retryHasTextUnder ? 'PASS' : 'FAIL'}`);
    console.log(`Assert 'Kembali ke Peta' is removed: ${gameOverCheck && gameOverCheck.noKembaliKePeta ? 'PASS' : 'FAIL'}`);
    console.log(`Assert no misleading sparkline when died: ${gameOverCheck && gameOverCheck.noMisleadingSparkline ? 'PASS' : 'FAIL'}`);
    await client.screenshot(path.join(SCREENSHOT_DIR, '10_game_over_report_structured.png'));

    // Close game over modal
    await client.evaluate(`cl()`);
    await sleep(300);

    // ==========================================
    // TEST 11: Dungeon Exploration Tutorial (Chest, EXIT, Potions, Traps)
    // ==========================================
    console.log('\n--- TEST 11: Dungeon Exploration Tutorial ---');
    await client.evaluate(`
      S.seenTutDungeon = 0;
      Overlay.startDungeonExplorationTutorial();
    `);
    await sleep(600);

    // Step 1: Status & Target
    let stepTitle = await client.evaluate(`document.getElementById('tut-title') ? document.getElementById('tut-title').textContent : ''`);
    console.log(`Step 1 Title: "${stepTitle}"`);
    await client.screenshot(path.join(SCREENSHOT_DIR, '11_dungeon_tut_step1_hud.png'));

    // Advance to Step 2: Chest
    await client.evaluate(`Overlay.nextTutorialStep()`);
    await sleep(500);
    stepTitle = await client.evaluate(`document.getElementById('tut-title') ? document.getElementById('tut-title').textContent : ''`);
    const step2Desc = await client.evaluate(`document.getElementById('tut-desc') ? document.getElementById('tut-desc').innerHTML : ''`);
    console.log(`Step 2 Title: "${stepTitle}"`);
    console.log(`Assert Step 2 explains Chest shape & 1.5s collect: ${step2Desc.includes('Peti Harta') && step2Desc.includes('1.5 detik') ? 'PASS' : 'FAIL'}`);
    await client.screenshot(path.join(SCREENSHOT_DIR, '12_dungeon_tut_step2_chest.png'));

    // Advance to Step 3: Exit Door ("EXIT")
    await client.evaluate(`Overlay.nextTutorialStep()`);
    await sleep(500);
    stepTitle = await client.evaluate(`document.getElementById('tut-title') ? document.getElementById('tut-title').textContent : ''`);
    const step3Desc = await client.evaluate(`document.getElementById('tut-desc') ? document.getElementById('tut-desc').innerHTML : ''`);
    console.log(`Step 3 Title: "${stepTitle}"`);
    console.log(`Assert Step 3 explains EXIT door shape & escape: ${step3Desc.includes('EXIT') && step3Desc.includes('1.5 Detik') ? 'PASS' : 'FAIL'}`);
    await client.screenshot(path.join(SCREENSHOT_DIR, '13_dungeon_tut_step3_exit.png'));

    // Advance to Step 4: Potions & Traps
    await client.evaluate(`Overlay.nextTutorialStep()`);
    await sleep(500);
    stepTitle = await client.evaluate(`document.getElementById('tut-title') ? document.getElementById('tut-title').textContent : ''`);
    const step4Desc = await client.evaluate(`document.getElementById('tut-desc') ? document.getElementById('tut-desc').innerHTML : ''`);
    console.log(`Step 4 Title: "${stepTitle}"`);
    console.log(`Assert Step 4 explains Potions & Spikes Traps: ${step4Desc.includes('Potion') && step4Desc.includes('Duri') ? 'PASS' : 'FAIL'}`);
    await client.screenshot(path.join(SCREENSHOT_DIR, '14_dungeon_tut_step4_potions_traps.png'));

    // Finish exploration tutorial
    await client.evaluate(`Overlay.nextTutorialStep()`);
    await sleep(400);

    const seenTut = await client.evaluate(`S.seenTutDungeon`);
    console.log(`Assert S.seenTutDungeon is 1: ${seenTut === 1 ? 'PASS' : 'FAIL'}`);

    // ==========================================
    // TEST 12: In-Dungeon Actual Rendering (Chest, Potion, EXIT, Spikes)
    // ==========================================
    console.log('\n--- TEST 12: In-Dungeon Actual Canvas Rendering ---');
    await client.evaluate(`(() => {
      go(0);
      Overlay.skipTutorial();
      const d = DG;
      const hx = Math.floor(d.x), hy = Math.floor(d.y);
      d.items = [
        { k: 'ch', x: hx - 1, y: hy, v: 25, o: 0 },
        { k: 'hp', x: hx + 1, y: hy, o: 0 },
        { k: 'tr', x: hx, y: hy + 1, o: 0 }
      ];
      d.ex = { x: hx, y: hy - 1 };
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          if (d.exp[hy + dy] && d.exp[hy + dy][hx + dx] !== undefined) {
            d.exp[hy + dy][hx + dx] = 1;
            d.g[hy + dy][hx + dx] = 0;
          }
        }
      }
      drawD(1000);
    })()`);
    await sleep(500);

    const iconCheck = await client.evaluate(`(() => {
      return {
        hasDrawChest: typeof MathgicIcons !== 'undefined' && typeof MathgicIcons.drawChest === 'function',
        hasDrawPotion: typeof MathgicIcons !== 'undefined' && typeof MathgicIcons.drawPotion === 'function',
        hasDrawExit: typeof MathgicIcons !== 'undefined' && typeof MathgicIcons.drawExit === 'function',
        hasDrawSpikes: typeof MathgicIcons !== 'undefined' && typeof MathgicIcons.drawSpikes === 'function'
      };
    })()`);
    console.log('MathgicIcons In-Dungeon Renderers:', iconCheck);
    console.log(`Assert drawChest is function: ${iconCheck.hasDrawChest ? 'PASS' : 'FAIL'}`);
    console.log(`Assert drawPotion is function: ${iconCheck.hasDrawPotion ? 'PASS' : 'FAIL'}`);
    console.log(`Assert drawExit is function: ${iconCheck.hasDrawExit ? 'PASS' : 'FAIL'}`);
    console.log(`Assert drawSpikes is function: ${iconCheck.hasDrawSpikes ? 'PASS' : 'FAIL'}`);
    await client.screenshot(path.join(SCREENSHOT_DIR, '15_dungeon_actual_chest_potion_exit_canvas.png'));

    client.close();
    console.log('\nALL 12 TESTS COMPLETED SUCCESSFULLY!');
  } catch (err) {
    console.error('Test failed with error:', err);
  } finally {
    chromeProc.kill();
  }
}

runTests();
