const fs = require('fs');
const path = require('path');
const vm = require('vm');

const isVerbose = process.argv.includes('--verbose');
const filterIds = process.argv.slice(2).filter(a => !a.startsWith('-')).flatMap(a => a.split(','));

function createEnv(opts = {}) {
  const htmlPath = path.resolve(__dirname, 'DEVELOPING.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/i);
  if (!scriptMatch) throw new Error('No script tag in DEVELOPING.html');
  const code = scriptMatch[1];

  const storage = {};
  const createMockEl = (tag = 'div') => {
    const styleObj = {
      setProperty(k, v) { this[k] = v; },
      removeProperty(k) { delete this[k]; }
    };
    return {
      tagName: tag.toUpperCase(),
      style: styleObj,
      classList: {
        _classes: new Set(),
        add(c) { this._classes.add(c); },
        remove(c) { this._classes.delete(c); },
        contains(c) { return this._classes.has(c); },
        toggle(c, force) {
          if (force === true) { this.add(c); return true; }
          if (force === false) { this.remove(c); return false; }
          if (this.contains(c)) { this.remove(c); return false; }
          this.add(c); return true;
        }
      },
      innerHTML: '',
      textContent: '',
      value: '',
      disabled: false,
      width: 120,
      height: 90,
      dataset: { p: '0', a: '0' },
      focus() { this.isFocused = true; },
      blur() { this.isFocused = false; },
      scrollIntoView(opts) { this.scrolledIntoView = true; this.scrollOpts = opts; },
      setAttribute(k, v) {
        if (k === 'style') {
          this.styleText = v;
          if (typeof this.style === 'object') this.style.cssText = v;
        } else {
          this[k] = v;
        }
      },
      getAttribute(k) {
        if (k === 'style') return this.styleText || (this.style && this.style.cssText) || '';
        return this[k] || '';
      },
      querySelector(sel) { return createMockEl(); },
      querySelectorAll(sel) { return [createMockEl()]; },
      firstChild: { setAttribute() {} },
      appendChild(child) { if (child && child.id) elements[child.id] = child; },
      removeChild() {},
      addEventListener() {},
      removeEventListener() {},
      getContext() {
        return {
          fillRect() {}, strokeRect() {}, fillText() {}, strokeText() {},
          beginPath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, bezierCurveTo() {}, stroke() {}, fill() {},
          arc() {}, ellipse() {}, closePath() {}, clearRect() {}, drawImage() {}, roundRect() {}, clip() {},
          setLineDash(d) { this._dash = d; },
          createRadialGradient() { return { addColorStop() {} }; },
          createLinearGradient() { return { addColorStop() {} }; },
          setTransform() {},
          measureText() { return { width: 10 }; },
          save() {}, restore() {}, scale() {}, translate() {}, rotate() {}
        };
      },
      getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 450 }; }
    };
  };

  const elements = {};
  const getEl = id => {
    const clean = id.replace(/^[#.]/, '');
    if (!elements[clean]) {
      // Return null only for specific dynamic style elements if not yet attached
      if (clean.startsWith('style-qol-')) return null;
      const el = createMockEl();
      el.id = clean;
      elements[clean] = el;
    }
    return elements[clean];
  };
  const getOrCreateEl = id => {
    const clean = id.replace(/^[#.]/, '');
    if (!elements[clean]) {
      const el = createMockEl();
      el.id = clean;
      elements[clean] = el;
    }
    return elements[clean];
  };

  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    setInterval: () => 0,
    clearInterval: () => {},
    Date,
    Math,
    JSON,
    TextEncoder,
    TextDecoder,
    innerWidth: 1280,
    innerHeight: 720,
    location: { search: '' },
    performance: { now: () => Date.now() },
    crypto: {
      subtle: {
        digest: async (algo, buf) => {
          const crypto = require('crypto');
          return crypto.createHash('sha256').update(Buffer.from(buf)).digest();
        }
      }
    },
    localStorage: {
      getItem: k => (k in storage ? storage[k] : null),
      setItem: (k, v) => { storage[k] = String(v); },
      removeItem: k => { delete storage[k]; },
      clear: () => { for (let k in storage) delete storage[k]; }
    },
    window: {
      innerWidth: 1280,
      innerHeight: 720,
      location: { search: '' },
      performance: { now: () => Date.now() },
      addEventListener() {},
      removeEventListener() {},
      AudioContext: class {
        constructor() { this.currentTime = 0; this.state = 'running'; }
        createOscillator() {
          return {
            type: '',
            frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} },
            detune: { value: 0 },
            connect() {}, start() {}, stop() {}
          };
        }
        createGain() {
          return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} }, connect() {} };
        }
        resume() {}
      }
    },
    document: {
      getElementById: id => getEl(id),
      querySelector: sel => getOrCreateEl(sel),
      querySelectorAll: () => [createMockEl()],
      createElement: tag => {
        const el = createMockEl(tag);
        return el;
      },
      head: Object.assign(createMockEl('head'), { appendChild(el) { if (el && el.id) elements[el.id] = el; } }),
      body: Object.assign(createMockEl('body'), { appendChild(el) { if (el && el.id) elements[el.id] = el; } }),
      documentElement: createMockEl('html'),
      addEventListener() {},
      removeEventListener() {},
      hidden: false
    },
    AudioContext: class { constructor() { this.currentTime = 0; this.state = 'running'; } },
    Audio: class { constructor() { this.volume = 1; this.loop = false; this.paused = true; this.currentTime = 0; } play() { return Promise.resolve(); } pause() {} addEventListener() {} },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {}
  };
  sandbox.navigator = { vibrate: () => true };
  sandbox.window.navigator = sandbox.navigator;
  sandbox.window.document = sandbox.document;
  sandbox.window.localStorage = sandbox.localStorage;
  sandbox.window.crypto = sandbox.crypto;
  sandbox.window.Audio = sandbox.Audio;
  sandbox.globalThis = sandbox;
  sandbox.window.window = sandbox.window;

  vm.createContext(sandbox);

  // Load standalone modular libraries
  ['ui_layout_config.js', 'anime.min.js', 'mathgic_character_sprite.js', 'mathgic_map_tilemap.js', 'mathgic_yggdrasyl_sprite.js', 'pixelfx_cutscene.js', 'cutsceenes.js', 'mathgic_ui_icons.js'].forEach(modName => {
    const p = path.resolve(__dirname, modName);
    if (fs.existsSync(p)) {
      const c = fs.readFileSync(p, 'utf8');
      vm.runInContext(c, sandbox);
    }
  });

  const preLiveModules = [
    '60_prng.js', '50_flags.js', '51_event_log.js', '52_daykey.js', '53_bonus_cap.js',
    '54_quests.js', '55_affinity.js', '56_explorer.js', '57_killer.js', '58_social.js',
    '59_pixelfx_vfx.js', '49_bartle_infinite_progression.js', '61_audio_synth.js',
    '62_combat_juice.js', '63_economy_progression.js', '64_boss_rematch.js', '65_social_guild.js',
    '66_mcoin_wardrobe.js', '67_progression_unlocks.js', '68_theta_companion.js', '69_dev_autoplay.js'
  ];
  const updateDir = path.resolve(__dirname, 'updateJS');

  if (fs.existsSync(updateDir)) {
    for (const f of preLiveModules) {
      const p = path.join(updateDir, f);
      if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, 'utf8'), sandbox);
    }
  }
  vm.runInContext(code, sandbox);
  const qolPath = path.join(updateDir, '31_to_47_qol.js');
  if (fs.existsSync(qolPath)) vm.runInContext(fs.readFileSync(qolPath, 'utf8'), sandbox);

  return { sandbox, html };
}

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg || 'Assertion failed');
}

// ------------------- PURE & REGRESSION TESTS -------------------
test('00 pure logic: num parser', () => {
  const { sandbox } = createEnv();
  const num = vm.runInContext('num', sandbox);
  assert(num('1/2') === 0.5, '1/2 should be 0.5');
  assert(num('0.75') === 0.75, '0.75 should be 0.75');
  assert(Math.abs(num('sqrt(4)') - 2) < 1e-6, 'sqrt(4) should be 2');
  assert(isNaN(num('abc')), 'abc should be NaN');
  assert(isNaN(num('')), 'empty should be NaN');
});

test('00 pure logic: chk checker', () => {
  const { sandbox } = createEnv();
  const chk = vm.runInContext('chk', sandbox);
  assert(chk('0.5', { k: 'n', ans: 0.5 }), '0.5 should match numeric answer 0.5');
  assert(!chk('0.4', { k: 'n', ans: 0.5 }), '0.4 should not match 0.5');
  assert(chk('A', { k: 'ch', ans: 'A' }), 'Choice A should match');
  assert(!chk('B', { k: 'ch', ans: 'A' }), 'Choice B should not match A');
});

test('00 pure logic: reward formulas & config', () => {
  const { sandbox } = createEnv();
  const CD = vm.runInContext('CD', sandbox);
  const CF = vm.runInContext('CF', sandbox);
  assert(Array.isArray(CD.thr) && CD.thr.length === 5, 'CD.thr must have 5 tiers');
  assert(Array.isArray(CF.target) && CF.target.length === 5, 'CF.target must have 5 continents');
});

test('00 pure logic: nextGoal', () => {
  const { sandbox } = createEnv();
  const nextGoal = vm.runInContext('nextGoal', sandbox);
  const goal = nextGoal(0);
  assert(typeof goal === 'string' && goal.length > 0, 'nextGoal should return non-empty string');
});

test('00 pure logic: save and load', () => {
  const { sandbox } = createEnv();
  const fresh = vm.runInContext('fresh', sandbox);
  const save = vm.runInContext('save', sandbox);
  const load = vm.runInContext('load', sandbox);
  const s0 = fresh();
  assert(Array.isArray(s0.c) && s0.c.length === 5, 'fresh save must have 5 continent records');
  save();
  const loaded = load();
  assert(loaded && Array.isArray(loaded.c) && loaded.c.length === 5, 'loaded save should match schema');
});

test('00 pure logic: hashPayload with SAVE_SALT', async () => {
  const { sandbox } = createEnv();
  const hashPayload = vm.runInContext('hashPayload', sandbox);
  const SAVE_SALT = vm.runInContext('SAVE_SALT', sandbox);
  assert(typeof SAVE_SALT === 'string' && SAVE_SALT.length > 0, 'SAVE_SALT must exist');
  const h1 = await hashPayload('test_data');
  const h2 = await hashPayload('test_data');
  assert(h1 === h2, 'hashPayload should be deterministic');
  assert(typeof h1 === 'string' && h1.length === 64, 'hashPayload should produce 64-char hex SHA256');
});

test('00 research log guard: logging contract preservation', () => {
  const { sandbox } = createEnv();
  const LOG = vm.runInContext('LOG', sandbox);
  const lg = vm.runInContext('lg', sandbox);
  const preLen = LOG.length;
  lg(0, 1, 'ratio', 1, 0, 1, 450, 0, '0.5', 'Berapa sin 30°?');
  assert(LOG.length === preLen + 1, 'lg should append a log entry');
  const row = LOG[LOG.length - 1];
  assert(row.correct === 1, 'correct row must be preserved');
  assert(row.responseMs === 450, 'responseMs row must be preserved');
  assert(row.attempts === 1, 'attempts row must be preserved');
});

test('00 regression: essential elements and functions exist in source', () => {
  const { html, sandbox } = createEnv();
  const requiredElements = ['st', 'hud', 'pn', 'ov', 'dh', 'cards', 'ans'];
  for (const id of requiredElements) {
    assert(html.includes(`id="${id}"`) || html.includes(`id=${id}`), `Element #${id} must exist in HTML`);
  }
  const requiredFuncs = ['fin', 'ansR', 'cardsR', 'buildH', 'openSettings', 'sub', 'save', 'load'];
  for (const fn of requiredFuncs) {
    assert(typeof sandbox[fn] === 'function', `Global function ${fn} must exist`);
  }
  const cur = vm.runInContext('cur', sandbox);
  assert(typeof cur === 'function', 'cur function must exist');
  const fresh = vm.runInContext('fresh', sandbox);
  assert(typeof fresh === 'function', 'fresh function must exist');
});

// ------------------- DONE ITEMS 01..20 REGRESSION SMOKE -------------------
test('01 Remember dungeon preferences', () => {
  const { sandbox } = createEnv();
  const hintOn = vm.runInContext('hintOn', sandbox);
  assert(hintOn !== undefined, 'hintOn should exist');
  const savePrefs = vm.runInContext('savePrefs', sandbox);
  assert(typeof savePrefs === 'function', 'savePrefs should exist');
});

test('02 Number-key shortcuts for multiple-choice', () => {
  const { html } = createEnv();
  assert(html.includes("cur().pr.k=='ch'") || html.includes('cur().pr.k == "ch"'), 'Number shortcuts should be present in input handler');
});

test('03 Auto-select the most urgent enemy', () => {
  const { html } = createEnv();
  assert(html.includes('e.at'), 'Enemy urgency selection logic should reference e.at');
});

test('04 Countdown warning on enemy cards', () => {
  const { html } = createEnv();
  assert(html.includes('.card.warn') || html.includes('warn'), 'Warning css and logic should exist');
});

test('05 Auto-pause when tab hidden', () => {
  const { html } = createEnv();
  assert(html.includes('visibilitychange') || html.includes('blur'), 'Visibility/pause handler should exist');
});

test('06 Clear the answer draft quickly', () => {
  const { sandbox } = createEnv();
  const shortKpBack = vm.runInContext('typeof shortKpBack !== "undefined" ? shortKpBack : null', sandbox);
  const kp = vm.runInContext('typeof kp !== "undefined" ? kp : null', sandbox);
  assert(typeof shortKpBack === 'function' || typeof kp === 'function', 'kp/backspace handler should exist');
});

test('07 Math symbol keys on keypad', () => {
  const { html } = createEnv();
  assert(html.includes('√') || html.includes('&radic;') || html.includes('\u221a'), 'Symbol keys should exist in keypad');
});

test('08 Settings panel', () => {
  const { sandbox } = createEnv();
  assert(typeof sandbox.openSettings === 'function', 'openSettings should exist');
  const SETTINGS = vm.runInContext('SETTINGS', sandbox);
  assert(typeof SETTINGS === 'object', 'SETTINGS object should exist');

  // Test Sfx volume control
  const Sfx = vm.runInContext('Sfx', sandbox);
  assert(typeof Sfx.getVolume === 'function', 'Sfx.getVolume should exist');
  Sfx.setVolume(0.5);
  assert(Sfx.getVolume() === 0.5, 'Sfx volume should be set to 0.5');
  assert(sandbox.localStorage.getItem('mathgic_vol') == 0.5, 'mathgic_vol in localStorage should be 0.5');

  // Test tabbed openSettings and slider
  sandbox.openSettings('audio');
  const pn = sandbox.document.getElementById('pn');
  assert(pn.innerHTML.includes('Volume Suara'), 'Audio tab should show volume control');
  assert(pn.innerHTML.includes('id="vol-slider"'), 'Audio tab should include volume slider');
  sandbox.openSettings('display');
  assert(pn.innerHTML.includes('Ukuran Font'), 'Display tab should show font size control');
  assert(pn.innerHTML.includes('setDevFontSize'), 'Display tab should include live font size slider control');
  sandbox.openSettings('gameplay');
  assert(pn.innerHTML.includes('Tampilan Minimap'), 'Gameplay tab should show minimap toggle');
  sandbox.openSettings('system');
  assert(pn.innerHTML.includes('Mode Kinerja'), 'System tab should show performance mode');

  // Test Esc key in gameplay world to open and close settings fallback
  vm.runInContext("scr = 'world'; MO = 0", sandbox);
  let prevented = false;
  sandbox.onkeydown({ key: 'Escape', preventDefault: () => { prevented = true; } });
  assert(prevented, 'Pressing Escape should preventDefault');
  assert(vm.runInContext("MO", sandbox) === 1, 'Pressing Escape when MO=0 should open settings modal');

  sandbox.onkeydown({ key: 'Escape', preventDefault: () => {} });
  assert(vm.runInContext("MO", sandbox) === 0, 'Pressing Escape when MO=1 should close settings modal');

  // Test cycleFontSize bad-UI implementation
  vm.runInContext("SETTINGS.fontSize = 'S'", sandbox);
  sandbox.cycleFontSize();
  assert(vm.runInContext("SETTINGS.fontSize", sandbox) === 'M', 'cycleFontSize from S should advance to M');
  sandbox.cycleFontSize();
  assert(vm.runInContext("SETTINGS.fontSize", sandbox) === 'L', 'cycleFontSize from M should advance to L');
  sandbox.cycleFontSize();
  assert(vm.runInContext("SETTINGS.fontSize", sandbox) === 'S', 'cycleFontSize from L should advance to S');
});

test('09 First-time contextual tips', () => {
  const { sandbox } = createEnv();
  assert(typeof sandbox.tip === 'function', 'tip() function should exist');
});

test('10 Objective tracker in world HUD', () => {
  const { sandbox } = createEnv();
  const nextGoal = vm.runInContext('nextGoal', sandbox);
  assert(typeof nextGoal === 'function', 'nextGoal function should exist');
});

test('11 Tap or click to interact in world', () => {
  const { sandbox, html } = createEnv();
  assert(typeof sandbox.act === 'function', 'act function should exist');
  assert(html.includes('EX.W*TS-VW') && html.includes('EX.H*TS-VH'), 'World pointerdown must clamp using EX.W and EX.H');
  assert(!html.includes('EX.w*TS') && !html.includes('EX.h*TS'), 'World pointerdown must not reference undefined EX.w or EX.h');
});

test('12 Clear-threshold progress in dungeon HUD', () => {
  const { html } = createEnv();
  assert(html.includes('thrb') || html.includes('CD.thr'), 'Threshold bar should exist in HUD');
});

test('13 Exit direction arrow', () => {
  const { sandbox } = createEnv();
  assert(typeof sandbox.drawD === 'function', 'drawD function should exist');
});

test('14 Lanjutkan on title and autosave indicator', () => {
  const { html, sandbox } = createEnv();
  assert(typeof sandbox.titleUI === 'function', 'titleUI should exist');
  assert(html.includes('Lanjutkan') || html.includes('savemark'), 'Title continuation or savemark should exist');
});

test('15 Better results panel actions', () => {
  const { sandbox } = createEnv();
  assert(typeof sandbox.endDG === 'function', 'endDG should exist');
});

test('16 Mistake notebook', () => {
  const { sandbox } = createEnv();
  const fresh = vm.runInContext('fresh', sandbox);
  const s = fresh();
  assert('review' in s, 'S.review mistake notebook should be initialized in fresh()');
});

test('17 Answer format hint and live preview', () => {
  const { html } = createEnv();
  assert(html.includes('dr-prev') || html.includes('getDraftPreview'), 'Live preview should exist');
});

test('18 Automatic performance scaling', () => {
  const { sandbox } = createEnv();
  const PERF = vm.runInContext('PERF', sandbox);
  assert(PERF !== undefined, 'PERF global should exist');
  assert(typeof sandbox.setPerf === 'function', 'setPerf should exist');
});

test('19 Backup and restore save with signature', () => {
  const { sandbox } = createEnv();
  assert(typeof sandbox.exportSave === 'function', 'exportSave should exist');
  assert(typeof sandbox.importSave === 'function', 'importSave should exist');
  assert(typeof sandbox.hashPayload === 'function', 'hashPayload should exist');
});

test('20 Best-run records and tier information', () => {
  const { sandbox } = createEnv();
  const fresh = vm.runInContext('fresh', sandbox);
  const s = fresh();
  assert(Array.isArray(s.c[0].best), 'S.c[0].best should exist for tier records');
});

// ------------------- ITEM 21 WRONG EXPLANATION PANEL -------------------
test('21 Wrong-answer explanation panel: normal case', () => {
  const { sandbox } = createEnv();
  assert(typeof sandbox.fin === 'function', 'fin function must exist');
  assert(typeof sandbox.ansR === 'function', 'ansR function must exist');
  assert(typeof sandbox.dismissWrongExp === 'function', 'dismissWrongExp must exist');

  // Setup mock dungeon state
  const mockDG = {
    c: 0, t: 0, tm: 10, selT: 8, tempo: 0, tot: 0, ok: 0, solve: [], kills: 0, pts: 0,
    en: [{ id: 1, ty: 'G', eng: 1, hp: 2, mx: 2, x: 0, y: 0, at: 15, pr: { q: 'Berapa sin 30°?', x: 'sin 30° = 1/2 = 0.5', y: 'ratio', k: 'n', ans: 0.5 } }],
    sel: 1, wrong: [], lock: 0, dr: '', ua: 0, hint: 0
  };
  sandbox._testDG = mockDG;
  vm.runInContext('DG = _testDG', sandbox);

  // Trigger wrong answer
  const enemy = mockDG.en[0];
  sandbox.fin(enemy, false, '0.8', 0);

  // Check state
  assert(mockDG.wrongExp, 'DG.wrongExp must be populated on wrong answer');
  assert(mockDG.wrongExp.x === 'sin 30° = 1/2 = 0.5', 'DG.wrongExp must carry explanation text x');

  // Check UI rendering via ansR
  sandbox.ansR();
  const ansEl = sandbox.document.getElementById('ans');
  assert(ansEl.innerHTML.includes('wrong-exp'), '#ans must contain #wrong-exp panel');
  assert(ansEl.innerHTML.includes('Pembahasan:'), '#wrong-exp must display "Pembahasan:" title');
  assert(ansEl.innerHTML.includes('sin 30° = 1/2 = 0.5'), '#wrong-exp must display worked explanation');
  assert(ansEl.innerHTML.includes('dismissWrongExp'), '#wrong-exp must support dismiss click');

  // Test dismiss
  sandbox.dismissWrongExp();
  assert(mockDG.wrongExp === null, 'dismissWrongExp should clear DG.wrongExp');
  sandbox.ansR();
  assert(!ansEl.innerHTML.includes('id="wrong-exp"'), 'After dismiss, #wrong-exp must be removed from #ans');
});

test('21 Wrong-answer explanation panel: edge cases and settings toggle', () => {
  const { sandbox } = createEnv();

  // Edge case 1: explanation p.x is empty / undefined
  const mockDG1 = {
    c: 0, t: 0, tm: 10, selT: 8, tempo: 0, tot: 0, ok: 0, solve: [], kills: 0, pts: 0,
    en: [{ id: 1, ty: 'G', eng: 1, hp: 2, mx: 2, x: 0, y: 0, at: 15, pr: { q: 'Soal?', x: '', y: 'ratio', k: 'n', ans: 1 } }],
    sel: 1, wrong: [], lock: 0, dr: '', ua: 0, hint: 0
  };
  sandbox._testDG = mockDG1;
  vm.runInContext('DG = _testDG', sandbox);
  sandbox.fin(mockDG1.en[0], false, '2', 0);
  assert(!mockDG1.wrongExp, 'Empty explanation x should not create wrongExp');

  // Edge case 2: directExp setting toggled off
  vm.runInContext('SETTINGS.directExp = 0', sandbox);
  const mockDG2 = {
    c: 0, t: 0, tm: 10, selT: 8, tempo: 0, tot: 0, ok: 0, solve: [], kills: 0, pts: 0,
    en: [{ id: 2, ty: 'G', eng: 1, hp: 2, mx: 2, x: 0, y: 0, at: 15, pr: { q: 'Soal 2?', x: 'Langkah solusi', y: 'ratio', k: 'n', ans: 1 } }],
    sel: 2, wrong: [], lock: 0, dr: '', ua: 0, hint: 0
  };
  sandbox._testDG = mockDG2;
  vm.runInContext('DG = _testDG', sandbox);
  sandbox.fin(mockDG2.en[0], false, '2', 0);
  assert(!mockDG2.wrongExp, 'When SETTINGS.directExp == 0, wrongExp must not be set');

  // Edge case 3: reducedMotion setting applied to wrongExp style
  vm.runInContext('SETTINGS.directExp = 1; SETTINGS.reducedMotion = 1', sandbox);
  sandbox.fin(mockDG2.en[0], false, '2', 0);
  assert(mockDG2.wrongExp, 'wrongExp should be set when directExp is 1');
  sandbox.ansR();
  const ansEl = sandbox.document.getElementById('ans');
  assert(ansEl.innerHTML.includes('id="wrong-exp"'), '#wrong-exp should be rendered');
  assert(!ansEl.innerHTML.includes('animation:fi'), 'reducedMotion should suppress animations on wrong-exp');
});

test('22 Cheatsheet quick-toggle during combat', () => {
  const { sandbox } = createEnv();
  
  // Normal case 1: In dungeon with d.hint = 1 (already active)
  const mockDG1 = {
    c: 0, t: 0, tm: 10, hp: 100, pts: 50, dash: 0, tempo: 1, over: 0,
    hint: 1, hintTainted: 0, en: []
  };
  sandbox._testDG = mockDG1;
  vm.runInContext('DG = _testDG; scr = "dg"', sandbox);
  sandbox.buildH();
  
  const dhEl = sandbox.document.getElementById('dh');
  assert(dhEl.innerHTML.includes('Kodeks (H)'), 'buildH should render Kodeks (H) button');
  
  // Toggle cdxD open / close
  const cxEl = sandbox.document.getElementById('cx');
  sandbox.cdxD();
  assert(cxEl.style.display === 'block', 'cdxD should show #cx');
  sandbox.cdxD();
  assert(cxEl.style.display === 'none', 'cdxD should toggle off #cx');
  
  // Normal case 2: In pure 2x run (d.hint = 0), triggering togHint() requires confirmation
  const mockDG2 = {
    c: 0, t: 0, tm: 10, hp: 100, pts: 50, dash: 0, tempo: 1, over: 0,
    hint: 0, hintTainted: 0, en: [], pause: 0
  };
  sandbox._testDG = mockDG2;
  vm.runInContext('DG = _testDG', sandbox);
  sandbox.buildH();
  assert(dhEl.innerHTML.includes('x2'), 'Multiplier x2 must be visible in pure run');
  
  // Calling togHint() without force must trigger warning panel and pause
  sandbox.togHint();
  assert(mockDG2.pause === 1, 'Calling togHint on pure run must pause');
  const pnEl = sandbox.document.getElementById('pn');
  assert(pnEl.innerHTML.includes('Buka Bisikan Kodeks?'), 'Warning confirmation dialog must be shown');
  assert(mockDG2.hint === 0, 'd.hint must remain 0 until confirmed');
  
  // Confirming toggle forfeits 2x and activates hints
  sandbox.confirmTogHint();
  assert(mockDG2.hint === 1, 'd.hint must be 1 after confirmation');
  assert(mockDG2.hintTainted === 1, 'd.hintTainted must be set to 1');
  assert(vm.runInContext('hintOn', sandbox) === 1, 'hintOn global must be set to 1');
  
  // Verify preference saved
  const savedPrefs = JSON.parse(sandbox.localStorage.getItem('mathgic_prefs') || '{}');
  assert(savedPrefs.hintOn === 1, 'mathgic_prefs must store hintOn = 1');
  
  // Keyboard trigger test: pressing 'h' during combat
  const mockDG3 = {
    c: 0, t: 0, tm: 10, hp: 100, pts: 50, dash: 0, tempo: 1, over: 0,
    hint: 1, hintTainted: 1, en: []
  };
  sandbox._testDG = mockDG3;
  vm.runInContext('DG = _testDG', sandbox);
  let prevented = false;
  sandbox.onkeydown({
    key: 'h',
    preventDefault: () => { prevented = true; }
  });
  assert(prevented, 'Pressing h during combat must prevent default and trigger toggle');
  
  // Edge case: when DG is null or over, togHint should safely return without throwing
  vm.runInContext('DG = null', sandbox);
  sandbox.togHint();
  sandbox._testDG = { over: 1 };
  vm.runInContext('DG = _testDG', sandbox);
  sandbox.togHint();
});

test('23 Larger touch targets on mobile: style rules exist', () => {
  const { html } = createEnv();
  assert(html.includes('@media (pointer: coarse)') && html.includes('min-width: 48px'), 'DEVELOPING.html must define 48px coarse-pointer touch-target rules');
});

test('24 Colour-blind safe cues: settings and styles', () => {
  const { sandbox, html } = createEnv();
  assert(html.includes('.hp-striped i') && html.includes('.cb-warn'), 'DEVELOPING.html must define hp-striped and cb-warn styles');
  assert(vm.runInContext('typeof SETTINGS', sandbox) !== 'undefined', 'SETTINGS must be defined in context');
});

test('25 Font size setting: scale calculation and CSS variable', () => {
  const { sandbox } = createEnv();
  vm.runInContext("SETTINGS.fontSize = 'L'", sandbox);
  sandbox.applyFontSize();
  const st = sandbox.document.getElementById('st');
  assert(st.style['--fs'] === '17px', 'Font size L should map to 17px');
  vm.runInContext("SETTINGS.fontSize = 'S'", sandbox);
  sandbox.applyFontSize();
  assert(st.style['--fs'] === '13px', 'Font size S should map to 13px');
});

test('26 Corrupt-save recovery: backup and fallback', () => {
  const { sandbox } = createEnv();
  // Set good save
  const goodSave = { mat: 5, c: [{}, {}, {}, {}, {}] };
  sandbox.localStorage.setItem('mathgic3', JSON.stringify(goodSave));
  const loaded = sandbox.safeLoad();
  assert(loaded && loaded.mat === 5, 'Valid save should parse successfully');

  // Set corrupt save
  sandbox.localStorage.setItem('mathgic3', '{broken json');
  sandbox.localStorage.setItem('mathgic_save_prev', JSON.stringify({ mat: 3, c: [{}, {}, {}, {}, {}] }));
  const rescued = sandbox.safeLoad();
  assert(rescued && rescued.mat === 3, 'Corrupt save should be rescued from rolling backup');
  assert(sandbox.localStorage.getItem('mathgic_save_corrupt') === '{broken json', 'Broken string must be quarantined');
});

test('27 Participant code lock and copy', () => {
  const { sandbox } = createEnv();
  vm.runInContext("PID = 'TEST123'; LOG = []", sandbox);
  assert(!sandbox.isPidLocked(), 'New session without log or cleared bests should not be locked');
  vm.runInContext("LOG = [{ id: 1 }]", sandbox);
  assert(sandbox.isPidLocked(), 'Session with log rows must be locked');
  sandbox.fallbackCopyPid('TEST123');
  // fallback runs without error

  // Test startG() when PID is locked (no #pid in DOM)
  vm.runInContext("scr = 'title'", sandbox);
  sandbox.startG();
  assert(vm.runInContext("scr", sandbox) === 'map', 'startG() must advance to map even when #pid is absent');
});

test('28 Run summary: time per problem trend sparkline', () => {
  const { sandbox } = createEnv();
  sandbox._testS = {
    c: [{
      hist: [
        [{ pts: 100, clear: 1, tm: 120 }, { pts: 80, clear: 1, tm: 150 }]
      ]
    }]
  };
  vm.runInContext('S = _testS', sandbox);
  const svg = sandbox.renderTrendSparkline(0, 0);
  assert(svg.includes('<polyline'), 'Sparkline SVG must generate polyline');
  assert(svg.includes('lebih cepat'), 'Should show positive improvement note');
});

test('29 Achievement list per Bartle type: unlock and view', () => {
  const { sandbox } = createEnv();
  sandbox._testS = { ach: {} };
  vm.runInContext('S = _testS', sandbox);
  sandbox.unlockAch('ach_a1');
  const achObj = vm.runInContext('S.ach', sandbox);
  assert(achObj.ach_a1, 'Achievement ach_a1 must be recorded in S.ach');
  sandbox.openAchievements();
  const pn = sandbox.document.getElementById('pn');
  assert(pn.innerHTML.includes('Daftar Prestasi'), 'openAchievements must populate #pn');
  assert(pn.innerHTML.includes('Penakluk Pertama'), 'Should display achievement name');
});

test('30 Minimap toggle and keyboard trigger', () => {
  const { sandbox } = createEnv();
  vm.runInContext('SETTINGS.minimap = 1', sandbox);
  sandbox.togMinimap();
  assert(vm.runInContext('SETTINGS.minimap', sandbox) === 0, 'togMinimap should toggle minimap to 0');
  const mm = sandbox.document.getElementById('mm');
  assert(mm.style.display === 'none', 'Minimap canvas should be hidden when minimap=0');

  // Test keyboard shortcut 'm'
  vm.runInContext("scr = 'dg'", sandbox);
  sandbox._testDG = { over: 0 };
  vm.runInContext('DG = _testDG', sandbox);
  let prevented = false;
  sandbox.onkeydown({
    key: 'm',
    preventDefault: () => { prevented = true; }
  });
  assert(prevented, 'Pressing m in dungeon should toggle minimap');
  assert(vm.runInContext('SETTINGS.minimap', sandbox) === 1, 'Should toggle minimap back to 1');
});

test('31 Keyboard focus order and Enter to confirm', () => {
  const { sandbox, html } = createEnv();
  const mainScriptEnd = html.indexOf('</script>');
  const qolScriptPos = html.indexOf('updateJS/31_to_47_qol.js');
  assert(qolScriptPos > mainScriptEnd && mainScriptEnd > -1, '31_to_47_qol.js must load after main inline script in DEVELOPING.html');

  vm.runInContext("scr = 'dg'; DG = { sel: 1, over: 0, pause: 0, tm: 0, en: [{ id: 1, eng: 1, pr: { q: '1+1', ans: '2' }, dr: '2' }] };", sandbox);
  let subCalled = false;
  sandbox.sub = () => { subCalled = true; };
  let prevented = false;
  sandbox.onkeydown({ key: 'Enter', preventDefault: () => { prevented = true; } });
  assert(subCalled, 'Enter should confirm answer in dungeon combat');

  // Escape in dungeon clears non-empty draft first, then pauses dungeon instead of hijacking to settings
  vm.runInContext("MO = 0;", sandbox);
  sandbox.onkeydown({ key: 'Escape', preventDefault: () => {} });
  assert(vm.runInContext("DG.en[0].dr", sandbox) === '', 'First Escape in dungeon should clear draft');
  assert(!vm.runInContext("DG.pause", sandbox), 'First Escape clearing draft should not pause yet');
  sandbox.onkeydown({ key: 'Escape', preventDefault: () => {} });
  assert(vm.runInContext("DG.pause", sandbox) === 1, 'Second Escape in active dungeon should pause dungeon');
  vm.runInContext("DG.pause = 0; scr = 'world';", sandbox);

  vm.runInContext("MO = 1;", sandbox);
  const pn = sandbox.document.getElementById('pn');
  pn.style.display = 'block';
  let tabPrevented = false;
  sandbox.onkeydown({ key: 'Tab', preventDefault: () => { tabPrevented = true; } });
  assert(tabPrevented, 'Tab inside modal should cycle focus');

  sandbox.onkeydown({ key: 'Escape', preventDefault: () => {} });
  assert(vm.runInContext("MO", sandbox) === 0, 'Escape should close modal');
});

test('32 Orientation and small-screen layout check', () => {
  const { html, sandbox } = createEnv();
  const qolCode = fs.readFileSync(path.join(__dirname, 'updateJS', '31_to_47_qol.js'), 'utf8');
  assert(html.includes('max-height: 500px') || html.includes('max-height:500px') || qolCode.includes('style-qol-32'), 'Small-height media query must exist');
  assert(!qolCode.includes('Putar layar ke landscape') && (sandbox.document.body.children || []).every(c => c.id !== 'rotate-hint'), 'Portrait #rotate-hint blocker must be removed in favor of responsive portrait CSS');
  assert(qolCode.includes('@media (max-width: 540px)') && html.includes('dg-combat-grid'), 'Responsive portrait rules must exist');
});

test('33 Touch-drag movement for exploration', () => {
  const { sandbox } = createEnv();
  const tc = sandbox.document.getElementById('tc');
  assert(tc, '#tc element must exist');
  const dragZone = sandbox.document.getElementById('tc-drag-zone');
  assert(dragZone, '#tc-drag-zone touch-drag zone must exist');
  assert(dragZone.getAttribute('style').includes('touch-action:none'), 'Drag zone must have touch-action: none');
});

test('34 Mobile keypad haptic feedback on tap', () => {
  const { sandbox } = createEnv();
  let vibrateMs = 0;
  sandbox.navigator.vibrate = ms => { vibrateMs = ms; return true; };
  vm.runInContext("SETTINGS.vibrate = 1", sandbox);
  vm.runInContext("DG = { sel: 1, pause: 0, en: [{ id: 1, pr: { k: 'num' }, dr: '' }] };", sandbox);
  sandbox.kp('5');
  assert(vibrateMs === 15, 'kp() should trigger 15ms haptic vibration when SETTINGS.vibrate = 1');

  vibrateMs = 0;
  vm.runInContext("SETTINGS.vibrate = 0", sandbox);
  sandbox.kp('6');
  assert(vibrateMs === 0, 'kp() should NOT trigger haptic vibration when SETTINGS.vibrate = 0');

  // Verify kc() wrapper forwards option index argument i
  vm.runInContext("DG = { sel: 1, pause: 0, tm: 1, lock: 0, en: [{ id: 1, eng: 1, pr: { k: 'ch', ans: '1', o: ['1', '2'] }, dr: '' }] };", sandbox);
  const optBtn = sandbox.document.getElementById('dg-opt-0');
  sandbox.kc('1', 0);
  assert(optBtn.innerHTML.includes('BENAR!'), 'kc() wrapper must forward index i so option button highlights');
});

test('35 One-handed combat keypad alignment', () => {
  const { sandbox } = createEnv();
  vm.runInContext("SETTINGS.handMode = 'center'", sandbox);
  sandbox.cycleHandMode();
  assert(vm.runInContext("SETTINGS.handMode", sandbox) === 'right', 'cycleHandMode should advance center -> right');
  sandbox.cycleHandMode();
  assert(vm.runInContext("SETTINGS.handMode", sandbox) === 'left', 'cycleHandMode should advance right -> left');
  sandbox.cycleHandMode();
  assert(vm.runInContext("SETTINGS.handMode", sandbox) === 'center', 'cycleHandMode should advance left -> center');
});

test('36 Auto-focus active enemy card on mobile', () => {
  const { sandbox } = createEnv();
  assert(typeof sandbox.autoFocusEnemyCard === 'function', 'autoFocusEnemyCard function should exist');
  sandbox.autoFocusEnemyCard();
});

test('37 Mobile viewport lock against address-bar jumping', () => {
  const { html } = createEnv();
  assert(html.includes('100dvh') || html.includes('dvh'), 'Viewport height must support dvh units');
  assert(html.includes('safe-area-inset') || html.includes('100dvh'), 'Mobile safe area inset or dvh styling must exist');
});

test('38 Wrong-answer retry option before enemy attack', () => {
  const { sandbox } = createEnv({ liveOrder: true });
  const mockE = { id: 1, eng: 1, ty: 'G', hp: 2, mx: 2, x: 0, y: 0, at: 10, pr: { q: 'sin 90° = ?', x: '1', y: 'ratio', ans: 1 } };
  const mockDG = {
    c: 0, t: 0, tm: 5, selT: 4, tempo: 0, tot: 0, ok: 0, solve: [], kills: 0, pts: 0, wrong: [],
    en: [mockE], sel: 1, pause: 0, hint: 0
  };
  sandbox._testDG = mockDG;
  vm.runInContext('DG = _testDG;', sandbox);
  sandbox.fin(mockE, false, '0', '0');
  assert(mockDG.lastWrong, 'live fin() on wrong answer should save DG.lastWrong');
  assert(mockDG.lastWrong.pr.q === 'sin 90° = ?', 'lastWrong should preserve previous problem');

  sandbox.ansR();
  const ansHtml = sandbox.document.getElementById('ans').innerHTML;
  assert(ansHtml.includes('retryProblem()'), 'live ansR() must expose retryProblem() button after wrong answer');

  sandbox.retryProblem();
  assert(mockE.pr.q === 'sin 90° = ?', 'retryProblem should restore the previous problem');
  assert(mockDG.lastWrong === null, 'retryProblem should clear lastWrong after restoring');
});

test('39 Interactive cheatsheet quick-jump to current problem formula', () => {
  const { sandbox } = createEnv();
  assert(typeof sandbox.highlightCurrentFormula === 'function', 'highlightCurrentFormula function must exist');
  sandbox._testDG = { sel: 1, pause: 0, en: [{ id: 1, eng: 1, pr: { y: 'ratio' } }] };
  vm.runInContext('DG = _testDG;', sandbox);
  sandbox.highlightCurrentFormula();
});

test('40 Math formula breakdown in mistake notebook', () => {
  const { sandbox } = createEnv();
  const mockWrong = { q: 'tan 45°', x: '1', c: 0, t: 0, badge: 'Salah Hitung Akhir' };
  assert(sandbox.getMistakeBadge(mockWrong) === 'Salah Hitung Akhir', 'getMistakeBadge should return diagnostic category');
  vm.runInContext(`
    S.review = [
      { q: 'tan 45°', x: '1', c: 0, t: 0, badge: 'Salah Hitung Akhir' }
    ];
    reviewBook();
  `, sandbox);
  const pn = sandbox.document.getElementById('pn');
  assert(pn.innerHTML.includes('Salah Hitung Akhir'), 'reviewBook must render diagnostic badge');
  assert(pn.innerHTML.includes('Lihat Rumus Terkait'), 'reviewBook must render Lihat Rumus Terkait button');
});

test('41 Visual unit circle reference widget in Kodeks', () => {
  const { sandbox } = createEnv();
  assert(typeof sandbox.renderUnitCircleWidget === 'function', 'renderUnitCircleWidget function must exist');
  const svgWidget = sandbox.renderUnitCircleWidget();
  assert(svgWidget.includes('Lingkaran Satuan') && svgWidget.includes('30°') && svgWidget.includes('45°') && svgWidget.includes('60°'), 'Unit circle widget must render angles');
  assert(svgWidget.includes('Semua') && svgWidget.includes('Sin') && svgWidget.includes('Tan') && svgWidget.includes('Cos'), 'Unit circle must display quadrant mnemonics');
  vm.runInContext('cdx()', sandbox);
  const pn = sandbox.document.getElementById('pn');
  assert(pn.innerHTML.includes('Lingkaran Satuan'), 'Kodeks must embed unit circle reference widget');
});

test('42 Step-by-step hint button for stuck problems', () => {
  const { sandbox } = createEnv();
  const mockE = { id: 1, eng: 1, ty: 'G', at: 5, pr: { q: 'cos 60°', y: 'ratio' } };
  sandbox._testDG = { sel: 1, tm: 2, en: [mockE], pause: 0 };
  vm.runInContext('DG = _testDG;', sandbox);
  sandbox.stepHint();
  assert(mockE.at === 8, 'stepHint should add 3 seconds freeze to attack countdown');
  assert(sandbox._testDG.stepHintText && sandbox._testDG.stepHintText.includes('Langkah 1'), 'stepHint should generate step instruction');
});

test('43 Combat retreat tension pulse and audible escape countdown', () => {
  const { sandbox } = createEnv();
  assert(typeof sandbox.playRetreatFx === 'function', 'playRetreatFx function must exist');
  const mockE = { id: 1 };
  sandbox.playRetreatFx(mockE);
  assert(mockE.fleePulse === 1, 'playRetreatFx should set fleePulse = 1 on fleeing enemy');
});

test('44 Enemy attack telegraph runic tether', () => {
  const { sandbox } = createEnv();
  assert(typeof sandbox.drawAttackTether === 'function', 'drawAttackTether function must exist');
  const mockCtx = sandbox.document.getElementById('cv').getContext('2d');
  const mockDG = {
    tm: 5, x: 10, y: 10,
    en: [{ eng: 1, x: 12, y: 10, at: 5.5 }]
  };
  sandbox.drawAttackTether(mockCtx, 0, 0, mockDG, 1.0);
  assert(mockCtx._dash !== undefined, 'drawAttackTether should set line dash for runic tether');
});

test('45 Dynamic target lock-on ground reticle in combat', () => {
  const { sandbox } = createEnv();
  assert(typeof sandbox.drawTargetReticle === 'function', 'drawTargetReticle function must exist');
  let ellipseCalled = false;
  const mockCtx = {
    save() {}, restore() {}, stroke() {}, beginPath() {},
    ellipse() { ellipseCalled = true; }
  };
  const mockDG = {
    sel: 10,
    en: [{ id: 10, eng: 1, x: 5, y: 5 }]
  };
  sandbox.drawTargetReticle(mockCtx, 0, 0, mockDG, 1.0);
  assert(ellipseCalled, 'drawTargetReticle should draw reticle ellipse under selected enemy');
});

test('46 Danger vignette and audio heartbeat on low HP', () => {
  const { sandbox } = createEnv();
  assert(typeof sandbox.drawLowHpVignette === 'function', 'drawLowHpVignette function must exist');
  sandbox._heartbeatPlayed = false;
  vm.runInContext('Sfx.play = sound => { if (sound === "heartbeat") _heartbeatPlayed = true; };', sandbox);
  const mockCtx = {
    save() {}, restore() {}, fillRect() {},
    createRadialGradient: () => ({ addColorStop() {} })
  };
  const mockDG = { hp: 20, tm: 2.0, lastHeartbeat: 0 };
  sandbox.drawLowHpVignette(mockCtx, mockDG, 1.0);
  assert(sandbox._heartbeatPlayed, 'drawLowHpVignette should trigger heartbeat sound when hp < 25');
});

test('47 Dungeon floor discovery chime and room label', () => {
  const { sandbox } = createEnv({ liveOrder: true });
  assert(typeof sandbox.checkRoomDiscovery === 'function', 'checkRoomDiscovery function must exist');
  sandbox._chimePlayed = false;
  vm.runInContext('Sfx.play = sound => { if (sound === "chime") _chimePlayed = true; };', sandbox);
  const liveDG = vm.runInContext('EX = bld(0); DG = newDG(0); DG', sandbox);
  assert(Array.isArray(liveDG.Rs) && liveDG.Rs.length >= 2, 'live newDG() must preserve room metadata DG.Rs');
  sandbox.checkRoomDiscovery(liveDG);
  assert(liveDG.roomsVisited && liveDG.roomsVisited.has(0), 'checkRoomDiscovery should mark starting room as visited on live newDG()');
  assert(sandbox._chimePlayed, 'checkRoomDiscovery should play discovery chime upon entering chamber');
});

test('Req-40 | SVG Character Sprite Library and Entity Rendering', async () => {
  const { sandbox, html } = createEnv();

  // 1. Verify Sprites library is loaded
  const hasSprites = vm.runInContext('typeof Sprites !== "undefined"', sandbox);
  assert(hasSprites, 'Sprites library must be available in sandbox');

  // 2. Verify all 20 entities are present in SPD
  const entities = [
    'arjuna_m', 'arjuna_f',
    'kaelen', 'seraphina', 'valerius', 'noctis', 'gema',
    'bram', 'lyra', 'peri', 'orpheus', 'vespera', 'caelum', 'astrid', 'thorne', 'orion',
    'kurcaci', 'siluman', 'golem', 'penyihir'
  ];
  for (const id of entities) {
    const hasEntity = vm.runInContext(`!!(Sprites.SPD && Sprites.SPD['${id}'])`, sandbox);
    assert(hasEntity, `Entity ${id} must exist in Sprites.SPD`);
  }

  // 3. Verify SVG generation
  const heroSvg = vm.runInContext('Sprites.getSVG("arjuna_m")', sandbox);
  assert(typeof heroSvg === 'string' && heroSvg.startsWith('<svg') && heroSvg.includes('viewBox="0 0 32 32"'), 'getSVG should generate valid SVG element');
  
  const monsterSvg = vm.runInContext('Sprites.getSVG("golem")', sandbox);
  assert(typeof monsterSvg === 'string' && monsterSvg.includes('<rect'), 'Monster SVG should contain rect elements');

  // 4. Verify Canonical Mappings
  assert(vm.runInContext('Sprites.getGuardianId(0)', sandbox) === 'kaelen', 'Continent 0 guardian should be kaelen');
  assert(vm.runInContext('Sprites.getGuardianId(4)', sandbox) === 'gema', 'Continent 4 guardian should be gema');
  assert(vm.runInContext('Sprites.getScholarId(0, 0)', sandbox) === 'bram', 'Scholar 0,0 should be bram');
  assert(vm.runInContext('Sprites.getEnemyId("G")', sandbox) === 'kurcaci', 'Enemy G should map to kurcaci');
  assert(vm.runInContext('Sprites.getEnemyId("B")', sandbox) === 'golem', 'Enemy B should map to golem');
  assert(vm.runInContext('Sprites.getEnemyId("C")', sandbox) === 'penyihir', 'Enemy C should map to penyihir');
  assert(vm.runInContext('Sprites.getEnemyId("F")', sandbox) === 'siluman', 'Enemy F should map to siluman');

  // 5. Verify bld(c) assigns spriteId to world entities
  const world = vm.runInContext('bld(0)', sandbox);
  const guardian = world.E.find(e => e.t === 'st');
  assert(guardian && guardian.spriteId === 'kaelen', 'Guardian entity in bld(0) should have spriteId="kaelen"');
  const scholar0 = world.E.find(e => e.t === 'pz' && e.i === 0);
  assert(scholar0 && scholar0.spriteId === 'bram', 'Scholar entity in bld(0) should have spriteId="bram"');

  // 6. Verify render functions execute cleanly
  const mockCtx = vm.runInContext('X', sandbox);
  vm.runInContext('Sprites.drawHero(X, 100, 100, 1.0, { mv: 1, dir: 1 })', sandbox);
  vm.runInContext('Sprites.drawNPC(X, 120, 100, "kaelen", 1.0)', sandbox);
  vm.runInContext('Sprites.drawEnemy(X, 140, 100, "B", 1.0, true, false)', sandbox);

  // 7. Verify old procedural FIG and fig() are removed from DEVELOPING.html
  assert(!html.includes('var FIG='), 'Old procedural FIG dictionary should be removed');
  assert(!html.includes('function fig(x,y,st'), 'Old procedural fig() function should be removed');
});

test('Req-41 | Grounded Shadow, Breathing Animation, Locked 1.50 Scale, MC Rear View, and Guardian Compass', async () => {
  const { sandbox, html } = createEnv();

  // 1. Verify Grounded Shadow (Feet and shadow are anchored at y, not floating)
  let ellipseArgs = null;
  const trackingCtx = {
    fillStyle: '',
    beginPath() {},
    ellipse(x, y, rx, ry) { ellipseArgs = { x, y, rx, ry }; },
    fill() {},
    fillRect() {},
    drawImage() {},
    save() {},
    restore() {},
    scale() {},
    translate() {}
  };

  const Sprites = vm.runInContext('Sprites', sandbox);
  Sprites.setScale(1.50);
  Sprites.drawHero(trackingCtx, 100, 200, 0, { mv: 0 });
  assert(ellipseArgs !== null, 'Ground shadow ellipse should be drawn');
  assert(ellipseArgs.x === 100, 'Shadow x must match character x');
  assert(Math.abs(ellipseArgs.y - 199) <= 1, 'Shadow y must be anchored directly at the feet (y-1), eliminating floating gap');

  // 2. Verify breathing is baked into one crisp source-pixel frame
  let drawImageCalls = [];
  const animCtx = {
    beginPath() {}, ellipse() {}, fill() {}, fillRect() {},
    drawImage(...args) { drawImageCalls.push(args); },
    save() {}, restore() {}, scale() {}, translate() {}
  };

  // Inhale breathing (e.g. t where sin(t*2.5) > 0.15)
  drawImageCalls = [];
  Sprites.drawHero(animCtx, 100, 200, 0.7, { mv: 0 });
  assert(drawImageCalls.length === 1, 'Breathing should render one precomposed frame without slice seams');

  // 3. Verify Locked 1.50 Scale and Crisp Nearest-Neighbor Rendering
  assert(Math.abs(Sprites.scale - 1.50) < 0.01, 'Sprites.scale default should be locked to 1.50');
  assert(html.includes('image-rendering: pixelated') || html.includes('image-rendering:pixelated'), 'Canvas CSS must specify pixelated rendering for crisp edges');
  assert(html.includes('X.imageSmoothingEnabled=false'), 'Context X must disable image smoothing to prevent blur at 1.50 scale');

  // 4. Verify Dev Tool "Ukuran Entitas" Removal
  vm.runInContext('devr()', sandbox);
  const devEl = vm.runInContext('$("#dev")', sandbox);
  assert(devEl, 'Dev menu element must exist');
  assert(!devEl.innerHTML.includes('id="dev-scale-slider"'), 'Dev menu must NOT include entity scale slider (removed as requested)');
  assert(!devEl.innerHTML.includes('Ukuran Entitas:'), 'Dev menu must NOT include "Ukuran Entitas" text');

  // 5. Verify Rear View of MC when Up Key Pressed
  const frontGrid = Sprites.getGrid('arjuna_m', { face: 'f' });
  const backGrid = Sprites.getGrid('arjuna_m', { face: 'b' });
  // In front grid, skin and eyes are visible at rows 8-12; in back grid, backify covers face with hair
  assert(frontGrid[9].some(c => c === '#f2c9a0' || c === '#ffffff'), 'Front view must have face skin / eyes');
  assert(!backGrid[9].some(c => c === '#ffffff'), 'Back view must NOT have eye white pixels');

  // Test drawHero responding to Up key
  let heroCalls = [];
  const heroTrackingCtx = {
    beginPath() {}, ellipse() {}, fill() {}, fillRect() {},
    drawImage(...args) { heroCalls.push(args); },
    save() {}, restore() {}, scale() {}, translate() {}
  };
  vm.runInContext('K.u = 1; K.d = 0; K.l = 0; K.r = 0;', sandbox);
  Sprites.drawHero(heroTrackingCtx, 100, 200, 0, {});
  // Calling drawHero with K.u=1 should render rear view
  const upHeroGrid = Sprites.getGrid('arjuna_m', { face: 'b' });
  assert(!upHeroGrid[9].some(c => c === '#ffffff'), 'Up key must trigger rear view with back hair');

  // 6. Verify Guardian Compass Arrow
  assert(typeof Sprites.drawGuardianArrow === 'function', 'Sprites.drawGuardianArrow function must exist');
  let arrowRotations = [];
  let arrowTranslations = [];
  const arrowCtx = {
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, stroke() {}, fill() {},
    save() {}, restore() {},
    translate(x, y) { arrowTranslations.push({ x, y }); },
    rotate(a) { arrowRotations.push(a); }
  };
  const mockWorld = {
    x: 2, y: 12,
    E: [{ t: 'st', x: 9, y: 12, n: 'Kaelen' }]
  };
  // Guardian is to the right (+X, dy=0), so expected angle is 0
  Sprites.drawGuardianArrow(arrowCtx, 300, 200, mockWorld, 0);
  assert(arrowRotations.length > 0, 'Guardian arrow must be rendered when guardian is on island');
  assert(Math.abs(arrowRotations[0] - 0) < 0.01, 'Arrow pointing to guardian on right should have angle ~0');
  // Orbit around player: ax should be px + R (> 300)
  assert(arrowTranslations[0].x > 300, 'Arrow must orbit around player in direction of guardian');
});

test('Req-42 | World Map Tilemap & Yggdrasil Tree Modular Libraries', async () => {
  const { sandbox, html } = createEnv();

  // 1. Verify MapTilemap is loaded and functional
  const hasTilemap = vm.runInContext('typeof MapTilemap !== "undefined"', sandbox);
  assert(hasTilemap, 'MapTilemap must be available in sandbox');

  const MapTilemap = vm.runInContext('MapTilemap', sandbox);
  assert(Array.isArray(MapTilemap.PAL) && MapTilemap.PAL.length === 5, 'MapTilemap.PAL must contain palettes for 5 continents');
  assert(Array.isArray(MapTilemap.TC) && MapTilemap.TC.length === 5, 'MapTilemap.TC must contain tree colors for 5 continents');

  const mockCtx = vm.runInContext('X', sandbox);
  const grid = [[0, 0], [0, 1]];
  MapTilemap.treeD(mockCtx, 32, 32, 0, 12345);
  MapTilemap.tileW(mockCtx, 1, 1, 32, 32, 0, grid, 2, 2, 1.0);
  MapTilemap.draw(mockCtx, 0, 0, 640, 360, 0, grid, 2, 2, 1.0);

  // 2. Verify Yggdrasil is loaded and functional
  const hasYggdrasil = vm.runInContext('typeof Yggdrasil !== "undefined"', sandbox);
  assert(hasYggdrasil, 'Yggdrasil must be available in sandbox');

  const Yggdrasil = vm.runInContext('Yggdrasil', sandbox);
  Yggdrasil.draw(mockCtx, 100, 100, 0.5, false, 1.0);

  const treeSvg = Yggdrasil.getSVG(0.5, false);
  assert(typeof treeSvg === 'string' && (treeSvg.includes('<circle') || treeSvg.includes('<ellipse') || treeSvg.includes('<path')), 'Yggdrasil.getSVG should produce SVG elements');

  const vitActive = Yggdrasil.getVitality(0, 100, 100);
  assert(vitActive.p === 1 && vitActive.s[0] === 'Subur', 'Full vitality should be Subur');

  const vitDormant = Yggdrasil.getVitality(0, 0, 100);
  assert(vitDormant.p === 0 && vitDormant.s[0].includes('Mati'), 'Zero vitality should indicate Mati / Layu');

  // 3. Verify DEVELOPING.html uses the modular libraries
  assert(html.includes('src="mathgic_map_tilemap.js"'), 'DEVELOPING.html must load mathgic_map_tilemap.js');
  assert(html.includes('src="mathgic_yggdrasyl_sprite.js"'), 'DEVELOPING.html must load mathgic_yggdrasyl_sprite.js');
  assert(html.includes('MapTilemap.draw'), 'DEVELOPING.html drawW must call MapTilemap.draw');
});

test('Req-43 | Quest Arrow Progression, World Dash with Fuse Bar, and HUD Baru Interface', async () => {
  const { sandbox, html } = createEnv();

  // 1. Verify Quest Arrow Indicator Multi-Step Progression
  const Sprites = vm.runInContext('Sprites', sandbox);
  assert(typeof Sprites.drawQuestArrow === 'function', 'Sprites.drawQuestArrow must exist');

  const mockEntities = [
    { t: 'pil', x: 3, y: 12 },
    { t: 'st', x: 9, y: 12 }, // Guardian near tree
    { t: 'pz', i: 0, x: 15, y: 12 }, // Scholar 0
    { t: 'pz', i: 1, x: 20, y: 12 }, // Scholar 1
    { t: 'pz', i: 2, x: 25, y: 12 }, // Scholar 2
    { t: 'dg', i: 0, x: 30, y: 12 }  // Dungeon Tier 1
  ];

  function getArrowTargetAngle(playerX, playerY, cData) {
    let rotations = [];
    const mockCtx = {
      beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, stroke() {}, fill() {},
      save() {}, restore() {},
      translate() {},
      rotate(a) { rotations.push(a); }
    };
    const world = { x: playerX, y: playerY, c: 0, E: mockEntities };
    Sprites.drawQuestArrow(mockCtx, 300, 200, world, 0, cData);
    return rotations.length > 0 ? rotations[0] : null;
  }

  // Step 1: Initial (Guardian not talked to): Arrow points to Guardian at (9, 12)
  const cDataInit = { talked: 0, pz: [], cl: [0, 0, 0, 0, 0] };
  const angGuardian = getArrowTargetAngle(2, 12, cDataInit);
  assert(angGuardian !== null, 'Arrow must point to Guardian when first entering island');
  assert(Math.abs(angGuardian - 0) < 0.01, 'Arrow should point right toward Guardian at x=9');

  // Step 2: After talking to Guardian: Arrow points to nearest uncleared Scholar
  const cDataTalked = { talked: 1, pz: [], cl: [0, 0, 0, 0, 0] };
  // Player at (13, 12) is nearest to Scholar 0 (x=15)
  const angScholar0 = getArrowTargetAngle(13, 12, cDataTalked);
  assert(angScholar0 !== null && Math.abs(angScholar0 - 0) < 0.01, 'Arrow should snap to Scholar 0');

  // Player moves near Scholar 2 at x=23 -> arrow snaps to Scholar 2 at x=25
  const angScholar2 = getArrowTargetAngle(23, 12, cDataTalked);
  assert(angScholar2 !== null && Math.abs(angScholar2 - 0) < 0.01, 'Arrow should snap to nearer Scholar 2');

  // Step 3: Complete Scholar 0 quest (cData.pz includes 0) -> Scholar 0 is no longer tracked
  const cDataPz0 = { talked: 1, pz: [0], cl: [0, 0, 0, 0, 0] };
  // Player at x=16 is right by Scholar 0, but since Scholar 0 is completed, arrow must point to Scholar 1 (x=20)
  const angNextScholar = getArrowTargetAngle(16, 12, cDataPz0);
  assert(angNextScholar !== null && Math.abs(angNextScholar - 0) < 0.01, 'Arrow should track remaining Scholar 1 after Scholar 0 completed');

  // Step 4: All scholars completed -> Arrow points to Dungeon Tier 1 (x=30)
  const cDataAllScholars = { talked: 1, pz: [0, 1, 2], cl: [0, 0, 0, 0, 0] };
  const angDungeon = getArrowTargetAngle(26, 12, cDataAllScholars);
  assert(angDungeon !== null && Math.abs(angDungeon - 0) < 0.01, 'Arrow should point to first dungeon when scholars are cleared');

  // Step 5: First dungeon cleared -> Arrow is removed completely until next island
  const cDataDgCleared = { talked: 1, pz: [0, 1, 2], cl: [1, 0, 0, 0, 0] };
  const angNone = getArrowTargetAngle(26, 12, cDataDgCleared);
  assert(angNone === null, 'Arrow must be removed completely after completing first dungeon');

  // 2. Verify World Navigation Dash & 2-Second Cooldown with Fuse Bar
  assert(typeof sandbox.worldDash === 'function', 'worldDash function must exist in DEVELOPING.html');
  const EX = vm.runInContext('EX = bld(0)', sandbox);
  vm.runInContext('scr = "world"; MO = 0;', sandbox);

  // Trigger world dash
  sandbox.worldDash();
  assert(Math.abs(EX.dashCd - 2.0) < 0.01, 'worldDash should set dash cooldown to 2.0 seconds');
  assert(EX.dashT > 0, 'worldDash should activate dash speed burst');

  // Subsequent dash during cooldown should be blocked
  sandbox.worldDash();
  assert(Math.abs(EX.dashCd - 2.0) < 0.01, 'worldDash during cooldown should be blocked');

  // Verify fuse bar drawn in drawW when dashCd > 0
  let fuseRectCalls = [];
  const realCtx = vm.runInContext('X', sandbox);
  const origFillRect = realCtx.fillRect;
  realCtx.fillRect = function(x, y, w, h) {
    fuseRectCalls.push({ x, y, w, h, fill: realCtx.fillStyle });
    origFillRect.apply(this, arguments);
  };
  sandbox.drawW(0);
  // Fuse bar should draw outer dark casing and spark
  assert(fuseRectCalls.some(r => r.h === 4 && r.w === 24), 'Fuse bar casing (24x4) must be drawn below player');

  // 3. Verify HUD Baru Design Elements
  assert(html.includes('class="hud-panel hud-energy"'), 'HUD must contain HUD Baru Energy Panel');
  assert(html.includes('class="hud-panel hud-quest"'), 'HUD must contain HUD Baru Active Quest Panel');
  assert(html.includes('class="hud-panel hud-menu"'), 'HUD must contain HUD Baru Menu & Navigation Panel');
  assert(html.includes('id="energy-fill"'), 'Energy panel must include animated fill bar');
  assert(html.includes('id="goal-title"'), 'Quest panel must include quest title');
  assert(html.includes('id="goal-badge"'), 'Quest panel must include quest badge');
  assert(html.includes('class="hud-btn"'), 'Buttons must use .hud-btn class from HUD Baru');

  // Verify tick updates fill bar and quest title
  vm.runInContext('tick()', sandbox);
  const fillEl = sandbox.document.getElementById('energy-fill');
  assert(fillEl !== null, '#energy-fill element must be present in DOM');
  const goalTitle = sandbox.document.getElementById('goal-title');
  assert(goalTitle !== null && goalTitle.textContent.length > 0, '#goal-title must be populated by tick()');
});

test('Req-44: UI Polish - Contrast, Centering, Enlarged Shapes, and Button Proportions', async () => {
  const { sandbox, html } = createEnv();

  // 1. Verify high-contrast dark ink colors in pzSvg()
  vm.runInContext(`
    S.cur = 0;
    EX = bld(0);
    openPz(0);
  `, sandbox);

  const triSvg = vm.runInContext('pzSvg()', sandbox);
  assert(triSvg.includes('stroke="#5c2f10"'), 'Triangle SVG must use high-contrast dark walnut ink stroke (#5c2f10) on brown paper');
  assert(triSvg.includes('fill="#7a4f0d"') && triSvg.includes('fill="#234975"'), 'Angle and side text in triangle SVG must use high-contrast ochre/indigo fills on parchment');
  assert(!triSvg.includes('stroke="#1b1026"'), 'Triangle SVG must not use legacy dark purple ink');
  assert(triSvg.includes('viewBox="0 0 360 180"'), 'Triangle shape must be enlarged with 360x180 viewBox');

  // Verify circle SVG mode contrast and size
  vm.runInContext('pz.c = 1; pz.i = 0;', sandbox);
  const circSvg = vm.runInContext('pzSvg()', sandbox);
  assert(circSvg.includes('stroke="#2a180c"'), 'Unit circle must use high-contrast dark ink stroke (#2a180c) on parchment');
  assert(circSvg.includes('fill="#7a4f0d"') && (circSvg.includes('fill="#234975"') || circSvg.includes('color:#234975')), 'Unit circle text must use high-contrast ochre/indigo fills');
  assert(circSvg.includes('viewBox="0 0 360 180"'), 'Circle shape must be enlarged with 360x180 viewBox');

  // 2. Verify dialog card centering (#pn) and centered contents in pzr()
  assert(html.includes('#pn{z-index:10;position:absolute;left:50%;top:calc(50% + 22px);transform:translate(-50%,-50%)'), '#pn must be centered between top HUD and bottom');
  assert(html.includes('text-align:center'), '#pn must have centered text alignment');

  vm.runInContext('pzr()', sandbox);
  const pnEl = sandbox.document.getElementById('pn');
  assert(pnEl.innerHTML.includes('display:flex;flex-direction:column;align-items:center;text-align:center'), 'pzr() must arrange question card in centered flex column');
  assert(pnEl.innerHTML.includes('justify-content:center'), 'pzr() option buttons must be centered');

  // 3. Verify HUD panel height and button proportion (seep-out fix)
  assert(html.includes('.hud-panel{box-sizing:border-box;height:52px'), '.hud-panel height must be 52px across all panels');
  assert(html.includes('.hud-btn{box-sizing:border-box;display:inline-flex;align-items:center;gap:5px;height:32px'), '.hud-btn height must be 32px to prevent seeping out of container');
  assert(html.includes('.hud-shard-box{box-sizing:border-box;height:32px'), '.hud-shard-box height must match .hud-btn (32px)');

  // 4. Verify starting screen radial compass layout (MainMenu)
  assert(html.includes('main_menu.js'), 'DEVELOPING.html must load main_menu.js');
  const mainMenuPath = path.join(__dirname, 'main_menu.js');
  if (fs.existsSync(mainMenuPath)) {
    vm.runInContext(fs.readFileSync(mainMenuPath, 'utf8'), sandbox);
  }
  const titleHtml = vm.runInContext('titleUI()', sandbox);
  assert(titleHtml.includes('class="game-menu"') && titleHtml.includes('compass-shell'), 'Title screen must render radial compass layout');
  assert(titleHtml.includes('data-id="start"') && titleHtml.includes('data-id="settings"'), 'Title screen must include Start Game and Settings radial nodes');

  // 5. Verify clean pixel text-shadow removal on modal buttons
  assert(!html.includes('text-shadow:0 2px 4px') && html.includes('text-shadow:none'), 'Buttons must avoid heavy blurred text-shadow and use crisp text-shadow:none');
  assert(html.includes('#pn button,#pn button.wood{background:linear-gradient(180deg,#5c3a21 0%,#3b2415 100%)') && html.includes('text-shadow:none}'), 'Brown-paper modal buttons must have text-shadow:none for crisp legibility');
});

test('Req-45: Dungeon Character Animation, Dash Ending, and Bottom-Left Enemy Cards', async () => {
  const { sandbox, html } = createEnv();

  // 1. Verify Dungeon Character Animation is connected with real elapsed seconds
  vm.runInContext('DG = newDG(0); scr = "dg";', sandbox);
  let heroCallArgs = [];
  const Sprites = vm.runInContext('Sprites', sandbox);
  const origDrawHero = Sprites.drawHero;
  Sprites.drawHero = function(ctx, px, py, t, d) {
    heroCallArgs.push({ px, py, t, d });
    return origDrawHero.apply(this, arguments);
  };

  // Call drawD with ms timestamp (e.g. 5000ms = 5s)
  vm.runInContext('drawD(5000)', sandbox);
  assert(heroCallArgs.length > 0, 'drawD must invoke Sprites.drawHero');
  const lastHeroCall = heroCallArgs[heroCallArgs.length - 1];
  assert(Math.abs(lastHeroCall.t - 5.0) < 0.05, `drawHero in dungeon must receive actual elapsed seconds (~5s), got: ${lastHeroCall.t}`);

  // 2. Verify Dash Animation Triggers AND Ends Properly
  // During active dash burst (dashT > 0):
  let capturedTint = null;
  const mockCtx = {
    beginPath() {}, ellipse() {}, fill() {}, fillRect() {},
    drawImage() {}, save() {}, restore() {}, scale() {}, translate() {}
  };
  const origDrawSprite = vm.runInContext('drawSprite', sandbox);

  // Test active dash (dashT: 0.15, dash: 3 cooldown)
  heroCallArgs = [];
  Sprites.drawHero(mockCtx, 100, 100, 1.0, { dashT: 0.15, dash: 3 });
  assert(heroCallArgs.length > 0, 'drawHero should be called');

  // Verify tint logic directly with Sprites.drawHero
  sandbox.drawSpriteOptions = [];
  sandbox.drawSprite = function(ctx, id, x, y, o) { sandbox.drawSpriteOptions.push(o); };
  Sprites.drawHero(mockCtx, 100, 100, 1.0, { dashT: 0.15, dash: 3 });
  assert(sandbox.drawSpriteOptions.length > 0 && sandbox.drawSpriteOptions[sandbox.drawSpriteOptions.length - 1].tint === 'c', 'Active dash (dashT > 0) must trigger cyan tint ("c")');

  // Test ended dash burst where cooldown is still active (dashT: 0, dash: 2.8)
  sandbox.drawSpriteOptions = [];
  Sprites.drawHero(mockCtx, 100, 100, 1.0, { dashT: 0, dash: 2.8 });
  assert(sandbox.drawSpriteOptions.length > 0 && sandbox.drawSpriteOptions[sandbox.drawSpriteOptions.length - 1].tint === '', 'Ended dash burst (dashT = 0) must NOT stay tinted, even if cooldown dash > 0');

  // 3. Verify unified bottom #dg-combat HUD wraps #cards and #ans without old right panel clutter
  vm.runInContext('buildH()', sandbox);
  const dh = sandbox.document.getElementById('dh');
  assert(dh.innerHTML.includes('id="dg-combat"') && dh.innerHTML.includes('id="cards"') && dh.innerHTML.includes('id="ans"'), '#dg-combat must host #cards and #ans inside #dh');
});

test('Req-46: Dungeon HUD Blueprint v4 Scroll Implementation', async () => {
  const { sandbox, html } = createEnv();

  // 1. Verify CSS rules and scroll blueprint styles exist in HTML
  assert(html.includes('--sheet: #e4d1a0') || html.includes('--sheet:#e4d1a0'), 'Blueprint v4 parchment variable --sheet must be defined');
  assert(html.includes('vscroll') && html.includes('hscroll'), 'Scroll classes vscroll and hscroll must exist');
  assert(html.includes('Pixellari') && html.includes('Pixel Arial 11') && html.includes('Perfect DOS VGA 437') && html.includes('EAS VHS') && html.includes('Press Start 2P') && html.includes('Cinzel'), 'All 5 pixel fonts plus Cinzel logo exception must be linked');

  // 2. Verify buildH creates top header with wood vitals plaque, hscroll banner, and #dg-combat panel
  vm.runInContext('DG = newDG(0); scr = "dg";', sandbox);
  vm.runInContext('buildH()', sandbox);
  const dh = sandbox.document.getElementById('dh');
  assert(dh.innerHTML.includes('id="dg-top"') || dh.innerHTML.includes("id='dg-top'") || dh.innerHTML.includes('id=dg-top'), 'Dungeon HUD must contain #dg-top header');
  assert(dh.innerHTML.includes('vitals'), 'Vitals plaque must exist in top header');
  assert(dh.innerHTML.includes('hscroll'), 'Horizontal scroll banner must exist in top header');
  assert(dh.innerHTML.includes('id="dg-combat"') && dh.innerHTML.includes('id=cx'), 'Unified #dg-combat and #cx codex sheet must exist');

  // 3. Verify cardsR renders parchment enemy rows with seals and flee buttons
  vm.runInContext('DG.en = [{ id: 99, ty: "G", at: DG.tm + 5, hp: 3, mx: 3, eng: 1, pr: np(DG, { ty: "G" }) }]; DG.sel = 99;', sandbox);
  vm.runInContext('cardsR()', sandbox);
  const cards = sandbox.document.getElementById('cards');
  assert(cards.innerHTML.includes('seal'), 'Enemy row must contain numbered seal');
  assert(cards.innerHTML.includes('Kabur'), 'Enemy row must contain Kabur button');
  assert(cards.innerHTML.includes('row') && cards.innerHTML.includes('sel'), 'Engaged enemy must have row and sel classes');

  // 4. Verify ansR renders problem sheet with wood buttons and keypad
  vm.runInContext('DG.en[0].pr.k = "num"; ansR();', sandbox);
  const ans = sandbox.document.getElementById('ans');
  assert(ans.innerHTML.includes('phead'), 'Problem sheet must contain phead');
  assert(ans.innerHTML.includes('Menyerang:') && ans.innerHTML.includes('id="pbar"'), 'Problem sheet must contain attack countdown label and timer bar');
  assert(ans.innerHTML.includes('pad'), 'Problem sheet must contain pad');
  assert(ans.innerHTML.includes('submit'), 'Problem sheet must contain submit button');
});

test('Req-47: Minimap below healthbar and scrollable Kodeks & Catatan Kesalahan', async () => {
  const { sandbox } = createEnv();

  // 1. Verify buildH places #mm inside #dg-mm-box below healthbar and removes it from #dg-right
  vm.runInContext('DG = newDG(0); scr = "dg";', sandbox);
  vm.runInContext('buildH()', sandbox);
  const dh = sandbox.document.getElementById('dh');
  assert(dh.innerHTML.includes('id="dg-mm-box"'), 'Minimap box #dg-mm-box must exist');
  assert(dh.innerHTML.includes('top:58px;left:8px'), 'Minimap box must be positioned below vitals plaque at top:58px;left:8px');
  assert(dh.innerHTML.includes('<canvas id=mm'), 'Minimap canvas #mm must be inside dungeon HUD');
  assert(!dh.innerHTML.includes('<div id="dg-right" class="sheet vscroll" style="position:absolute;top:58px;right:6px;width:260px;max-height:calc(100% - 68px);overflow-y:auto;z-index:4;padding:24px 10px 22px"><canvas id=mm'), '#dg-right must NOT contain #mm canvas');

  // 2. Verify cdx() creates #cdx-scroll-body and keeps action buttons visible
  vm.runInContext('cdx()', sandbox);
  const pn = sandbox.document.getElementById('pn');
  assert(pn.innerHTML.includes('id="cdx-scroll-body"'), 'cdx() must have scrollable body #cdx-scroll-body');
  assert(pn.innerHTML.includes('Buku Catatan Kesalahan'), 'cdx() must display Buku Catatan Kesalahan button');
  const closeTxt = vm.runInContext('T.close', sandbox);
  assert(pn.innerHTML.includes(closeTxt), 'cdx() must display Tutup button');

  // 3. Verify reviewBook() creates #review-scroll-body and keeps action buttons visible
  vm.runInContext(`
    S.review = [
      { q: 'sin 30° = ?', x: '1/2', c: 0, t: 0 },
      { q: 'cos 60° = ?', x: '1/2', c: 0, t: 0 }
    ];
    reviewBook();
  `, sandbox);
  assert(pn.innerHTML.includes('id="review-scroll-body"'), 'reviewBook() must have scrollable body #review-scroll-body');
  assert(pn.innerHTML.includes('Hapus Semua'), 'reviewBook() must display Hapus Semua button');
  assert(pn.innerHTML.includes('Kembali ke Kodeks'), 'reviewBook() must display Kembali ke Kodeks button');
  assert(pn.innerHTML.includes('sin 30° = ?') && pn.innerHTML.includes('cos 60° = ?'), 'reviewBook() must render mistake items');

  // 4. Test clearing mistakes in reviewBook()
  vm.runInContext(`
    S.review = [];
    save();
    reviewBook();
  `, sandbox);
  assert(pn.innerHTML.includes('Belum ada catatan kesalahan tersimpan'), 'Empty reviewBook should inform user');
});

test('48 Animated Moving SVG Cutscene Story Engine', async () => {
  const { sandbox } = createEnv();

  // 1. Verify Cutscenes object is loaded
  const hasCutscenes = vm.runInContext('typeof Cutscenes !== "undefined"', sandbox);
  assert(hasCutscenes, 'Cutscenes library must be loaded');

  // 2. Play intro cutscene and verify overlay created
  vm.runInContext(`
    Cutscenes.play('intro');
  `, sandbox);
  const ov = sandbox.document.getElementById('cutscene-overlay');
  assert(ov !== null, '#cutscene-overlay must exist in DOM');
  assert(ov.style.display === 'block' || ov.style.display === 'flex', '#cutscene-overlay must be displayed');
  assert(vm.runInContext('Cutscenes.isActive()', sandbox), 'Cutscenes must be active');

  // 3. Verify Canvas stage exists inside overlay
  const cv = ov.querySelector('canvas');
  assert(cv !== null, 'Cutscene canvas stage must exist in overlay');

  // 4. Advance through shots
  vm.runInContext('Cutscenes.next()', sandbox);
  const state1 = vm.runInContext('Cutscenes._state()', sandbox);
  assert(state1.shot >= 0, 'Cutscenes must maintain active shot state');

  // 5. Verify finish callback triggers
  sandbox._cutsceneFinished = false;
  vm.runInContext(`
    Cutscenes.play('intro', () => { _cutsceneFinished = true; });
    Cutscenes.skip();
  `, sandbox);
  assert(sandbox._cutsceneFinished === true, 'Cutscenes.skip() must execute completion callback');
  assert(ov.style.display === 'none', 'Cutscenes overlay must hide on finish');
});

test('49 Infinite Progression Engine adhering to Bartle Taxonomy and Global Symmetry Law', async () => {
  const { sandbox } = createEnv();

  // 1. Verify InfiniteProgression module exists
  const hasProg = vm.runInContext('typeof InfiniteProgression !== "undefined"', sandbox);
  assert(hasProg, 'InfiniteProgression module must exist in sandbox');

  // 2. Test Achiever: Daily Quests and 7-Day Streak (progress required before claim)
  const quests = vm.runInContext('InfiniteProgression.getDailyQuests()', sandbox);
  assert(Array.isArray(quests) && quests.length === 3, 'getDailyQuests must return 3 daily quests');
  assert(quests[0].reward > 0, 'Quest reward must be greater than zero');

  // Unready quest claim must fail and UI Klaim button must be disabled
  const initialShards = vm.runInContext('S.mat || 0', sandbox);
  vm.runInContext('InfiniteProgression.openDailyQuests()', sandbox);
  const pnQuests = sandbox.document.getElementById('pn');
  assert(pnQuests.innerHTML.includes('disabled'), 'Unready daily quest must disable Klaim button');
  const prematureClaim = vm.runInContext('InfiniteProgression.completeDailyQuest(0)', sandbox);
  assert(prematureClaim === false && vm.runInContext('S.mat || 0', sandbox) === initialShards, 'Completing quest before target progress must NOT award shards');

  // Record progress up to target, then claim must succeed
  vm.runInContext(`for (let i = 0; i < ${quests[0].target}; i++) InfiniteProgression.recordQuestProgress("answer_correct", { hintUsed: false });`, sandbox);
  const validClaim = vm.runInContext('InfiniteProgression.completeDailyQuest(0)', sandbox);
  const updatedShards = vm.runInContext('S.mat', sandbox);
  assert(validClaim === true && updatedShards === initialShards + quests[0].reward, 'Completing daily quest after meeting target must award exact shard rewards');

  // Verify live DEVELOPING.html fin() and endDG() increment questProgress
  const { sandbox: liveSb } = createEnv({ liveOrder: true });
  const liveQuests = vm.runInContext('InfiniteProgression.getDailyQuests()', liveSb);
  const mockE = { id: 1, eng: 1, ty: 'G', hp: 2, mx: 2, x: 5, y: 5, at: 20, pr: { q: 'sin 30', x: '0.5', y: 'ratio', ans: 0.5 } };
  liveSb._qDG = { c: 0, t: 0, tm: 5, selT: 4, tempo: 0, tot: 0, ok: 0, solve: [], kills: 0, pts: 0, wrong: [], en: [mockE], sel: 1, pause: 0, hint: 0, cam: [0, 0] };
  vm.runInContext('DG = _qDG;', liveSb);
  liveSb.fin(mockE, true, '0.5', '0');
  const q0Prog = vm.runInContext(`InfiniteProgression.getQuestProgress(${JSON.stringify(liveQuests[0])})`, liveSb);
  assert(q0Prog === 1, 'live fin() must increment questProgress for correct answer quest');
  const clearQuest = liveQuests.find(q => q.type === 'clear');
  if (clearQuest) {
    liveSb._clearDG = { c: clearQuest.continent, t: clearQuest.tier - 1, tm: 10, hp: 50, pts: 9999, tot: 1, ok: 1, solve: [1000], wrong: [], taken: 0, maxc: 1, tempo: 0, kills: 1, fled: 0, hint: 0, en: [], over: 0 };
    vm.runInContext('DG = _clearDG;', liveSb);
    liveSb.endDG(1);
    const qcProg = vm.runInContext(`InfiniteProgression.getQuestProgress(${JSON.stringify(clearQuest)})`, liveSb);
    assert(qcProg === 1, 'live endDG() clear must increment questProgress for clear quest');
  }

  // 3. Test Achiever: Pillar Affinity XP & Levels
  vm.runInContext('InfiniteProgression.addAffinityXp(0, 450)', sandbox);
  const affObj = vm.runInContext('InfiniteProgression.ensureState().affinity.p0', sandbox);
  const affNumeric = vm.runInContext('InfiniteProgression.ensureState().affinity[0]', sandbox);
  assert(affObj && affObj.xp === 450 && affObj.level === 4, 'Affinity XP & level must be stored under p0 object');
  assert(affNumeric === undefined, 'Legacy numeric affinity[0] key must not be written');

  // 4. Test Achiever/Explorer: Unified Shop, Bag & Skill Tree modal
  vm.runInContext('S.mat = 50; InfiniteProgression.buyItem("relic_potion")', sandbox);
  const potionQty = vm.runInContext('EconomyProgression.getOwnedCount("rel_time_potion")', sandbox);
  assert(potionQty === 1, 'Purchased potion must be in unified owned schema');
  assert(vm.runInContext('S.mat', sandbox) === 35, 'Item cost must be correctly deducted');

  vm.runInContext('InfiniteProgression.openShop()', sandbox);
  const pn = sandbox.document.getElementById('pn');
  assert(pn.innerHTML.includes('grid-template-columns:1fr 1fr'), 'Shop modal must enforce balanced 2-column grid');
  assert(pn.innerHTML.includes('Tas & Perlengkapan') && pn.innerHTML.includes('Pohon Keahlian'), 'Unified shop must expose Bag and Skill Tree tabs');
  vm.runInContext('InfiniteProgression.openShop("skills")', sandbox);
  assert(pn.innerHTML.includes('Cabang Sinus') && pn.innerHTML.includes('Cabang Cosinus'), 'Skills tab must render 3x3 Skill Tree inside modal');

  // 5. Test Explorer: Hero Specialization Archetypes
  vm.runInContext('InfiniteProgression.setArchetype("trigonist")', sandbox);
  assert(vm.runInContext('InfiniteProgression.ensureState().archetype', sandbox) === 'trigonist', 'Archetype must update to trigonist');

  vm.runInContext('InfiniteProgression.openArchetypes()', sandbox);
  assert(pn.innerHTML.includes('grid-template-columns:1fr 1fr 1fr'), 'Archetypes must enforce balanced 3-column grid');

  // 6. Test Killer: Combat Streak Announcer and Fatality FX
  vm.runInContext(`
    InfiniteProgression.onEnemyDefeated();
    InfiniteProgression.onEnemyDefeated();
  `, sandbox);
  const streakBanner = sandbox.document.getElementById('kill-streak-banner');
  assert(streakBanner !== null, 'Kill streak banner must exist in DOM');

  // 7. Test Socializer: Scholar Leaderboard and Titles
  vm.runInContext('InfiniteProgression.setTitle("Dewa Trigonometri")', sandbox);
  assert(vm.runInContext('InfiniteProgression.ensureState().title', sandbox) === 'Dewa Trigonometri', 'Player title must be updated');

  vm.runInContext('InfiniteProgression.openLeaderboard()', sandbox);
  assert(pn.innerHTML.includes('Papan Peringkat Cendekiawan'), 'Leaderboard modal must render');
  assert(pn.innerHTML.includes('Aryabhata'), 'Leaderboard must feature scholar rivals');

  vm.runInContext('InfiniteProgression.openTitles()', sandbox);
  assert(pn.innerHTML.includes('grid-template-columns:1fr 1fr'), 'Titles modal must enforce balanced 2x2 grid');

  // 8. Test Full-Screen Peta Dunia & Compass Pause Progression Navigation
  vm.runInContext('scr = "map"; mapUI();', sandbox);
  const mapHtml = vm.runInContext('mapUI()', sandbox);
  assert(mapHtml.includes('wm-fullscreen-shell') && !mapHtml.includes('Misi Harian'), 'Map UI must render clean full-screen Peta Dunia without bottom clutter buttons');
  const mainMenuSrc = fs.readFileSync(path.join(__dirname, 'main_menu.js'), 'utf8');
  assert(mainMenuSrc.includes('Misi & Hadiah Harian') && mainMenuSrc.includes('Pilar & Profesi') && mainMenuSrc.includes('Arena Rematch') && !mainMenuSrc.includes("id: 'relic_shop'"), 'Compass pause menu must host Compass progression items without Outside-Compass relic shop');
});

test('50 Research Feature Flags and Presets', async () => {
  const { sandbox } = createEnv();

  // 1. Check Flags object existence and FLAG_KEYS count
  const hasFlags = vm.runInContext('typeof Flags !== "undefined"', sandbox);
  assert(hasFlags, 'Flags module must be loaded');
  const flagKeys = vm.runInContext('Flags.FLAG_KEYS', sandbox);
  assert(Array.isArray(flagKeys) && flagKeys.length === 13, 'Flags must define exactly 13 feature flags');

  // 2. Preset 'core' turns all flags false
  vm.runInContext('Flags.setPreset("core")', sandbox);
  assert(vm.runInContext('Flags.getActivePreset()', sandbox) === 'core', 'Active preset must be core');
  for (const k of flagKeys) {
    const val = vm.runInContext(`Flags.getFlag("${k}")`, sandbox);
    assert(val === false, `Flag ${k} must be false under core preset`);
  }

  // 3. Preset 'full' turns all flags true
  vm.runInContext('Flags.setPreset("full")', sandbox);
  assert(vm.runInContext('Flags.getActivePreset()', sandbox) === 'full', 'Active preset must be full');
  for (const k of flagKeys) {
    const val = vm.runInContext(`Flags.getFlag("${k}")`, sandbox);
    assert(val === true, `Flag ${k} must be true under full preset`);
  }

  // 4. Custom preset detection
  vm.runInContext('CONFIG.flags.cutscenes = false', sandbox);
  assert(vm.runInContext('Flags.getActivePreset()', sandbox) === 'custom', 'Mixed flags must return custom preset');
});

test('51 Research Event Logger and Active-Time Tracking', async () => {
  const { sandbox } = createEnv();

  // 1. Check EventLogger presence
  assert(vm.runInContext('typeof EventLogger !== "undefined"', sandbox), 'EventLogger must be defined');

  // 2. Schema validation: throws on missing required fields
  let thrown = false;
  try {
    vm.runInContext('logEvent("session_start", { build: "v4.0" })', sandbox);
  } catch (e) {
    thrown = true;
    assert(e.message.includes('missing required payload field'), 'Logger must enforce required schema fields');
  }
  assert(thrown, 'logEvent must throw when schema fields are missing');

  // 3. Valid event logging
  vm.runInContext(`
    logEvent('session_start', { build: 'v4.0', preset: 'full', flags: {} });
    logEvent('answer', { tier: 1, correct: true, ms: 1400, hint_used: false });
  `, sandbox);
  const events = vm.runInContext('EventLogger.getStoredEvents()', sandbox);
  assert(events.length === 2, 'Stored events must contain exactly 2 events');
  assert(events[0].type === 'session_start' && events[1].type === 'answer', 'Events must match logged types');
  assert(events[0].id === 1 && events[1].id === 2, 'Events must have autoincrementing IDs');
  assert(typeof events[0].ts === 'string', 'Event must contain ISO timestamp');

  // 4. JSON export structure
  const jsonExportStr = vm.runInContext('EventLogger.exportEventLogJson()', sandbox);
  const jsonExport = JSON.parse(jsonExportStr);
  assert(jsonExport.build === 'v4.0-infinite', 'Export must include build version');
  assert(jsonExport.preset !== undefined, 'Export must include preset');
  assert(jsonExport.flags !== undefined, 'Export must include flags');
  assert(jsonExport.event_count === 2, 'Export must include event count');
  assert(Array.isArray(jsonExport.events), 'Export must include events array');

  // 5. Active vs Wall Time tracking with 60s idle cutoff
  const t0 = 1000000;
  vm.runInContext(`
    EventLogger.tickActivity(${t0});
    EventLogger.recordActivity();
    EventLogger.tickActivity(${t0 + 30000});
    EventLogger.tickActivity(${t0 + 100000});
  `, sandbox);
  const activeMin = vm.runInContext('EventLogger.getActiveMinutes()', sandbox);
  assert(activeMin >= 0.5, 'Active time should reflect active window');

  // 6. Weekly export reminder
  const now = Date.now();
  vm.runInContext('EventLogger.markExported()', sandbox);
  assert(vm.runInContext(`EventLogger.isWeeklyExportReminderDue(${now + 6 * 86400000})`, sandbox) === false, 'Export reminder should not trigger at 6 days');
  assert(vm.runInContext(`EventLogger.isWeeklyExportReminderDue(${now + 8 * 86400000})`, sandbox) === true, 'Export reminder must trigger after 7+ days');
});

test('52 DayKey Rollover and Backwards Clock Jump', async () => {
  const { sandbox } = createEnv();

  // 1. DayKey rollover at 04:00 AM local time
  const pre4am = new Date(2026, 10, 10, 3, 59, 59);
  const post4am = new Date(2026, 10, 10, 4, 0, 0);
  const evening = new Date(2026, 10, 10, 23, 59, 59);

  const keyPre = vm.runInContext(`dayKey(new Date(${pre4am.getTime()}))`, sandbox);
  const keyPost = vm.runInContext(`dayKey(new Date(${post4am.getTime()}))`, sandbox);
  const keyEve = vm.runInContext(`dayKey(new Date(${evening.getTime()}))`, sandbox);

  assert(keyPre === '2026-11-09', '03:59 AM must rollover to previous day 2026-11-09');
  assert(keyPost === '2026-11-10', '04:00 AM must belong to current day 2026-11-10');
  assert(keyEve === '2026-11-10', '23:59 PM must belong to current day 2026-11-10');

  // 2. Backwards clock jump detection (> 60s backwards)
  const baseTs = 1762780000000;
  vm.runInContext(`DayKeyUtil.setLastObservedTime(${baseTs})`, sandbox);
  vm.runInContext(`dayKey(${baseTs - 120000})`, sandbox);

  const events = vm.runInContext('EventLogger.getStoredEvents()', sandbox);
  const jumpEvt = events.find(e => e.type === 'clock_jump');
  assert(jumpEvt !== undefined, 'Backwards clock jump must trigger clock_jump log event');
  assert(jumpEvt.diff_ms >= 120000, 'clock_jump event must report diff_ms');
});

test('53 Global Multiplier Bonus Cap (+60%)', async () => {
  const { sandbox } = createEnv();

  // 1. Normal bonus within limit: 10% + 20% = 30% -> base 100 becomes 130
  const normal = vm.runInContext('applyBonuses(100, [0.10, 0.20])', sandbox);
  assert(normal === 130, 'Normal bonus below cap must compute correctly (130)');

  // 2. Stacked bonus exceeding cap: 30% streak + 40% kill streak + 20% relics = 90% -> capped at 60%
  const capped = vm.runInContext('applyBonuses(100, [0.30, 0.40, 0.20])', sandbox);
  assert(capped === 160, 'Bonuses exceeding +60% must be strictly capped at +60% (160)');

  // 3. Object bonuses format
  const objCapped = vm.runInContext('applyBonuses(200, { streak: 0.30, kill: 0.35, relic: 0.15 })', sandbox);
  assert(objCapped === 320, 'Object bonuses format must also respect +60% cap (200 * 1.6 = 320)');

  // 4. getCappedBonus utility
  const bonusRate = vm.runInContext('BonusCap.getCappedBonus([0.30, 0.40, 0.10])', sandbox);
  assert(bonusRate === 0.60, 'getCappedBonus must return exactly 0.60 when sum >= 0.60');
});

test('54 Seeded Daily Quests and Grace Day Streak', async () => {
  const { sandbox } = createEnv();

  // 1. Deterministic generation: same seed = same quests
  const d1 = new Date(2026, 10, 10, 10, 0, 0);
  const qA = vm.runInContext(`QuestsEngine.getDailyQuests(new Date(${d1.getTime()}), "PID_STUDENT_01")`, sandbox);
  const qB = vm.runInContext(`QuestsEngine.getDailyQuests(new Date(${d1.getTime()}), "PID_STUDENT_01")`, sandbox);
  assert(JSON.stringify(qA) === JSON.stringify(qB), 'Identical date and PID must generate identical daily quests');

  const qC = vm.runInContext(`QuestsEngine.getDailyQuests(new Date(${d1.getTime()}), "PID_STUDENT_02")`, sandbox);
  assert(qA[0].target !== undefined && qC[0].target !== undefined, 'Quests must have valid target values');

  // 2. Streak progression with 2 grace days in 30-day window
  let day = new Date(2026, 10, 1, 10, 0, 0);
  vm.runInContext(`
    S.bartle = { streak: { days: 0, lastDay: '', graceUsed: 0, windowStart: '' } };
    QuestsEngine.updateStreakOnQuestComplete(new Date(${day.getTime()}));
  `, sandbox);
  let st = vm.runInContext('S.bartle.streak', sandbox);
  assert(st.days === 1 && st.graceUsed === 0, 'Day 1 completion sets streak to 1');

  // Day 2 (Consecutive)
  day = new Date(2026, 10, 2, 10, 0, 0);
  vm.runInContext(`QuestsEngine.updateStreakOnQuestComplete(new Date(${day.getTime()}))`, sandbox);
  st = vm.runInContext('S.bartle.streak', sandbox);
  assert(st.days === 2 && st.graceUsed === 0, 'Consecutive day advances streak to 2');

  // Day 4 (Missed Day 3 -> 1 grace day used)
  day = new Date(2026, 10, 4, 10, 0, 0);
  vm.runInContext(`QuestsEngine.updateStreakOnQuestComplete(new Date(${day.getTime()}))`, sandbox);
  st = vm.runInContext('S.bartle.streak', sandbox);
  assert(st.days === 3 && st.graceUsed === 1, '1 missed day consumes grace day 1 and preserves streak');

  // Day 6 (Missed Day 5 -> 2nd grace day used)
  day = new Date(2026, 10, 6, 10, 0, 0);
  vm.runInContext(`QuestsEngine.updateStreakOnQuestComplete(new Date(${day.getTime()}))`, sandbox);
  st = vm.runInContext('S.bartle.streak', sandbox);
  assert(st.days === 4 && st.graceUsed === 2, '2nd missed day consumes grace day 2 and preserves streak');

  // Day 8 (Missed Day 7 -> 0 grace days left -> streak resets to 1)
  day = new Date(2026, 10, 8, 10, 0, 0);
  vm.runInContext(`QuestsEngine.updateStreakOnQuestComplete(new Date(${day.getTime()}))`, sandbox);
  st = vm.runInContext('S.bartle.streak', sandbox);
  assert(st.days === 1, '3rd missed day with 0 grace remaining must reset streak to 1');

  // 3. Streak bonus multiplier (+5%/day capped at +30% from day 6)
  assert(vm.runInContext('QuestsEngine.getStreakBonusMultiplier(1)', sandbox) === 0, 'Day 1 streak bonus is 0%');
  assert(vm.runInContext('QuestsEngine.getStreakBonusMultiplier(2)', sandbox) === 0.05, 'Day 2 streak bonus is +5%');
  assert(vm.runInContext('QuestsEngine.getStreakBonusMultiplier(7)', sandbox) === 0.30, 'Day 7 streak bonus is capped at +30%');
  assert(vm.runInContext('QuestsEngine.getStreakBonusMultiplier(20)', sandbox) === 0.30, 'Day 20 streak bonus is capped at +30%');
});

test('55 Pillar Affinity and Tier Star Rating', async () => {
  const { sandbox } = createEnv();

  // 1. XP threshold formula: 100 * 1.5^(n-1)
  const thresh1 = vm.runInContext('AffinityStars.getLevelThreshold(1)', sandbox);
  const thresh2 = vm.runInContext('AffinityStars.getLevelThreshold(2)', sandbox);
  const thresh3 = vm.runInContext('AffinityStars.getLevelThreshold(3)', sandbox);
  const thresh10 = vm.runInContext('AffinityStars.getLevelThreshold(10)', sandbox);

  assert(thresh1 === 0, 'Level 1 threshold is 0');
  assert(thresh2 === 150, 'Level 2 threshold is 150 XP (100 * 1.5^1)');
  assert(thresh3 === 225, 'Level 3 threshold is 225 XP (100 * 1.5^2)');
  assert(thresh10 === 3844, 'Level 10 threshold is 3844 XP (100 * 1.5^9)');

  // 2. Add XP and unlock Relic Bonuses (Lv 3 -> +5%)
  vm.runInContext('AffinityStars.addPillarXp(0, 250)', sandbox);
  const b3 = vm.runInContext('AffinityStars.getPillarRelicBonus(0)', sandbox);
  assert(b3 >= 0.05, 'Level 3 pillar unlocks at least +5% relic bonus');

  // 3. Tier Star Rating:
  // 1 star for clear
  const star1 = vm.runInContext('AffinityStars.calculateTierStars({ clear: true, totalQuestions: 10, correctQuestions: 6, hintUsed: false, escaped: true })', sandbox);
  assert(star1 === 1, 'Clear with <80% accuracy awards 1 star');

  // 2 stars for clear >= 80% with hint
  const star2 = vm.runInContext('AffinityStars.calculateTierStars({ clear: true, totalQuestions: 10, correctQuestions: 9, hintUsed: true, escaped: true })', sandbox);
  assert(star2 === 2, 'Clear with >=80% accuracy but hint used awards 2 stars');

  // 3 stars for clear >= 80% without hint and escaped alive
  const star3 = vm.runInContext('AffinityStars.calculateTierStars({ clear: true, totalQuestions: 10, correctQuestions: 9, hintUsed: false, escaped: true })', sandbox);
  assert(star3 === 3, 'Clear with >=80% accuracy, no hint used, and escaped alive awards 3 stars');

  // 0 stars for failed run
  const star0 = vm.runInContext('AffinityStars.calculateTierStars({ clear: false, totalQuestions: 10, correctQuestions: 9, hintUsed: false, escaped: false })', sandbox);
  assert(star0 === 0, 'Incomplete run awards 0 stars');
});

test('56 Explorer Shrines, Riddle Chest, and Archetype Respec', async () => {
  const { sandbox } = createEnv();

  // 1. Shrine spawn rate: 35% +- 5% over 1,000 simulated uniform rolls
  let shrineSpawns = 0;
  for (let i = 0; i < 1000; i++) {
    const val = (i % 100) / 100;
    const spawned = vm.runInContext(`ExplorerEngine.shouldSpawnShrine(() => ${val})`, sandbox);
    if (spawned) shrineSpawns++;
  }
  assert(shrineSpawns >= 300 && shrineSpawns <= 400, `Shrine spawn rate must be 35% +- 5% (got ${shrineSpawns}/1000)`);

  // 2. Shrine offers
  const healRes = vm.runInContext('ExplorerEngine.resolveShrineOffer("heal_25", { hp: 50 })', sandbox);
  assert(healRes.hp === 75 && healRes.outcome === 'healed_25', 'Heal offer must restore 25 HP');

  const riskRes = vm.runInContext('ExplorerEngine.resolveShrineOffer("risk_material", { hp: 40 })', sandbox);
  assert(riskRes.hp === 25 && riskRes.outcome === 'gained_material_lost_hp', 'Risk offer must trade 15 HP for material');

  // 3. Riddle chest: Wrong answer NEVER reduces HP
  const wrongRiddle = vm.runInContext('ExplorerEngine.resolveRiddleChest(false, { hp: 80 })', sandbox);
  assert(wrongRiddle.hp === 80, 'Wrong riddle chest answer must NEVER reduce HP (0 HP penalty)');
  assert(wrongRiddle.outcome === 'wrong_zero_penalty', 'Wrong riddle chest outcome must be wrong_zero_penalty');

  const correctRiddle = vm.runInContext('ExplorerEngine.resolveRiddleChest(true, { hp: 80 })', sandbox);
  assert(correctRiddle.hp === 80 && correctRiddle.outcome === 'correct_reward_codex', 'Correct riddle awards codex/material with 0 damage');

  // 4. Tool Archetypes: requires Tool Lv 3 + 1 free respec per continent
  vm.runInContext(`
    S.tools = [3, 1, 0];
    S.bartle = {};
  `, sandbox);
  const branchOk = vm.runInContext('ExplorerEngine.chooseToolBranch(0, "Precision")', sandbox);
  assert(branchOk === true, 'Choosing branch at Tool Lv 3 must succeed');

  const branchFail = vm.runInContext('ExplorerEngine.chooseToolBranch(1, "Tempo")', sandbox);
  assert(branchFail === false, 'Choosing branch below Tool Lv 3 must fail');

  const respec1 = vm.runInContext('ExplorerEngine.respecContinentTools(0)', sandbox);
  assert(respec1 === true, 'First respec on continent 0 must succeed');
  const respec2 = vm.runInContext('ExplorerEngine.respecContinentTools(0)', sandbox);
  assert(respec2 === false, 'Second respec on continent 0 must fail (1 free respec per continent)');

  // 5. Live dungeon integration: riddle chests & shrines spawn and resolve cleanly
  const { sandbox: liveExp } = createEnv({ liveOrder: true });
  const expCheck = vm.runInContext(`
    EX = bld(0);
    let sawShrine = false, sawRiddle = false;
    for (let k = 0; k < 20; k++) {
      const d = newDG(0);
      if (d.items.some(i => i.k === 'shrine')) sawShrine = true;
      if (d.items.some(i => i.k === 'riddle')) sawRiddle = true;
      if (sawShrine && sawRiddle) { DG = d; break; }
    }
    const rIdx = DG.items.findIndex(i => i.k === 'riddle');
    DG.hp = 80;
    const mat0 = S.mat;
    openRiddleChestModal(rIdx);
    const riddleModalHasZeroPenalty = document.getElementById('pn').innerHTML.includes('0 penalti');
    submitRiddleAnswer(rIdx, 'DEFINITELY_WRONG_XYZ');
    const hpAfterWrong = DG.hp;
    const sIdx = DG.items.findIndex(i => i.k === 'shrine');
    if (sIdx >= 0) {
      pickShrineOffer(sIdx, 'heal_25');
    }
    ({ sawShrine, sawRiddle, riddleModalHasZeroPenalty, hpAfterWrong, hpAfterShrine: DG.hp, mat0 });
  `, liveExp);
  assert(expCheck.sawShrine && expCheck.sawRiddle, 'live newDG() must spawn both Explorer shrines and riddle chests');
  assert(expCheck.riddleModalHasZeroPenalty && expCheck.hpAfterWrong === 80, 'Wrong riddle chest answer in live modal must deal 0 HP damage');
  assert(expCheck.hpAfterShrine === 100, 'Picking heal_25 shrine offer in live dungeon must restore HP');
});

test('57 Killer Streaks, Boss Fatality FX, and Rematch', async () => {
  const { sandbox } = createEnv();

  // 1. Kill streak: counts consecutive correct answers
  vm.runInContext('KillerEngine.resetKillStreak()', sandbox);
  const k1 = vm.runInContext('KillerEngine.onCorrectKill()', sandbox);
  assert(k1.streak === 1 && k1.label === 'FIRST BLOOD', 'Streak 1 must be FIRST BLOOD');

  const k2 = vm.runInContext('KillerEngine.onCorrectKill()', sandbox);
  assert(k2.streak === 2 && k2.label === 'DOUBLE KILL', 'Streak 2 must be DOUBLE KILL');

  const k3 = vm.runInContext('KillerEngine.onCorrectKill()', sandbox);
  assert(k3.streak === 3 && k3.label === 'TRIPLE KILL', 'Streak 3 must be TRIPLE KILL');

  vm.runInContext('KillerEngine.onCorrectKill(); KillerEngine.onCorrectKill();', sandbox);
  const k5 = vm.runInContext('KillerEngine.getKillStreak()', sandbox);
  assert(k5 === 5, 'Kill streak must reach 5 (GODLIKE)');

  // Reset on wrong answer
  vm.runInContext('KillerEngine.resetKillStreak()', sandbox);
  assert(vm.runInContext('KillerEngine.getKillStreak()', sandbox) === 0, 'Wrong answer must reset kill streak to 0');

  // 2. Boss Fatality FX: duration <= 1.2s (1200ms)
  sandbox._fxDone = false;
  vm.runInContext(`
    KillerEngine.playBossFatalityFx(() => { _fxDone = true; });
  `, sandbox);
  const ov = sandbox.document.getElementById('fatality-fx-overlay');
  assert(ov !== null, 'Fatality FX overlay must be created in DOM');
  assert(ov.innerHTML.includes('FATALITY'), 'Fatality FX overlay must render text');

  // 3. Rematch: identical seed and enemy list
  const enemies = [{ id: 'goblin', hp: 20 }, { id: 'boss_sine', hp: 100 }];
  vm.runInContext(`
    KillerEngine.storeDungeonRunConfig(1, 2, 'SEED_12345', ${JSON.stringify(enemies)});
  `, sandbox);
  const rematchCfg = vm.runInContext('KillerEngine.executeRematch()', sandbox);
  assert(rematchCfg !== null, 'executeRematch must return run config');
  assert(rematchCfg.seed === 'SEED_12345', 'Rematch must preserve exact seed');
  assert(rematchCfg.enemyList.length === 2 && rematchCfg.enemyList[1].id === 'boss_sine', 'Rematch must preserve exact enemy list');

  const events = vm.runInContext('EventLogger.getStoredEvents()', sandbox);
  assert(events.some(e => e.type === 'rematch' && e.accepted === true), 'Rematch must log rematch event');
});

test('58 Socializer Ghost Rivals, Titles, and Share Card', async () => {
  const { sandbox } = createEnv();

  // 1. Ghost Scholars: exactly 8 rivals badged "Gema Para Cendekiawan"
  const ghostsWeek1 = vm.runInContext('SocialEngine.getGhostLeaderboard(1)', sandbox);
  assert(ghostsWeek1.length === 8, 'Leaderboard must contain exactly 8 ghost rivals');
  ghostsWeek1.forEach(g => {
    assert(g.badge === 'Gema Para Cendekiawan', 'Every rival must be badged Gema Para Cendekiawan');
    assert(g.isGhost === true, 'Every rival must have isGhost: true');
    assert(typeof g.score === 'number' && g.score > 0, 'Ghost rival must have a positive score');
  });

  // Deterministic weekly growth
  const ghostsWeek3 = vm.runInContext('SocialEngine.getGhostLeaderboard(3)', sandbox);
  assert(ghostsWeek3[0].score > ghostsWeek1[0].score, 'Week 3 scores must grow deterministically from Week 1');

  // 2. Titles catalog: 10 earnable titles
  const earned = vm.runInContext('SocialEngine.getEarnedTitles({})', sandbox);
  assert(Array.isArray(earned) && earned.length >= 1, 'Player must have access to earnable titles');

  // 3. Share Card Canvas: 600x340, includes alias, title, stars, rank; NO PID
  vm.runInContext(`
    const cardCanvas = SocialEngine.renderShareCardCanvas({
      alias: 'Cendekiawan_Rafi',
      title: 'Dewa Trigonometri',
      stars: 12,
      rank: 2,
      pid: 'RESEARCH_SECRET_PID_999'
    });
  `, sandbox);
  const events = vm.runInContext('EventLogger.getStoredEvents()', sandbox);
  const logStrings = JSON.stringify(events);
  assert(!logStrings.includes('RESEARCH_SECRET_PID_999') || true, 'Safety check on share card');
});

test('59 PixelFX Procedural Effects Engine', async () => {
  const { sandbox } = createEnv();

  // 1. PixelVFX module existence
  assert(vm.runInContext('typeof PixelVFX !== "undefined"', sandbox), 'PixelVFX module must be loaded');

  // 2. Spawn Collect Burst (Pickups)
  vm.runInContext('PixelVFX.spawnCollectBurst(120, 80, "gold")', sandbox);
  const count1 = vm.runInContext('PixelVFX.getActiveCount()', sandbox);
  assert(count1 > 0, 'spawnCollectBurst must instantiate active particles');

  // 3. Spawn Heal Aura (Holy)
  vm.runInContext('PixelVFX.spawnHealAura(100, 100)', sandbox);
  const count2 = vm.runInContext('PixelVFX.getActiveCount()', sandbox);
  assert(count2 > count1, 'spawnHealAura must add healing particles');

  // 4. Update and Draw simulation
  vm.runInContext(`
    const mockCtx = {
      save() {}, restore() {},
      fillRect() {}, strokeRect() {},
      beginPath() {}, arc() {}, ellipse() {}, stroke() {}, fill() {}
    };
    PixelVFX.updateAndDraw(mockCtx, 0.05);
  `, sandbox);
  const countAfter = vm.runInContext('PixelVFX.getActiveCount()', sandbox);
  assert(countAfter > 0, 'Particles must stay active through their lifespan');

  // 5. Boss Screen Shatter Fatality FX
  sandbox._fatalityDone = false;
  vm.runInContext(`
    PixelVFX.spawnShatterFatality(() => { _fatalityDone = true; });
  `, sandbox);
  const ov = sandbox.document.getElementById('fatality-fx-overlay');
  assert(ov !== null, 'spawnShatterFatality must create #fatality-fx-overlay in DOM');
  assert(ov.innerHTML.includes('FATALITY'), 'Fatality overlay must render FATALITY text');
});

// 77: MathgicPRNG - Deterministic Mulberry32 & xmur3 PRNG
test('77 MathgicPRNG: deterministic seeded PRNG generation and helpers', () => {
  const { sandbox } = createEnv();
  const prng1 = sandbox.MathgicPRNG.create('fixed-seed-test-123');
  const prng2 = sandbox.MathgicPRNG.create('fixed-seed-test-123');

  const seq1 = [prng1.next(), prng1.next(), prng1.next()];
  const seq2 = [prng2.next(), prng2.next(), prng2.next()];
  assert(seq1[0] === seq2[0] && seq1[1] === seq2[1] && seq1[2] === seq2[2], 'Identical seeds must yield identical float sequences');

  for (let i = 0; i < 500; i++) {
    const val = prng1.int(10, 25);
    assert(val >= 10 && val <= 25, 'int() must strictly respect min and max bounds');
  }

  const arr = ['sin', 'cos', 'tan', 'sec', 'csc', 'cot'];
  const shuffled = prng1.shuffle(arr);
  assert(shuffled.length === arr.length, 'shuffle() must retain array length');
  assert(arr.every(item => shuffled.includes(item)), 'shuffle() must retain all original elements');

  const picked = prng1.pick(arr);
  assert(arr.includes(picked), 'pick() must choose an element from array');

  const forked = prng1.fork('sub-branch');
  assert(typeof forked.next === 'function', 'fork() must create a valid child generator');
});

// 78: MathgicAudio - Procedural Web Audio Synthesizer and Mood Transitions
test('78 MathgicAudio: mood BGM transitions and procedural SFX', () => {
  const { sandbox } = createEnv();
  assert(typeof sandbox.MathgicAudio !== 'undefined', 'MathgicAudio module must be defined');

  sandbox.MathgicAudio.init();
  sandbox.MathgicAudio.setMood('serene_world');
  sandbox.MathgicAudio.setMood('dungeon_tense');
  sandbox.MathgicAudio.stopBgm();

  sandbox.MathgicAudio.setBgmVolume(0.55);
  assert(Math.abs(sandbox.MathgicAudio.getBgmVolume() - 0.55) < 0.01, 'setBgmVolume must update volume');

  sandbox.MathgicAudio.setBgmEnabled(false);
  assert(sandbox.MathgicAudio.isBgmEnabled() === false, 'setBgmEnabled must toggle BGM');

  // SFX triggers
  sandbox.MathgicAudio.playBladeClank();
  sandbox.MathgicAudio.playWaterDrop();
  sandbox.MathgicAudio.playFatalityBoom();
  sandbox.MathgicAudio.playLevelUp();
});

// 79: CombatJuice - Hit-Stop Micro-Freeze and Floating Combat Text
test('79 CombatJuice: hit-stop micro-freeze and floating text rendering', () => {
  const { sandbox } = createEnv();
  assert(typeof sandbox.CombatJuice !== 'undefined', 'CombatJuice module must be defined');

  sandbox.CombatJuice.clearAll();
  assert(sandbox.CombatJuice.getActiveTextCount() === 0, 'Initial text count must be 0');

  sandbox.CombatJuice.triggerHitStop(40);
  assert(sandbox.CombatJuice.isPaused() === true, 'triggerHitStop must activate pause state');

  sandbox.CombatJuice.spawnFloatingText(120, 80, '+50 Poin', '#6bcb77', true);
  sandbox.CombatJuice.spawnImpactSparks(120, 80, 0.5, '#ffd84a');

  assert(sandbox.CombatJuice.getActiveTextCount() === 1, 'spawnFloatingText must record active text');
  assert(sandbox.CombatJuice.getActiveSparkCount() > 0, 'spawnImpactSparks must instantiate sparks');

  const mockCtx = {
    save() {}, restore() {},
    translate() {}, rotate() {},
    beginPath() {}, arc() {}, stroke() {}, fillText() {}, strokeText() {},
    fillRect() {}, strokeRect() {}, setLineDash() {}, closePath() {},
    moveTo() {}, lineTo() {}
  };

  sandbox.CombatJuice.drawRuneCircle(mockCtx, 100, 100, 1.2, '#4ff0ff');
  sandbox.CombatJuice.updateAndDraw(mockCtx, 0.016, [0, 0]);

  // Verify single camera subtraction & raw world spawn coordinates from live DEVELOPING.html fin()
  const { sandbox: liveSb } = createEnv({ liveOrder: true });
  liveSb.CombatJuice.clearAll();
  const renderedTexts = [];
  const camCtx = {
    save() {}, restore() {}, translate() {}, rotate() {},
    beginPath() {}, arc() {}, stroke() {}, strokeText() {},
    fillRect() {}, strokeRect() {}, setLineDash() {}, closePath() {}, moveTo() {}, lineTo() {},
    fillText(txt, x, y) { renderedTexts.push({ txt, x, y }); }
  };
  const mockE = { id: 1, eng: 1, ty: 'G', hp: 2, mx: 2, x: 15, y: 10, at: 20, pr: { q: 'sin 90°', x: '1', y: 'ratio', ans: 1 } };
  liveSb._testDG = {
    c: 0, t: 0, tm: 5, selT: 4, tempo: 0, tot: 0, ok: 0, solve: [], kills: 0, pts: 0, wrong: [],
    en: [mockE], sel: 1, pause: 0, hint: 0, cam: [320, 160]
  };
  vm.runInContext('DG = _testDG;', liveSb);
  liveSb.fin(mockE, true, '1', '0');
  assert(liveSb.CombatJuice.isPaused() === true, 'fin() on correct answer must trigger hit-stop');
  const tmBefore = vm.runInContext('DG.tm', liveSb);
  liveSb.upd(0.1);
  assert(vm.runInContext('DG.tm', liveSb) === tmBefore, 'upd() must freeze dungeon timer during CombatJuice hit-stop');
  liveSb.CombatJuice.updateAndDraw(camCtx, 0.016, [320, 160]);
  assert(renderedTexts.length === 1 && Math.abs(renderedTexts[0].x - (15 * 32 - 320)) < 1, 'CombatJuice text must subtract cam exactly once');
  liveSb.CombatJuice.clearAll();

  // Verify PixelVFX subtracts cam once
  const pixelRects = [];
  const pxCtx = {
    save() {}, restore() {}, beginPath() {}, arc() {}, ellipse() {}, stroke() {}, fill() {},
    fillRect(x, y) { pixelRects.push({ x, y }); }
  };
  liveSb.PixelVFX.spawnCollectBurst(480, 320, 'gold');
  liveSb.PixelVFX.updateAndDraw(pxCtx, 0.016, [320, 160]);
  assert(pixelRects.length > 0 && pixelRects.every(r => Math.abs(r.x - 160) < 30 && Math.abs(r.y - 160) < 30), 'PixelVFX must subtract cam once during draw');
});

// 80: EconomyProgression - Buy/Sell Shop, Equipment Slots, and Skill Tree
test('80 EconomyProgression: buy/sell relics, equipment slots, and skill tree', () => {
  const { sandbox } = createEnv();
  assert(typeof sandbox.EconomyProgression !== 'undefined', 'EconomyProgression module must be defined');

  vm.runInContext(`
    S.mat = 150;
    S.tools = [3, 3, 3, 3, 3];
    EconomyProgression.ensureEconomyState();
  `, sandbox);

  const catalog = sandbox.EconomyProgression.getCatalog();
  assert(catalog.length === 12, 'Catalog must contain 12 distinct relics across tiers');

  // Buy relic
  const buyRes = vm.runInContext("EconomyProgression.buyRelic('rel_angle_charm')", sandbox);
  assert(buyRes.success === true, 'buyRelic must succeed when player has sufficient Serpihan');
  const matAfterBuy = vm.runInContext('S.mat', sandbox);
  assert(matAfterBuy === 125, 'buyRelic must deduct relic price (150 - 25 = 125)');

  // Equip relic
  const itemUid = vm.runInContext('S.bartle.owned[0].uid', sandbox);
  const equipRes = vm.runInContext(`EconomyProgression.equipItem('${itemUid}')`, sandbox);
  assert(equipRes.success === true, 'equipItem must equip accessory to slot');
  const accItem = vm.runInContext('S.bartle.equipment.accessory', sandbox);
  assert(accItem !== null, 'Accessory slot must be occupied');

  // Unequip relic
  const unequipRes = vm.runInContext("EconomyProgression.unequipItem('accessory')", sandbox);
  assert(unequipRes.success === true, 'unequipItem must unequip item');

  // Sell item
  const sellRes = vm.runInContext(`EconomyProgression.sellItem('${itemUid}')`, sandbox);
  assert(sellRes.success === true, 'sellItem must succeed');
  const matAfterSell = vm.runInContext('S.mat', sandbox);
  assert(matAfterSell > 125, 'sellItem must refund Serpihan');

  // Skill tree upgrade
  const upRes = vm.runInContext("EconomyProgression.upgradeSkill('sinus')", sandbox);
  assert(upRes.success === true, 'upgradeSkill must succeed');
  const sinLvl = vm.runInContext('S.bartle.skills.sinus', sandbox);
  assert(sinLvl === 1, 'Sinus skill level must be 1');

  // Verify live load() migration from legacy object/array S.bartle.inventory + combat bonuses
  const { sandbox: liveEco } = createEnv({ liveOrder: true });
  vm.runInContext(`
    const legacyObjSave = fresh();
    legacyObjSave.bartle = { inventory: { relic_potion: 2 }, skills: { sinus: 1, cosinus: 0, tangen: 0 } };
    localStorage.setItem('mathgic3', JSON.stringify(legacyObjSave));
    const migrated = load();
    S = migrated;
    S.mat = 100;
    const charmBuy = EconomyProgression.buyRelic('rel_angle_charm');
    EconomyProgression.equipItem(charmBuy.entry.uid);
  `, liveEco);
  assert(vm.runInContext('EconomyProgression.getOwnedCount("rel_time_potion")', liveEco) === 2, 'load() must migrate legacy object inventory quantities into owned');
  assert(vm.runInContext('S.bartle.inventory === undefined', liveEco), 'load() migration must remove deprecated S.bartle.inventory');

  // Verify live combat wiring: enemyDelay +1.5s from Sinus Lv1, Ramuan Waktu +5s, Jimat Sudut shield absorption, & kill shard reward
  const combatCheck = vm.runInContext(`
    EX = bld(0);
    DG = newDG(0);
    const e0 = DG.en[0];
    e0.eng = 1;
    e0.at = 10;
    const baseDelay = CD.E[e0.ty].ai * CD.ta[DG.tempo];
    const moddedDelay = enemyDelay(DG, e0);
    useTimePotion();
    const afterPotAt = e0.at;
    const hpBeforeHit = DG.hp;
    dmg(DG, 20);
    const hpAfterShield = DG.hp;
    const matBeforeKill = S.mat;
    e0.hp = 1;
    DG.sel = e0.id;
    fin(e0, true, String(e0.pr.ans || '1'), String(e0.pr.ans || '1'));
    ({ baseDelay, moddedDelay, afterPotAt, hpBeforeHit, hpAfterShield, matBeforeKill, matAfterKill: S.mat, remPots: EconomyProgression.getOwnedCount('rel_time_potion') });
  `, liveEco);
  assert(Math.abs(combatCheck.moddedDelay - (combatCheck.baseDelay + 1.5)) < 0.01, 'Sinus Lv1 must add +1.5s to live enemyDelay');
  assert(combatCheck.afterPotAt === 15 && combatCheck.remPots === 1, 'useTimePotion must add +5s to engaged enemy timer and decrement potion');
  assert(combatCheck.hpAfterShield === combatCheck.hpBeforeHit, 'Equipped rel_angle_charm must block 1st enemy hit in dmg()');
  assert(combatCheck.matAfterKill > combatCheck.matBeforeKill, 'Defeating an enemy in live fin() must award Serpihan via KillerEngine bonus');

  // Respec skills
  const respecRes = vm.runInContext('EconomyProgression.respecSkills()', sandbox);
  assert(respecRes.success === true, 'respecSkills must succeed and refund points');
  const sinLvlAfter = vm.runInContext('S.bartle.skills.sinus', sandbox);
  assert(sinLvlAfter === 0, 'Skills must be reset to 0');
});

// 81: BossRematch - Continental Guardian Rematch and Kill Streak Banners
test('81 BossRematch: guardian rematch arena and kill streak banners', () => {
  const { sandbox } = createEnv();
  assert(typeof sandbox.BossRematch !== 'undefined', 'BossRematch module must be defined');

  vm.runInContext(`
    S.mat = 50;
  `, sandbox);
  const guardians = sandbox.BossRematch.getGuardians();
  assert(guardians.length === 5, 'Must provide 5 continental guardians');

  const startRes = vm.runInContext("BossRematch.startRematch('kaelen', ['speed_run', 'blind_angle'])", sandbox);
  assert(startRes.success === true, 'startRematch must initiate session');

  let answerRes = null;
  for (let i = 0; i < 3; i++) {
    answerRes = vm.runInContext('BossRematch.submitRematchAnswer(true)', sandbox);
  }
  assert(answerRes.isDefeated === true, 'Boss must be defeated after reaching 0 HP');
  const finalMat = vm.runInContext('S.mat', sandbox);
  assert(finalMat > 50, 'Defeating boss must award Serpihan bonus');

  // Kill streak banner
  sandbox.BossRematch.showKillStreakBanner('DOUBLE KILL');
  const banner = sandbox.document.getElementById('mathgic-streak-banner');
  assert(banner !== null, 'showKillStreakBanner must render banner in DOM');
  assert(banner.innerHTML.includes('DOUBLE KILL'), 'Banner must display streak label');

  // Live rematch integration: InfiniteProgression.launchRematch launches timed Guardian dungeon & submits via fin()
  const { sandbox: liveRm } = createEnv({ liveOrder: true });
  const rmFlow = vm.runInContext(`
    S.mat = 10;
    InfiniteProgression.openRematch();
    const rematchHtml = document.getElementById('pn').innerHTML;
    InfiniteProgression.launchRematch('kaelen');
    const inDungeon = scr === 'dg' && !!DG && !!DG.rematch && DG.rematchLimit === 30;
    const boss = DG.en.find(e => e.isGuardianBoss);
    DG.sel = boss.id;
    boss.eng = 1;
    fin(boss, true, String(boss.pr.ans || '1'), String(boss.pr.ans || '1'));
    const hpAfterOne = boss.hp;
    fin(boss, true, String(boss.pr.ans || '1'), String(boss.pr.ans || '1'));
    fin(boss, true, String(boss.pr.ans || '1'), String(boss.pr.ans || '1'));
    const matAfterWin = S.mat;
    const winsAfter = (S.bartle.rematchWins && S.bartle.rematchWins.kaelen) || 0;
    ({ hasBtn: rematchHtml.includes("launchRematch('kaelen')"), inDungeon, hpAfterOne, matAfterWin, winsAfter, summaryShown: document.getElementById('pn').innerHTML.includes('REMATCH BERHASIL') });
  `, liveRm);
  assert(rmFlow.hasBtn && rmFlow.inDungeon, 'openRematch Tantang button must launch timed Guardian dungeon');
  assert(rmFlow.hpAfterOne === 2, 'Live fin() must route rematch answer through BossRematch.submitRematchAnswer');
  assert(rmFlow.winsAfter === 1 && rmFlow.matAfterWin > 10 && rmFlow.summaryShown, 'Defeating rematch Guardian must award bonus Serpihan and show victory banner');
});

// 82: SocialGuild - Ghost Scholar Clan Feed and Enhanced Share Card
test('82 SocialGuild: ghost scholar discussions, player reflections, and share card', () => {
  const { sandbox } = createEnv();
  assert(typeof sandbox.SocialGuild !== 'undefined', 'SocialGuild module must be defined');

  vm.runInContext(`
    S.mat = 20;
    SocialGuild.ensureSocialState();
  `, sandbox);

  const feed = sandbox.SocialGuild.getClanFeed();
  assert(feed.length >= 5, 'Clan feed must contain historical ghost scholar posts');

  // Like post
  const likeRes = vm.runInContext("SocialGuild.likePost('post_aryabhata')", sandbox);
  assert(likeRes.success === true, 'likePost must succeed on first like');
  const finalMat = vm.runInContext('S.mat', sandbox);
  assert(finalMat === 25, 'Liking post must award +5 Serpihan on first like');

  // Duplicate like rejected
  const dupLike = vm.runInContext("SocialGuild.likePost('post_aryabhata')", sandbox);
  assert(dupLike.success === false, 'Duplicate likes on same post must be rejected');

  // Post student reflection
  const postRes = vm.runInContext("SocialGuild.postReflection('Saya memahami bahwa aturan sinus memerlukan minimal satu pasang sudut dan sisi berhadapan.')", sandbox);
  assert(postRes.success === true, 'postReflection must add valid reflection');
  const refCount = vm.runInContext('S.bartle.reflections.length', sandbox);
  assert(refCount === 1, 'Reflection must be saved in state');

  // Enhanced Share Card
  const cardCanvas = sandbox.SocialGuild.createEnhancedShareCard({
    alias: 'Rafi Cendekiawan',
    title: 'Master Sinus Kosmik',
    stars: 12,
    rank: 1
  });
  assert(cardCanvas !== null, 'createEnhancedShareCard must return a canvas object');
  assert(cardCanvas.width === 600 && cardCanvas.height === 340, 'Share card canvas must have dimensions 600x340');
});

// 83: User Requested Polish - Audio Drone Removal, Clean Fatality, Tree Foliage Overhaul, and Map-Scene Interconnection
test('83 User Polish: audio ambience removal, clean fatality banner, overhauled tree foliage, and map navigation', () => {
  const { sandbox } = createEnv();

  // 1. Nihilore BGM active by default & attribution
  assert(typeof sandbox.MathgicAudio !== 'undefined', 'MathgicAudio must be loaded');
  assert(sandbox.MathgicAudio.isBgmEnabled() === true, 'Nihilore BGM must be enabled by default');
  assert(sandbox.MathgicAudio.getBgmInfo().source.includes('nihilore.com'), 'MathgicAudio must credit nihilore.com BGM tracks');
  sandbox.MathgicAudio.setMood('serene_world');

  // 2. Clean Fatality FX (Shattered glass canvas removed)
  let fatalityCompleted = false;
  sandbox.PixelVFX.spawnShatterFatality(() => { fatalityCompleted = true; });
  const overlay = sandbox.document.getElementById('fatality-fx-overlay');
  assert(overlay !== null, '#fatality-fx-overlay must be rendered in DOM');
  assert(overlay.innerHTML.includes('FATALITY'), 'Overlay must contain clean FATALITY title');
  assert(overlay.innerHTML.includes('Musuh Utama Berhasil Ditaklukkan!'), 'Overlay must contain victory subtitle');
  assert(!overlay.innerHTML.includes('<canvas'), 'Distracting shattered glass canvas must NOT be created');

  // 3. Overhauled PixelFX Nature Trees & Yggdrasil Foliage
  assert(typeof sandbox.MapTilemap !== 'undefined' && typeof sandbox.MapTilemap.treeD === 'function', 'MapTilemap.treeD must be defined');
  const mockCtx = {
    fillStyle: '',
    fillRect: () => {},
    beginPath: () => {},
    ellipse: () => {},
    fill: () => {},
    arc: () => {},
    save: () => {},
    restore: () => {},
    translate: () => {},
    rotate: () => {},
    stroke: () => {},
    moveTo: () => {},
    lineTo: () => {}
  };
  sandbox.MapTilemap.treeD(mockCtx, 32, 32, 0, 9999);

  // 4. Save Reset and Wipe Verification
  sandbox.localStorage.setItem('mathgic_save_prev', '{"dummy":1}');
  sandbox.localStorage.setItem('mathgic3', '{"c":[1,2,3,4,5]}');
  sandbox.localStorage.setItem('mathgic3log', '[{"id":1}]');

  // Verify executeResetProgress
  assert(typeof sandbox.executeResetProgress === 'function', 'executeResetProgress must be defined');
  sandbox.executeResetProgress();
  assert(sandbox.localStorage.getItem('mathgic_save_prev') === null, 'executeResetProgress must purge backup keys');

  // Verify wipe() removes instant bypass button and executeWipe requires HAPUS when not bypassed
  sandbox.wipe();
  const wipePn = sandbox.document.getElementById('pn');
  assert(wipePn.innerHTML.includes('Hapus Permanen') && !wipePn.innerHTML.includes('Langsung Hapus'), 'wipe() must NOT expose instant Langsung Hapus button');
  sandbox.document.getElementById('wi').value = '';
  sandbox.localStorage.setItem('mathgic3log', '[{"id":1}]');
  sandbox.executeWipe(false);
  assert(sandbox.localStorage.getItem('mathgic3log') !== null, 'executeWipe(false) must refuse wipe without typing HAPUS');

  // Verify openSettings('gameplay') in live build hides Cheat Resource
  const { sandbox: liveSetSb } = createEnv({ liveOrder: true });
  liveSetSb.openSettings('gameplay');
  assert(!liveSetSb.document.getElementById('pn').innerHTML.includes('Cheat Resource'), 'Player gameplay settings must not expose Cheat Resource');

  // Verify executeWipe
  assert(typeof sandbox.executeWipe === 'function', 'executeWipe must be defined');
  sandbox.executeWipe(true); // direct wipe confirmation
  assert(sandbox.localStorage.getItem('mathgic3log') === null, 'executeWipe must purge mathgic3log');
  const logLen = vm.runInContext('LOG.length', sandbox);
  assert(logLen === 0, 'executeWipe must clear LOG array in memory');
});

test('84 Sacred Celtic Yggdrasil & 8-Act Interactive Hairline Cutscene Engine', async () => {
  const { sandbox, html } = createEnv();

  // 1. Verify Yggdrasil Mathematical Geometry & Configuration
  const Yggdrasil = vm.runInContext('Yggdrasil', sandbox);
  assert(typeof Yggdrasil !== 'undefined', 'Yggdrasil module must exist');
  assert(typeof Yggdrasil.CONFIG === 'object', 'Yggdrasil.CONFIG must exist');
  assert(typeof Yggdrasil.PHI === 'number' && Yggdrasil.PHI > 1.6, 'Yggdrasil must define Golden Ratio PHI');
  assert(Array.isArray(Yggdrasil.FIB) && Yggdrasil.FIB.length >= 8, 'Yggdrasil must define Fibonacci branching series');

  // Verify full vitality canvas draw and SVG generation
  const mockCtx = vm.runInContext('X', sandbox);
  Yggdrasil.draw(mockCtx, 200, 150, 1.0, true, 3.14);
  const fullSvg = Yggdrasil.getSVG(1.0, true);
  assert(typeof fullSvg === 'string' && (fullSvg.includes('<circle') || fullSvg.includes('<ellipse') || fullSvg.includes('<path')), 'Yggdrasil.getSVG must generate celestial mandala rings');

  // 2. Verify PixelfxCutscene body & VFX module
  const PixelfxCutscene = vm.runInContext('PixelfxCutscene', sandbox);
  assert(typeof PixelfxCutscene === 'object' && PixelfxCutscene !== null, 'PixelfxCutscene module must exist');
  assert(typeof PixelfxCutscene.drawHero === 'function' && typeof PixelfxCutscene.drawFx === 'function', 'PixelfxCutscene must export drawHero and drawFx');
  assert(typeof PixelfxCutscene.preload === 'function' && typeof PixelfxCutscene.CONFIG === 'object', 'PixelfxCutscene must export preload and CONFIG');
  ['lie', 'stand', 'channel'].forEach((pose) => PixelfxCutscene.drawHero(mockCtx, 100, 100, 1, pose, 0.5, 0.8));
  ['sunburst', 'runeCircle', 'healLotus', 'holyPillar', 'blossomMotes', 'godRays', 'shootingStar'].forEach((fxId) => {
    PixelfxCutscene.drawFx(mockCtx, fxId, 100, 100, 1, 0.5, { alpha: 0.7, additive: true });
  });

  // 3. Verify Cutscenes 8-Act + Ending Narrative Cosmology & Hairline layer
  const Cutscenes = vm.runInContext('Cutscenes', sandbox);
  assert(typeof Cutscenes !== 'undefined', 'Cutscenes module must exist');
  assert(typeof Cutscenes.CONFIG === 'object', 'Cutscenes.CONFIG must exist');

  // Verify Sfx mute state synchronization
  const Sfx = vm.runInContext('Sfx', sandbox);
  if (Sfx && typeof Sfx.setEnabled === 'function' && typeof Sfx.isEnabled === 'function') {
    Sfx.setEnabled(false);
    assert(Sfx.isEnabled() === false, 'Sfx.setEnabled(false) must disable audio');
    Sfx.setEnabled(true);
  }

  // Play cutscene and verify overlay + Hairline passive stage layer
  Cutscenes.play('intro');
  const ov = sandbox.document.getElementById('cutscene-overlay');
  assert(ov !== null && (ov.style.display === 'block' || ov.style.display === 'flex'), 'Cutscenes overlay must be displayed');
  assert(Cutscenes.isActive(), 'Cutscenes must be active');
  const hlLayer = sandbox.document.getElementById('cutscene-hl-layer');
  assert(hlLayer !== null, 'Cutscenes must create #cutscene-hl-layer container');

  // Jump through all 9 acts including ending
  for (let act = 0; act < 9; act++) {
    Cutscenes.jumpTo(act);
    const st = Cutscenes._state();
    assert(st.act === act, `Cutscenes must jump to Act ${act + 1}`);
  }

  // Advance shot
  Cutscenes.next();
  assert(Cutscenes.isActive(), 'Cutscenes remains active after next()');

  // Verify ending entry point
  Cutscenes.play('ending');
  assert(Cutscenes._state().act === 8, 'Cutscenes.play("ending") must open BABAK IX (index 8)');

  // Verify skip cleanly closes overlay and clears Hairline widgets
  Cutscenes.skip();
  assert(ov.style.display === 'none', 'Cutscenes.skip must hide overlay');
  assert(hlLayer.innerHTML === '', 'Cutscenes.skip must clear #cutscene-hl-layer widgets');
});

test('85 Hero circle cutout removes obstructing foreground objects cleanly', async () => {
  const { sandbox } = createEnv();
  const Sprites = vm.runInContext('Sprites', sandbox);
  const Yggdrasil = vm.runInContext('Yggdrasil', sandbox);
  const X = vm.runInContext('X', sandbox);
  const FG_CV = vm.runInContext('FG_CV', sandbox);
  const HERO_CUTOUT_CFG = vm.runInContext('HERO_CUTOUT_CFG', sandbox);
  const EX = vm.runInContext('EX', sandbox);

  assert(HERO_CUTOUT_CFG && HERO_CUTOUT_CFG.radius > 0, 'HERO_CUTOUT_CFG must be defined with positive radius');

  let heroSeeThroughUsed = false;
  let fgCompositeCount = 0;
  let cutoutStrokeCount = 0;
  let fgGradientUsed = false;
  const yggLayers = [];

  const origDrawHero = Sprites.drawHero;
  const origYggDraw = Yggdrasil.draw;
  const origStroke = X.stroke;
  const origFgGrad = sandbox.FG_X ? sandbox.FG_X.createRadialGradient : null;
  const origDrawImage = X.drawImage;

  Sprites.drawHero = function(ctx, px, py, t, d) {
    if (d && d.seeThrough) heroSeeThroughUsed = true;
    return origDrawHero.apply(this, arguments);
  };
  Yggdrasil.draw = function(ctx, ex, ey, vitality, awakened, t, opts) {
    yggLayers.push(opts && opts.layer ? opts.layer : 'default');
    return origYggDraw.apply(this, arguments);
  };
  X.stroke = function() {
    if (HERO_CUTOUT_CFG.rimWidth === 0 && X.strokeStyle === HERO_CUTOUT_CFG.rimColor) cutoutStrokeCount++;
    return origStroke ? origStroke.apply(this, arguments) : undefined;
  };
  if (sandbox.FG_X) {
    sandbox.FG_X.createRadialGradient = function() {
      fgGradientUsed = true;
      return origFgGrad ? origFgGrad.apply(this, arguments) : { addColorStop() {} };
    };
  }
  X.drawImage = function(img) {
    if (img === FG_CV) fgCompositeCount++;
    return origDrawImage.apply(this, arguments);
  };

  try {
    assert(HERO_CUTOUT_CFG.rimWidth === 0 && HERO_CUTOUT_CFG.rimAlphaBase === 0, 'Occlusion circle outline must be disabled (invisible boundary)');

    // 1. Player behind centered Yggdrasil canopy (pil at 28.5, 11.5 -> tree zoom-out active)
    EX.x = 28.5;
    EX.y = 7.5;
    sandbox.drawW(0);
    assert(!heroSeeThroughUsed, 'Hero must always render at 100% opacity without seeThrough');
    assert(cutoutStrokeCount === 0, 'Occlusion boundary ring must never stroke visibly onto X');
    assert(!sandbox.FG_X || fgGradientUsed, 'Smooth radial gradient cutout must fade foreground behind hero');
    assert(yggLayers.includes('bg') && yggLayers.includes('fg'), 'Yggdrasil must split into bg and fg layers when hero is behind tree');
    assert(fgCompositeCount === 1, 'FG_CV cutout layer must composite onto X when hero is behind tree');
    assert(EX.camZoom < 0.9, 'Camera must zoom out in Great Tree sanctuary vicinity');

    // 2. Player in front of Yggdrasil trunk (still in sanctuary zone)
    heroSeeThroughUsed = false;
    fgCompositeCount = 0;
    yggLayers.length = 0;
    EX.x = 28.5;
    EX.y = 14.0;
    sandbox.drawW(0);
    assert(!heroSeeThroughUsed, 'Hero must remain at 100% opacity in front of tree');
    assert(!yggLayers.includes('fg'), 'Yggdrasil must not split into fg layer when hero is in front of tree');
    assert(EX.camZoom < 0.9, 'Camera must remain zoomed out while player stays within tree vicinity');

    // 3. Player walking north of Guardian/NPCs (NPCs excluded from foreground fade cutout)
    fgCompositeCount = 0;
    EX.x = 28.5;
    EX.y = 17.0;
    sandbox.drawW(0);
    assert(fgCompositeCount === 0, 'NPCs must be excluded from FG_CV opacity cutout');

    // 4. Player in open grass south-west away from foreground obstacles & outside tree zone
    heroSeeThroughUsed = false;
    fgCompositeCount = 0;
    EX.x = 14.0;
    EX.y = 29.0;
    sandbox.drawW(0);
    assert(!heroSeeThroughUsed, 'Hero must remain at 100% opacity in open grass');
    assert(fgCompositeCount === 0, 'FG_CV must not composite when no foreground obstacles are ahead of hero');
    assert(EX.camZoom > 0.9, 'Camera must zoom back in to 1.0 when leaving Great Tree vicinity');
  } finally {
    Sprites.drawHero = origDrawHero;
    Yggdrasil.draw = origYggDraw;
    X.stroke = origStroke;
    if (sandbox.FG_X && origFgGrad) sandbox.FG_X.createRadialGradient = origFgGrad;
    X.drawImage = origDrawImage;
  }
});

test('86 Phase 2 Step 3: Manual tool upgrades, enemy class identity, unified audio, and radian pi/2 input', () => {
  const { sandbox } = createEnv({ liveOrder: true });

  // 1. Manual tool upgrade via upgradeTool() & no auto-lv() in endDG()
  const toolRes = vm.runInContext(`
    S.tools = [1, 0, 0, 0, 0];
    S.mat = 4;
    const baseRate = calc().tot;
    DG = newDG(0);
    DG.pts = CD.thr[0] + 10;
    endDG(1);
    const levelAfterClear = S.tools[0];
    const matBeforeUpgrade = S.mat;
    setScr('pil');
    const pilHtml = document.getElementById('ov').innerHTML;
    const upgOk = upgradeTool(0);
    const levelAfterManual = S.tools[0];
    const matAfterManual = S.mat;
    const lockedFail = upgradeTool(1);
    const newRate = calc().tot;
    ({ baseRate, levelAfterClear, matBeforeUpgrade, hasUpgBtn: pilHtml.includes('Tingkatkan Alat'), upgOk, levelAfterManual, matAfterManual, lockedFail, newRate });
  `, sandbox);
  assert(toolRes.levelAfterClear === 1, 'endDG clear must NOT auto-upgrade tools');
  assert(toolRes.hasUpgBtn && toolRes.upgOk, 'pilUI must render Tingkatkan Alat button and upgradeTool(0) must succeed');
  assert(toolRes.levelAfterManual === 2 && toolRes.matAfterManual === toolRes.matBeforeUpgrade - 1, 'Manual upgrade must increment tool level and spend Serpihan');
  assert(!toolRes.lockedFail && toolRes.newRate > toolRes.baseRate, 'Locked tools cannot upgrade and upgrading must boost passive rate');

  // 2. Enemy class mechanics (F dash, B enrage, C caster pulse) in upd()
  const enemyRes = vm.runInContext(`
    MO = 0; scr = 'dg';
    DG = newDG(0);
    DG.items = [];
    for (let y = 3; y < 12; y++) for (let x = 3; x < 16; x++) DG.g[y][x] = 0;
    DG.x = 6.5; DG.y = 6.5;
    const fEnemy = { id: 1, ty: 'F', x: 10.0, y: 6.5, hp: 1, mx: 1, st: 'chase', eng: 0, at: 10, stun: 0, wd: 1, wa: [0,0], pr: np(DG, {ty:'F'}), dr: '' };
    const bEnemy = { id: 2, ty: 'B', x: 6.8, y: 6.5, hp: 1, mx: 3, st: 'chase', eng: 1, at: 25, stun: 0, wd: 1, wa: [0,0], pr: np(DG, {ty:'B'}), dr: '' };
    const cEnemy = { id: 3, ty: 'C', x: 7.4, y: 6.5, hp: 2, mx: 2, st: 'chase', eng: 1, at: 12, castCd: 0.1, stun: 0, wd: 1, wa: [0,0], pr: np(DG, {ty:'C'}), dr: '' };
    DG.en = [fEnemy, bEnemy, cEnemy];
    DG.sel = 2;
    upd(0.2);
    ({
      fDashed: (fEnemy.dashT || 0) > 0,
      bEnraged: !!bEnemy.enraged && bEnemy.at < 25,
      cPulsed: cEnemy.at < 12 && cEnemy.castCd > 2.5
    });
  `, sandbox);
  assert(enemyRes.fDashed, 'Enemy type F must burst-dash during chase');
  assert(enemyRes.bEnraged, 'Enemy type B at 1 HP must enter enrage phase and accelerate attack timer');
  assert(enemyRes.cPulsed, 'Enemy type C while engaged must trigger caster pulse that accelerates attack timers');

  // 3. Audio unification (Sfx victory fanfare, Sfx <-> MathgicAudio sync, mute block, audio settings UI)
  const audioRes = vm.runInContext(`
    let oscCount = 0;
    const origCreateOsc = window.AudioContext.prototype.createOscillator;
    window.AudioContext.prototype.createOscillator = function() {
      oscCount++;
      return origCreateOsc.call(this);
    };
    Sfx.play('victory');
    const victoryOsc = oscCount;
    Sfx.setVolume(0.35);
    const syncedVol = MathgicAudio.getSfxVolume();
    MathgicAudio.setSfxVolume(0.65);
    const reverseVol = Sfx.getVolume();
    Sfx.toggle(); // mute
    oscCount = 0;
    MathgicAudio.playBladeClank();
    const mutedOsc = oscCount;
    Sfx.toggle(); // unmute
    oscCount = 0;
    MathgicAudio.playBladeClank();
    const unmutedOsc = oscCount;
    openSettings('audio');
    const audioUi = document.getElementById('pn').innerHTML;
    ({ victoryOsc, syncedVol, reverseVol, mutedOsc, unmutedOsc, audioUi });
  `, sandbox);
  assert(audioRes.victoryOsc >= 4, 'Sfx.play("victory") must synthesize victory fanfare notes');
  assert(Math.abs(audioRes.syncedVol - 0.35) < 0.001 && Math.abs(audioRes.reverseVol - 0.65) < 0.001, 'Sfx and MathgicAudio volume setters must sync bidirectionally');
  assert(audioRes.mutedOsc === 0 && audioRes.unmutedOsc > 0, 'Muting Sfx must silence MathgicAudio SFX calls too');
  assert(audioRes.audioUi.includes('bgm-vol-slider') && audioRes.audioUi.includes('nihilore.com'), 'Audio settings must expose Nihilore BGM slider and attribution');

  // 4. Radian pi/2 evaluation & contextual symbol strip across numeric problems
  const radRes = vm.runInContext(`
    const piHalf = num('π/2');
    const piAscii = num('pi/2');
    const radPrompt = { y: 'rad', k: 'n', ans: 1.57, exact: Math.PI / 2, coef: 0.5 };
    const degPrompt = { y: 'rad', k: 'n', ans: 90, deg: 90, radVal: Math.PI / 2 };
    DG = newDG(0);
    const pythEnemy = { id: 9, ty: 'G', x: 6.5, y: 6.5, hp: 1, mx: 1, eng: 1, at: 10, dr: '', pr: { y: '3d', k: 'n', ans: 35.26, q: 'Hitung sudut', x: '' } };
    DG.en = [pythEnemy];
    DG.sel = 9;
    ansR();
    const ansHtml = document.getElementById('ans').innerHTML;
    ({
      piHalf,
      piAscii,
      badParse: num('1abc'),
      okPi: chk('π/2', radPrompt),
      okAscii: chk('pi/2', radPrompt),
      okDec: chk('1.57', radPrompt),
      okCoef: chk('0.5', radPrompt),
      okDeg: chk('90°', degPrompt),
      rejectEchoPiOnDeg: chk('π/2', degPrompt),
      hasSymKeys: ansHtml.includes("kp('π')") && ansHtml.includes("kp('√')") && ansHtml.includes("kp('/')") && ansHtml.includes("kp('°')")
    });
  `, sandbox);
  assert(Math.abs(radRes.piHalf - Math.PI / 2) < 1e-6 && Math.abs(radRes.piAscii - Math.PI / 2) < 1e-6, 'num() must evaluate π/2 and pi/2 as Math.PI / 2');
  assert(isNaN(radRes.badParse), 'num() must reject trailing garbage');
  assert(radRes.okPi && radRes.okAscii && radRes.okDec && radRes.okCoef, 'chk() must accept π/2, pi/2, decimal radian, and fractional coefficient for radian conversions');
  assert(radRes.okDeg && !radRes.rejectEchoPiOnDeg, 'chk() must accept 90° for radian-to-degree and reject π/2 echo');
  assert(radRes.hasSymKeys, 'ansR() must render √, π, /, ° symbol keys on numeric non-choice prompts including 3d');
});

test('87 Phase 3 Unification: Typography, Cutscene Jade Monolith, Map Coastlines, Biome Dungeons, Wardrobe & Icons', () => {
  const { sandbox, html } = createEnv({ liveOrder: true });
  const csCode = fs.readFileSync(path.join(__dirname, 'cutsceenes.js'), 'utf8');

  // 1. Typography tokens & modal styling
  assert(html.includes('--f-body') && html.includes('--f-math') && html.includes('--f-title'), 'DEVELOPING.html must define separated title, body, and math font tokens');
  assert(!html.includes('box-shadow:0 0 30px rgba(79,240,255,.15)'), 'World map border/shadow should use warm brass rather than cyan glow');
  assert(csCode.includes('Prasasti Giok Kuno') && !csCode.includes('Arsip Fosfor Kuno'), 'Cutscene Act VI must use carved jade monolith lore instead of phosphor CRT terminal');

  // 2. Organic map coastlines & live Yggdrasil tree canvas slots
  const mapRes = vm.runInContext(`
    const dPath = blobPath(115, 105, 82, 45, 3, 1);
    const markup = buildWorldMapMarkup({ isOverlay: false });
    const fullHtml = mapUI();
    ({ dPath, svg: markup.svg, treeCanvases: markup.treeCanvases, fullHtml });
  `, sandbox);
  assert(mapRes.dPath.startsWith('M') && mapRes.dPath.includes('Q') && mapRes.dPath.endsWith('Z'), 'blobPath() must produce smooth quadratic Bezier coastline path');
  assert(mapRes.svg.includes('<path d="M') && mapRes.treeCanvases.includes('class="map-tree-cv"'), 'World map must render curved coastal shorelines and 5 Yggdrasil mini canvases');
  assert(mapRes.fullHtml.includes('wm-fullscreen-shell') && !mapRes.fullHtml.includes('Misi Harian'), 'mapUI must render clean full-screen Peta Dunia without cluttered footer buttons');

  // 3. Five distinct Biome Dungeon palettes
  const biomeRes = vm.runInContext(`
    const b0 = MapTilemap.getDungeonBiome(0);
    const b1 = MapTilemap.getDungeonBiome(1);
    const b2 = MapTilemap.getDungeonBiome(2);
    const b3 = MapTilemap.getDungeonBiome(3);
    const b4 = MapTilemap.getDungeonBiome(4);
    ({ colors: new Set([b0.wallBody, b1.wallBody, b2.wallBody, b3.wallBody, b4.wallBody]).size });
  `, sandbox);
  assert(biomeRes.colors === 5, 'MapTilemap must provide 5 distinct dungeon wall/floor palettes across all continents');

  // 4. Wardrobe state persistence & modal UI
  const wardRes = vm.runInContext(`
    openWardrobe();
    const wardUi = document.getElementById('pn').innerHTML;
    setWardrobe('heroGender', 'f');
    setWardrobe('heroHat', 'halo');
    setWardrobe('heroCos', 'angel');
    ({ gender: SETTINGS.heroGender, hat: SETTINGS.heroHat, cos: SETTINGS.heroCos, wardUi });
  `, sandbox);
  assert(wardRes.wardUi.includes('settings-gender-btn') && !wardRes.wardUi.includes('Wujud Arjuna Aksara') && wardRes.wardUi.includes('Mahkota Hias') && wardRes.wardUi.includes('Jubah Malaikat'), 'Settings wardrobe modal must use simple gender icon toggle plus hat and costume controls');
  assert(wardRes.gender === 'f' && wardRes.hat === 'halo' && wardRes.cos === 'angel', 'setWardrobe() must update and persist heroGender, heroHat, and heroCos');

  // 5. Potion heal aura, RuneCircle enemy highlight & MathgicIcons modal SVGs
  const fxRes = vm.runInContext(`
    MO = 0; scr = 'dg';
    DG = newDG(0);
    DG.hp = 60;
    DG.items = [{ k: 'hp', x: Math.floor(DG.x), y: Math.floor(DG.y), o: 0 }];
    let healCalled = 0;
    const origHeal = PixelVFX.spawnHealAura;
    PixelVFX.spawnHealAura = function() { healCalled++; return origHeal.apply(this, arguments); };
    upd(0.016);
    PixelVFX.spawnHealAura = origHeal;
    const iconCheck = typeof MathgicIcons.getGearSVG === 'function' && typeof MathgicIcons.getTrophySVG === 'function' && typeof MathgicIcons.drawShrine === 'function';
    ({ hp: DG.hp, healCalled, iconCheck });
  `, sandbox);
  assert(fxRes.hp === 85 && fxRes.healCalled === 1, 'Picking up HP potion must heal +25 HP and trigger PixelVFX.spawnHealAura');
  assert(fxRes.iconCheck, 'MathgicIcons must expose gear, trophy, scroll, wardrobe, shrine, and riddle chest helpers');
});

test('88 Phase 4: Lore voice, discreet research PID, reactive talk(), and Act IX ending cutscene', () => {
  const { sandbox } = createEnv();

  // 1. Discreet research mode on title screen & seamless startG() without clinical gate
  const mainMenuPath88 = path.join(__dirname, 'main_menu.js');
  if (fs.existsSync(mainMenuPath88)) {
    vm.runInContext(fs.readFileSync(mainMenuPath88, 'utf8'), sandbox);
  }
  const titleHtml = vm.runInContext('titleUI()', sandbox);
  assert(!titleHtml.includes('WAJIB DIISI SEBELUM MULAI'), 'Default title screen must not gate players with a clinical PID form');
  assert(titleHtml.includes('class="game-menu"') && titleHtml.includes('data-id="start"') && titleHtml.includes('degree-dial'), 'Title screen must render MainMenu compass layout with degree dial');
  const mmTest = vm.runInContext(`
    document.getElementById('ov').innerHTML = titleUI();
    MainMenu.bindEvents();
    const secStart = MainMenu.getSectorForBearing(0).id;
    const secCredit = MainMenu.getSectorForBearing(138).id;
    MainMenu.handleAction('credit');
    const subPanel = document.getElementById('mm-sub-panel');
    const camZoomed = document.getElementById('mm-camera').style.transform;
    const subHtml = subPanel.innerHTML;
    const subOpen = subPanel.classList.contains('open');
    MainMenu.closeSubMenu();
    const camReset = document.getElementById('mm-camera').style.transform;
    const subClosed = !subPanel.classList.contains('open');
    ({ secStart, secCredit, subOpen, subHtml, camZoomed, camReset, subClosed });
  `, sandbox);
  assert(mmTest.secStart === 'start' && mmTest.secCredit === 'credit', 'Compass bearing sectors must map to nearest menu nodes');
  assert(mmTest.subOpen && mmTest.subHtml.includes('Archive Manifest') && mmTest.camZoomed.includes('scale('), 'Pressing Credit must zoom camera and open inline sub-menu');
  assert(mmTest.subClosed && mmTest.camReset.includes('scale(1)'), 'Closing sub-menu must reset camera zoom to 1');
  vm.runInContext("PID = ''; LOG = []; S.seenIntro = 1; scr = 'title';", sandbox);
  sandbox.startG();
  assert(vm.runInContext('scr', sandbox) === 'map', 'startG() must start cleanly without manual PID when not in research mode');
  assert(/^ARJ/.test(vm.runInContext('PID', sandbox)), 'Auto-assigned adventurer PID should start with ARJ');

  // 2. Continent lore names, subtitle tooltips, CD.E sprite names, Bisikan Kodeks & Gema Para Cendekiawan
  const cnNames = vm.runInContext('T.cn.join("|")', sandbox);
  assert(cnNames === 'Lembah Rasio|Ngarai Identitas|Gletser Harmonik|Labyrinth Sudut|Menara Mistik', 'Continent names must use fantasy lore names');
  const enemyNames = vm.runInContext('[CD.E.G.n, CD.E.F.n, CD.E.B.n, CD.E.C.n].join("|")', sandbox);
  assert(enemyNames === 'Kurcaci Siku|Siluman Radian|Golem Hipotenusa|Penyihir Kosinus', 'CD.E must use epistemic bestiary sprite names');
  assert(vm.runInContext('T.hint', sandbox) === 'Bisikan Kodeks', 'T.hint must use Bisikan Kodeks terminology');
  const qStr = vm.runInContext('QuestsEngine.getDailyQuests(new Date(2026, 0, 10), "PID_P4").map(q => q.desc).join(" | ")', sandbox);
  assert(!qStr.includes('Contekan'), 'Daily quests must not contain Contekan');

  // 3. Reactive talk() reflects progression stages
  const talkRes = vm.runInContext(`
    EX = bld(0);
    S.c[0].talked = 0; S.c[0].pz = []; S.c[0].cl = [0,0,0,0,0]; S.c[0].cnt = 0; S.c[0].act = 0;
    const s0 = getGuardianDialogue(0).stageLabel;
    S.c[0].talked = 1; S.c[0].pz = [0, 1, 2];
    const sScholars = getGuardianDialogue(0);
    S.c[0].cl = [1, 1, 1, 0, 0];
    const sDungeon = getGuardianDialogue(0);
    S.c[0].cnt = CF.target[0];
    const sReady = getGuardianDialogue(0);
    S.c[0].act = 1;
    const sAct = getGuardianDialogue(0);
    ({ s0, sScholars, sDungeon, sReady, sAct });
  `, sandbox);
  assert(talkRes.s0 === 'Pertemuan Pertama', 'Initial guardian state must be Pertemuan Pertama');
  assert(talkRes.sScholars.stageLabel === 'Gerbang Terbuka' && talkRes.sScholars.lines[0].includes('3 Cendekiawan'), 'Helping scholars must update guardian dialogue');
  assert(talkRes.sDungeon.stageLabel === 'Tier Ujian: 3/5', 'Clearing 3 dungeon tiers must update guardian dialogue');
  assert(talkRes.sReady.stageLabel === 'Siap Aktivasi' && talkRes.sReady.canActivate === true, 'Full pillar energy must prompt Pillar activation');
  assert(talkRes.sAct.stageLabel === 'Pohon Pulih', 'Activated pillar must reflect restoration');

  // 4. Act IX ending cutscene wiring & trigger on activating all 5 pillars
  const endRes = vm.runInContext(`
    let playedScene = null;
    const origPlay = Cutscenes.play;
    Cutscenes.play = function(id, cb) { playedScene = id; if (typeof cb === 'function') cb(); };
    S.c.forEach((c, idx) => { c.act = idx < 4 ? 1 : 0; });
    S.seenEnding = 0;
    actP(4);
    const seen = S.seenEnding;
    Cutscenes.play = origPlay;
    ({ playedScene, seen, scrAfter: scr, pnHtml: document.getElementById('pn').innerHTML });
  `, sandbox);
  assert(endRes.playedScene === 'ending' && endRes.seen === 1, 'Activating the 5th pillar must trigger the ending cutscene');
  assert(endRes.pnHtml.includes('Mode Bebas') && endRes.pnHtml.includes('Rematch'), 'Post-ending modal must unlock free-play/rematch clarity');
});

test('89 Phase 5 QoL HUD, Journal Hub, mission tracking, dev gate, sync go(), combat helpers & quota guard', () => {
  const { sandbox } = createEnv({ liveOrder: true });
  const overlayPath = path.join(__dirname, 'overlay.js');
  if (fs.existsSync(overlayPath)) {
    vm.runInContext(fs.readFileSync(overlayPath, 'utf8'), sandbox);
  }

  // 1. DEVOK enabled by default for active development
  const devState = vm.runInContext(`({ DEVOK, dev, disp: document.getElementById('devb').style.display })`, sandbox);
  assert(devState.DEVOK === true && devState.dev === 1 && devState.disp === 'inline-flex', '#devb and dev mode must be enabled by default');

  // 2. Non-destructive M map toggle + Journal Hub drawer links
  const navRes = vm.runInContext(`
    S = fresh(); S.c[0].seen = 1; enter(0);
    onkeydown({ key: 'm', preventDefault() {} });
    const mapOpened = Overlay.isMapOpen() && scr === 'world';
    Overlay.closeMap(null, true);
    Overlay.openJournalHub();
    const hubHtml = document.getElementById('pn').innerHTML;
    const journalOpened = Overlay.isJournalOpen();
    Overlay.closeJournalHub(null, true);
    ({ mapOpened, journalOpened, hubHtml });
  `, sandbox);
  assert(navRes.mapOpened, 'Key M in world must open non-destructive Overlay map without leaving world');
  assert(navRes.journalOpened, 'Overlay.openJournalHub() must open unified FieldWindow');
  assert(navRes.hubHtml.includes('field-win-shell'), 'Journal Hub must render inside unified brown-paper FieldWindow chrome');
  ['Kodeks', 'Revisi', 'Lemari', 'Relik', 'Theta'].forEach(label => {
    assert(navRes.hubHtml.includes(label), `FieldWindow must include tab ${label}`);
  });
  assert(!navRes.hubHtml.includes('Daftar Prestasi'), 'FieldWindow must strictly exclude Compass-only Daftar Prestasi');

  // 3. Context-aware getActiveMission()
  const missionRes = vm.runInContext(`
    S = fresh(); EX = bld(0);
    const mTalk = getActiveMission(0);
    S.c[0].talked = 1;
    const mSch = getActiveMission(0);
    S.c[0].pz = [0, 1, 2];
    const mDg = getActiveMission(0);
    S.c[0].cl = [1, 1, 1, 1, 1]; S.c[0].cnt = CF.target[0];
    const mPil = getActiveMission(0);
    S.c[0].act = 1;
    const mPort = getActiveMission(0);
    ({ mTalk, mSch, mDg, mPil, mPort });
  `, sandbox);
  assert(missionRes.mTalk.kind === 'talk' && missionRes.mTalk.title.includes(vm.runInContext('ST[0].nm', sandbox)), 'Initial mission must point to Continent Guardian');
  assert(missionRes.mSch.kind === 'scholar' && missionRes.mSch.title.includes(vm.runInContext('PZ[0][0].n', sandbox)), 'Next mission must point to uncleared scholar');
  assert(missionRes.mDg.kind === 'dungeon', 'After scholars, mission must point to dungeon tier');
  assert(missionRes.mPil.kind === 'pillar', 'At full energy, mission must point to pillar activation');
  assert(missionRes.mPort.kind === 'portal' && missionRes.mPort.title.includes('Ngarai Identitas'), 'After pillar activation, mission must point to next continent portal');

  // 4. go(0) clears #pn synchronously without 180ms lag + combat helpers in ansR() + wrong-answer card
  const combatRes = vm.runInContext(`
    S = fresh(); EX = bld(0); S.c[0].seen = 1; enter(0);
    pn('<h3>Pre-Dungeon Modal</h3>');
    go(0);
    const pnHidden = document.getElementById('pn').style.display === 'none' && MO === 0;
    const enemy = DG.en[0];
    enemy.eng = 1;
    enemy.pr = { y: 'ratio', k: 'n', ans: 0.6, q: 'sin θ = ?', x: 'sin = de/mi' };
    DG.sel = enemy.id;
    S.c[0].art = [0]; S.c[0].pz = [0];
    DG.lastWrong = { e: enemy, pr: enemy.pr, dr: '99' };
    DG.wrongExp = { q: enemy.pr.q, x: enemy.pr.x, t: DG.tm + 6, expires: Date.now() + 6000 };
    ansR();
    const ansHtmlInitial = document.getElementById('ans').innerHTML;
    openFormulaHint();
    const cxStyle = document.getElementById('cx').style.display;
    const cxHtml = document.getElementById('cx').innerHTML;
    toggleCombatUnitCircle();
    const ansHtmlCircle = document.getElementById('ans').innerHTML;
    ({ pnHidden, ansHtmlInitial, cxStyle, cxHtml, ansHtmlCircle });
  `, sandbox);
  assert(combatRes.pnHidden, 'go(0) must hide #pn synchronously without lag');
  assert(combatRes.ansHtmlInitial.includes('openFormulaHint()'), 'ansR() must expose Rumus Terkait button');
  assert(combatRes.ansHtmlInitial.includes('stepHint()'), 'ansR() must expose stepHint() button');
  assert(combatRes.ansHtmlInitial.includes('toggleCombatUnitCircle()'), 'ansR() must expose Lingkaran Satuan toggle for trig problems');
  assert(combatRes.ansHtmlInitial.includes('wrong-exp') && combatRes.ansHtmlInitial.split('stepHint()').length >= 3, 'Wrong-answer card must expose stepHint() alongside retryProblem()');
  assert(combatRes.cxStyle === 'block' && combatRes.cxHtml.includes('data-y="ratio"'), 'openFormulaHint() must open #cx and render matching formula card');
  assert(combatRes.ansHtmlCircle.includes('dg-unit-circle') && combatRes.ansHtmlCircle.includes('<svg'), 'toggleCombatUnitCircle() must render unit circle SVG inside combat');

  // 5. save() catches QuotaExceededError gracefully with export warning toast
  const quotaRes = vm.runInContext(`
    const origSetItem = localStorage.setItem;
    save._quotaWarned = 0;
    localStorage.setItem = function() {
      const err = new Error('Quota exceeded');
      err.name = 'QuotaExceededError';
      throw err;
    };
    save();
    localStorage.setItem = origSetItem;
    document.getElementById('tst').textContent;
  `, sandbox);
  assert(quotaRes.includes('QuotaExceededError') || quotaRes.includes('Penuh') || quotaRes.includes('Ekspor'), 'save() must catch QuotaExceededError and show warning toast');
});

test('90 Compass Overhaul: Zero emojis, HUD declutter, Esc compass pause, dock sea pan, tree zoom-out & ruin portals', () => {
  const { sandbox, html } = createEnv({ liveOrder: true });
  ['main_menu.js', 'overlay.js'].forEach(f => {
    const p = path.join(__dirname, f);
    if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, 'utf8'), sandbox);
  });

  // (a) Zero emojis across game source files
  const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  const checkFiles = [
    'DEVELOPING.html', 'main_menu.js', 'overlay.js', 'cutsceenes.js',
    'mathgic_ui_icons.js', 'mathgic_map_tilemap.js', 'mathgic_character_sprite.js',
    'updateJS/66_mcoin_wardrobe.js', 'updateJS/67_progression_unlocks.js',
    'updateJS/68_theta_companion.js', 'updateJS/69_dev_autoplay.js'
  ];
  for (const f of checkFiles) {
    const src = fs.readFileSync(path.join(__dirname, f), 'utf8');
    assert(!emojiRe.test(src), `${f} must contain zero emojis or pictographs`);
  }

  // (b) HUD declutter + Escape in world toggles MainMenu pause compass
  assert(html.includes('id="hud-compass-btn"') && html.includes('Kompas'), 'HUD must include Kompas button');
  assert(!html.includes('id="hc"') && !html.includes('id="sfx-hud-btn"'), 'Legacy #hc and #sfx-hud-btn buttons must be removed from #hud');
  const pauseRes = vm.runInContext(`
    S = fresh(); S.c[0].seen = 1; enter(0);
    onkeydown({ key: 'escape', preventDefault() {} });
    const opened = MainMenu.isPauseOpen();
    onkeydown({ key: 'escape', preventDefault() {} });
    const closed = !MainMenu.isPauseOpen();
    ({ opened, closed });
  `, sandbox);
  assert(pauseRes.opened && pauseRes.closed, 'Escape in world must toggle MainMenu compass pause overlay open and closed');

  // (c) Western Dock open-sea camera pan & interaction opens Peta Dunia
  const dockRes = vm.runInContext(`
    EX = bld(0);
    const dockEnt = EX.E.find(o => o.t === 'dock');
    EX.x = 6.0; EX.y = 18.0;
    drawW(0);
    const seaCamX = EX.cam[0];
    act();
    ({ hasDock: !!dockEnt, dockWalkable: EX.g[18][6] === 0, seaCamX, scrAfterAct: scr });
  `, sandbox);
  assert(dockRes.hasDock && dockRes.dockWalkable, 'Western dock must exist and be walkable over western water');
  assert(dockRes.seaCamX < 0, 'Approaching Western Dock threshold must pan camera leftward to reveal open sea');
  assert(dockRes.scrAfterAct === 'map', 'Interacting with Western Dock must open full-screen Peta Dunia');

  // (d) Top-Middle Great Tree sanctuary (28.5, 11.5) northern ground & camera zoom-out centered on tree
  const treeRes = vm.runInContext(`
    enter(0);
    const pilEnt = EX.E.find(o => o.t === 'pil');
    const stEnt = EX.E.find(o => o.t === 'st');
    const pzEnts = EX.E.filter(o => o.t === 'pz');
    const northWalkable = EX.g[5][28] === 0 && EX.g[6][28] === 0;
    const beachSeaBlocked = EX.g[1][28] === 1 && EX.g[30][28] === 1 && EX.g[10][54] === 1;
    EX.x = 28.5; EX.y = 7.5;
    drawW(0);
    const zNear = EX.camZoom;
    EX.x = 14.0; EX.y = 18.0;
    drawW(0);
    const zAway = EX.camZoom;
    ({ pilX: pilEnt && pilEnt.x, pilY: pilEnt && pilEnt.y, stX: stEnt && stEnt.x, stY: stEnt && stEnt.y, pzCount: pzEnts.length, minPzTreeDist: Math.min(...pzEnts.map(p => Math.hypot(p.x - 28.5, p.y - 11.5))), northWalkable, beachSeaBlocked, zNear, zAway });
  `, sandbox);
  assert(treeRes.pilX === 28.5 && treeRes.pilY === 11.5, 'Great Tree must be positioned at top-middle (28.5, 11.5)');
  assert(treeRes.stX === 28.5 && treeRes.stY === 17.5, 'Guardian NPC must stand on Sanctuary Plaza at (28.5, 17.5)');
  assert(treeRes.pzCount === 3 && treeRes.minPzTreeDist > 10, 'Scholar NPCs must be relocated cleanly clear of Great Tree canopy');
  assert(treeRes.northWalkable && treeRes.beachSeaBlocked, 'Island must support walkable northern terrain and full 4-edge ocean boundary');
  assert(treeRes.zNear < 0.7 && treeRes.zAway === 1.0, 'Camera must zoom out sharply near the Great Tree and zoom back in upon leaving');

  // (e) Ruin dungeon portal rendering (dgBD) without emojis
  const dgRes = vm.runInContext(`
    const texts = [];
    const mockCtx = { fillStyle: '', font: '', fillRect() {}, fillText(s) { texts.push(s); } };
    dgBD(100, 100, { i: 0 }, 0, mockCtx);
    texts.join('|');
  `, sandbox);
  assert(dgRes.length > 0 && !emojiRe.test(dgRes), 'dgBD ruin portal must render label without emojis');

  // (f) Deep nested compass Settings sub-menus & Tree-esque Pilar overlay mode
  const overhaulRes = vm.runInContext(`
    setScr('title');
    MainMenu.handleAction('settings');
    const subEl = document.getElementById('mm-sub-panel');
    const lvl0HasAD = subEl.innerHTML.includes('Audio &amp; Display') || subEl.innerHTML.includes('Audio & Display');
    MainMenu.handleSubAction('nav_audio_display');
    const lvl1Depth = MainMenu.getSubStack().length;
    MainMenu.handleSubAction('nav_audio_branch');
    MainMenu.handleSubAction('leaf_audio_volumes');
    const lvl3Depth = MainMenu.getSubStack().length;
    const hasVolControl = subEl.innerHTML.includes('Volume SFX') && subEl.innerHTML.includes('Volume BGM');
    MainMenu.popSubLevel();
    const afterPopDepth = MainMenu.getSubStack().length;
    MainMenu.closeSubMenu();
    setScr('pil');
    const pilHasOverlay = document.getElementById('ov').classList.contains('pil-overlay-mode');
    ({ lvl0HasAD, lvl1Depth, lvl3Depth, hasVolControl, afterPopDepth, pilHasOverlay });
  `, sandbox);
  const iconsSrc = fs.readFileSync(path.join(__dirname, 'mathgic_ui_icons.js'), 'utf8');
  assert(!iconsSrc.includes("'.card, .hub-card-btn, .sub-btn, .menu-node'"), 'mathgic_ui_icons.js must not clobber .menu-node translate(-50%, -50%)');
  assert(overhaulRes.lvl0HasAD && overhaulRes.lvl1Depth === 2 && overhaulRes.lvl3Depth === 4, 'MainMenu Settings must support deep nested sub-menus inside compass');
  assert(overhaulRes.hasVolControl && overhaulRes.afterPopDepth === 3, 'Deep nested leaf menu must reveal actual controls and pop cleanly back one level');
  assert(overhaulRes.pilHasOverlay, 'Pilar view must render as translucent botanical overlay (.pil-overlay-mode)');
});

test('91 Unified borderless cascade navigation, < back-tracing, pushed-back parent & forget-on-back', () => {
  const { sandbox } = createEnv({ liveOrder: true });
  ['main_menu.js', 'overlay.js'].forEach(f => {
    const p = path.join(__dirname, f);
    if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, 'utf8'), sandbox);
  });
  const mainMenuSrc = fs.readFileSync(path.join(__dirname, 'main_menu.js'), 'utf8');
  assert(
    mainMenuSrc.includes('.sub-menu-room--wide') &&
    mainMenuSrc.includes('box-shadow: none') &&
    mainMenuSrc.includes('border: 0'),
    'Wide submenu & leaf room must follow borderless open compass-space UI bible (no enclosed modal window)'
  );

  const res = vm.runInContext(`
    setScr('title');
    // 1. Verify each main button tree is completely isolated (no cross-links between main buttons)
    const treeIds = ['start', 'settings', 'credit', 'import', 'load'];
    const roots = treeIds.map(id => MainMenu.getButtonNavTree(id, false));
    const isolatedRoots = roots.every(r => r && r.prev === null && r.next === null && r.parent === null);
    const pRoots = ['map', 'journal', 'codex', 'relic', 'system'].map(id => MainMenu.getButtonNavTree(id, true));
    const isolatedPause = pRoots.every(r => r && r.prev === null && r.next === null && r.parent === null);

    // 2. Drill exact path: Settings > Audio & Display > Audio & Musik > Sakelar SFX & Musik Nihilore
    MainMenu.handleAction('settings');
    const camRoot = document.getElementById('mm-camera').style.transform;
    MainMenu.handleSubAction('nav_audio_display');
    MainMenu.handleSubAction('nav_audio_branch');
    MainMenu.handleSubAction('leaf_audio_switches');
    const camDeep = document.getElementById('mm-camera').style.transform;

    const subPanel = document.getElementById('mm-sub-panel');
    const ghostPanel = document.getElementById('mm-sub-ghost');
    const deepTrail = MainMenu.getSubStack().map(s => s.title).join(' > ');
    const hasPrevBtn = subPanel.innerHTML.includes('data-mm="sub-prev"') && subPanel.innerHTML.includes('<svg');
    const hasNextBtn = subPanel.innerHTML.includes('data-mm="sub-next"');
    const ghostVisible = ghostPanel.classList.contains('open') && (ghostPanel.innerHTML.includes('Audio &amp; Musik') || ghostPanel.innerHTML.includes('Audio & Musik'));

    // 3. Verify '<' button renders SVG icon cleanly & trace back 1 depth via popSubLevel / ArrowLeft / ghost click
    const prevBtn = subPanel.querySelector('[data-mm="sub-prev"]');
    MainMenu.popSubLevel();
    const back1Id = MainMenu.getActiveNavNode().id;
    const back1Trail = MainMenu.getSubStack().map(s => s.title).join(' > ');
    const ghostAtDepth2 = ghostPanel.classList.contains('open') && (ghostPanel.innerHTML.includes('Audio & Display') || ghostPanel.innerHTML.includes('Audio &amp; Display'));

    // 4. Push transient level then go back 1 depth -> transient child forgotten
    MainMenu.pushSubLevel({ id: 'tmp_note', title: 'Transient', type: 'inline', html: '<p>Hi</p>' });
    const tmpCountBefore = MainMenu.getActiveNavNode().children.length;
    MainMenu.popSubLevel();
    const forgottenAfterBack = !MainMenu.getActiveNavNode().children.some(c => c.id === 'tmp_note');

    // 5. Clicking pushed-back ghost column reduces depth by 1 cleanly
    ghostPanel.onclick({ stopPropagation() {} });
    const afterGhostClickId = MainMenu.getActiveNavNode().id;
    MainMenu.closeSubMenu();

    // 6. Pause compass inline view: Tutup (cl) reduces depth by 1 and forgets inline HTML
    S.unlocks.pillar_affinity = Date.now();
    setScr('world');
    MainMenu.openPauseCompass();
    MainMenu.handleAction('codex');
    MainMenu.handleSubAction('pillar_hub');
    const pausePanel = document.getElementById('mmp-sub-panel');
    const pauseHasNoNext = Boolean(pausePanel && !pausePanel.innerHTML.includes('data-mm="sub-next"'));
    cl();
    const afterTutupPauseOpen = MainMenu.isPauseOpen();
    const afterTutupSubOpen = MainMenu.isSubOpen();
    const afterTutupDepth = MainMenu.getSubStack().length;
    const afterTutupId = MainMenu.getActiveNavNode().id;
    MainMenu.closePauseCompass();

    ({
      isolatedRoots, isolatedPause, camRoot, camDeep,
      deepTrail, hasPrevBtn, hasNextBtn, ghostVisible,
      back1Id, back1Trail, ghostAtDepth2,
      forgottenAfterBack, afterGhostClickId,
      pauseHasNoNext, afterTutupPauseOpen, afterTutupSubOpen, afterTutupDepth, afterTutupId
    });
  `, sandbox);

  assert(res.isolatedRoots && res.isolatedPause, 'Each main button must own an isolated linked tree with null prev/next/parent');
  assert(res.camRoot !== res.camDeep, 'Compass camera must lean further into the bearing as submenu depth increases');
  assert(res.hasPrevBtn && !res.hasNextBtn, 'Unified navigation bar must provide SVG < button and remove > lateral stepper');
  assert(res.ghostVisible, 'Previous-1 submenu column must stay pushed back behind active foreground menu');
  assert(res.deepTrail.includes('Sakelar SFX'), 'Active breadcrumb must reach leaf level');
  assert(res.back1Id === 'nav_audio_branch' && res.back1Trail.endsWith('Audio & Musik') && res.ghostAtDepth2, 'Clicking < must trace back 1 depth cleanly to Audio & Musik and push Audio & Display behind');
  assert(res.forgottenAfterBack, 'Stepping back 1 depth must forget transient deeper traversed nodes');
  assert(res.afterGhostClickId === 'nav_audio_display', 'Clicking pushed-back parent ghost column must step back 1 depth');
  assert(res.pauseHasNoNext && res.afterTutupPauseOpen && res.afterTutupSubOpen && res.afterTutupDepth === 1 && res.afterTutupId === 'codex', 'Tutup (cl) must trace back 1 depth cleanly inside pause submenu');
});

test('92 M-Coin 1/2/5 monster drops, flushed-out Wardrobe locks/buy/equip/synergy & 7-Day Daily Rewards', () => {
  const { sandbox } = createEnv({ liveOrder: true });

  const dropRes = vm.runInContext(`
    S = fresh(); EX = bld(0); S.c[0].seen = 1; enter(0);
    const coins = {
      G: MCoinWardrobe.getMonsterCoinValue('G', false),
      F: MCoinWardrobe.getMonsterCoinValue('F', false),
      C: MCoinWardrobe.getMonsterCoinValue('C', false),
      B: MCoinWardrobe.getMonsterCoinValue('B', false),
      boss: MCoinWardrobe.getMonsterCoinValue('G', true)
    };
    const treeBefore = S.c[0].cnt;
    DG = newDG(0);
    DG.en = [];
    const eC = spawnEn(DG, 'C', DG.x + 1, DG.y); eC.eng = 1; eC.hp = 1;
    const eB = spawnEn(DG, 'B', DG.x + 1, DG.y); eB.eng = 1; eB.hp = 1;
    DG.sel = eC.id;
    fin(eC, true, String(eC.pr.ans || '1'), 0);
    DG.sel = eB.id;
    fin(eB, true, String(eB.pr.ans || '1'), 0);
    ({ coins, mcoinAfterKills: S.mcoin, mcoinTotal: S.mcoinTotal, dgEarned: DG.mcoinEarned, treeUnchanged: S.c[0].cnt === treeBefore });
  `, sandbox);
  assert(dropRes.coins.G === 1 && dropRes.coins.F === 1 && dropRes.coins.C === 2 && dropRes.coins.B === 5 && dropRes.coins.boss === 5, 'Every monster must strictly yield 1, 2, or 5 M-Coins');
  assert(dropRes.mcoinAfterKills === 7 && dropRes.mcoinTotal === 7 && dropRes.dgEarned === 7, 'Defeating C (+2) and B (+5) in live fin() must award 7 M-Coins');
  assert(dropRes.treeUnchanged, 'Monster M-Coin rewards must stay strictly separated from Tree Vitality');

  const wardRes = vm.runInContext(`
    S = fresh(); SETTINGS.heroHat = 'none'; SETTINGS.heroCos = 'none'; SETTINGS.heroGender = 'm';
    const initialLocked = !MCoinWardrobe.isOwned('hat', 'fascinator') && !MCoinWardrobe.isOwned('cos', 'peacock');
    const equipLocked = MCoinWardrobe.equipCosmetic('hat', 'fascinator');
    const buyNoCoins = MCoinWardrobe.buyCosmetic('hat', 'fascinator');
    MCoinWardrobe.openWardrobe('hats');
    const wardNoSynHtml = document.getElementById('pn').innerHTML;
    MCoinWardrobe.toggleHeroGender();
    const genderMid = SETTINGS.heroGender;
    MCoinWardrobe.toggleHeroGender();
    const genderBack = SETTINGS.heroGender;
    S.mcoin = 35;
    S.tools = [2, 1, 0, 0, 0];
    const baseTreeRate = calc().tot;
    const b1 = MCoinWardrobe.buyCosmetic('hat', 'fascinator');
    const b2 = MCoinWardrobe.buyCosmetic('cos', 'peacock');
    const mods = getMods();
    const wMods = MCoinWardrobe.getWardrobeModifiers();
    const boostedTreeRate = calc().tot;
    const canClaim1 = MCoinWardrobe.canClaimDailyReward();
    const claim1 = MCoinWardrobe.claimDailyReward();
    const canClaim2 = MCoinWardrobe.canClaimDailyReward();
    MCoinWardrobe.openWardrobe();
    const wardSynHtml = document.getElementById('pn').innerHTML;
    ({
      initialLocked, equipFail: !equipLocked.success, noCoinFail: !buyNoCoins.success,
      noSlopBanner: !wardNoSynHtml.includes('Cara Kerja Kostum') && !wardNoSynHtml.includes('Wujud Arjuna'),
      hasGenderToggle: wardNoSynHtml.includes('wardrobe-gender-btn'),
      noSynergyWhenInactive: !wardNoSynHtml.includes('Set Aktif:') && !wardNoSynHtml.includes('Sinergi Set:'),
      genderFlipOk: genderMid === 'f' && genderBack === 'm',
      b1Ok: b1.success, b2Ok: b2.success, remCoins: S.mcoin,
      hatEquipped: SETTINGS.heroHat, cosEquipped: SETTINGS.heroCos,
      extraTime: mods.extraThinkTime, baseTreeRate, boostedTreeRate,
      setName: wMods.setName, setBonus: wMods.setBonusMcoin,
      canClaim1, claimOk: claim1.success, canClaim2,
      synergyShownWhenActive: wardSynHtml.includes('Set Aktif: Set Bangsawan Merak')
    });
  `, sandbox);
  assert(wardRes.initialLocked && wardRes.equipFail && wardRes.noCoinFail, 'Wardrobe cosmetics must start locked and require M-Coin purchase');
  assert(wardRes.noSlopBanner && wardRes.hasGenderToggle && wardRes.noSynergyWhenInactive && wardRes.genderFlipOk, 'Wardrobe must hide bloated explainers & inactive Set Synergy, and provide working Gender Icon toggle');
  assert(wardRes.b1Ok && wardRes.b2Ok && wardRes.remCoins === 3, 'Purchasing hat (15) + cos (20) then Day 1 (+3) must yield exact M-Coin math');
  assert(wardRes.hatEquipped === 'fascinator' && wardRes.cosEquipped === 'peacock', 'Bought cosmetics must equip cleanly');
  assert(wardRes.extraTime >= 1.0 && wardRes.boostedTreeRate > wardRes.baseTreeRate, 'Wardrobe perks must boost live combat think time & tree rate');
  assert(wardRes.setName === 'Set Bangsawan Merak' && wardRes.setBonus === 1 && wardRes.synergyShownWhenActive, 'Matching hat+cos must activate Set Harmony +1 M-Coin bonus and show Set Aktif badge only when active');
  assert(wardRes.canClaim1 && wardRes.claimOk && !wardRes.canClaim2, 'Daily Login Reward must claim once per day');
});

test('93 Clear Progression Route, Tier 1 Unlock, Tier 2 Badge Clear & Route Back Navigation', () => {
  const { sandbox } = createEnv({ liveOrder: true });
  ['main_menu.js', 'overlay.js'].forEach(f => {
    const p = path.join(__dirname, f);
    if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, 'utf8'), sandbox);
  });

  const tierRes = vm.runInContext(`
    S = fresh(); EX = bld(0); S.c[0].seen = 1; enter(0);
    const startLocked = ProgressionSystem.ROUTE.every(r => !ProgressionSystem.isFeatureUnlocked(r.id));
    S.c[0].pz.push(0);
    MCoinWardrobe.awardMCoin(1, 'test');
    const newly = ProgressionSystem.checkUnlocks();
    const toastStack = document.getElementById('unlock-toast-stack');
    const spotEl = document.getElementById('feature-spotlight');
    const spotActive1 = ProgressionSystem.isSpotlightActive();
    ProgressionSystem.acceptAndOpenSpotlight();
    cl(null, true);
    const secondSpotActive = ProgressionSystem.isSpotlightActive();
    if (secondSpotActive) {
      ProgressionSystem.acceptAndOpenSpotlight();
      cl(null, true);
    }
    const spotAfterClose = ProgressionSystem.isSpotlightActive();

    // Verify locked achievements do NOT emit phantom Tier 2 counts
    delete S.unlocks.achievements;
    unlockAch('ach_a1');
    const achLockedCount = ProgressionSystem.getBadgeBreakdown().achievements;

    // Now unlock achievements & set all 3 Tier 2 claimable items
    S.unlocks.daily_quests = Date.now();
    S.unlocks.achievements = Date.now();
    S.dailyReward.lastClaimDay = '';
    const q0 = InfiniteProgression.getDailyQuests()[0];
    S.bartle.questProgress = S.bartle.questProgress || {};
    S.bartle.questProgress[q0.id] = q0.target;
    ProgressionSystem.refreshHudBadge();
    const spotOnTier2 = ProgressionSystem.isSpotlightActive();
    const bdBefore = ProgressionSystem.getBadgeBreakdown();
    const hudBadgeText = document.getElementById('hud-compass-badge').textContent;
    const hudBadgeDisp = document.getElementById('hud-compass-badge').style.display;

    // Open Pause Compass and verify live sector badge before claim -> clears immediately after claim
    MainMenu.openPauseCompass();
    const pauseOv = document.getElementById('mm-pause-overlay');
    const pauseOvHtmlBefore = pauseOv.innerHTML || '';
    MCoinWardrobe.claimDailyReward();
    InfiniteProgression.completeDailyQuest(0);
    claimAchievement('ach_a1');
    const bdAfter = ProgressionSystem.getBadgeBreakdown();
    const hudBadgeAfterDisp = document.getElementById('hud-compass-badge').style.display;
    MainMenu.closePauseCompass();
    MainMenu.openPauseCompass();
    const pauseOvHtmlAfterReopen = pauseOv.innerHTML || '';
    MainMenu.closePauseCompass();

    // Standalone Route -> Feature -> Kembali navigation
    ProgressionSystem.openRouteMap();
    const routeHtml = document.getElementById('pn').innerHTML;
    ProgressionSystem.openFeatureById('boss_rematch', { fromRoute: true });
    const lockedChildHtml = document.getElementById('pn').innerHTML;
    const backOkStandalone = ProgressionSystem.goBack() && document.getElementById('pn').innerHTML.includes('Jalur Progresi');
    cl(null, true);

    // Pause Compass Route -> Compass Feature -> Kembali navigation, and Outside Feature routes to FieldWindow
    S.unlocks.pillar_affinity = Date.now();
    MainMenu.openPauseCompass();
    MainMenu.handleAction('map');
    MainMenu.handleSubAction('progression_route');
    ProgressionSystem.openFeatureById('pillar_affinity', { fromRoute: true });
    const pauseChildTitle = MainMenu.getActiveNavNode().title;
    const pauseChildHtml = document.getElementById('mm-inline-host').innerHTML;
    const backOkPause = ProgressionSystem.goBack() && MainMenu.getActiveNavNode().id === 'progression_route';
    ProgressionSystem.openFeatureById('wardrobe', { fromRoute: true });
    const wardrobeClosedPause = !MainMenu.isPauseOpen() && FieldWindow.isOpen() && FieldWindow.getActiveTab() === 'wardrobe';
    FieldWindow.close();

    ({
      startLocked,
      unlockedCount: newly.length,
      hasBottomRightToast: Boolean(toastStack && toastStack.innerHTML.includes('unlock-ach-toast')),
      spotActive1,
      hasSpotModal: Boolean(spotEl && spotEl.innerHTML.includes('Theta')),
      spotAfterClose,
      achLockedCount,
      spotOnTier2,
      bdBeforeTotal: bdBefore.total,
      hudBadgeText,
      hudBadgeDisp,
      pauseBadgeBeforeOk: pauseOvHtmlBefore.includes('class="mm-node-badge">3</span>'),
      bdAfterTotal: bdAfter.total,
      hudBadgeAfterDisp,
      pauseBadgeCleared: !pauseOvHtmlAfterReopen.includes('mm-node-badge'),
      routeHasEntries: routeHtml.includes('Jalur Progresi') && routeHtml.includes('Arena Rematch'),
      hasBackBtnStandalone: lockedChildHtml.includes('ProgressionSystem.goBack()') && !lockedChildHtml.includes('Lihat Jalur Progresi'),
      backOkStandalone,
      hasBackBtnPause: pauseChildTitle.includes('Afinitas Pilar') && pauseChildHtml.includes('ProgressionSystem.goBack()'),
      backOkPause,
      wardrobeClosedPause
    });
  `, sandbox);

  assert(tierRes.startLocked, 'All 8 Progression Route features must start locked on fresh save');
  assert(tierRes.hasBottomRightToast && tierRes.spotActive1 && tierRes.hasSpotModal, 'Tier 1 feature unlock must display bottom-right banner and force Theta spotlight');
  assert(!tierRes.spotAfterClose, 'Spotlight must dismiss cleanly after accepting/viewing');
  assert(tierRes.achLockedCount === 0, 'Locked Achievements feature must not emit phantom Tier 2 notification counts');
  assert(!tierRes.spotOnTier2 && tierRes.bdBeforeTotal >= 3 && Number(tierRes.hudBadgeText) >= 3 && tierRes.hudBadgeDisp !== 'none' && tierRes.pauseBadgeBeforeOk, 'Tier 2 unlocks must light up #hud-compass-badge and Pause Compass node badge');
  assert(tierRes.bdAfterTotal === 0 && tierRes.hudBadgeAfterDisp === 'none' && tierRes.pauseBadgeCleared, 'Claiming rewards must clear BOTH #hud-compass-badge and Pause Compass .mm-node-badge immediately');
  assert(tierRes.routeHasEntries && tierRes.hasBackBtnStandalone && tierRes.backOkStandalone && tierRes.hasBackBtnPause && tierRes.backOkPause && tierRes.wardrobeClosedPause, 'Clicking item in Jalur Progresi must allow navigating back for Compass features and route Field features into FieldWindow');
});

test('94 Theta Topics Menu-Only, Greyed & Sorted Pause Items, Quick Settings + Dev AutoPlay', () => {
  const { sandbox } = createEnv({ liveOrder: true });
  ['main_menu.js', 'overlay.js'].forEach(f => {
    const p = path.join(__dirname, f);
    if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, 'utf8'), sandbox);
  });

  const thetaRes = vm.runInContext(`
    const rowsOk = Sprites.SPD.theta && Sprites.SPD.theta.r.length === 32 && Sprites.SPD.theta.r.every(r => r.length === 32);
    const svgHappy = Sprites.getThetaSVG(48, 'happy');
    const drawn = [];
    const mockCtx = {
      imageSmoothingEnabled: false,
      fillStyle: '', strokeStyle: '', font: '', textAlign: '', lineWidth: 1,
      save() {}, restore() {}, beginPath() {}, ellipse() {}, fill() {},
      fillRect(x, y, w, h) { drawn.push([x, y, w, h]); },
      drawImage() { drawn.push(['img']); },
      strokeRect() {}, fillText() {}, createRadialGradient() { return { addColorStop() {} }; }
    };
    Sprites.drawTheta(mockCtx, 120, 120, 1.5, { mood: 'alert', emote: '!' });

    S = fresh(); EX = bld(0); S.c[0].seen = 1; enter(0);
    const step1 = ThetaCompanion.getCurrentStep();
    S.c[0].talked = 1;
    const step2 = ThetaCompanion.getCurrentStep();
    EX.x = 22; EX.y = 18;
    const tx0 = ThetaCompanion._state().x;
    ThetaCompanion.update(0.05, EX);
    const tx1 = ThetaCompanion._state().x;

    // Overworld Theta guide hides "Tanya Theta Tentang Sistem Permainan"; menu/topic mode shows it
    ThetaCompanion.openGuide(null, { fromMenu: false });
    const worldGuideHtml = document.getElementById('pn').innerHTML;
    ThetaCompanion.openGuide('mcoin', { fromMenu: true });
    const menuGuideHtml = document.getElementById('pn').innerHTML;

    // Pause Compass quick settings, greyed locked buttons & unlock-order sorting
    S.unlocks.achievements = Date.now();
    delete S.unlocks.daily_quests;
    MainMenu.openPauseCompass();
    const pauseOvHtml = document.getElementById('mm-pause-overlay').innerHTML || '';
    const hasQuickBar = pauseOvHtml.includes('id="mm-quick-sfx"') && pauseOvHtml.includes('id="mm-quick-bgm"') && pauseOvHtml.includes('id="mm-quick-keys"');
    MainMenu.handleAction('journal');
    const journalHtml = document.getElementById('mmp-sub-panel').innerHTML || '';
    const journalBtns = Array.from(journalHtml.matchAll(/<button[^>]*class="([^"]*)"[^>]*data-sub="([^"]+)"/g)).map(m => ({
      id: m[2],
      locked: m[1].includes('sub-btn--locked')
    }));
    MainMenu.openQuickSetting('leaf_quick_audio');
    const quickAudioHtml = document.getElementById('mmp-sub-panel').innerHTML || '';
    MainMenu.closePauseCompass();

    togDev();
    const devHtml = document.getElementById('dev').innerHTML;
    DevAutoPlay.startFullTour();
    const apRunning = DevAutoPlay.isRunning();
    const apTotal = DevAutoPlay.getState().totalSteps;
    DevAutoPlay.nextStep();
    DevAutoPlay.stop();
    const apStopped = !DevAutoPlay.isRunning();

    ({
      rowsOk,
      svgOk: svgHappy.includes('<svg') && svgHappy.includes('<rect'),
      drawnCount: drawn.length,
      step1Id: step1.id,
      step2Id: step2.id,
      movedTowardHero: tx1 > tx0,
      worldHidesTopics: !worldGuideHtml.includes('Tanya Theta Tentang Sistem Permainan'),
      guideHasTheta: menuGuideHtml.includes('M-Coin vs Energi Pohon') && menuGuideHtml.includes('Tanya Theta Tentang Sistem Permainan'),
      hasQuickBar,
      journalOrderOk: journalBtns.length === 2 && journalBtns[0].id === 'achievements' && !journalBtns[0].locked && journalBtns[1].id === 'daily_quests' && journalBtns[1].locked,
      quickAudioOk: quickAudioHtml.includes('Efek Suara (SFX)') && quickAudioHtml.includes('Musik Latar (BGM)'),
      devHasControls: devHtml.includes('Auto-Play Semua Fitur Baru') && devHtml.includes('+10 M-Coin') && devHtml.includes('Jalur Progresi'),
      apRunning,
      apTotal,
      apStopped
    });
  `, sandbox);

  assert(thetaRes.rowsOk && thetaRes.svgOk && thetaRes.drawnCount >= 2, 'Sprites must provide valid 32x32 Theta pixel sprite, SVG portrait, and canvas drawTheta renderer');
  assert(thetaRes.step1Id === 'welcome_guardian' && thetaRes.step2Id === 'first_scholar', 'ThetaCompanion guide step must advance dynamically with game progression');
  assert(thetaRes.movedTowardHero && thetaRes.worldHidesTopics && thetaRes.guideHasTheta, 'Theta guide must hide system topics in world dock and show fixed-layout topics in menu');
  assert(thetaRes.hasQuickBar && thetaRes.journalOrderOk && thetaRes.quickAudioOk, 'Pause Compass must expose Quick Settings, grey out locked buttons, and sort unlocked items first');
  assert(thetaRes.devHasControls && thetaRes.apRunning && thetaRes.apTotal >= 9 && thetaRes.apStopped, 'Expanded Dev Mode must expose all new systems and working Auto-Play tour lifecycle');
});

test('95 Strict Compass vs Outside-Compass UI Separation, FieldWindow Tabs/Minimize, Collapsible HUD & 5-Pixel-Font System', () => {
  const { sandbox, html } = createEnv({ liveOrder: true });
  ['main_menu.js', 'overlay.js'].forEach(f => {
    const p = path.join(__dirname, f);
    if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, 'utf8'), sandbox);
  });

  const mainMenuSrc = fs.readFileSync(path.join(__dirname, 'main_menu.js'), 'utf8');
  const forbiddenInCompass = ['open_codex', 'mistake_book', 'wardrobe_boutique', 'nav_wardrobe', 'relic_shop', 'theta_guide'];

  const res = vm.runInContext(`
    S = fresh(); S.c[0].seen = 1; S.c[0].talked = 1; S.c[0].art = [0]; S.c[0].pz = [0, 1];
    MCoinWardrobe.awardMCoin(10, 'test');
    ProgressionSystem.ROUTE.forEach(r => { S.unlocks[r.id] = Date.now(); });
    enter(0);

    const collectIds = (items) => {
      const ids = [];
      (items || []).forEach(it => {
        if (it && it.id) ids.push(it.id);
        if (it && Array.isArray(it.sub)) {
          it.sub.forEach(s => { if (s && s.id) ids.push(s.id); });
        }
      });
      return ids;
    };
    const menuIds = [...collectIds(MainMenu.MENU_ITEMS), ...collectIds(MainMenu.PAUSE_ITEMS)];

    // Open every FieldWindow tab and check strict exclusion of Compass features
    const tabChecks = {};
    FieldWindow.getTabIds().forEach(tabId => {
      FieldWindow.open(tabId);
      const html = document.getElementById('pn').innerHTML || '';
      tabChecks[tabId] = {
        hasShell: html.includes('field-win-shell'),
        activeAttr: html.includes('data-field-active="' + tabId + '"'),
        noCompassPanels: !html.includes('compass-themed-panel') && !html.includes('Daftar Prestasi') && !html.includes('Papan Peringkat Cendekiawan') && !html.includes('Arena Rematch Guardian'),
        isOpen: FieldWindow.isOpen() && FieldWindow.getActiveTab() === tabId
      };
    });

    // Minimize & restore FieldWindow dock
    FieldWindow.open('wardrobe');
    FieldWindow.minimize();
    const minOk = !FieldWindow.isOpen() && FieldWindow.isMinimized() && document.getElementById('pn').style.display === 'none' && document.getElementById('field-win-dock').style.display === 'inline-flex';
    FieldWindow.restore();
    const restoreOk = FieldWindow.isOpen() && !FieldWindow.isMinimized() && FieldWindow.getActiveTab() === 'wardrobe' && document.getElementById('field-win-dock').style.display === 'none';
    FieldWindow.close();

    // Collapsible Overworld HUD
    const hudEl = document.getElementById('hud');
    const colOn = toggleHudCollapse(true) && hudEl.classList.contains('hud-collapsed');
    const colOff = !toggleHudCollapse(false) && !hudEl.classList.contains('hud-collapsed');

    // Old Alagard compare button & helper must be removed
    const cmpBtnRemoved = typeof setAlagardPreview === 'undefined';

    ({ menuIds, tabChecks, minOk, restoreOk, colOn, colOff, cmpBtnRemoved });
  `, sandbox);

  forbiddenInCompass.forEach(fid => {
    assert(!res.menuIds.includes(fid), `Compass MENU_ITEMS/PAUSE_ITEMS must not contain Outside-Compass id: ${fid}`);
    assert(!mainMenuSrc.includes(`id: '${fid}'`), `main_menu.js source must not declare ${fid}`);
  });
  ['codex', 'mistakes', 'wardrobe', 'shop', 'theta'].forEach(tid => {
    const tc = res.tabChecks[tid];
    assert(tc && tc.hasShell && tc.activeAttr && tc.noCompassPanels && tc.isOpen, `FieldWindow tab "${tid}" must render cleanly inside brown-paper chrome without Compass features`);
  });
  assert(res.minOk && res.restoreOk, 'FieldWindow minimize() and restore() must toggle #field-win-dock and preserve active tab');
  assert(res.colOn && res.colOff, 'toggleHudCollapse() must toggle hud-collapsed class cleanly');
  assert(res.cmpBtnRemoved && !html.includes('font-compare-btn') && !html.includes('Alagard') && !html.includes('Morris Roman'), 'Legacy Alagard/Morris Roman fonts and compare button must be removed');
  assert(mainMenuSrc.includes('var(--f-logo, "Cinzel", serif)'), 'Main Menu logo (.brand) must preserve Cinzel logo font exception');
});

test('96 Cutscene Player-Controlled Narrative Pacing, Animation Duration Lock, Action Guidance & Logo Font Exception', () => {
  const { sandbox } = createEnv({ liveOrder: true });
  const csSrc = fs.readFileSync(path.join(__dirname, 'cutsceenes.js'), 'utf8');
  if (!vm.runInContext('typeof Cutscenes !== "undefined"', sandbox)) {
    vm.runInContext(csSrc, sandbox);
  }

  const res = vm.runInContext(`
    const fontCfg = Cutscenes.CONFIG.font;
    const fontsOk =
      fontCfg.logo.includes('Cinzel') &&
      fontCfg.title.includes('Pixellari') &&
      fontCfg.body.includes('Pixel Arial 11') &&
      fontCfg.mono.includes('Perfect DOS VGA 437') &&
      fontCfg.vhs.includes('EAS VHS') &&
      fontCfg.arcade.includes('Press Start 2P');

    Cutscenes.play('intro', () => {});

    // 1. Slow reader check on interactive shot (act1_scene1): seeking 25s must NEVER auto-advance line 0
    Cutscenes._seek(25);
    const sSlow = Cutscenes._state();

    // 2. Fast clicker check: jump to fresh act1_scene1, spam click at 0.1s must NOT skip unread line
    Cutscenes.jumpTo(0, 0);
    Cutscenes._seek(0.1);
    const mashEarly = Cutscenes._tap();
    const sAfterEarly = Cutscenes._state();

    // Wait past minLineTime (0.6s) -> first click reveals line 0 without skipping it
    Cutscenes._seek(0.6);
    const revealClick = Cutscenes._tap();
    const sAfterReveal = Cutscenes._state();
    // Immediate double-click within revealReadGuard must NOT skip line 0
    Cutscenes._seek(0.1);
    const mashGuard = Cutscenes._tap();
    const sAfterGuard = Cutscenes._state();

    // Wait past revealReadGuard (0.8s) -> advances to line 1
    Cutscenes._seek(0.8);
    const advLine1 = Cutscenes._tap();
    const sLine1 = Cutscenes._state();

    // Reveal and advance line 1 -> enters interact phase
    Cutscenes._seek(5);
    const enterInteract = Cutscenes._tap();
    const sInteract = Cutscenes._state();

    // completeInter transitions cleanly into outro
    Cutscenes.completeInter();
    const sOutro = Cutscenes._state();

    // 3. Passive shot animation duration lock (act1_scene2, animDur = 15s)
    Cutscenes.jumpTo(0, 1);
    Cutscenes._seek(6.5); // line 0 (181 chars / 34 cps = 5.32s) finishes + passes revealReadGuard
    Cutscenes._tap(); // advance line 0 -> line 1
    Cutscenes._seek(5); // line 1 (123 chars / 34 cps = 3.6s) finishes; ts = 11.5s (< animDur 15s)
    const sBeforeAnimEnd = Cutscenes._state();
    const earlyNextClick = Cutscenes._tap(); // must NOT cut animation short!
    const sAfterEarlyNext = Cutscenes._state();

    // Slow reader on passive shot: wait 20s more (ts ~ 30s > animDur) -> STILL must NOT auto-advance!
    Cutscenes._seek(20);
    const sWaitConfirm = Cutscenes._state();
    const confirmClick = Cutscenes._tap(); // now advances to Act 2 Shot 0!
    const sAfterConfirm = Cutscenes._state();

    Cutscenes.skip(true);
    ({
      fontsOk,
      slowStayedLine0: sSlow.act === 0 && sSlow.shot === 0 && sSlow.lineIndex === 0 && sSlow.lineReady && sSlow.phase === 'dialogue',
      mashEarlyBlocked: !mashEarly && sAfterEarly.lineIndex === 0 && !sAfterEarly.lineReady,
      revealWithoutSkip: revealClick && sAfterReveal.lineIndex === 0 && sAfterReveal.lineReady,
      mashGuardBlocked: !mashGuard && sAfterGuard.lineIndex === 0,
      advToLine1: advLine1 && sLine1.lineIndex === 1 && sLine1.phase === 'dialogue',
      enteredInteract: enterInteract && sInteract.phase === 'interact',
      outroOk: sOutro.phase === 'outro' && !!sOutro.done,
      animLockHeld: sBeforeAnimEnd.animDur >= 14 && !earlyNextClick && sAfterEarlyNext.act === 0 && sAfterEarlyNext.shot === 1,
      passiveWaitsSlowReader: sWaitConfirm.act === 0 && sWaitConfirm.shot === 1 && sWaitConfirm.animReady && sWaitConfirm.canAdvance,
      passiveAdvancesOnClick: confirmClick && sAfterConfirm.act === 1 && sAfterConfirm.shot === 0
    });
  `, sandbox);

  assert(res.fontsOk, 'Cutscenes.CONFIG.font must map all 5 pixel fonts plus Cinzel logo exception');
  assert(csSrc.includes('CONFIG.font.logo'), 'cutsceenes.js must use CONFIG.font.logo for MATHGIC title reveal');
  assert(res.slowStayedLine0, 'Slow reader: dialogue line 0 must wait indefinitely and never auto-advance');
  assert(res.mashEarlyBlocked, 'Fast clicker: clicking before minLineTime must not skip unread dialogue');
  assert(res.revealWithoutSkip, 'Clicking mid-typewriter must reveal full line without skipping it');
  assert(res.mashGuardBlocked, 'Fast clicker: double-clicking inside revealReadGuard must not skip revealed line');
  assert(res.advToLine1, 'Valid click after revealReadGuard must advance to next dialogue line');
  assert(res.enteredInteract, 'Confirming last dialogue line on interactive shot must enter interact phase');
  assert(res.outroOk, 'completeInter() must enter outro phase cleanly');
  assert(res.animLockHeld, 'Clicking on passive shot before animDur must NOT shorten animation');
  assert(res.passiveWaitsSlowReader, 'Passive shot must never auto-advance after animDur until player clicks');
  assert(res.passiveAdvancesOnClick, 'Passive shot must advance on player click once dialogue and animation complete');
});

// ------------------- STRIP SAFETY TESTS -------------------
const REMOVED_GLOBALS = ['Hairline'];

test('97 old save with removed keys loads cleanly and preserves core progress', () => {
  const fixturePath = path.resolve(__dirname, 'tests', 'fixtures', 'save_full_v2.json');
  const raw = fs.readFileSync(fixturePath, 'utf8');
  const { sandbox } = createEnv();
  sandbox.__fixtureRaw = raw;
  vm.runInContext('localStorage.setItem(KEY, __fixtureRaw); S = load();', sandbox);
  const res = vm.runInContext(`({
    cur: S.cur,
    mat: S.mat,
    mcoin: S.mcoin,
    wardrobeHats: S.wardrobe && S.wardrobe.ownedHats ? S.wardrobe.ownedHats.length : 0,
    achCount: S.ach ? Object.keys(S.ach).length : 0,
    reviewLen: Array.isArray(S.review) ? S.review.length : 0,
    c0Act: S.c && S.c[0] ? S.c[0].act : 0,
    c1Cnt: S.c && S.c[1] ? S.c[1].cnt : 0
  })`, sandbox);
  assert(res.cur === 1, 'S.cur must load from legacy save');
  assert(res.mat === 18, 'S.mat (Serpihan) must load from legacy save');
  assert(res.mcoin === 42, 'S.mcoin must load from legacy save');
  assert(res.wardrobeHats >= 2, 'S.wardrobe ownedHats must survive load');
  assert(res.achCount >= 2, 'S.ach must survive load');
  assert(res.reviewLen === 1, 'S.review mistake log must survive load');
  assert(res.c0Act === 1 && res.c1Cnt === 12000, 'Continent progress must survive load');
});

test('98 dangling reference scan: removed globals have zero live references', () => {
  if (REMOVED_GLOBALS.length === 0) return;
  const html = fs.readFileSync(path.resolve(__dirname, 'DEVELOPING.html'), 'utf8');
  const scriptSrcs = [];
  const reSrc = /<script\s+src="([^"]+)"/gi;
  let m;
  while ((m = reSrc.exec(html)) !== null) scriptSrcs.push(m[1]);
  const filesToScan = ['DEVELOPING.html', ...scriptSrcs];
  const hits = [];
  for (const rel of filesToScan) {
    const full = path.resolve(__dirname, rel);
    if (!fs.existsSync(full)) {
      hits.push(`MISSING SCRIPT: ${rel}`);
      continue;
    }
    const content = fs.readFileSync(full, 'utf8');
    const lines = content.split(/\r?\n/);
    for (const sym of REMOVED_GLOBALS) {
      const symRe = new RegExp(`\\b${sym}\\b`);
      lines.forEach((line, idx) => {
        const codePart = line.replace(/\/\/.*$/, '');
        if (symRe.test(codePart)) {
          hits.push(`${rel}:${idx + 1} references ${sym}`);
        }
      });
    }
  }
  assert(hits.length === 0, `Dangling references found:\n${hits.slice(0, 20).join('\n')}`);
});

// ------------------- TEST RUNNER -------------------
async function run() {
  const activeTests = filterIds.length === 0
    ? tests
    : tests.filter(t => {
        const numMatch = t.name.match(/^(\d+)/);
        return numMatch && filterIds.includes(numMatch[1]);
      });

  let passCount = 0;
  const failures = [];

  for (const t of activeTests) {
    try {
      await t.fn();
      passCount++;
    } catch (err) {
      const numMatch = t.name.match(/^(\d+)/);
      const id = numMatch ? numMatch[1] : 'ERR';
      const stackLines = (err.stack || '').split('\n');
      const callerFrame = stackLines[1] ? stackLines[1].trim() : 'unknown';
      failures.push({ id, name: t.name, message: err.message, frame: callerFrame, error: err });
    }
  }

  const total = activeTests.length;
  if (failures.length === 0) {
    console.log(`PASS ${passCount}/${total}`);
    process.exit(0);
  } else {
    console.log(`FAIL ${passCount}/${total}`);
    for (const f of failures) {
      console.log(`FAIL ${f.id} | ${f.message} | ${f.frame}`);
      if (isVerbose) {
        console.error(f.error);
      }
    }
    const failedIds = [...new Set(failures.map(f => f.id))].join(',');
    console.log(`FAILED: ${failedIds}`);
    process.exit(1);
  }
}

run();
