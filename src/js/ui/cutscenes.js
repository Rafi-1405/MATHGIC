/**
 * cutscenes.js \u2014 Mathgic cinematic engine
 *
 * A real-time animated film rendered on ONE canvas:
 *   \u2022 virtual 1280x720 stage, cinematic letterbox, animated camera (pan / zoom / roll / shake)
 *   \u2022 parallax layers L(f, fn): stars, aurora, ridges, sea, tree move at different depths
 *   \u2022 canvas-only FX: pixel-dissolve / iris / glitch / flash transitions, grain, vignette
 *   \u2022 typewriter narration; tap a line to finish it, tap again to move on
 *   \u2022 INTERACTIONS LIVE INSIDE THE SCENE (no sliders, no DOM widgets)
 *   \u2022 Nihilore soundtrack via MathgicAudio + tactile pentatonic hit chimes. Optional Sfx.play().
 *
 * Wave & Sea Systems:
 *   - sea()       : 2D horizon sea bands (Acts I, II, III, IV, V, VIII, IX)
 *   - isoMesh()   : Isometric wireframe wave grid (Act VII)
 *   - ribbons()   : Sacred sine-wave ribbons flowing from Yggdrasil (Acts I, VIII, IX)
 *   - shoreWave() : Beach shoreline foam curve (Act III)
 *
 * Public API:
 *   Cutscenes.play('intro' | 'act1'..'act9' | 'ending', callback)   Cutscenes.skip()   Cutscenes.isActive()
 *   Cutscenes.next()  Cutscenes.prev()  Cutscenes.jumpTo(actIndex, shotIndex)   Cutscenes.CONFIG
 * Requires yggdrasil.js (Yggdrasil.draw) loaded first. PixelfxCutscene is optional (fxPix only).
 */
const Cutscenes = (() => {
  'use strict';
  const W = 1280,
    H = 720,
    TAU = Math.PI * 2,
    PHI = 1.6180339887,
    GA = 2.399963229728653;

  // =========================================================================
  //  CONTROL PANEL \u2014 EDIT THESE PARAMETERS TO CUSTOMIZE EVERY ACT & SCENE
  // =========================================================================
  const CONFIG = {
    cps: 34,
    bars: 56,
    grain: true,
    shake: true,
    audio: true,
    pacing: {
      minLineTime: 0.45,
      revealReadGuard: 0.65,
      clickCooldown: 0.45,
    },
    post: {
      vignetteInner: 60,
      vignetteOuter: 200,
      vignetteAlpha: 0.62,
      grainAlpha: 20,
      grainFps: 12,
    },
    font: {
      logo: '"Cinzel","Palatino Linotype","Book Antiqua",Palatino,Georgia,serif',
      title: '"Pixellari","Perfect DOS VGA 437",monospace',
      serif: '"Pixellari","Perfect DOS VGA 437",monospace',
      body: '"Pixel Arial 11","Pixellari",monospace',
      sans: '"Pixel Arial 11","Pixellari",monospace',
      mono: '"Perfect DOS VGA 437","Pixellari",monospace',
      vhs: '"EAS VHS","Pixellari",monospace',
      arcade: '"Press Start 2P","Perfect DOS VGA 437",monospace',
    },
    c: {
      gold: '255,216,74',
      violet: '155,93,229',
      cyan: '0,245,212',
      crimson: '255,61,90',
      ink: '236,232,255',
      jade: '138,228,188',
    },
    hero: {
      pxPerUnit: 3,
      external: false,
    },
    ship: {
      bobAmp: 4,
      bobSpeed: 1.1,
      rollAmp: 0.05,
      rollSpeed: 0.9,
      hullColor: '235,232,255',
      strokeAlpha: 0.9,
      glowAlpha: 0.08,
    },
    sea: {
      x0: -900,
      x1: 2200,
      stepX: 20,
      fillHeight: 900,
      gradDepth: 420,
      rowDepth: 330,
      rowPower: 1.7,
      lineWidth: 1.2,
      lineRgb: '190,210,255',
      lineAlphaBase: 0.05,
      lineAlphaSpan: 0.16,
      ampBase: 0.3,
      ampSpan: 1.4,
      waveFreqBase: 0.012,
      waveFreqSlope: 0.007,
      waveSpeedBase: 0.6,
      waveRowPhase: 1.7,
      glintColor: '255,216,74',
      glintSpeed: 2,
      glintWidthBase: 20,
      glintWidthSpan: 150,
      glintLineBase: 1.5,
      glintLineSpan: 2,
      glintAlphaBase: 0.05,
      glintAlphaSpan: 0.5,
    },
    isoMesh: {
      gridSize: 79,
      stepX: 19,
      stepY: 7,
      centerX: 640,
      centerY: 385,
      freqU: 0.55,
      freqV: 0.43,
      freqDiag: 0.3,
      speedU: 1.7,
      speedV: -1.3,
      speedDiag: 2.2,
      diagWeight: 0.6,
      lineWidth: 0.9,
      fillBaseRgb: [8, 14, 40],
      fillSlopeRgb: [14, 22, 30],
      fillCalmRgb: [4, 18, 20],
      calmThreshold: 0.5,
      calmWireRgb: null,
      calmWireAlphaBase: 0.14,
      calmWireAlphaAmp: 0.3,
      turbWireRgbA: [120, 150, 255],
      turbWireRgbB: [0, 245, 255],
      wireAlphaBase: 0.18,
      wireAlphaAmp: 0.5,
      glowColor: null,
      glowAlpha: 0.8,
      glowWidth: 3,
      glowHaloAlpha: 0.12,
      glowHaloWidth: 12,
    },
    ribbons: {
      count: 3,
      stepX: 14,
      maxAmp: 70,
      ampSlope: 0.16,
      freq: 0.021,
      speed: 2.6,
      rowSpacing: 16,
      driftSlope: 0.035,
      lineWidthBase: 2.2,
      lineWidthStep: 0.5,
      alphaBase: 0.5,
      alphaStep: 0.1,
    },
    shoreWave: {
      x0: -200,
      x1: 1500,
      stepX: 16,
      amp: 3,
      freq: 0.02,
      speed: 1,
      bobAmp: 4,
      bobSpeed: 0.6,
      lineWidth: 3,
      color: '255,240,210',
      alpha: 0.38,
    },
    skyFx: {
      auroraSpeedA: 0.22,
      auroraSpeedB: -0.31,
      auroraStepX: 24,
      ridgeStepX: 18,
      starTwinkleSpeed: 1.4,
    },
    scenes: {
      act1_scene1: {
        camStart: { x: 640, y: 360, z: 1, r: 0 },
        camEnd: { x: 640, y: 400, z: 1.12, r: 0 },
        camDur: 14,
        camEase: 'io',
        outro: 3.5,
        tr: 'pixel',
        skyTop: '#030208',
        skyBot: '#120820',
        starCount: 500,
        starSize: 1.9,
        seedX: 640,
        seedY: 515,
        groundY: 520,
        seedGlowR: 170,
        spiralA: 5,
        spiralSpeed: 0.15,
        moteCount: 40,
        tapR: 90,
        tapHits: 3,
      },
      act1_scene2: {
        camStart: { x: 640, y: 500, z: 1.24, r: 0 },
        camEnd: { x: 640, y: 330, z: 0.84, r: 0 },
        camDur: 15,
        camEase: 'io',
        minDur: 14,
        tr: 'flash',
        skyTop: '#05030c',
        skyMid: '#0e0720',
        skyBot: '#1d0f33',
        starCount: 240,
        starSize: 1.5,
        auroraY: 130,
        auroraAmp: 70,
        auroraAlpha: 0.24,
        ridgeBase: 590,
        ridgeAmp: 90,
        ridgeCol: '#120a22',
        seaBase: 610,
        seaRows: 16,
        seaAmp: 2.2,
        seaColA: '#160c32',
        seaColB: '#05030c',
        seaGlintX: 640,
        ribbonReach: 1300,
        ribbonAlpha: 0.55,
        pillarAlpha: 0.8,
        islandW: 230,
        treeScale: 1.25,
        sunburstAlpha: 0.28,
        runeAlpha: 0.72,
      },
      act2_scene1: {
        camStart: { x: 640, y: 380, z: 0.9, r: 0 },
        camEnd: { x: 640, y: 330, z: 0.38, r: 0 },
        camDur: 6,
        camEase: 'lin',
        minDur: 15,
        tr: 'glitch',
        skyTop: '#0a0205',
        skyMid: '#150309',
        skyBot: '#2b0713',
        starCount: 200,
        starSize: 1.2,
        starTwinkle: 0.3,
        auroraY: 150,
        auroraAmp: 40,
        auroraAlpha: 0.14,
        ridgeBase: 590,
        ridgeAmp: 80,
        ridgeCol: '#10040a',
        seaBase: 610,
        seaRows: 14,
        seaAmp: 2,
        seaColA: '#2c0814',
        seaColB: '#080208',
        eyeX: 640,
        eyeY: 40,
        eyeW: 260,
        eyeH: 150,
        eyeIrisR: 94,
        eyePupilW: 9,
        eyeOpenDelay: 2.1,
        eyeOpenDur: 3,
        boltRate: 1.6,
        boltJag: 70,
        shakeTime: 2,
        shakeAmp: 22,
        pillarAlpha: 1.2,
        islandW: 420,
        treeScale: 1.75,
      },
      act2_scene2: {
        camStart: { x: 315, y: 360, z: 1, r: 0 },
        camEnd: { x: 640, y: 360, z: 1, r: 0 },
        camDur: 12,
        camEase: 'io',
        outro: 4.6,
        tr: 'pixel',
        skyTop: '#060206',
        skyMid: '#12040a',
        skyBot: '#240a14',
        starCount: 500,
        starSize: 2.5,
        starTwinkle: 3,
        orbX: 640,
        orbY: 350,
        orbR: 278,
        orbJitter: 13.5,
        orbWaveAmp: 50,
        orbGlowAlpha: 0.12,
        shardGravity: 0,
        tapHits: 5,
      },
      act3_scene1: {
        camStart: { x: 640, y: -200, z: 1, r: 0 },
        camEnd: { x: 660, y: 390, z: 1.1, r: 0 },
        camDur: 14,
        camEase: 'io',
        outro: 3.4,
        tr: 'iris',
        skyBot: '#f0a35e',
        starCount: 120,
        starSize: 1.3,
        sunX: 640,
        sunY: 424,
        sunR: 34,
        sunGlowR: 160,
        ridgeBase: 462,
        ridgeAmp: 36,
        ridgeCol: '#3a2a55',
        seaBase: 430,
        seaRows: 12,
        seaAmp: 1.6,
        seaColA: '#5a4a8a',
        seaColB: '#2a2050',
        seaGlintX: 640,
        seaGlintC: '255,200,120',
        shoreY: 507,
        heroX: 550,
        heroY: 578,
        heroScale: 1.35,
        staffX: 880,
        staffY: 562,
        beamTopW: 138,
        beamBotW: 50,
        holdTime: 4.2,
      },
      act3_scene2: {
        camStart: { x: 560, y: 470, z: 1, r: 0 },
        camEnd: { x: 565, y: 405, z: 2.5, r: 0 },
        camDur: 16,
        camEase: 'io',
        minDur: 14,
        tr: 'flash',
        skyTop: '#2a2260',
        skyMid: '#9a5a7a',
        skyBot: '#f6b06a',
        starCount: 500,
        starSize: 2,
        sunX: 760,
        sunY: 388,
        sunR: 44,
        ridgeBase: 440,
        ridgeAmp: 100,
        ridgeCol: '#4a3466',
        seaBase: 470,
        seaRows: 12,
        seaAmp: 8,
        seaColA: '#6a5a98',
        seaColB: '#2a2050',
        seaGlintX: 760,
        seaGlintC: '255,200,120',
        heroX: 520,
        heroY: 600,
        heroScale: 1.55,
        sunburstAlpha: 0.42,
        formulaAlpha: 0.85,
      },
      act4_scene1: {
        camStart: { x: 640, y: 360, z: 1, r: 0 },
        camEnd: { x: 640, y: 360, z: 1.04, r: 0 },
        camDur: 16,
        camEase: 'io',
        outro: 3.6,
        tr: 'pixel',
        skyTop: '#02050c',
        skyBot: '#0a1626',
        starCount: 500,
        starSize: 2.6,
        compassX: 640,
        compassY: 318,
        compassR: 172,
        needleTargetDeg: 90,
        compassGlow: 0.18,
        innerStarCount: 68,
      },
      act4_scene2: {
        camStart: { x: 560, y: 380, z: 1, r: 0 },
        camEnd: { x: 1060, y: 360, z: 1.18, r: 0 },
        camDur: 17,
        camEase: 'lin',
        minDur: 15,
        tr: 'fade',
        skyTop: '#02040a',
        skyMid: '#061022',
        skyBot: '#0b1a33',
        starCount: 300,
        starSize: 1.4,
        auroraY: 110,
        auroraAmp: 50,
        auroraAlpha: 0.12,
        ridgeBase: 545,
        ridgeAmp: 55,
        ridgeCol: '#0a1226',
        seaBase: 540,
        seaRows: 16,
        seaAmp: 2.4,
        seaColA: '#0c1c3a',
        seaColB: '#03060e',
        seaGlintOffset: 300,
        seaGlintC: '200,220,255',
        shipY: 548,
        shipScale: 1.6,
        heroScale: 1,
        sonarCount: 4,
        constellationAlpha: 0.68,
      },
      act5_scene1: {
        camStart: { x: 640, y: 360, z: 1, r: 0 },
        camEnd: { x: 640, y: 360, z: 1, r: 0 },
        camDur: 12,
        camEase: 'io',
        outro: 4.2,
        tr: 'glitch',
        skyTop: '#0a0716',
        skyMid: '#150d26',
        skyBot: '#2a1a3a',
        starCount: 140,
        starSize: 1.3,
        auroraY: 120,
        auroraAmp: 40,
        auroraAlpha: 0.08,
        ridgeBase: 520,
        ridgeAmp: 70,
        ridgeCol: '#150d24',
        monolithBaseY: 560,
        monolithWidth: 34,
        pentagramY: 150,
        pentagramR: 140,
      },
      act5_scene2: {
        camStart: { x: 640, y: 150, z: 1.15, r: 0 },
        camEnd: { x: 640, y: 390, z: 0.62, r: 0 },
        camDur: 17,
        camEase: 'io',
        minDur: 15,
        tr: 'flash',
        skyTop: '#06040f',
        skyMid: '#0e0820',
        skyBot: '#1b1030',
        starCount: 260,
        starSize: 1.4,
        auroraY: 150,
        auroraAmp: 60,
        auroraAlpha: 0.12,
        seaBase: 610,
        seaRows: 16,
        seaAmp: 2.2,
        seaColA: '#160c32',
        seaColB: '#05030c',
        seaGlintX: 640,
        pillarAlpha: 0.35,
        starX: 640,
        starY: 150,
        starR: 140,
        islandW: 230,
        treeScale: 0.9,
      },
      act6_scene1: {
        camStart: { x: 640, y: -420, z: 1, r: 0 },
        camEnd: { x: 640, y: 360, z: 1, r: 0 },
        camDur: 4.2,
        camEase: 'out',
        outro: 3.4,
        tr: 'fade',
        skyTop: '#070a09',
        skyBot: '#0f1613',
        brickW: 130,
        brickH: 64,
        torchGlowR: 260,
        slabX: 290,
        slabY: 114,
        slabW: 700,
        slabH: 420,
        dragBrush: 64,
        dragNeed: 0.7,
      },
      act6_scene2: {
        camStart: { x: 640, y: 360, z: 1, r: 0 },
        camEnd: { x: 700, y: 360, z: 1.1, r: 0 },
        camDur: 20,
        camEase: 'io',
        minDur: 18,
        tr: 'pixel',
        skyTop: '#030806',
        skyBot: '#071410',
        starCount: 100,
        starSize: 1.1,
        circleX: 380,
        circleY: 290,
        circleR: 160,
        thetaSpeed: 0.85,
        trailCount: 60,
      },
      act7_scene1: {
        camStart: { x: 640, y: 360, z: 1, r: 0 },
        camEnd: { x: 640, y: 360, z: 1, r: 0 },
        camDur: 12,
        camEase: 'io',
        outro: 3.2,
        tr: 'glitch',
        skyBot: '#0a1230',
        starCount: 120,
        starSize: 1.2,
        isoAmp: 34,
        isoGlowPath: 0,
        rainCount: 580,
        boltRate: 4.5,
        boltJag: 200,
        dragBrush: 160,
        dragNeed: 0.85,
      },
      act7_scene2: {
        camStart: { x: 640, y: 380, z: 1, r: 0 },
        camEnd: { x: 640, y: 372, z: 1.14, r: 0 },
        camDur: 16,
        camEase: 'io',
        minDur: 15,
        tr: 'fade',
        skyBot: '#0b1634',
        starCount: 280,
        starSize: 1.4,
        auroraY: 120,
        auroraAmp: 50,
        auroraAlpha: 0.08,
        isoAmp: 55,
        isoCalmBase: 0.9,
        isoCalmWaveAmp: 0.06,
        isoCalmWaveFreq: 0.034,
        isoGlowBase: 0,
        isoGlowGain: 0,
        shipX: 640,
        shipY: 400,
        shipScale: 0.95,
        heroScale: 0.72,
      },
      act8_scene1: {
        camStart: { x: 640, y: 420, z: 1, r: 0 },
        camEnd: { x: 640, y: 400, z: 1.08, r: 0 },
        camDur: 14,
        camEase: 'io',
        outro: 3.4,
        tr: 'iris',
        skyTop: '#04020b',
        skyMid: '#0c0620',
        skyBot: '#1a0e30',
        starCount: 500,
        starSize: 2.3,
        auroraY: 275,
        auroraAmp: 80,
        auroraAlpha: 0.2,
        seaBase: 640,
        seaRows: 12,
        seaAmp: 2,
        seaColA: '#150a2c',
        seaColB: '#04020a',
        seaGlintX: 640,
        islandW: 260,
        treeScale: 1.18,
        spiralX: 640,
        spiralY: 230,
        spiralArms: 3,
        spiralSpeed: 0.4,
        holdTime: 4.6,
      },
      act8_scene2: {
        camStart: { x: 640, y: 440, z: 1.45, r: 0 },
        camEnd: { x: 640, y: 160, z: 0.44, r: 0 },
        camDur: 19,
        camEase: 'io',
        minDur: 20,
        tr: 'flash',
        skyTop: '#05030e',
        skyMid: '#10082a',
        skyBot: '#25123f',
        starCount: 300,
        starSize: 1.6,
        auroraY: 130,
        auroraAmp: 80,
        auroraAlpha: 0.26,
        ridgeBase: 590,
        ridgeAmp: 90,
        ridgeCol: '#120a22',
        seaBase: 610,
        seaRows: 16,
        seaAmp: 2.2,
        seaColA: '#1a0e3a',
        seaColB: '#05030c',
        seaGlintX: 640,
        ribbonReach: 1400,
        ribbonAlpha: 0.7,
        pillarAlpha: 1.2,
        islandW: 230,
        treeScale: 1.15,
        sunburstAlpha: 0.28,
        titleText: 'MATHGIC',
        titleSize: 118,
        subtitleText: 'THE JOURNEY BEGINS',
      },
      act9_scene1: {
        camStart: { x: 640, y: 390, z: 0.94, r: 0 },
        camEnd: { x: 640, y: 350, z: 1.04, r: 0 },
        camDur: 16,
        camEase: 'io',
        outro: 3.6,
        tr: 'flash',
        skyMid: '#241840',
        starCount: 500,
        starSize: 2.8,
        auroraY: 105,
        auroraAmp: 85,
        auroraAlpha: 0.14,
        ridgeBase: 504,
        ridgeAmp: 75,
        ridgeCol: '#10142a',
        seaBase: 534,
        seaRows: 14,
        seaAmp: 1.8,
        seaColA: '#0b1936',
        seaColB: '#040915',
        seaGlintX: 640,
        sunburstAlpha: 0,
        treeCenterScale: 0.92,
        treeSideScale: 0.66,
        heroScale: 1,
        holdTime: 3.8,
      },
      act9_scene2: {
        camStart: { x: 640, y: 365, z: 1.02, r: 0 },
        camEnd: { x: 640, y: 340, z: 1.12, r: 0 },
        camDur: 14,
        camEase: 'io',
        minDur: 14,
        tr: 'iris',
        skyTop: '#080d1e',
        skyMid: '#101836',
        skyBot: '#1a2d4c',
        starCount: 140,
        starSize: 1.4,
        auroraY: 130,
        auroraAmp: 50,
        auroraAlpha: 0.22,
        seaBase: 532,
        seaRows: 14,
        seaAmp: 1.8,
        seaColA: '#0e1d3c',
        seaColB: '#050918',
        seaGlintX: 640,
        ribbonReach: 1280,
        ribbonAlpha: 0.48,
        islandW: 240,
        treeScale: 1.12,
        heroScale: 1.35,
        sunburstAlpha: 0.28,
      },
      act9_scene3: {
        camStart: { x: 640, y: 370, z: 1.08, r: 0 },
        camEnd: { x: 640, y: 332, z: 0.9, r: 0 },
        camDur: 18,
        camEase: 'io',
        minDur: 18,
        tr: 'fade',
        skyTop: '#050817',
        skyMid: '#0b1026',
        skyBot: '#1a2444',
        starCount: 160,
        starSize: 1.5,
        auroraY: 115,
        auroraAmp: 42,
        auroraAlpha: 0.18,
        seaBase: 526,
        seaRows: 16,
        seaAmp: 2,
        seaColA: '#102046',
        seaColB: '#050817',
        seaGlintX: 640,
        islandW: 196,
        treeScale: 0.84,
        sunburstAlpha: 0.25,
        titleText: 'DUNIA MATHGIC PULIH SEPENUHNYA',
        titleSize: 66,
        subtitleText: 'OR IS IT...???',
      },
    },
  };
  // =========================================================================
  //  END CONTROL PANEL
  // =========================================================================
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v),
    lerp = (a, b, t) => a + (b - a) * t;
  const hash = (n) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const E = {
    io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    out: (t) => 1 - Math.pow(1 - t, 3),
    lin: (t) => t,
    inn: (t) => t * t * t,
  };
  const angDiff = (a, b) => {
    let d = (a - b) % TAU;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    return d;
  };

  // ------------------------------------------------------------ state
  let active = false,
    cv,
    g,
    q = 1,
    ov,
    raf = 0,
    last = 0,
    T = 0,
    onDone = null,
    onlyAct = -1,
    hostEl = null,
    paused = false;
  let ai = 0,
    si = 0,
    shot = null,
    ts = 0,
    I = null,
    cam = { x: 640, y: 360, z: 1, r: 0 };
  let shake = 0,
    flash = 0,
    tr = null,
    cap = { i: 0, t: 0, ready: false, revealedAt: -1, lastClickAt: -99 },
    phase = 'dialogue',
    cardT = 0,
    snap,
    sg,
    startedAt = 0,
    fade = 0,
    ending = false;
  let grainCv,
    grainFullCv,
    vigCv,
    ACTS = [];

  // ------------------------------------------------------------ audio
  let AC = null,
    master = null;
  function audioScale() {
    if (typeof window !== 'undefined' && window.Sfx) {
      if (window.Sfx.isEnabled && !window.Sfx.isEnabled()) return 0;
      if (window.Sfx.getVolume) return window.Sfx.getVolume();
    }
    return 1;
  }
  function audioInit() {
    if (!CONFIG.audio || AC) return;
    try {
      const shared =
        typeof window !== 'undefined' && window.MathgicAudio && window.MathgicAudio.getAudioContext
          ? window.MathgicAudio.getAudioContext()
          : null;
      if (!shared) return;
      AC = shared;
      master = AC.createGain();
      master.gain.value = 0.55 * audioScale();
      master.connect(AC.destination);
    } catch (e) {
      AC = null;
    }
  }
  function tone(f, d = 0.5, type = 'sine', v = 0.14, slide = 0, when = 0) {
    if (!AC) return;
    const sc = audioScale();
    if (sc <= 0) return;
    if (master && master.gain) master.gain.value = 0.55 * sc;
    const t0 = AC.currentTime + when,
      o = AC.createOscillator(),
      gn = AC.createGain();
    o.type = type;
    if (typeof o.frequency.setValueAtTime === 'function') o.frequency.setValueAtTime(f, t0);
    else o.frequency.value = f;
    if (slide) {
      const targetHz = Math.max(20, f * slide);
      if (typeof o.frequency.exponentialRampToValueAtTime === 'function')
        o.frequency.exponentialRampToValueAtTime(targetHz, t0 + d);
      else if (typeof o.frequency.linearRampToValueAtTime === 'function')
        o.frequency.linearRampToValueAtTime(targetHz, t0 + d);
    }
    if (typeof gn.gain.setValueAtTime === 'function') {
      gn.gain.setValueAtTime(0, t0);
      gn.gain.linearRampToValueAtTime(v, t0 + 0.012);
      if (typeof gn.gain.exponentialRampToValueAtTime === 'function')
        gn.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      else gn.gain.linearRampToValueAtTime(0.0001, t0 + d);
    } else {
      gn.gain.value = v;
    }
    o.connect(gn);
    gn.connect(master);
    o.start(t0);
    o.stop(t0 + d + 0.05);
  }
  const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];
  const note = (i, base = 220) => base * Math.pow(2, PENTA[i % 8] / 12) * (i >= 8 ? 2 : 1);
  function setDrone(freqs) {
    if (typeof AudioHooks !== 'undefined') {
      if (freqs && AudioHooks.onCutsceneStart) {
        AudioHooks.onCutsceneStart(0);
      } else if (!freqs && typeof scr !== 'undefined' && scr === 'map' && AudioHooks.onScreen) {
        AudioHooks.onScreen('map', {
          continent: (typeof S !== 'undefined' && S && S.cur) || 0,
          worldRestored: typeof S !== 'undefined' && S && !!S.worldRestored,
        });
      }
    }
  }
  function sfx(n) {
    try {
      if (window.Sfx && window.Sfx.play) window.Sfx.play(n);
    } catch (e) {}
  }
  const boom = () => {
    tone(70, 0.9, 'sawtooth', 0.22, 0.35);
    tone(140, 0.6, 'square', 0.08, 0.3);
  };
  const chime = (i = 0) => {
    tone(note(i + 3, 330), 1.2, 'sine', 0.12);
    tone(note(i + 3, 330) * 2.01, 0.8, 'sine', 0.05, 0, 0.02);
  };

  // ------------------------------------------------------------ camera + drawing helpers
  function L(f, fn) {
    // parallax layer: f=0 sky \u2026 1 = world plane
    g.save();
    g.translate(W / 2, H / 2);
    const z = 1 + (cam.z - 1) * f;
    g.scale(z, z);
    if (cam.r) g.rotate(cam.r * f);
    g.translate(-(640 + (cam.x - 640) * f), -(360 + (cam.y - 360) * f));
    fn();
    g.restore();
  }
  function glow(x, y, r, c, a = 1) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${c},${a})`);
    gr.addColorStop(0.4, `rgba(${c},${a * 0.28})`);
    gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function sky(a, b, c) {
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, a);
    if (c) gr.addColorStop(0.55, c);
    gr.addColorStop(1, b);
    g.fillStyle = gr;
    g.fillRect(-10, -10, W + 20, H + 20);
  }
  function stars(seed, n, size = 1.3, tw = 1, y0 = -1100, y1 = 700) {
    const twSpd = CONFIG.skyFx.starTwinkleSpeed;
    for (let i = 0; i < n; i++) {
      const x = -900 + hash(i * 3.1 + seed) * 3100,
        y = y0 + hash(i * 5.7 + seed * 2) * (y1 - y0),
        a = 0.3 + 0.7 * hash(i + seed * 9) * (0.6 + 0.4 * Math.sin(T * twSpd * tw + i * 2.3));
      g.fillStyle = `rgba(${i % 7 === 0 ? '180,200,255' : '255,245,220'},${a})`;
      const s = size * (0.5 + hash(i * 1.7 + seed) * 1.1);
      g.fillRect(x, y, s, s);
    }
  }
  function aurora(y, amp, hueA, hueB, a = 0.22, n = 3) {
    const sx = CONFIG.skyFx.auroraStepX,
      spA = CONFIG.skyFx.auroraSpeedA,
      spB = CONFIG.skyFx.auroraSpeedB;
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let j = 0; j < n; j++) {
      const col = j % 2 ? hueB : hueA,
        gr = g.createLinearGradient(0, y - amp - 60, 0, y + amp + 220);
      gr.addColorStop(0, `rgba(${col},0)`);
      gr.addColorStop(0.35, `rgba(${col},${a})`);
      gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr;
      g.beginPath();
      const f = (x) =>
        y +
        j * 38 +
        Math.sin(x * 0.0042 + T * spA + j * 1.9) * amp +
        Math.sin(x * 0.011 + T * spB + j) * amp * 0.35;
      g.moveTo(-700, f(-700));
      for (let x = -700; x <= 2000; x += sx) g.lineTo(x, f(x));
      for (let x = 2000; x >= -700; x -= sx) g.lineTo(x, f(x) + 150 + 60 * Math.sin(x * 0.006 + j));
      g.fill();
    }
    g.restore();
  }
  function ridge(seed, base, amp, col, x0 = -900, x1 = 2200) {
    const sx = CONFIG.skyFx.ridgeStepX;
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x0, 900);
    for (let x = x0; x <= x1; x += sx)
      g.lineTo(
        x,
        base -
          amp *
            (0.5 * Math.sin(x * 0.004 + seed) +
              0.3 * Math.sin(x * 0.011 + seed * 2.3) +
              0.2 * Math.sin(x * 0.029 + seed * 5)),
      );
    g.lineTo(x1, 900);
    g.fill();
  }
  function txt(
    s,
    x,
    y,
    size,
    col = '255,255,255',
    al = 'center',
    font = CONFIG.font.serif,
    a = 1,
    sp = 0,
    weight = '',
  ) {
    g.font = `${weight} ${size}px ${font}`;
    g.textAlign = al;
    g.textBaseline = 'alphabetic';
    g.fillStyle = `rgba(${col},${a})`;
    if (sp) {
      try {
        g.letterSpacing = sp + 'px';
      } catch (e) {}
    }
    g.fillText(s, x, y);
    if (sp) {
      try {
        g.letterSpacing = '0px';
      } catch (e) {}
    }
  }
  function spiralPath(cx, cy, a, th0, th1, rot = 0, flat = 1, step = 0.06) {
    // r = a\u00b7\u03c6^(2\u03b8/\u03c0)
    g.beginPath();
    for (let th = th0; th <= th1; th += step) {
      const r = a * Math.pow(PHI, (2 * th) / Math.PI),
        x = cx + Math.cos(th + rot) * r,
        y = cy + Math.sin(th + rot) * r * flat;
      th === th0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
  }
  function bolt(x0, y0, x1, y1, seed, w = 2, c = '255,230,240', jag = 40) {
    const n = 14;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) {
      g.strokeStyle = `rgba(${c},${pass ? 0.95 : 0.25})`;
      g.lineWidth = pass ? w : w * 5;
      g.beginPath();
      g.moveTo(x0, y0);
      for (let i = 1; i < n; i++) {
        const u = i / n,
          nx = -(y1 - y0),
          ny = x1 - x0,
          nl = Math.hypot(nx, ny) || 1,
          o = (hash(seed + i * 7.1) - 0.5) * jag * Math.sin(u * Math.PI);
        g.lineTo(lerp(x0, x1, u) + (nx / nl) * o, lerp(y0, y1, u) + (ny / nl) * o);
      }
      g.lineTo(x1, y1);
      g.stroke();
    }
    g.restore();
  }
  // Progressive hairline: a thin line that DRAWS itself along pts (k = 0..1), with a glowing pen head.
  // This is the useful core of the old Hairline widgets, but it lives in the scene and obeys the camera.
  function lineDraw(pts, k, col, w = 1.4, a = 0.9, head = true) {
    if (k <= 0 || pts.length < 2) return;
    const seg = [];
    let tot = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      seg.push(l);
      tot += l;
    }
    let rem = tot * clamp(k),
      hx = pts[0][0],
      hy = pts[0][1];
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = `rgba(${col},${a})`;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(hx, hy);
    for (let i = 0; i < seg.length && rem > 0; i++) {
      const f = Math.min(1, rem / (seg[i] || 1));
      hx = lerp(pts[i][0], pts[i + 1][0], f);
      hy = lerp(pts[i][1], pts[i + 1][1], f);
      g.lineTo(hx, hy);
      rem -= seg[i];
    }
    g.stroke();
    if (head && k < 1) glow(hx, hy, 20, col, 0.85);
    g.restore();
  }
  const _treeCache = new Map();
  function tree(x, y, vit, aw, sc, opts) {
    if (typeof Yggdrasil === 'undefined') return;
    const o = Object.assign({ scale: sc, key: 'cs' }, opts || {});
    if (o.cache && typeof document !== 'undefined' && typeof ImageData !== 'undefined') {
      const qv = clamp(Math.round(vit * 6) / 6, 0.25, 1);
      const ck = (o.island || 0) + '_' + qv + '_' + (aw ? 1 : 0) + '_' + sc.toFixed(2);
      let entry = _treeCache.get(ck);
      if (!entry) {
        const cw = Math.ceil(440 * sc),
          ch = Math.ceil(460 * sc),
          ox = Math.round(cw * 0.5),
          oy = Math.round(ch * 0.88);
        const tc = document.createElement('canvas');
        tc.width = cw;
        tc.height = ch;
        const tx = tc.getContext && tc.getContext('2d');
        if (tx) {
          Yggdrasil.draw(
            tx,
            ox,
            oy,
            qv,
            !!aw,
            8,
            Object.assign({}, o, {
              smooth: false,
              light: true,
              aura: false,
              ground: false,
              roots: false,
              particles: false,
              key: 'bake_' + ck,
            }),
          );
          entry = { cv: tc, cw, ch, ox, oy };
          _treeCache.set(ck, entry);
        }
      }
      if (entry) {
        g.drawImage(entry.cv, x - entry.ox, y - entry.oy);
        return;
      }
    }
    Yggdrasil.draw(g, x, y, vit, aw, T, o);
  }
  function preloadEndingTrees() {
    if (
      typeof Yggdrasil === 'undefined' ||
      typeof document === 'undefined' ||
      typeof ImageData === 'undefined'
    )
      return;
    for (let idx = 0; idx < 5; idx++)
      tree(-9999, -9999, 1.0, true, idx === 2 ? 0.92 : 0.66, { cache: true, island: idx });
    tree(-9999, -9999, 1.0, true, 1.12, { cache: true, island: 0 });
    tree(-9999, -9999, 1.0, true, 0.84, { cache: true, island: 4 });
  }
  function ring(x, y, r, c, a, w = 2) {
    g.strokeStyle = `rgba(${c},${a})`;
    g.lineWidth = w;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.stroke();
  }
  function pulses(c = CONFIG.c.gold, speed = 260, life = 1.1) {
    if (!I) return;
    for (const p of I.pulses) {
      const k = (T - p.t) / life;
      if (k > 0 && k < 1)
        ring(p.x, p.y, 14 + k * speed * life * 0.55, c, (1 - k) * 0.8, 2.5 * (1 - k) + 0.5);
    }
  }
  function fxPix(id, x, y, sc, t, opts) {
    if (typeof PixelfxCutscene !== 'undefined' && PixelfxCutscene.drawFx) {
      PixelfxCutscene.drawFx(g, id, x, y, sc, t, opts);
    }
  }

  // =====================================================================
  //  HERO \u2014 Arjuna Aksara, a real 32x32 pixel sprite
  //  Painted every frame into a 32x32 palette-index buffer (articulated: breath, cloak flutter,
  //  orb sparkle), outlined, then blitted at an INTEGER scale with smoothing off.
  // =====================================================================
  const HK = {
    o: 1,
    sk: 2,
    skd: 3,
    hr: 4,
    hrl: 5,
    tn: 6,
    tnd: 7,
    gd: 8,
    cl: 9,
    cld: 10,
    bt: 11,
    wd: 12,
    wdd: 13,
    orb: 14,
    cy: 15,
    wh: 16,
  };
  const HPAL = [
    null,
    '#140c20',
    '#f0c49a',
    '#c58f69',
    '#2b2145',
    '#4d3c7a',
    '#3552c4',
    '#233a94',
    '#ffd84a',
    '#7b3fc0',
    '#4f2689',
    '#2a1d33',
    '#8a5a38',
    '#5a3a22',
    '#fff2b0',
    '#7ff5e6',
    '#ffffff',
  ];
  const _hB = new Uint8Array(1024),
    _hT = new Uint8Array(1024);
  let _hCv = null,
    _hCtx = null,
    _hImg = null,
    _hRGBA = null;
  const _hpx = (x, y, c) => {
    if (x >= 0 && x < 32 && y >= 0 && y < 32) _hB[y * 32 + x] = c;
  };
  const _hrect = (x, y, w, h, c) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) _hpx(x + i, y + j, c);
  };
  const _hline = (x0, y0, x1, y1, c) => {
    const dx = Math.abs(x1 - x0),
      dy = -Math.abs(y1 - y0),
      sx = x0 < x1 ? 1 : -1,
      sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) {
      _hpx(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) {
        e += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        e += dx;
        y0 += sy;
      }
    }
  };
  const _hdisc = (cx, cy, r, c) => {
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r * 0.6) _hpx(cx + i, cy + j, c);
  };
  function paintHero(pose, t, gl) {
    _hB.fill(0);
    const f = Math.floor(t * 8),
      lie = pose === 'lie',
      ch = pose === 'channel'; // 8 fps animation = pixel-art cadence
    const bob = !lie && Math.sin(f * 0.8) > 0.2 ? 1 : 0,
      D = ch ? 2 : 0,
      Y = D + bob;
    for (let y = 10 + Y; y <= 26 + D; y++) {
      // cloak (behind body)
      const r = y - (10 + Y),
        w = 3 + (r >> 1),
        fl = Math.round(Math.sin(f * 0.6 + y * 0.55) * Math.min(2.5, r * 0.18)),
        x1 = 13,
        x0 = x1 - w + fl;
      for (let x = x0; x <= x1; x++) _hpx(x, y, x === x0 || y >= 26 + D ? HK.cld : HK.cl);
    }
    const hip = 20 + D; // legs + boots
    _hrect(12, hip, 2, 28 - hip, HK.tnd);
    _hrect(16, hip, 2, 28 - hip, HK.tn);
    _hrect(12, 28, 4, 3, HK.bt);
    _hrect(16, 28, 5, 3, HK.bt);
    _hpx(20, 28, HK.skd);
    if (pose === 'stand') {
      _hrect(23, 4, 1, 27, HK.wd);
      for (let y = 6; y < 31; y += 4) _hpx(23, y, HK.wdd);
      _hpx(22, 4, HK.wd);
      _hpx(24, 4, HK.wd);
    } // staff
    _hrect(12, 10 + Y, 7, 9, HK.tn);
    _hrect(11, 19 + Y, 9, 3, HK.tn);
    _hrect(12, 10 + Y, 1, 9, HK.tnd); // tunic
    _hrect(11, 21 + Y, 9, 1, HK.gd);
    _hrect(12, 16 + Y, 7, 1, HK.gd);
    _hpx(15, 16 + Y, HK.orb); // hem, belt, buckle
    _hrect(15, 9 + Y, 2, 1, HK.sk); // neck
    const h0 = 3 + Y; // head
    _hrect(13, h0 + 2, 6, 4, HK.sk);
    _hrect(14, h0 + 5, 4, 1, HK.sk);
    _hpx(13, h0 + 5, HK.skd);
    _hrect(12, h0 - 1, 8, 3, HK.hr);
    _hrect(12, h0 + 2, 2, 4, HK.hr);
    _hpx(15, h0 - 1, HK.hrl);
    _hpx(16, h0 - 1, HK.hrl);
    _hpx(18, h0, HK.hrl);
    _hrect(12, h0 + 1, 8, 1, HK.gd); // headband
    _hpx(17, h0 + 3, HK.o);
    _hpx(19, h0 + 3, HK.sk); // eye, nose
    if (pose === 'stand') {
      _hline(12, 11 + Y, 11, 17 + Y, HK.tnd);
      _hpx(11, 18 + Y, HK.sk); // back arm
      _hline(18, 11 + Y, 21, 14 + Y, HK.tn);
      _hline(18, 12 + Y, 21, 15 + Y, HK.tn);
      _hrect(22, 14 + Y, 2, 2, HK.sk); // front arm + hand on staff
      _hdisc(23, 2, 2, HK.orb);
      _hpx(23, 2, HK.wh); // orb
      const n = gl > 0.05 ? 4 : 2;
      for (let i = 0; i < n; i++) {
        const a = f * 0.5 + (i * TAU) / n;
        _hpx(
          23 + Math.round(Math.cos(a) * 3.4),
          2 + Math.round(Math.sin(a) * 3.4),
          i & 1 ? HK.cy : HK.gd,
        );
      }
    } else if (ch) {
      _hline(13, 11 + D, 11, 6 + D, HK.tn);
      _hline(12, 11 + D, 10, 6 + D, HK.tnd);
      _hrect(10, 4 + D, 2, 2, HK.sk);
      _hline(18, 11 + D, 21, 6 + D, HK.tn);
      _hrect(21, 4 + D, 2, 2, HK.sk);
      _hdisc(16, 1, 1, HK.orb);
      _hpx(16, 1, HK.wh);
      _hline(11, 4 + D, 15, 2, HK.cy);
      _hline(22, 4 + D, 17, 2, HK.cy);
      for (let i = 0; i < 4; i++) {
        const a = f * 0.7 + (i * TAU) / 4;
        _hpx(
          16 + Math.round(Math.cos(a) * 4),
          2 + Math.round(Math.sin(a) * 3),
          i & 1 ? HK.cy : HK.gd,
        );
      }
    } else {
      // lie: arms at sides
      _hline(12, 11 + Y, 11, 17 + Y, HK.tnd);
      _hline(18, 11 + Y, 19, 17 + Y, HK.tn);
      _hpx(11, 18 + Y, HK.sk);
      _hpx(19, 18 + Y, HK.sk);
    }
    _hT.set(_hB); // 1px outline
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        if (_hT[y * 32 + x]) continue;
        if (
          (x > 0 && _hT[y * 32 + x - 1]) ||
          (x < 31 && _hT[y * 32 + x + 1]) ||
          (y > 0 && _hT[(y - 1) * 32 + x]) ||
          (y < 31 && _hT[(y + 1) * 32 + x])
        )
          _hB[y * 32 + x] = HK.o;
      }
    if (lie) {
      _hT.set(_hB);
      for (let y = 0; y < 32; y++)
        for (let x = 0; x < 32; x++) _hB[x * 32 + (31 - y)] = _hT[y * 32 + x];
    } // rotate 90\u00b0 CW exactly (head to the right)
    let x0 = 32,
      x1 = -1,
      y1 = -1;
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++)
        if (_hB[y * 32 + x]) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y > y1) y1 = y;
        }
    return { x0, x1, y1 };
  }
  function heroFrame(pose, t, gl) {
    if (!_hCv) {
      _hCv = document.createElement('canvas');
      _hCv.width = _hCv.height = 32;
      _hCtx = _hCv.getContext('2d');
      _hImg = _hCtx.createImageData(32, 32);
      _hRGBA = HPAL.map((c) =>
        c
          ? [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]
          : null,
      );
    }
    const bb = paintHero(pose, t, gl),
      d = _hImg.data;
    for (let i = 0; i < 1024; i++) {
      const c = _hRGBA[_hB[i]];
      d[i * 4] = c ? c[0] : 0;
      d[i * 4 + 1] = c ? c[1] : 0;
      d[i * 4 + 2] = c ? c[2] : 0;
      d[i * 4 + 3] = c ? 255 : 0;
    }
    _hCtx.putImageData(_hImg, 0, 0);
    return Object.assign({ cv: _hCv }, bb);
  }
  const heroScale = (s) => Math.max(1, Math.round(s * CONFIG.hero.pxPerUnit));
  // pose: 'stand' (with staff) | 'lie' (head right, no staff) | 'channel' (arms raised, floating orb). feet at (x, y).
  function figure(x, y, s, pose, t, staffGlow) {
    if (
      CONFIG.hero.external &&
      typeof PixelfxCutscene !== 'undefined' &&
      PixelfxCutscene.drawHero
    ) {
      PixelfxCutscene.drawHero(g, x, y, s, pose, t, staffGlow);
      return;
    }
    const ps = heroScale(s),
      fr = heroFrame(pose, t, staffGlow || 0),
      ax = pose === 'lie' ? (fr.x0 + fr.x1 + 1) / 2 : 16;
    g.save();
    g.imageSmoothingEnabled = false;
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.beginPath();
    g.ellipse(x, y + ps * 0.4, (fr.x1 - fr.x0 + 1) * ps * 0.38, ps * 1.5, 0, 0, TAU);
    g.fill();
    g.drawImage(
      fr.cv,
      0,
      0,
      32,
      32,
      Math.round(x - ax * ps),
      Math.round(y - (fr.y1 + 1) * ps),
      32 * ps,
      32 * ps,
    );
    g.restore();
  }
  function heroOrb(x, y, s) {
    const ps = heroScale(s);
    return { x: x + 7.5 * ps, y: y - 31 * ps + 2.5 * ps };
  } // orb position of the 'stand' pose

  function ship(x, y, s, t, sail = 1) {
    const SH = CONFIG.ship;
    g.save();
    g.translate(x, y + Math.sin(t * SH.bobSpeed) * SH.bobAmp * s);
    g.rotate(Math.sin(t * SH.rollSpeed) * SH.rollAmp);
    g.scale(s, s);
    g.lineCap = 'round';
    const d = (w, a) => {
      g.strokeStyle = `rgba(${SH.hullColor},${a})`;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(-70, -6);
      g.quadraticCurveTo(-40, 26, 0, 28);
      g.quadraticCurveTo(46, 26, 78, -12);
      g.lineTo(-70, -6); // hull
      g.moveTo(4, -6);
      g.lineTo(4, -150); // mast
      g.moveTo(8, -140);
      g.quadraticCurveTo(58 * sail, -92, 52 * sail, -22);
      g.lineTo(8, -16); // sail
      g.moveTo(0, -140);
      g.quadraticCurveTo(-34 * sail, -96, -38 * sail, -26);
      g.lineTo(0, -20);
      g.moveTo(4, -150);
      g.lineTo(78, -12);
      g.moveTo(4, -150);
      g.lineTo(-70, -6);
      g.stroke();
    };
    g.globalCompositeOperation = 'lighter';
    d(5, SH.glowAlpha);
    g.globalCompositeOperation = 'source-over';
    d(1.2, SH.strokeAlpha);
    g.restore();
  }

  // =====================================================================
  //  WAVE & SEA SYSTEMS
  // =====================================================================

  // [A] 2D Horizon Sea \u2014 perspective wave rows + moon/sun glint reflection (Acts I, II, III, IV, V, VIII, IX)
  function sea(
    base,
    rows,
    amp,
    colA,
    colB,
    glintX,
    glintC = CONFIG.sea.glintColor,
    x0 = CONFIG.sea.x0,
    x1 = CONFIG.sea.x1,
  ) {
    const S = CONFIG.sea;
    const gr = g.createLinearGradient(0, base, 0, base + S.gradDepth);
    gr.addColorStop(0, colA);
    gr.addColorStop(1, colB);
    g.fillStyle = gr;
    g.fillRect(x0, base, x1 - x0, S.fillHeight);
    g.lineWidth = S.lineWidth;
    for (let r = 0; r < rows; r++) {
      const u = r / rows,
        y = base + 4 + Math.pow(u, S.rowPower) * S.rowDepth,
        a = amp * (S.ampBase + u * S.ampSpan),
        sp = S.waveSpeedBase + u;
      g.strokeStyle = `rgba(${S.lineRgb},${S.lineAlphaBase + u * S.lineAlphaSpan})`;
      g.beginPath();
      for (let x = x0; x <= x1; x += S.stepX) {
        const yy =
          y +
          Math.sin(x * (S.waveFreqBase - u * S.waveFreqSlope) + T * sp + r * S.waveRowPhase) * a;
        x === x0 ? g.moveTo(x, yy) : g.lineTo(x, yy);
      }
      g.stroke();
      if (glintX != null) {
        g.strokeStyle = `rgba(${glintC},${(S.glintAlphaBase + u * S.glintAlphaSpan) * (0.5 + 0.5 * Math.sin(T * S.glintSpeed + r))})`;
        g.lineWidth = S.glintLineBase + u * S.glintLineSpan;
        const w = S.glintWidthBase + u * S.glintWidthSpan;
        g.beginPath();
        g.moveTo(glintX - w, y + Math.sin(T * sp + r) * a);
        g.lineTo(glintX + w, y + Math.sin(T * sp + r + 1) * a);
        g.stroke();
        g.lineWidth = S.lineWidth;
      }
    }
  }
  function seaFromPreset(p, glintXOverride) {
    const gx = glintXOverride !== undefined ? glintXOverride : p.seaGlintX;
    sea(p.seaBase, p.seaRows, p.seaAmp, p.seaColA, p.seaColB, gx, p.seaGlintC || CONFIG.c.gold);
  }

  // [B] Isometric Wireframe Wave Grid (Act VII)
  function isoMesh(calAt, amp, glowPath) {
    const M = CONFIG.isoMesh,
      n = M.gridSize,
      SX = M.stepX,
      SY = M.stepY,
      pts = [];
    for (let i = 0; i <= n; i++) {
      pts[i] = [];
      for (let j = 0; j <= n; j++) {
        const u = i - n / 2,
          v = j - n / 2,
          bx = M.centerX + (u - v) * SX,
          by = M.centerY + (u + v) * SY,
          cal = calAt(bx, by);
        const h =
          amp *
          (1 - cal) *
          (Math.sin(u * M.freqU + T * M.speedU) +
            Math.sin(v * M.freqV + T * M.speedV) +
            M.diagWeight * Math.sin((u + v) * M.freqDiag + T * M.speedDiag));
        pts[i][j] = [bx, by - h, h, cal];
      }
    }
    const fb = M.fillBaseRgb,
      fs = M.fillSlopeRgb,
      fc = M.fillCalmRgb,
      wa = M.turbWireRgbA,
      wb = M.turbWireRgbB;
    const calmCol = M.calmWireRgb || CONFIG.c.gold,
      glowCol = M.glowColor || CONFIG.c.gold;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const a = pts[i][j],
          b = pts[i + 1][j],
          c = pts[i + 1][j + 1],
          d = pts[i][j + 1];
        const hh = (a[2] + c[2]) / (2 * Math.max(1, amp)),
          cal = a[3];
        g.fillStyle = `rgb(${(fb[0] + hh * fs[0] + cal * fc[0]) | 0},${(fb[1] + hh * fs[1] + cal * fc[1]) | 0},${(fb[2] + hh * fs[2] + cal * fc[2]) | 0})`;
        g.beginPath();
        g.moveTo(a[0], a[1]);
        g.lineTo(b[0], b[1]);
        g.lineTo(c[0], c[1]);
        g.lineTo(d[0], d[1]);
        g.closePath();
        g.fill();
        const br = clamp(0.25 + hh * 0.7 + (1 - cal) * 0.1);
        g.strokeStyle =
          cal > M.calmThreshold
            ? `rgba(${calmCol},${M.calmWireAlphaBase + hh * M.calmWireAlphaAmp})`
            : `rgba(${lerp(wa[0], wb[0], br) | 0},${lerp(wa[1], wb[1], br) | 0},${lerp(wa[2], wb[2], br) | 0},${M.wireAlphaBase + br * M.wireAlphaAmp})`;
        g.lineWidth = M.lineWidth;
        g.stroke();
      }
    if (glowPath) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = `rgba(${glowCol},${M.glowAlpha * glowPath})`;
      g.lineWidth = M.glowWidth;
      g.beginPath();
      for (let i = 0; i <= n; i++) {
        const p = pts[i][i];
        i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]);
      }
      g.stroke();
      g.lineWidth = M.glowHaloWidth;
      g.strokeStyle = `rgba(${glowCol},${M.glowHaloAlpha * glowPath})`;
      g.stroke();
      g.restore();
    }
  }

  // [C] Sacred Sine Ribbons & Beach Shoreline Wave (Acts I, III, VIII, IX)
  function ribbons(cx, cy, reach, a, vit = 1) {
    const R = CONFIG.ribbons;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    for (let j = 0; j < R.count; j++)
      for (const dir of [-1, 1]) {
        g.strokeStyle = `rgba(${j === 1 ? C.cyan : C.gold},${a * (R.alphaBase - j * R.alphaStep)})`;
        g.lineWidth = Math.max(0.5, R.lineWidthBase - j * R.lineWidthStep);
        g.beginPath();
        for (let d = 0; d <= reach; d += R.stepX) {
          const A = Math.min(R.maxAmp, d * R.ampSlope) * (1 - (1 - vit) * 0.85);
          const x = cx + dir * d,
            y =
              cy +
              j * R.rowSpacing +
              Math.sin(d * R.freq - T * R.speed * dir + j * 1.1) * A +
              d * R.driftSlope;
          d ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
      }
    g.restore();
  }
  function shoreWave(baseY) {
    const SW = CONFIG.shoreWave;
    g.strokeStyle = `rgba(${SW.color},${SW.alpha})`;
    g.lineWidth = SW.lineWidth;
    g.beginPath();
    for (let x = SW.x0; x <= SW.x1; x += SW.stepX) {
      const y =
        baseY +
        Math.sin(x * SW.freq + T * SW.speed) * SW.amp +
        Math.sin(T * SW.bobSpeed) * SW.bobAmp;
      x === SW.x0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();
  }
  function cellAt(I, x, y) {
    // bilinear sample of the scrub mask (no blocky edges)
    const gx = clamp((x / W) * I.cols - 0.5, 0, I.cols - 1),
      gy = clamp((y / H) * I.rows - 0.5, 0, I.rows - 1),
      x0 = gx | 0,
      y0 = gy | 0,
      x1 = Math.min(I.cols - 1, x0 + 1),
      y1 = Math.min(I.rows - 1, y0 + 1),
      fx = gx - x0,
      fy = gy - y0;
    return lerp(
      lerp(I.cells[y0 * I.cols + x0], I.cells[y0 * I.cols + x1], fx),
      lerp(I.cells[y1 * I.cols + x0], I.cells[y1 * I.cols + x1], fx),
      fy,
    );
  }

  // ------------------------------------------------------------ interactions
  function newI(def) {
    if (!def) return null;
    const i = {
      def,
      type: def.type,
      p: 0,
      v: 0,
      done: false,
      doneT: 0,
      hits: 0,
      down: false,
      x: def.x || 640,
      y: def.y || 360,
      pulses: [],
      lit: (def.spots || []).map(() => 0),
      idle: 0,
      lock: 0,
      ang: def.start || 0,
    };
    if (def.type === 'drag') {
      i.cols = def.cols || 32;
      i.rows = def.rows || 18;
      i.cells = new Float32Array(i.cols * i.rows);
      i.rect = def.rect || [0, 0, W, H];
    }
    return i;
  }
  function pulse(x, y) {
    I.pulses.push({ x, y, t: T });
    if (I.pulses.length > 14) I.pulses.shift();
  }
  function shotCfg(s) {
    return s && s.cfgKey ? CONFIG.scenes[s.cfgKey] : null;
  }
  function iDown(x, y) {
    if (!I || I.done) return;
    I.down = true;
    I.x = x;
    I.y = y;
    I.idle = 0;
    const d = I.def,
      sc = shotCfg(shot);
    if (I.type === 'tap') {
      const tx = sc && sc.seedX != null ? sc.seedX : sc && sc.orbX != null ? sc.orbX : d.x;
      const ty = sc && sc.seedY != null ? sc.seedY : sc && sc.orbY != null ? sc.orbY : d.y;
      const tr = sc && sc.tapR != null ? sc.tapR : sc && sc.orbR != null ? sc.orbR + 40 : d.r;
      const tn = sc && sc.tapHits != null ? sc.tapHits : d.n;
      const hit = Math.hypot(x - tx, y - ty) < tr;
      pulse(x, y);
      if (hit) {
        I.hits++;
        I.p = I.hits / tn;
        shake = Math.max(shake, 6 + I.hits * 3);
        tone(note(I.hits * 2 - 1, 196), 0.9, 'triangle', 0.16);
        tone(note(I.hits * 2 - 1, 196) / 2, 1.2, 'sine', 0.1);
        sfx('click');
        if (shot.onHit) shot.onHit(I, x, y);
        if (I.hits >= tn) finishI();
      } else tone(120, 0.15, 'sine', 0.05);
    } else if (I.type === 'multi') {
      for (let k = 0; k < d.spots.length; k++) {
        const s = d.spots[k];
        if (!I.lit[k] && Math.hypot(x - s.x, y - s.y) < s.r) {
          I.lit[k] = T;
          I.hits++;
          I.p = I.hits / d.spots.length;
          pulse(s.x, s.y);
          shake = Math.max(shake, 8);
          chime(k * 2);
          boom();
          if (I.hits >= d.spots.length) finishI();
          break;
        }
      }
    } else if (I.type === 'drag' || I.type === 'rotate') iMove(x, y);
  }
  function iMove(x, y) {
    if (!I || I.done) return;
    const px = I.x,
      py = I.y;
    I.x = x;
    I.y = y;
    if (!I.down) return;
    I.idle = 0;
    const sc = shotCfg(shot);
    if (I.type === 'drag') {
      const [rx, ry, rw, rh] = I.rect,
        cw = rw / I.cols,
        ch = rh / I.rows,
        R = (sc && sc.dragBrush) || I.def.brush || 70;
      const steps = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / 20));
      for (let s = 0; s <= steps; s++) {
        const X = lerp(px, x, s / steps),
          Y = lerp(py, y, s / steps);
        for (
          let cy = Math.max(0, ((Y - R - ry) / ch) | 0);
          cy <= Math.min(I.rows - 1, ((Y + R - ry) / ch) | 0);
          cy++
        )
          for (
            let cx = Math.max(0, ((X - R - rx) / cw) | 0);
            cx <= Math.min(I.cols - 1, ((X + R - rx) / cw) | 0);
            cx++
          ) {
            const d = Math.hypot(rx + (cx + 0.5) * cw - X, ry + (cy + 0.5) * ch - Y);
            if (d < R)
              I.cells[cy * I.cols + cx] = Math.min(
                1,
                Math.max(I.cells[cy * I.cols + cx], 1 - (d / R) * 0.5),
              );
          }
      }
      let sum = 0;
      for (let k = 0; k < I.cells.length; k++) sum += I.cells[k];
      I.p = clamp(sum / I.cells.length / ((sc && sc.dragNeed) || I.def.need || 0.72));
      if (Math.hypot(x - px, y - py) > 8 && T - (I.lastTick || 0) > 0.09) {
        I.lastTick = T;
        tone(note((Math.random() * 8) | 0, 330), 0.25, 'sine', 0.04);
      }
      if (I.p >= 1) finishI();
    } else if (I.type === 'rotate') {
      const cx = (sc && sc.compassX) || I.def.x,
        cy = (sc && sc.compassY) || I.def.y;
      I.ang = Math.atan2(x - cx, -(y - cy));
      I.touched = true;
    }
  }
  function iUp() {
    if (I) I.down = false;
  }
  function finishI() {
    if (I.done) return;
    I.done = true;
    I.doneT = 0;
    I.p = 1;
    flash = Math.max(flash, 0.9);
    shake = Math.max(shake, 18);
    boom();
    chime(2);
    chime(5);
    sfx('victory');
  }
  function iUpdate(dt) {
    if (!I || I.done) {
      if (I && I.done) I.doneT += dt;
      return;
    }
    I.idle += dt;
    const d = I.def,
      sc = shotCfg(shot);
    if (I.type === 'hold') {
      const ht = (sc && sc.holdTime) || d.time;
      if (I.down && Math.hypot(I.x - d.x, I.y - d.y) < (d.r || 5000)) {
        I.p = Math.min(1, I.p + dt / ht);
        I.idle = 0;
        if (T - (I.lastTick || 0) > 0.16) {
          I.lastTick = T;
          tone(note(Math.floor(I.p * 8), 196), 0.5, 'sine', 0.05 + I.p * 0.06);
        }
        if (I.p >= 1) finishI();
      } else I.p = Math.max(0, I.p - dt * (d.decay == null ? 0.3 : d.decay));
    } else if (I.type === 'rotate') {
      const tgt =
          sc && sc.needleTargetDeg != null ? (sc.needleTargetDeg * Math.PI) / 180 : d.target,
        df = Math.abs(angDiff(I.ang, tgt));
      if (!I.down) {
        I.wander = (I.wander || 0) + dt;
        if (!I.touched) I.ang = d.start + Math.sin(T * 0.9) * 0.5 + Math.sin(T * 2.3) * 0.12;
      } else I.touched = true;
      if (df < 0.1 && I.touched) {
        I.lock += dt;
        I.p = clamp(I.lock / 0.9);
        if (I.p >= 1) {
          I.ang = tgt;
          finishI();
        }
      } else {
        I.lock = Math.max(0, I.lock - dt * 2);
        I.p = clamp(I.lock / 0.9);
      }
    }
    I.v = lerp(I.v, I.p, 1 - Math.exp(-dt * 6));
  }

  // ------------------------------------------------------------ flow
  function setCam(s) {
    const sc = shotCfg(s);
    let a = sc && sc.camStart ? sc.camStart : s.cam ? s.cam.a : null;
    let b = sc && sc.camEnd ? sc.camEnd : s.cam ? s.cam.b : null;
    const dur = (sc && sc.camDur) || s.camDur || 12;
    const ease = (sc && sc.camEase) || (s.cam && s.cam.ease) || 'io';
    let o = { x: 640, y: 360, z: 1, r: 0 };
    if (a && b) {
      const k = (E[ease] || E.io)(clamp(ts / dur));
      for (const key in o)
        o[key] = lerp(a[key] == null ? o[key] : a[key], b[key] == null ? o[key] : b[key], k);
    }
    if (s.camFn) Object.assign(o, s.camFn(ts, I, sc));
    cam = o;
  }
  function shotAnimDur(s) {
    if (!s || s.inter) return 0;
    const sc = shotCfg(s);
    const md = sc && sc.minDur != null ? sc.minDur : s.min || 0;
    const cd = sc && sc.camDur != null ? sc.camDur : s.camDur || 0;
    return Math.max(md, cd);
  }
  function startShot(a, s) {
    ai = a;
    si = s;
    shot = ACTS[a].shots[s];
    ts = 0;
    I = newI(shot.inter);
    const hasLines = !!(shot.lines && shot.lines.length);
    cap = { i: 0, t: 0, ready: !hasLines, revealedAt: hasLines ? -1 : T, lastClickAt: -99 };
    phase = hasLines ? 'dialogue' : shot.inter ? 'interact' : 'dialogue';
    cardT = s === 0 ? 0 : -1;
    ending = false;
    if (shot.drone !== undefined) setDrone(shot.drone);
    if (shot.onStart) shot.onStart();
  }
  function nextShot() {
    let a = ai,
      s = si + 1;
    if (s >= ACTS[a].shots.length) {
      a++;
      s = 0;
      const nextAct = ACTS[a];
      if (onlyAct >= 0 || a >= ACTS.length || (nextAct && nextAct.isEnding)) {
        if (!ending) {
          ending = true;
          fade = 0;
          setDrone(null);
        }
        return;
      }
    }
    transition(a, s);
  }
  function transition(a, s) {
    const nxt = ACTS[a].shots[s],
      sc = shotCfg(nxt),
      type = (sc && sc.tr) || nxt.tr || 'pixel';
    sg.drawImage(cv, 0, 0);
    startShot(a, s);
    tr = {
      t: 0,
      dur: type === 'flash' ? 1.1 : type === 'fade' ? 1.2 : 0.95,
      type,
      seed: Math.random() * 100,
    };
  }
  function capUpdate(dt) {
    const ls = (shot && shot.lines) || [];
    if (phase !== 'dialogue' || cap.i >= ls.length) return;
    cap.t += dt;
    const len = ls[cap.i].text.length;
    if (!cap.ready && Math.floor(cap.t * CONFIG.cps) >= len) {
      cap.ready = true;
      cap.revealedAt = T;
    }
  }
  function tapAdvance() {
    if (!shot || ending) return false;
    const P = CONFIG.pacing || { minLineTime: 0.45, revealReadGuard: 0.65, clickCooldown: 0.45 };
    if (T - cap.lastClickAt < P.clickCooldown) return false;
    const ls = shot.lines || [];
    if (phase === 'dialogue' && cap.i < ls.length) {
      const len = ls[cap.i].text.length;
      if (!cap.ready) {
        if (cap.t < P.minLineTime) return false;
        cap.t = len / CONFIG.cps + 0.01;
        cap.ready = true;
        cap.revealedAt = T;
        cap.lastClickAt = T;
        sfx('click');
        return true;
      }
      if (cap.revealedAt >= 0 && T - cap.revealedAt < P.revealReadGuard) return false;
      if (cap.i < ls.length - 1) {
        cap.i++;
        cap.t = 0;
        cap.ready = false;
        cap.revealedAt = -1;
        cap.lastClickAt = T;
        sfx('click');
        return true;
      }
      if (shot.inter) {
        cap.i = ls.length;
        phase = 'interact';
        cap.lastClickAt = T;
        if (I) I.idle = 0;
        sfx('click');
        return true;
      }
      const animDur = shotAnimDur(shot);
      if (ts < animDur) {
        cap.lastClickAt = T;
        return false;
      }
      cap.i = ls.length;
      cap.lastClickAt = T;
      sfx('click');
      nextShot();
      return true;
    }
    if (!shot.inter && phase === 'dialogue') {
      const animDur = shotAnimDur(shot);
      if (ts >= animDur) {
        cap.lastClickAt = T;
        sfx('click');
        nextShot();
        return true;
      }
    }
    return false;
  }
  function update(dt) {
    ts += dt;
    if (cardT >= 0) cardT += dt;
    shake *= Math.exp(-dt * 4);
    flash *= Math.exp(-dt * 2.2);
    if (tr) {
      tr.t += dt;
      if (tr.t >= tr.dur) tr = null;
    }
    if (ending) {
      fade += dt / 1.6;
      if (fade >= 1) return finish();
    }
    capUpdate(dt);
    if (shot && shot.inter) {
      if (phase === 'interact' || (I && I.done)) iUpdate(dt);
      if (I && I.done && phase !== 'outro') phase = 'outro';
    }
    setCam(shot);
    const sc = shotCfg(shot);
    if (!ending && shot && shot.inter) {
      if (I && I.done && I.doneT > ((sc && sc.outro) || shot.outro || 2.6)) nextShot();
    }
  }

  // ------------------------------------------------------------ rendering
  function render() {
    setCam(shot);
    g.setTransform(q, 0, 0, q, 0, 0);
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
    g.save();
    const sx = CONFIG.shake ? (Math.random() - 0.5) * shake : 0,
      sy = CONFIG.shake ? (Math.random() - 0.5) * shake : 0;
    g.translate(sx, sy);
    shot.draw({ t: ts, I, p: I ? I.v : 0, dt: 1 / 60, cam });
    g.restore();
    if (flash > 0.01) {
      g.fillStyle = `rgba(255,245,225,${clamp(flash)})`;
      g.fillRect(0, 0, W, H);
    }
    post();
    if (phase === 'interact' && I && !I.done) drawInteractGuide();
    ui();
    if (tr) transitionFx();
    if (ending && fade > 0) {
      g.fillStyle = `rgba(0,0,0,${clamp(fade)})`;
      g.fillRect(0, 0, W, H);
    }
  }
  function transitionFx() {
    const k = clamp(tr.t / tr.dur),
      e = E.io(k);
    g.save();
    if (tr.type === 'pixel') {
      const blocks = Math.max(1, Math.round(lerp(2, 56, Math.sin(k * Math.PI)))),
        w = Math.ceil(W / blocks),
        h = Math.ceil(H / blocks);
      if (!tr.small) tr.small = document.createElement('canvas');
      const sm = tr.small;
      sm.width = w;
      sm.height = h;
      const c2 = sm.getContext('2d');
      c2.imageSmoothingEnabled = true;
      c2.drawImage(snap, 0, 0, snap.width, snap.height, 0, 0, w, h);
      g.imageSmoothingEnabled = false;
      g.globalAlpha = k < 0.5 ? 1 : clamp(1 - (k - 0.5) * 2.4);
      g.drawImage(sm, 0, 0, w, h, 0, 0, W, H);
    } else if (tr.type === 'fade') {
      g.globalAlpha = 1 - e;
      g.drawImage(snap, 0, 0, W, H);
    } else if (tr.type === 'flash') {
      g.globalAlpha = 1 - clamp(k * 3);
      g.drawImage(snap, 0, 0, W, H);
      g.globalAlpha = 1;
      g.fillStyle = `rgba(255,248,230,${Math.sin(clamp(k * 1.7) * Math.PI) * 0.9})`;
      g.fillRect(0, 0, W, H);
    } else if (tr.type === 'iris') {
      g.beginPath();
      g.rect(0, 0, W, H);
      g.arc(640, 360, e * 820, 0, TAU, true);
      g.clip('evenodd');
      g.drawImage(snap, 0, 0, W, H);
      g.restore();
      g.save();
      ring(640, 360, e * 820, CONFIG.c.gold, (1 - k) * 0.8, 3);
    } else if (tr.type === 'glitch') {
      g.globalAlpha = 1 - e;
      for (let y = 0; y < H; y += 24) {
        const o = (hash(y + tr.seed + Math.floor(tr.t * 18)) - 0.5) * 160 * (1 - k);
        g.drawImage(
          snap,
          0,
          (y * snap.height) / H,
          snap.width,
          (24 * snap.height) / H,
          o,
          y,
          W,
          24,
        );
      }
    }
    g.restore();
  }
  function post() {
    const P = CONFIG.post;
    const vigSig = `${P.vignetteInner},${P.vignetteOuter},${P.vignetteAlpha}`;
    if (!vigCv || vigCv._sig !== vigSig) {
      vigCv = document.createElement('canvas');
      vigCv.width = 320;
      vigCv.height = 180;
      vigCv._sig = vigSig;
      const v = vigCv.getContext('2d'),
        gr = v.createRadialGradient(160, 90, P.vignetteInner, 160, 90, P.vignetteOuter);
      gr.addColorStop(0, 'rgba(0,0,0,0)');
      gr.addColorStop(1, `rgba(0,0,0,${P.vignetteAlpha})`);
      v.fillStyle = gr;
      v.fillRect(0, 0, 320, 180);
    }
    g.drawImage(vigCv, 0, 0, W, H);
    if (CONFIG.grain) {
      if (!grainCv) {
        grainCv = document.createElement('canvas');
        grainCv.width = grainCv.height = 128;
      }
      if (!grainFullCv) {
        grainFullCv = document.createElement('canvas');
        grainFullCv.width = 640;
        grainFullCv.height = 360;
        grainFullCv._f = -1;
      }
      const gf = (T * P.grainFps) | 0;
      if (gf !== grainFullCv._f || grainFullCv._a !== P.grainAlpha) {
        grainFullCv._f = gf;
        grainFullCv._a = P.grainAlpha;
        const gc = grainCv.getContext('2d'),
          im = gc.createImageData(128, 128);
        for (let i = 0; i < im.data.length; i += 4) {
          const v = Math.random() * 255;
          im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
          im.data[i + 3] = P.grainAlpha;
        }
        gc.putImageData(im, 0, 0);
        const fc = grainFullCv.getContext('2d');
        fc.clearRect(0, 0, 640, 360);
        for (let x = 0; x < 640; x += 128)
          for (let y = 0; y < 360; y += 128) fc.drawImage(grainCv, x, y);
      }
      g.save();
      g.globalCompositeOperation = 'overlay';
      g.drawImage(grainFullCv, 0, 0, W, H);
      g.restore();
    }
  }
  function wrap(s, maxW) {
    const w = s.split(' '),
      out = [];
    let cur = '';
    for (const x of w) {
      const t = cur ? cur + ' ' + x : x;
      if (g.measureText(t).width > maxW && cur) {
        out.push(cur);
        cur = x;
      } else cur = t;
    }
    out.push(cur);
    return out;
  }
  function guideInfo(s, curI, sc) {
    if (!s || !curI) return null;
    const key = s.cfgKey || '',
      d = curI.def || {},
      pct = Math.round(clamp(curI.p) * 100);
    if (curI.type === 'tap') {
      const tn = sc && sc.tapHits != null ? sc.tapHits : d.n || 3;
      if (key === 'act1_scene1')
        return {
          badge: 'AKSI: KETUK TARGET',
          headline: `KETUK BENIH CAHAYA DI TENGAH (${curI.hits}/${tn})`,
          detail: 'Klik atau ketuk titik cahaya emas yang berdenyut di bawah panah.',
          progress: curI.hits / tn,
          counter: `${curI.hits}/${tn}`,
        };
      if (key === 'act2_scene2')
        return {
          badge: 'AKSI: KETUK TARGET',
          headline: `KETUK KRISTAL FREKUENSI (${curI.hits}/${tn})`,
          detail: 'Klik kristal biru di tengah layar berulang kali hingga retak dan pecah.',
          progress: curI.hits / tn,
          counter: `${curI.hits}/${tn}`,
        };
      return {
        badge: 'AKSI: KETUK TARGET',
        headline: `${(s.hint || 'KETUK TARGET').toUpperCase()} (${curI.hits}/${tn})`,
        detail: 'Klik atau ketuk objek yang menyala di tengah layar.',
        progress: curI.hits / tn,
        counter: `${curI.hits}/${tn}`,
      };
    }
    if (curI.type === 'multi') {
      const tot = (d.spots && d.spots.length) || 5;
      return {
        badge: 'AKSI: NYALAKAN 5 TARGET',
        headline: `KETUK KELIMA MONOLIT BATU (${curI.hits}/${tot})`,
        detail: 'Klik setiap tiang batu bertanda panah emas satu per satu sampai semua menyala.',
        progress: curI.hits / tot,
        counter: `${curI.hits}/${tot}`,
      };
    }
    if (curI.type === 'hold') {
      if (key === 'act3_scene1')
        return {
          badge: 'AKSI: TAHAN LAYAR',
          headline: `TAHAN KLIK / [SPASI] — SERAP SINYAL LANGIT`,
          detail:
            'Tekan dan tahan mouse, layar, atau tombol [SPASI] sampai cahaya mencapai langit.',
          progress: curI.v,
          counter: `${pct}%`,
        };
      if (key === 'act8_scene1')
        return {
          badge: 'AKSI: TAHAN LAYAR',
          headline: `TAHAN KLIK / [SPASI] — SALURKAN ENERGI`,
          detail: 'Tekan dan tahan di mana saja di layar (atau [SPASI]) hingga Yggdrasil menyala.',
          progress: curI.v,
          counter: `${pct}%`,
        };
      if (key === 'act9_scene1')
        return {
          badge: 'AKSI: TAHAN LAYAR',
          headline: `TAHAN KLIK / [SPASI] — SATUKAN 5 POHON`,
          detail: 'Tekan dan tahan layar (atau [SPASI]) untuk menyatukan harmoni kelima pohon.',
          progress: curI.v,
          counter: `${pct}%`,
        };
      return {
        badge: 'AKSI: TAHAN LAYAR',
        headline: `TAHAN KLIK / [SPASI] (${pct}%)`,
        detail: 'Tekan dan tahan sampai bilah energi penuh.',
        progress: curI.v,
        counter: `${pct}%`,
      };
    }
    if (curI.type === 'rotate') {
      const tgtDeg =
        sc && sc.needleTargetDeg != null
          ? sc.needleTargetDeg
          : Math.round(((d.target || Math.PI / 2) * 180) / Math.PI);
      const curDeg = Math.round(((((curI.ang * 180) / Math.PI) % 360) + 360) % 360);
      const tgtRad = (tgtDeg * Math.PI) / 180,
        onTarget = Math.abs(angDiff(curI.ang, tgtRad)) < 0.1 && curI.touched;
      const degStr = String(curDeg).padStart(3, '0'),
        tgtStr = String(tgtDeg).padStart(3, '0');
      return {
        badge: 'AKSI: PUTAR KOMPAS',
        headline: onTarget
          ? `TAHAN DI ${tgtStr}\u00b0 TIMUR — MENGUNCI ARAH (${pct}%)`
          : `PUTAR JARUM KOMPAS KE ${tgtStr}\u00b0 TIMUR`,
        detail: onTarget
          ? 'Bagus! Pertahankan posisi jarum di huruf T sampai terkunci penuh.'
          : 'Klik dan seret melingkar di atas kompas ke arah kanan (tanda T / 090\u00b0).',
        progress: curI.v,
        counter: `${degStr}\u00b0 / ${tgtStr}\u00b0`,
      };
    }
    if (curI.type === 'drag') {
      if (key === 'act6_scene1')
        return {
          badge: 'AKSI: USAP / SERET',
          headline: `USAP DEBU DARI PRASASTI GIOK`,
          detail:
            'Tekan lalu geser kursor bolak-balik di atas batu giok hingga ukiran rumus jelas.',
          progress: curI.p,
          counter: `${pct}%`,
        };
      if (key === 'act7_scene1')
        return {
          badge: 'AKSI: USAP / SERET',
          headline: `SAPU OMBAK BADAI UNTUK MENENANGKANNYA`,
          detail: 'Tekan lalu seret kursor melintasi gelombang biru di layar hingga badai reda.',
          progress: curI.p,
          counter: `${pct}%`,
        };
      return {
        badge: 'AKSI: USAP / SERET',
        headline: `${(s.hint || 'USAP LAYAR').toUpperCase()}`,
        detail: 'Tekan lalu geser kursor di area yang ditandai.',
        progress: curI.p,
        counter: `${pct}%`,
      };
    }
    return null;
  }
  function drawPixelArrowDown(x, y, pulse) {
    const bob = Math.sin(T * 6.5) * 7;
    const ay = y + bob;
    g.save();
    g.fillStyle = `rgba(10,8,18,0.85)`;
    g.fillRect(x - 10, ay - 26, 20, 16);
    g.fillStyle = `rgba(${CONFIG.c.gold},${0.8 + 0.2 * pulse})`;
    g.fillRect(x - 5, ay - 24, 10, 12);
    g.beginPath();
    g.moveTo(x - 14, ay - 12);
    g.lineTo(x + 14, ay - 12);
    g.lineTo(x, ay + 4);
    g.closePath();
    g.fill();
    g.strokeStyle = '#140c04';
    g.lineWidth = 2;
    g.stroke();
    g.restore();
  }
  function drawInteractGuide() {
    if (!shot || !I || I.done) return;
    const sc = shotCfg(shot),
      d = I.def || {},
      pulse = 0.5 + 0.5 * Math.sin(T * 5),
      key = shot.cfgKey || '';
    if (I.type === 'tap') {
      const tx = sc && sc.seedX != null ? sc.seedX : sc && sc.orbX != null ? sc.orbX : d.x;
      const ty = sc && sc.seedY != null ? sc.seedY : sc && sc.orbY != null ? sc.orbY : d.y;
      const rad = key === 'act2_scene2' ? sc.orbR * 0.52 : 54;
      const drawCue = () => {
        ring(tx, ty, rad + 12 * pulse, CONFIG.c.gold, 0.72, 3);
        ring(tx, ty, rad + 26 + 10 * pulse, CONFIG.c.cyan, 0.35, 2);
        drawPixelArrowDown(tx, ty - rad - 18, pulse);
        txt(
          'KETUK DI SINI',
          tx,
          ty - rad - 54 + Math.sin(T * 6.5) * 7,
          11,
          CONFIG.c.gold,
          'center',
          CONFIG.font.arcade,
          0.95,
        );
      };
      if (key === 'act2_scene2') drawCue();
      else L(1, drawCue);
    } else if (I.type === 'multi') {
      L(1, () => {
        const HS = [250, 290, 330, 290, 250],
          gy = (sc && sc.monolithBaseY) || 560;
        (d.spots || []).forEach((sp, k) => {
          if (I.lit[k]) return;
          const topY = gy - (HS[k] || 260) - 22;
          drawPixelArrowDown(sp.x, topY, pulse);
          ring(sp.x, sp.y, 46 + 8 * pulse, CONFIG.c.gold, 0.45, 2);
        });
      });
    } else if (I.type === 'hold') {
      const cx = 640,
        cy = key === 'act3_scene1' ? 305 : 285,
        r0 = 54;
      g.save();
      ring(cx, cy, r0 + 10 * pulse, CONFIG.c.gold, I.down ? 0.9 : 0.65, 3);
      g.strokeStyle = `rgba(${CONFIG.c.cyan},0.92)`;
      g.lineWidth = 6;
      g.beginPath();
      g.arc(cx, cy, r0 + 16, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(I.v));
      g.stroke();
      g.fillStyle = 'rgba(12,8,22,0.82)';
      g.fillRect(cx - 72, cy - 16, 144, 32);
      g.strokeStyle = `rgba(${CONFIG.c.gold},0.85)`;
      g.lineWidth = 2;
      g.strokeRect(cx - 72, cy - 16, 144, 32);
      txt(
        I.down ? 'MENGISI...' : 'TAHAN KLIK',
        cx,
        cy + 5,
        11,
        I.down ? CONFIG.c.cyan : CONFIG.c.gold,
        'center',
        CONFIG.font.arcade,
        0.96,
      );
      g.restore();
    } else if (I.type === 'rotate') {
      L(1, () => {
        const cx = (sc && sc.compassX) || d.x,
          cy = (sc && sc.compassY) || d.y,
          R = (sc && sc.compassR) || 172;
        const tgtX = cx + R + 38,
          tgtY = cy;
        g.save();
        g.strokeStyle = `rgba(${CONFIG.c.gold},${0.55 + 0.4 * pulse})`;
        g.lineWidth = 3;
        g.strokeRect(tgtX - 24, tgtY - 22, 48, 44);
        drawPixelArrowDown(tgtX, tgtY - 34, pulse);
        txt(
          'TARGET 090\u00b0',
          tgtX,
          tgtY - 70 + Math.sin(T * 6.5) * 7,
          10,
          CONFIG.c.gold,
          'center',
          CONFIG.font.arcade,
          0.95,
        );
        g.restore();
      });
    } else if (I.type === 'drag') {
      if (!I.down) {
        const [rx, ry, rw, rh] = I.rect || [240, 160, 800, 320];
        const cx = rx + rw * 0.5,
          cy = ry + rh * 0.48,
          span = Math.min(260, rw * 0.32);
        const u = (T * 0.85) % 1,
          sx = cx + Math.sin(u * TAU) * span,
          sy = cy + Math.cos(u * TAU * 2) * 28;
        const drawDrag = () => {
          g.save();
          g.setLineDash([8, 8]);
          g.strokeStyle = `rgba(${CONFIG.c.gold},0.65)`;
          g.lineWidth = 3;
          g.beginPath();
          for (let k = 0; k <= 24; k++) {
            const p = k / 24,
              px = cx + Math.sin(p * TAU) * span,
              py = cy + Math.cos(p * TAU * 2) * 28;
            k ? g.lineTo(px, py) : g.moveTo(px, py);
          }
          g.stroke();
          g.setLineDash([]);
          ring(sx, sy, 22 + 5 * pulse, CONFIG.c.cyan, 0.9, 3);
          g.fillStyle = `rgba(${CONFIG.c.gold},0.95)`;
          g.fillRect(sx - 6, sy - 6, 12, 12);
          txt(
            'SERET BOLAK-BALIK',
            cx,
            cy - 58,
            12,
            CONFIG.c.gold,
            'center',
            CONFIG.font.arcade,
            0.92,
          );
          g.restore();
        };
        if (key === 'act6_scene1') L(1, drawDrag);
        else drawDrag();
      }
    }
  }
  function ui() {
    const B = CONFIG.bars,
      bi = E.out(clamp(T - startedAt, 0, 1.4) / 1.4);
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, B * bi);
    g.fillRect(0, H - B * bi, W, B * bi);
    const total = ACTS.length;
    for (let k = 0; k < total; k++) {
      // act pips
      const x = 34 + k * 20,
        y = 28,
        cur = k === ai,
        done = k < ai;
      g.save();
      g.translate(x, y);
      g.rotate(Math.PI / 4);
      g.fillStyle = cur
        ? `rgba(${CONFIG.c.gold},${0.7 + 0.3 * Math.sin(T * 4)})`
        : done
          ? `rgba(${CONFIG.c.gold},.5)`
          : 'rgba(255,255,255,.18)';
      g.fillRect(-4, -4, 8, 8);
      g.restore();
    }
    txt('LEWATI [ESC]', W - 34, 34, 14, '236,232,255', 'right', CONFIG.font.vhs, 0.72, 2);
    if (cardT >= 0 && cardT < 5) {
      // act card
      const a = clamp(cardT / 0.8) * clamp((4.6 - cardT) / 0.8),
        act = ACTS[ai],
        x = 70,
        y = 136;
      g.save();
      g.globalAlpha = a;
      txt(act.tag, x, y, 13, CONFIG.c.gold, 'left', CONFIG.font.arcade, 0.95, 2);
      g.strokeStyle = `rgba(${CONFIG.c.gold},.75)`;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, y + 14);
      g.lineTo(x + 40 + 280 * E.out(clamp(cardT / 1.4)), y + 14);
      g.stroke();
      const ch = Math.floor(act.title.length * clamp((cardT - 0.3) / 1.4));
      txt(act.title.slice(0, ch), x, y + 54, 36, '255,250,235', 'left', CONFIG.font.title, 1, 1);
      g.restore();
    }
    const ls = (shot && shot.lines) || []; // caption (player-controlled, never auto-fades)
    if (phase === 'dialogue' && cap.i < ls.length) {
      const l = ls[cap.i],
        shown = Math.min(l.text.length, Math.floor(cap.t * CONFIG.cps)),
        full = cap.ready || shown >= l.text.length;
      const a = clamp(cap.t / 0.22);
      g.save();
      g.globalAlpha = a;
      const gr = g.createLinearGradient(0, H - 250, 0, H);
      gr.addColorStop(0, 'rgba(0,0,0,0)');
      gr.addColorStop(1, 'rgba(0,0,0,.86)');
      g.fillStyle = gr;
      g.fillRect(0, H - 250, W, 250);
      g.font = `26px ${CONFIG.font.title}`;
      const lines = wrap(l.text, 890),
        shownTxt = l.text.slice(0, shown);
      let done = 0;
      const boxW = 960,
        boxX = (W - boxW) / 2,
        boxH = Math.max(114, 72 + lines.length * 32),
        boxY = H - B - boxH - 10;
      g.fillStyle = 'rgba(12, 9, 20, 0.86)';
      g.fillRect(boxX, boxY, boxW, boxH);
      g.strokeStyle = `rgba(${l.col || CONFIG.c.gold}, 0.72)`;
      g.lineWidth = 2;
      g.strokeRect(boxX, boxY, boxW, boxH);
      txt(
        l.who.toUpperCase(),
        boxX + 22,
        boxY + 26,
        15,
        l.col || CONFIG.c.gold,
        'left',
        CONFIG.font.vhs,
        0.98,
        2,
      );
      txt(
        `${cap.i + 1}/${ls.length}`,
        boxX + boxW - 22,
        boxY + 25,
        14,
        '215,205,180',
        'right',
        CONFIG.font.mono,
        0.8,
      );
      const y0 = boxY + 58;
      lines.forEach((ln, k) => {
        const part = shownTxt.slice(done, done + ln.length + 1).slice(0, Math.max(0, shown - done));
        done += ln.length + 1;
        g.font = `26px ${CONFIG.font.title}`;
        g.textAlign = 'left';
        g.fillStyle = 'rgba(0,0,0,.95)';
        g.fillText(part, boxX + 24, y0 + k * 32 + 2);
        g.fillStyle = 'rgba(252,248,236,.99)';
        g.fillText(part, boxX + 22, y0 + k * 32);
      });
      const isLastLine = cap.i === ls.length - 1;
      const animDur = shotAnimDur(shot);
      const waitingAnim = full && isLastLine && !shot.inter && ts < animDur;
      if (waitingAnim) {
        const prog = clamp(ts / Math.max(0.01, animDur));
        const pw = 250,
          px = boxX + boxW - pw - 16,
          py = boxY + boxH - 28;
        g.fillStyle = 'rgba(20,16,32,0.92)';
        g.fillRect(px, py, pw, 20);
        g.strokeStyle = 'rgba(255,216,74,0.45)';
        g.lineWidth = 1.5;
        g.strokeRect(px, py, pw, 20);
        g.fillStyle = 'rgba(255,216,74,0.28)';
        g.fillRect(px + 2, py + 2, (pw - 4) * prog, 16);
        txt(
          `ADEGAN BERLANGSUNG ${Math.round(prog * 100)}%`,
          px + pw / 2,
          py + 14,
          12,
          '240,224,180',
          'center',
          CONFIG.font.mono,
          0.92,
        );
      } else if (full) {
        const readyToClick =
          cap.revealedAt < 0 ||
          T - cap.revealedAt >= ((CONFIG.pacing && CONFIG.pacing.revealReadGuard) || 0.65);
        const pulse = readyToClick ? 0.68 + 0.32 * Math.sin(T * 5.2) : 0.4;
        const label =
          isLastLine && shot.inter ? 'KLIK / [SPASI] MULAI AKSI >>' : 'KLIK / [SPASI] LANJUT >>';
        const col = isLastLine && shot.inter ? CONFIG.c.cyan : CONFIG.c.gold;
        g.font = `9px ${CONFIG.font.arcade}`;
        const pw = Math.min(boxW - 36, Math.max(240, Math.ceil(g.measureText(label).width) + 28));
        const px = boxX + boxW - pw - 14,
          py = boxY + boxH - 28;
        g.fillStyle = 'rgba(18,12,28,0.96)';
        g.fillRect(px, py, pw, 22);
        g.strokeStyle = `rgba(${col},${pulse})`;
        g.lineWidth = 2;
        g.strokeRect(px, py, pw, 22);
        txt(label, px + pw / 2, py + 15, 9, col, 'center', CONFIG.font.arcade, pulse);
      }
      g.restore();
    } else if (phase === 'interact' && I && !I.done) {
      // prominent step-by-step action guidance banner
      const sc = shotCfg(shot),
        gi = guideInfo(shot, I, sc);
      if (gi) {
        const pulse = 0.74 + 0.26 * Math.sin(T * 4.2);
        const boxW = 940;
        g.save();
        g.font = `15px ${CONFIG.font.vhs}`;
        const detailLines = wrap(gi.detail, boxW - 44);
        const boxH = Math.max(114, 92 + detailLines.length * 22);
        const boxX = (W - boxW) / 2,
          boxY = H - B - boxH - 12;
        g.fillStyle = 'rgba(0,0,0,0.72)';
        g.fillRect(boxX + 4, boxY + 4, boxW, boxH);
        g.fillStyle = 'rgba(16, 11, 24, 0.94)';
        g.fillRect(boxX, boxY, boxW, boxH);
        g.strokeStyle = `rgba(${CONFIG.c.gold},${0.78 + 0.22 * pulse})`;
        g.lineWidth = 3;
        g.strokeRect(boxX, boxY, boxW, boxH);
        g.strokeStyle = 'rgba(122, 91, 32, 0.65)';
        g.lineWidth = 1;
        g.strokeRect(boxX + 5, boxY + 5, boxW - 10, boxH - 10);
        txt(gi.badge, boxX + 20, boxY + 25, 10, CONFIG.c.gold, 'left', CONFIG.font.arcade, 0.98);
        txt(
          gi.counter,
          boxX + boxW - 20,
          boxY + 26,
          17,
          CONFIG.c.cyan,
          'right',
          CONFIG.font.mono,
          0.98,
        );
        g.font = `24px ${CONFIG.font.title}`;
        g.textAlign = 'left';
        g.fillStyle = '#000';
        g.fillText(gi.headline, boxX + 22, boxY + 57);
        g.fillStyle = '#fff8e2';
        g.fillText(gi.headline, boxX + 20, boxY + 55);
        detailLines.forEach((dl, k) => {
          txt(dl, boxX + 20, boxY + 80 + k * 21, 15, '235,220,182', 'left', CONFIG.font.vhs, 0.95);
        });
        const barX = boxX + 20,
          barY = boxY + boxH - 23,
          barW = boxW - 40,
          barH = 13;
        g.fillStyle = '#1b1428';
        g.fillRect(barX, barY, barW, barH);
        g.strokeStyle = 'rgba(255,216,74,0.65)';
        g.lineWidth = 1.5;
        g.strokeRect(barX, barY, barW, barH);
        const fillW = Math.max(0, Math.round((barW - 4) * clamp(gi.progress)));
        if (fillW > 0) {
          g.fillStyle = gi.progress >= 0.95 ? '#59f5d8' : '#ffd84a';
          g.fillRect(barX + 2, barY + 2, fillW, barH - 4);
        }
        g.restore();
      }
    }
  }

  // ------------------------------------------------------------ DOM + loop
  function applyHost() {
    if (!ov) return;
    if (hostEl) {
      ov.style.cssText =
        'position:relative;width:100%;height:100%;background:#000;display:' +
        (active ? 'block' : 'none') +
        ';touch-action:none;user-select:none;-webkit-user-select:none;cursor:pointer;overflow:hidden';
      if (ov.parentNode !== hostEl) hostEl.appendChild(ov);
    } else {
      ov.style.cssText =
        'position:fixed;inset:0;z-index:99999;background:#000;display:' +
        (active ? 'block' : 'none') +
        ';touch-action:none;user-select:none;-webkit-user-select:none;cursor:pointer';
      if (ov.parentNode !== document.body) document.body.appendChild(ov);
    }
  }
  function setHost(el) {
    hostEl = el || null;
    applyHost();
    fit();
  }
  function build() {
    if (ov) return;
    ov = document.createElement('div');
    ov.id = 'cutscene-overlay';
    cv = document.createElement('canvas');
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', 'Cutscene sinematik Mathgic');
    cv.style.cssText =
      'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#000;touch-action:none';
    ov.appendChild(cv);
    applyHost();
    g = cv.getContext('2d'); // one overlay, one canvas, nothing else
    snap = document.createElement('canvas');
    sg = snap.getContext('2d');
    const pos = (e) => {
      const r = cv.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
    };
    cv.addEventListener('pointerdown', (e) => {
      if (!active) return;
      e.preventDefault();
      audioInit();
      if (AC && AC.state === 'suspended') AC.resume();
      const [x, y] = pos(e);
      if (x > W - 190 && y < 60) return skip();
      if (phase === 'dialogue') {
        tapAdvance();
        return;
      }
      if (phase === 'interact' && shot && shot.inter) {
        iDown(x, y);
        try {
          cv.setPointerCapture(e.pointerId);
        } catch (er) {}
      }
    });
    cv.addEventListener('pointermove', (e) => {
      if (!active || phase !== 'interact') return;
      const [x, y] = pos(e);
      iMove(x, y);
    });
    cv.addEventListener('pointerup', () => iUp());
    cv.addEventListener('pointercancel', () => iUp());
    window.addEventListener('keydown', (e) => {
      if (!active) return;
      if (e.key === 'Escape') return skip();
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (phase === 'dialogue') {
          tapAdvance();
          return;
        }
        if (e.key === ' ' && !e.repeat && phase === 'interact' && I && I.type === 'hold') {
          iDown(640, 360);
        }
      }
    });
    window.addEventListener('keyup', (e) => {
      if (!active) return;
      if (e.key === ' ' && phase === 'interact' && I && I.type === 'hold') iUp();
    });
    window.addEventListener('resize', fit);
  }
  function fit() {
    if (!cv) return;
    const bw = hostEl && hostEl.clientWidth ? hostEl.clientWidth : innerWidth;
    const bh = hostEl && hostEl.clientHeight ? hostEl.clientHeight : innerHeight;
    const s = Math.min(bw / W, bh / H);
    q = Math.min(window.devicePixelRatio || 1, 1.5);
    cv.style.width = W * s + 'px';
    cv.style.height = H * s + 'px';
    cv.width = Math.round(W * q);
    cv.height = Math.round(H * q);
    snap.width = cv.width;
    snap.height = cv.height;
  }
  function frame(now) {
    if (!active) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    if (!paused) {
      T += dt;
      update(dt);
    }
    if (active) render();
  }
  function play(sceneId, cb) {
    build();
    ACTS = buildActs();
    onDone = typeof cb === 'function' ? cb : null;
    if (typeof PixelfxCutscene !== 'undefined' && PixelfxCutscene.preload) {
      try {
        PixelfxCutscene.preload();
      } catch (_e) {}
    }
    if (sceneId === 'ending') {
      try {
        preloadEndingTrees();
      } catch (_e) {}
    }
    onlyAct = -1;
    let a = 0;
    if (sceneId === 'ending') {
      const idx = ACTS.findIndex((x) => x.id === 'ending');
      a = idx >= 0 ? idx : ACTS.length - 1;
      onlyAct = a;
    } else {
      const m = /^act(\d+)$/.exec(sceneId || '');
      if (m) {
        a = clamp(+m[1] - 1, 0, ACTS.length - 1);
        onlyAct = a;
      }
    }
    active = true;
    ov.style.display = 'block';
    fit();
    T = 0;
    startedAt = 0;
    fade = 0;
    tr = null;
    flash = 0;
    shake = 0;
    last = performance.now();
    audioInit();
    sfx('chime');
    startShot(a, 0);
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }
  function skip(immediate) {
    if (!active) return;
    sfx('click');
    if (immediate || ending || !raf) return finish();
    ending = true;
    fade = 0;
    setDrone(null);
  }
  function next() {
    if (active && !ending) nextShot();
  }
  function jumpTo(a, s = 0) {
    if (!active) return;
    tr = null;
    startShot(clamp(a, 0, ACTS.length - 1), s);
  }
  function finish() {
    active = false;
    cancelAnimationFrame(raf);
    setDrone(null);
    if (ov) ov.style.display = 'none';
    if (typeof onDone === 'function') {
      const cb = onDone;
      onDone = null;
      cb();
    }
  }

  // =====================================================================
  //  SHARED SCENE PIECES
  // =====================================================================
  const C = CONFIG.c;
  const PIL = [-330, -110, 1390, 1610, 1830].map((x) => ({ x, y: 612 })); // five pillar-lights on the horizon
  function island(x, y, w) {
    const gr = g.createLinearGradient(0, y - 10, 0, y + 50);
    gr.addColorStop(0, '#1a1030');
    gr.addColorStop(1, '#07040f');
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(x, y + 4, w, 36, 0, 0, TAU);
    g.fill();
  }
  function pillarLights(col, a = 1) {
    PIL.forEach((p) => {
      glow(p.x, p.y - 60, 90, col, 0.45 * a);
      g.fillStyle = `rgba(${col},${0.55 * a})`;
      g.fillRect(p.x - 3, p.y - 170, 6, 170);
      g.save();
      g.globalCompositeOperation = 'lighter';
      const gr = g.createLinearGradient(0, p.y - 520, 0, p.y);
      gr.addColorStop(0, `rgba(${col},0)`);
      gr.addColorStop(1, `rgba(${col},${0.22 * a})`);
      g.fillStyle = gr;
      g.fillRect(p.x - 10, p.y - 520, 20, 520);
      g.restore();
    });
  }
  function eye(x, y, open, t, opts) {
    if (open < 0.02) return;
    opts = opts || {};
    const w = opts.w || 270,
      h = (opts.h || 190) * E.io(open),
      R = opts.irisR || 116,
      basePW = opts.pupilW || 9;
    glow(x, y, w * 1.9, C.crimson, 0.35 * open);
    g.save();
    g.beginPath();
    g.moveTo(x - w, y);
    g.quadraticCurveTo(x, y - h * 1.35, x + w, y);
    g.quadraticCurveTo(x, y + h * 1.35, x - w, y);
    g.closePath();
    g.fillStyle = '#12020a';
    g.fill();
    g.clip();
    const gr = g.createRadialGradient(x, y, 8, x, y, R);
    gr.addColorStop(0, '#ffb0b8');
    gr.addColorStop(0.25, '#ff2d4d');
    gr.addColorStop(0.75, '#5a0518');
    gr.addColorStop(1, '#14020a');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, R, 0, TAU);
    g.fill();
    for (const [r, n, sp] of [
      [34, 8, 1],
      [55, 13, -0.8],
      [89, 21, 0.5],
      [110, 34, -0.3],
    ]) {
      // Fibonacci rings of dashes
      g.strokeStyle = 'rgba(255,200,210,.55)';
      g.lineWidth = 1.4;
      for (let k = 0; k < n; k++) {
        const a0 = (k * TAU) / n + t * sp * 0.3;
        g.beginPath();
        g.arc(x, y, (r * R) / 116, a0, a0 + (TAU / n) * 0.55);
        g.stroke();
      }
    }
    const pw = basePW + 5 * Math.sin(t * 2.2),
      ph = R * 1.02 * open;
    g.fillStyle = '#000';
    g.beginPath();
    g.ellipse(x, y, pw, ph, 0, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(255,90,110,.9)';
    g.lineWidth = 2;
    g.stroke();
    g.restore();
    g.strokeStyle = `rgba(${C.crimson},.9)`;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(x - w, y);
    g.quadraticCurveTo(x, y - h * 1.35, x + w, y);
    g.quadraticCurveTo(x, y + h * 1.35, x - w, y);
    g.stroke();
  }
  function crackSegs(seed, x, y, ang, len, depth, out) {
    const n = Math.max(3, Math.floor(len / 16));
    let px = x,
      py = y,
      a = ang;
    for (let i = 0; i < n; i++) {
      a += (hash(seed + i * 3.3) - 0.5) * 0.95;
      const l = (len / n) * (0.7 + hash(seed + i) * 0.6),
        nx = px + Math.cos(a) * l,
        ny = py + Math.sin(a) * l;
      out.push({ x0: px, y0: py, x1: nx, y1: ny, d: depth });
      if (depth < 2 && hash(seed + i * 9.7) > 0.6)
        crackSegs(
          seed * 1.7 + i,
          nx,
          ny,
          a + (hash(seed + i) > 0.5 ? 0.9 : -0.9),
          len * 0.5,
          depth + 1,
          out,
        );
      px = nx;
      py = ny;
    }
  }
  const ORB = { x: 640, y: 350, R: 168 };
  function continentBlob(cx, cy, r, seed) {
    g.beginPath();
    for (let k = 0; k <= 24; k++) {
      const a = (k / 24) * TAU,
        rr = r * (0.7 + 0.5 * hash(seed + Math.floor(k / 2) * 3.1));
      k
        ? g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.8)
        : g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.8);
    }
    g.closePath();
  }
  function buildShards() {
    const out = [],
      rings = [0, 0.34, 0.68, 1],
      counts = [5, 9, 14];
    for (let r = 0; r < 3; r++)
      for (let w = 0; w < counts[r]; w++) {
        const A = (k) =>
            ((k + (hash(r * 17 + (k % counts[r]) * 1.3) - 0.5) * 0.5) / counts[r]) * TAU,
          a0 = A(w),
          a1 = A(w + 1);
        const r0 = rings[r] * ORB.R * (1 + (hash(w + r) - 0.5) * 0.1),
          r1 = rings[r + 1] * ORB.R;
        const pts =
          r === 0
            ? [
                [0, 0],
                [Math.cos(a0) * r1, Math.sin(a0) * r1],
                [Math.cos((a0 + a1) / 2) * r1 * 1.02, Math.sin((a0 + a1) / 2) * r1 * 1.02],
                [Math.cos(a1) * r1, Math.sin(a1) * r1],
              ]
            : [
                [Math.cos(a0) * r0, Math.sin(a0) * r0],
                [Math.cos(a0) * r1, Math.sin(a0) * r1],
                [Math.cos((a0 + a1) / 2) * r1 * 1.03, Math.sin((a0 + a1) / 2) * r1 * 1.03],
                [Math.cos(a1) * r1, Math.sin(a1) * r1],
                [Math.cos(a1) * r0, Math.sin(a1) * r0],
              ];
        const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length,
          cy = pts.reduce((s, p) => s + p[1], 0) / pts.length,
          d = Math.hypot(cx, cy) || 1,
          sp = 120 + hash(r * 5 + w) * 300;
        out.push({
          pts,
          cx,
          cy,
          vx: (cx / d) * sp + (hash(w * 3 + r) - 0.5) * 80,
          vy: (cy / d) * sp - 60 + (hash(w + r * 9) - 0.5) * 80,
          vr: (hash(w * 7 + r) - 0.5) * 3,
        });
      }
    return out;
  }

  // =====================================================================
  //  THE FILM  \u2014  9 acts
  // =====================================================================
  function buildActs() {
    const S = CONFIG.scenes;
    return [
      // ================================================================ ACT I
      {
        tag: 'BABAK I',
        title: 'Asal Mula',
        shots: [
          {
            cfgKey: 'act1_scene1',
            drone: [55, 82.4, 110],
            hint: 'ketuk benih cahaya',
            outro: S.act1_scene1.outro,
            inter: {
              type: 'tap',
              x: S.act1_scene1.seedX,
              y: S.act1_scene1.seedY,
              r: S.act1_scene1.tapR,
              n: S.act1_scene1.tapHits,
            },
            lines: [
              {
                who: 'Pewarta Semesta',
                text: 'Sebelum angka, sebelum gelombang, hanya ada keheningan yang menunggu untuk dihitung.',
              },
              {
                who: 'Pewarta Semesta',
                text: 'Lalu satu titik cahaya berdenyut di dalam gelap \u2014 benih pertama dari Pohon Hayat.',
              },
            ],
            cam: {
              a: S.act1_scene1.camStart,
              b: S.act1_scene1.camEnd,
              ease: S.act1_scene1.camEase,
            },
            camDur: S.act1_scene1.camDur,
            draw(c) {
              const { I } = c,
                v = I.v,
                sc = S.act1_scene1;
              sky(sc.skyTop, sc.skyBot);
              L(0.06, () => stars(11, sc.starCount, sc.starSize));
              L(0.5, () => {
                for (let i = 0; i < sc.moteCount; i++) {
                  const x = 640 + Math.sin(i * GA + T * 0.1) * (60 + i * 13),
                    y = 360 + Math.cos(i * 2.7 + T * 0.13) * (40 + i * 7);
                  g.fillStyle = `rgba(${C.gold},${0.15 + 0.2 * Math.sin(T * 2 + i)})`;
                  g.fillRect(x, y, 2, 2);
                }
              });
              L(1, () => {
                const sx = sc.seedX,
                  sy = sc.seedY,
                  gy = sc.groundY;
                g.save();
                g.translate(sx, gy);
                g.scale(1, 0.2);
                ring(0, 0, 150 + 90 * v, C.gold, 0.1 + 0.18 * v, 3);
                ring(0, 0, 90 + 40 * v, C.gold, 0.12 + 0.1 * v, 2);
                g.restore();
                spiralPath(
                  sx,
                  sy - 2,
                  sc.spiralA + 2 * v,
                  0.3,
                  (0.8 + 3.2 * v) * Math.PI,
                  T * sc.spiralSpeed,
                  0.9,
                );
                g.strokeStyle = `rgba(${C.gold},${0.25 + 0.25 * v})`;
                g.lineWidth = 1.4;
                g.stroke();
                const vit = I.done ? Math.min(0.9, 0.42 + I.doneT * 0.22) : 0.02 + v * 0.4,
                  scT = 0.2 + v * 0.2 + (I.done ? Math.min(0.55, I.doneT * 0.16) : 0);
                if (I.hits > 0) tree(sx, gy, vit, false, scT);
                if (!I.done || I.doneT < 0.4) {
                  const pu =
                    1 + 0.18 * Math.sin(T * 3.4) + (I.hits === 0 ? 0.1 * Math.sin(T * 7) : 0);
                  glow(sx, sy, sc.seedGlowR * pu, C.gold, 0.5);
                  g.fillStyle = `rgba(255,240,190,${I.hits ? 0.5 : 0.98})`;
                  g.beginPath();
                  g.ellipse(sx, sy + 2, 7 * pu, 10 * pu, 0.2, 0, TAU);
                  g.fill();
                }
                pulses(C.gold);
                if (I.hits === 0)
                  ring(
                    sx,
                    sy,
                    46 + 12 * Math.sin(T * 3),
                    C.gold,
                    0.25 + 0.15 * Math.sin(T * 3),
                    1.5,
                  );
              });
            },
          },
          {
            cfgKey: 'act1_scene2',
            drone: [55, 82.4, 110, 165],
            tr: S.act1_scene2.tr,
            min: S.act1_scene2.minDur,
            camDur: S.act1_scene2.camDur,
            cam: {
              a: S.act1_scene2.camStart,
              b: S.act1_scene2.camEnd,
              ease: S.act1_scene2.camEase,
            },
            lines: [
              {
                who: 'Pewarta Semesta',
                text: 'Dari benih itu tumbuhlah Yggdrasil. Setiap cabangnya membelah mengikuti deret yang sama \u2014 satu, satu, dua, tiga, lima, delapan \u2014 seolah semesta menghitung dengan napasnya sendiri.',
              },
              {
                who: 'Pewarta Semesta',
                text: 'Dari mahkotanya mengalir gelombang sinus suci, melintasi langit, menyentuh lima benua, menjaga seluruh samudra tetap selaras.',
              },
            ],
            draw(c) {
              const sc = S.act1_scene2;
              sky(sc.skyTop, sc.skyBot, sc.skyMid);
              L(0.04, () => stars(3, sc.starCount, sc.starSize));
              L(0.12, () => aurora(sc.auroraY, sc.auroraAmp, C.violet, C.cyan, sc.auroraAlpha));
              L(0.3, () => ridge(1.2, sc.ridgeBase, sc.ridgeAmp, sc.ridgeCol));
              L(0.7, () => {
                seaFromPreset(sc);
                pillarLights(C.cyan, sc.pillarAlpha);
                fxPix('sunburst', 640, 345, 2.3, T, { alpha: sc.sunburstAlpha, additive: true });
              });
              L(0.85, () => {
                ribbons(640, 360, sc.ribbonReach, sc.ribbonAlpha);
                fxPix('blossomMotes', 360, 340, 2.2, T, { alpha: 0.65, additive: true });
                fxPix('blossomMotes', 920, 340, 2.2, T + 1.5, { alpha: 0.65, additive: true });
              });
              L(1, () => {
                island(640, sc.seaBase, sc.islandW);
                fxPix('runeCircle', 640, sc.seaBase, 1.65, T, {
                  alpha: sc.runeAlpha,
                  additive: true,
                });
                tree(640, sc.seaBase, 1, false, sc.treeScale, {
                  key: 'cs_act1_born',
                  smooth: false,
                  cache: true,
                  island: 0,
                });
              });
            },
          },
        ],
      },
      // ================================================================ ACT II
      {
        tag: 'BABAK II',
        title: 'Kekacauan',
        shots: [
          {
            cfgKey: 'act2_scene1',
            drone: [49, 51.5, 73],
            min: S.act2_scene1.minDur,
            camDur: S.act2_scene1.camDur,
            tr: S.act2_scene1.tr,
            cam: {
              a: S.act2_scene1.camStart,
              b: S.act2_scene1.camEnd,
              ease: S.act2_scene1.camEase,
            },
            lines: [
              {
                who: 'Gemuruh Anomali',
                col: C.crimson,
                text: 'Lalu langit retak. Sesuatu yang tidak memiliki frekuensi membuka matanya.',
              },
              {
                who: 'Gemuruh Anomali',
                col: C.crimson,
                text: 'Ia menyerap resonansi kelima pohon, satu demi satu, hingga gelombang suci terputus menjadi bising.',
              },
              {
                who: 'Gemuruh Anomali',
                col: C.crimson,
                text: 'Daun-daun Yggdrasil memucat. Abu turun seperti salju di tanah yang kehilangan nada.',
              },
            ],
            onStart() {
              setTimeout(() => {
                if (active && shot && shot.drone) boom();
              }, 2200);
            },
            draw(c) {
              const t = c.t,
                sc = S.act2_scene1,
                k = clamp((t - 3) / 12);
              if (t > sc.shakeTime && t < sc.shakeTime + 0.1) shake = sc.shakeAmp;
              sky(sc.skyTop, sc.skyBot, sc.skyMid);
              L(0.04, () => stars(5, sc.starCount, sc.starSize, sc.starTwinkle));
              L(0.12, () =>
                aurora(sc.auroraY, sc.auroraAmp, C.crimson, '110,20,120', sc.auroraAlpha, 2),
              );
              L(0.3, () => ridge(2, sc.ridgeBase, sc.ridgeAmp, sc.ridgeCol));
              L(0.7, () => {
                seaFromPreset(sc);
                pillarLights(C.crimson, Math.max(0, sc.pillarAlpha - k * 0.55));
                for (let i = 0; i < PIL.length; i++)
                  for (let m = 0; m < 12; m++) {
                    const u = (m / 12 + T * 0.22 + i * 0.17) % 1,
                      p = PIL[i],
                      x = lerp(p.x, sc.eyeX, u),
                      y =
                        lerp(p.y - 170, sc.eyeY - 70, u) -
                        Math.sin(u * Math.PI) * 120 * (i % 2 ? 1 : -1) * 0.5;
                    g.fillStyle = `rgba(${C.crimson},${0.7 * Math.sin(u * Math.PI) * clamp((t - 2.5) / 2)})`;
                    g.fillRect(x - 1.5, y - 1.5, 3, 3);
                  }
              });
              L(1, () => {
                island(640, sc.seaBase, sc.islandW);
                tree(640, sc.seaBase, lerp(1, 0.06, E.io(k)), false, sc.treeScale);
              });
              L(0.45, () =>
                eye(sc.eyeX, sc.eyeY, clamp((t - sc.eyeOpenDelay) / sc.eyeOpenDur), T, {
                  w: sc.eyeW,
                  h: sc.eyeH,
                  irisR: sc.eyeIrisR,
                  pupilW: sc.eyePupilW,
                }),
              );
              if (t > 3.2) {
                const f = Math.floor(t * sc.boltRate),
                  ph = (t * sc.boltRate) % 1;
                if (hash(f * 3.3) > 0.45 && ph < 0.2) {
                  const p = PIL[Math.floor(hash(f) * 5)];
                  L(0.5, () =>
                    bolt(
                      sc.eyeX + (hash(f + 1) - 0.5) * 200,
                      sc.eyeY + 70,
                      p.x,
                      p.y - 100,
                      f * 13,
                      2.4,
                      '255,200,215',
                      sc.boltJag,
                    ),
                  );
                  if (ph < 0.03) flash = Math.max(flash, 0.35);
                }
              }
            },
          },
          {
            cfgKey: 'act2_scene2',
            drone: [49, 51.5, 98],
            hint: 'ketuk kristal itu',
            outro: S.act2_scene2.outro,
            tr: S.act2_scene2.tr,
            inter: {
              type: 'tap',
              x: S.act2_scene2.orbX,
              y: S.act2_scene2.orbY,
              r: S.act2_scene2.orbR + 40,
              n: S.act2_scene2.tapHits,
            },
            lines: [
              {
                who: 'Gemuruh Anomali',
                col: C.crimson,
                text: 'Kristal Frekuensi \u2014 satu-satunya yang menyatukan dunia \u2014 kini menahan retakan terakhirnya.',
              },
              {
                who: 'Gemuruh Anomali',
                col: C.crimson,
                text: 'Setiap sentuhan membuatnya bergetar lebih dalam\u2026 sampai tak ada lagi yang bisa menahannya.',
              },
            ],
            onHit(I, x, y) {
              const sc = S.act2_scene2,
                ox = sc.orbX,
                oy = sc.orbY,
                oR = sc.orbR;
              I.cracks = I.cracks || [];
              const a0 = Math.atan2(y - oy, x - ox),
                px = clamp(x, ox - oR * 0.7, ox + oR * 0.7),
                py = clamp(y, oy - oR * 0.7, oy + oR * 0.7),
                segs = [];
              for (let k = 0; k < 3 + I.hits; k++)
                crackSegs(
                  I.hits * 31 + k * 7,
                  px,
                  py,
                  a0 + (k - 1) * 1.7 + (hash(k + I.hits) - 0.5),
                  oR * (0.7 + 0.3 * hash(k * 3 + I.hits)),
                  0,
                  segs,
                );
              I.cracks.push({ t: T, segs });
            },
            draw(c) {
              const { I } = c,
                v = I.v,
                sc = S.act2_scene2;
              sky(sc.skyTop, sc.skyBot, sc.skyMid);
              L(0.06, () => stars(21, sc.starCount, sc.starSize, sc.starTwinkle));
              L(0.3, () => {
                glow(640, 360, 700, C.crimson, 0.1 + 0.25 * v);
              });
              if (!I.done) {
                const jit = v * sc.orbJitter,
                  ox = (Math.random() - 0.5) * jit,
                  oy = Math.sin(T * 1.3) * 8 + (Math.random() - 0.5) * jit,
                  X = sc.orbX + ox,
                  Y = sc.orbY + oy,
                  R = sc.orbR;
                glow(X, Y, R * 2.2, C.cyan, sc.orbGlowAlpha);
                glow(X, Y, R * 1.5, C.crimson, 0.12 + 0.5 * v);
                g.save();
                g.beginPath();
                g.arc(X, Y, R, 0, TAU);
                g.clip();
                const body = g.createRadialGradient(X - R * 0.4, Y - R * 0.5, 10, X, Y, R);
                body.addColorStop(0, 'rgba(210,245,255,.5)');
                body.addColorStop(0.6, 'rgba(60,110,190,.22)');
                body.addColorStop(1, 'rgba(10,20,50,.55)');
                g.fillStyle = body;
                g.fillRect(X - R, Y - R, R * 2, R * 2);
                g.globalCompositeOperation = 'lighter';
                for (let j = 0; j < 3; j++) {
                  g.strokeStyle = `rgba(${j === 1 ? C.cyan : C.gold},.7)`;
                  g.lineWidth = 1.8;
                  g.beginPath();
                  for (let x = -R; x <= R; x += 5) {
                    const y =
                      Math.sin(x * 0.05 - T * 3 + j) * (sc.orbWaveAmp - j * 5) * (1 - v) +
                      (hash(x + j + Math.floor(T * 14)) - 0.5) * 60 * v * v;
                    x === -R
                      ? g.moveTo(X + x, Y + y + (j - 1) * 24)
                      : g.lineTo(X + x, Y + y + (j - 1) * 24);
                  }
                  g.stroke();
                }
                for (let k = 0; k < 5; k++) {
                  const a = -Math.PI / 2 + (k * TAU) / 5;
                  g.fillStyle = `rgba(${C.gold},.35)`;
                  continentBlob(
                    X + Math.cos(a) * R * 0.46,
                    Y + Math.sin(a) * R * 0.46,
                    R * 0.12,
                    k * 9,
                  );
                  g.fill();
                }
                for (const ck of I.cracks || []) {
                  const p = clamp((T - ck.t) * 2.6),
                    nSeg = Math.floor(p * ck.segs.length);
                  ck.segs.slice(0, nSeg).forEach((s) => {
                    g.strokeStyle = `rgba(${s.d ? '200,230,255' : '255,255,255'},${0.9 - s.d * 0.25})`;
                    g.lineWidth = 2.4 - s.d * 0.7;
                    g.beginPath();
                    g.moveTo(s.x0 + ox, s.y0 + oy);
                    g.lineTo(s.x1 + ox, s.y1 + oy);
                    g.stroke();
                    g.strokeStyle = `rgba(${C.crimson},.35)`;
                    g.lineWidth = 7 - s.d * 2;
                    g.stroke();
                  });
                }
                g.restore();
                g.strokeStyle = 'rgba(200,240,255,.55)';
                g.lineWidth = 2;
                g.beginPath();
                g.arc(X, Y, R, 0, TAU);
                g.stroke();
                g.strokeStyle = 'rgba(255,255,255,.45)';
                g.lineWidth = 5;
                g.beginPath();
                g.arc(X, Y, R - 14, Math.PI * 1.1, Math.PI * 1.45);
                g.stroke();
                pulses(C.cyan);
              } else {
                const d = I.doneT;
                if (!I.shards) I.shards = buildShards();
                const k = clamp(d / 3);
                glow(sc.orbX, sc.orbY + 10, 600 * (1 + d), C.crimson, 0.5 * (1 - k));
                for (let r = 0; r < 3; r++)
                  ring(
                    sc.orbX,
                    sc.orbY + 10,
                    d * (320 + r * 160),
                    '255,230,230',
                    clamp(0.8 - d * 0.4 - r * 0.1),
                    3 - r,
                  );
                for (const s of I.shards) {
                  g.save();
                  g.translate(
                    sc.orbX + s.cx + s.vx * d,
                    sc.orbY + 10 + s.cy + s.vy * d + sc.shardGravity * d * d,
                  );
                  g.rotate(s.vr * d);
                  g.beginPath();
                  s.pts.forEach((p, i) =>
                    i ? g.lineTo(p[0] - s.cx, p[1] - s.cy) : g.moveTo(p[0] - s.cx, p[1] - s.cy),
                  );
                  g.closePath();
                  g.fillStyle = `rgba(150,210,255,${0.28 * (1 - k * 0.8)})`;
                  g.fill();
                  g.strokeStyle = `rgba(255,255,255,${0.8 * (1 - k)})`;
                  g.lineWidth = 1.4;
                  g.stroke();
                  g.restore();
                }
                for (let k5 = 0; k5 < 5; k5++) {
                  const a = -Math.PI / 2 + (k5 * TAU) / 5,
                    e = E.out(clamp(d / 3.5)),
                    x = sc.orbX + Math.cos(a) * (78 + 520 * e),
                    y = sc.orbY + 10 + Math.sin(a) * (78 + 300 * e);
                  g.save();
                  g.globalAlpha = clamp(1.4 - d * 0.3);
                  glow(x, y, 60 + 40 * e, C.gold, 0.35);
                  g.fillStyle = `rgba(${C.gold},.9)`;
                  continentBlob(x, y, 20 + 22 * e, k5 * 9);
                  g.fill();
                  g.restore();
                }
              }
            },
          },
        ],
      },
      // ================================================================ ACT III
      {
        tag: 'BABAK III',
        title: 'Panggilan Takdir',
        shots: [
          {
            cfgKey: 'act3_scene1',
            drone: [65.4, 98, 131],
            hint: 'tahan layar \u2014 dengarkan langit',
            outro: S.act3_scene1.outro,
            inter: {
              type: 'hold',
              x: 640,
              y: 360,
              r: 5000,
              time: S.act3_scene1.holdTime,
              decay: 0.22,
            },
            tr: S.act3_scene1.tr,
            lines: [
              {
                who: 'Arjuna Aksara',
                text: 'Di tepi pantai berpasir emas, aku terbangun. Tak ada nama, hanya sebatang tongkat dan gema sebuah rumus.',
              },
              {
                who: 'Arjuna Aksara',
                text: 'Langit masih menyimpan sinyal terakhirnya\u2026 jika aku mau mendengarnya.',
              },
            ],
            cam: {
              a: S.act3_scene1.camStart,
              b: S.act3_scene1.camEnd,
              ease: S.act3_scene1.camEase,
            },
            camDur: S.act3_scene1.camDur,
            draw(c) {
              const { I } = c,
                v = I.v,
                sc = S.act3_scene1,
                ST = { x: sc.staffX, y: sc.staffY };
              sky(
                `rgb(${lerp(10, 24, v) | 0},${lerp(14, 20, v) | 0},${lerp(40, 60, v) | 0})`,
                sc.skyBot,
                `rgb(${lerp(70, 120, v) | 0},${lerp(50, 60, v) | 0},${lerp(120, 130, v) | 0})`,
              );
              L(0.05, () => stars(7, sc.starCount, sc.starSize));
              L(0.15, () => glow(sc.sunX, sc.sunY + 1, 700, '255,170,90', 0.5));
              L(0.2, () => {
                g.fillStyle = 'rgba(255,230,180,.95)';
                g.beginPath();
                g.arc(sc.sunX, sc.sunY, sc.sunR, 0, TAU);
                g.fill();
                glow(sc.sunX, sc.sunY, sc.sunGlowR, '255,200,120', 0.7);
              });
              L(0.4, () => ridge(4, sc.ridgeBase, sc.ridgeAmp, sc.ridgeCol));
              L(0.8, () => {
                seaFromPreset(sc);
              });
              L(1, () => {
                const sy = sc.shoreY - 5;
                const sg2 = g.createLinearGradient(0, sy, 0, 740);
                sg2.addColorStop(0, '#d9a864');
                sg2.addColorStop(1, '#8a5a38');
                g.fillStyle = sg2;
                g.beginPath();
                g.moveTo(-200, sy + 12);
                for (let x = -200; x <= 1500; x += 20)
                  g.lineTo(x, sy + 8 + Math.sin(x * 0.009) * 9 + Math.sin(x * 0.03) * 3);
                g.lineTo(1500, 800);
                g.lineTo(-200, 800);
                g.fill();
                shoreWave(sc.shoreY);
                figure(sc.heroX, sc.heroY, sc.heroScale, 'lie', T);
                g.strokeStyle = 'rgba(30,20,50,.9)';
                g.lineWidth = 3;
                g.lineCap = 'round';
                g.beginPath();
                g.moveTo(sc.heroX + 118, sc.heroY + 2);
                g.lineTo(ST.x, ST.y);
                g.stroke();
                if (v > 0.05)
                  fxPix('healLotus', ST.x, ST.y + 4, 1.35, T, { alpha: 0.85 * v, additive: true });
                g.save();
                g.globalCompositeOperation = 'lighter';
                glow(ST.x, ST.y, 30 + 120 * v, C.gold, 0.25 + 0.75 * v);
                g.restore();
                if (v > 0.02) {
                  g.save();
                  g.globalCompositeOperation = 'lighter';
                  const len = (ST.y + 80) * Math.min(1, v * 1.6),
                    wTop = 6 + sc.beamTopW * v,
                    wBot = 4 + sc.beamBotW * v;
                  const gr = g.createLinearGradient(0, ST.y - len, 0, ST.y);
                  gr.addColorStop(0, `rgba(${C.cyan},0)`);
                  gr.addColorStop(0.5, `rgba(${C.cyan},${0.25 * v})`);
                  gr.addColorStop(1, `rgba(${C.gold},${0.8 * v})`);
                  g.fillStyle = gr;
                  g.beginPath();
                  g.moveTo(ST.x - wTop, ST.y - len);
                  g.lineTo(ST.x + wTop, ST.y - len);
                  g.lineTo(ST.x + wBot, ST.y);
                  g.lineTo(ST.x - wBot, ST.y);
                  g.fill();
                  for (let m = 0; m < 26; m++) {
                    const u = (m / 26 + T * 0.5) % 1;
                    g.fillStyle = `rgba(255,255,255,${0.7 * v * Math.sin(u * Math.PI)})`;
                    g.fillRect(
                      ST.x + Math.sin(m * 7.3) * wBot * (1 - u) * 2 - 1,
                      ST.y - u * len,
                      2,
                      6,
                    );
                  }
                  for (let j = 0; j < 3; j++) {
                    g.strokeStyle = `rgba(${j ? C.cyan : C.gold},${0.8 * v})`;
                    g.lineWidth = 1.5;
                    g.beginPath();
                    for (let k = 0; k <= 60; k++) {
                      const a = (k / 60) * TAU * 2,
                        rr = 26 + j * 12 + 10 * v;
                      const x = ST.x + Math.cos(a + T * (1 + j * 0.4)) * rr,
                        y =
                          ST.y -
                          6 +
                          Math.sin(a * 1 + T * (1 + j * 0.4)) * rr * 0.35 +
                          Math.sin(a * 3 + T * 2) * 5 * v;
                      k ? g.lineTo(x, y) : g.moveTo(x, y);
                    }
                    g.stroke();
                  }
                  g.restore();
                }
                if (I.down && !I.done) glow(c.I.x, c.I.y, 60, C.gold, 0.25);
              });
            },
          },
          {
            cfgKey: 'act3_scene2',
            drone: [65.4, 98, 131, 196],
            min: S.act3_scene2.minDur,
            camDur: S.act3_scene2.camDur,
            tr: S.act3_scene2.tr,
            cam: {
              a: S.act3_scene2.camStart,
              b: S.act3_scene2.camEnd,
              ease: S.act3_scene2.camEase,
            },
            lines: [
              {
                who: 'Arjuna Aksara',
                text: 'Cahaya itu mengalir ke tongkat pusakaku, dan tiba-tiba aku mengerti: sudut, rasio, gelombang \u2014 semuanya bahasa Yggdrasil.',
              },
              {
                who: 'Arjuna Aksara',
                text: 'Takdirku jelas. Lima pohon telah padam, dan hanya seorang sarjana yang dapat menyalakannya kembali.',
              },
            ],
            draw(c) {
              const t = c.t,
                sc = S.act3_scene2;
              sky(sc.skyTop, sc.skyBot, sc.skyMid);
              L(0.05, () => stars(7, sc.starCount, sc.starSize));
              L(0.15, () => {
                glow(sc.sunX, sc.sunY + 10, 800, '255,190,110', 0.7);
                fxPix('sunburst', sc.sunX, sc.sunY, 2.0, T, {
                  alpha: sc.sunburstAlpha,
                  additive: true,
                });
                g.fillStyle = 'rgba(255,238,200,.95)';
                g.beginPath();
                g.arc(sc.sunX, sc.sunY, sc.sunR, 0, TAU);
                g.fill();
              });
              L(0.4, () => ridge(4, sc.ridgeBase, sc.ridgeAmp, sc.ridgeCol));
              L(0.8, () => seaFromPreset(sc));
              L(1, () => {
                g.fillStyle = '#b88850';
                g.beginPath();
                g.moveTo(-300, 560);
                for (let x = -300; x <= 1500; x += 20) g.lineTo(x, 556 + Math.sin(x * 0.009) * 9);
                g.lineTo(1500, 900);
                g.lineTo(-300, 900);
                g.fill();
                const sg = clamp((t - 1) / 3),
                  HX = sc.heroX,
                  HY = sc.heroY,
                  HS = sc.heroScale,
                  orb = heroOrb(HX, HY, HS);
                fxPix('runeCircle', HX, HY + 2, 1.15, T, { alpha: 0.45 * sg, additive: true });
                figure(HX, HY, HS, 'stand', T, sg);
                fxPix('healLotus', HX, HY + 2, 1.9, T, { alpha: 0.35 + 0.55 * sg, additive: true });
                g.save();
                g.globalCompositeOperation = 'lighter';
                glow(orb.x, orb.y, 40 + 50 * sg, C.gold, 0.35 + 0.5 * sg);
                ['sin \u03b8', 'cos \u03b8', 'tan \u03b8', 'a/sin A', 'r = 1', '\u03c0/2'].forEach(
                  (s, i) => {
                    const u = (T * 0.12 + i / 6) % 1,
                      a = i * 1.1 + T * 0.5;
                    txt(
                      s,
                      orb.x + Math.cos(a) * (50 + u * 130),
                      orb.y - u * 190 + Math.sin(a) * 20,
                      18,
                      i % 2 ? C.cyan : C.gold,
                      'center',
                      CONFIG.font.mono,
                      Math.sin(u * Math.PI) * sc.formulaAlpha * sg,
                    );
                  },
                );
                g.restore();
              });
            },
          },
        ],
      },
      // ================================================================ ACT IV
      {
        tag: 'BABAK IV',
        title: 'Kompas Bintang',
        shots: [
          {
            cfgKey: 'act4_scene1',
            drone: [73.4, 110, 146.8],
            hint: 'seret untuk memutar jarum ke 090\u00b0',
            outro: S.act4_scene1.outro,
            tr: S.act4_scene1.tr,
            inter: {
              type: 'rotate',
              x: S.act4_scene1.compassX,
              y: S.act4_scene1.compassY,
              target: (S.act4_scene1.needleTargetDeg * Math.PI) / 180,
              start: 4.2,
            },
            lines: [
              {
                who: 'Panduan Kartografi',
                text: 'Peta pelayaran kuno terbentang di dalam astrolabe. Jarumnya gelisah, mencari arah yang benar.',
              },
              {
                who: 'Panduan Kartografi',
                text: 'Putar cincinnya. Lembah Rasio menantimu di timur \u2014 tepat sembilan puluh derajat dari utara.',
              },
            ],
            cam: {
              a: S.act4_scene1.camStart,
              b: S.act4_scene1.camEnd,
              ease: S.act4_scene1.camEase,
            },
            camDur: S.act4_scene1.camDur,
            draw(c) {
              const { I } = c,
                v = I.v,
                sc = S.act4_scene1,
                X = sc.compassX,
                Y = sc.compassY,
                R = sc.compassR;
              sky(sc.skyTop, sc.skyBot);
              L(0.05, () => stars(31, sc.starCount, sc.starSize));
              L(1, () => {
                glow(X, Y, 360, C.cyan, 0.08 + sc.compassGlow * v);
                g.save();
                g.translate(X, Y);
                ring(0, 0, R, C.gold, 0.8, 2.2);
                ring(0, 0, R - 12, C.gold, 0.35, 1);
                ring(0, 0, R - 56, C.cyan, 0.25, 1);
                for (let k = 0; k < 72; k++) {
                  const a = (k * TAU) / 72 - Math.PI / 2,
                    big = k % 6 === 0,
                    r0 = R - (big ? 21 : 11);
                  g.strokeStyle = `rgba(${C.gold},${big ? 0.9 : 0.45})`;
                  g.lineWidth = big ? 1.6 : 1;
                  g.beginPath();
                  g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
                  g.lineTo(Math.cos(a) * (R - 2), Math.sin(a) * (R - 2));
                  g.stroke();
                  if (k % 9 === 0) {
                    const l = String(k * 5).padStart(3, '0');
                    txt(
                      l,
                      Math.cos(a) * (R + 18),
                      Math.sin(a) * (R + 18) + 4,
                      10,
                      C.gold,
                      'center',
                      CONFIG.font.mono,
                      0.72,
                    );
                  }
                }
                [
                  ['U', 0],
                  ['T', 90],
                  ['S', 180],
                  ['B', 270],
                ].forEach(([s, d]) => {
                  const a = ((d - 90) * Math.PI) / 180;
                  txt(
                    s,
                    Math.cos(a) * (R + 38),
                    Math.sin(a) * (R + 38) + 7,
                    18,
                    d === 90 ? '255,255,255' : C.gold,
                    'center',
                    CONFIG.font.serif,
                    d === 90 ? 0.5 + 0.5 * Math.sin(T * 4) * (1 - v) + v : 0.92,
                  );
                });
                g.save();
                g.rotate(T * 0.03);
                for (let i = 0; i < sc.innerStarCount; i++) {
                  const a = hash(i * 3) * TAU,
                    r = 26 + hash(i * 7) * (R - 76),
                    x = Math.cos(a) * r,
                    y = Math.sin(a) * r;
                  g.fillStyle = `rgba(${C.cyan},${0.4 + 0.4 * Math.sin(T * 2 + i)})`;
                  g.fillRect(x - 1.5, y - 1.5, 3, 3);
                  if (i % 3 === 0) {
                    const a2 = hash(i * 3 + 9) * TAU,
                      r2 = 26 + hash(i * 7 + 5) * (R - 76);
                    g.strokeStyle = `rgba(${C.cyan},.12)`;
                    g.lineWidth = 1;
                    g.beginPath();
                    g.moveTo(x, y);
                    g.lineTo(Math.cos(a2) * r2, Math.sin(a2) * r2);
                    g.stroke();
                  }
                }
                g.restore();
                for (let k = 0; k < 8; k++) {
                  const a = (k * Math.PI) / 4 - Math.PI / 2,
                    L1 = k % 2 ? (R - 60) / PHI : R - 60,
                    w = k % 2 ? 8 : 13;
                  g.fillStyle = `rgba(${C.gold},${k % 2 ? 0.22 : 0.38})`;
                  g.beginPath();
                  g.moveTo(Math.cos(a) * L1, Math.sin(a) * L1);
                  g.lineTo(Math.cos(a + 1.5708) * w, Math.sin(a + 1.5708) * w);
                  g.lineTo(0, 0);
                  g.lineTo(Math.cos(a - 1.5708) * w, Math.sin(a - 1.5708) * w);
                  g.closePath();
                  g.fill();
                }
                const tgt = (sc.needleTargetDeg * Math.PI) / 180 - Math.PI / 2;
                g.save();
                g.rotate(tgt);
                g.strokeStyle = `rgba(${C.gold},${0.35 + 0.35 * Math.sin(T * 5) + v * 0.5})`;
                g.lineWidth = 2;
                g.setLineDash([6, 8]);
                g.beginPath();
                g.moveTo(R * 0.35, 0);
                g.lineTo(R + 26, 0);
                g.stroke();
                g.setLineDash([]);
                g.restore();
                const na = I.ang - Math.PI / 2,
                  nl = R - 34;
                g.save();
                g.rotate(na);
                g.shadowColor = `rgba(${C.gold},.9)`;
                g.shadowBlur = 14 + 20 * v;
                g.fillStyle = `rgba(${C.gold},1)`;
                g.beginPath();
                g.moveTo(nl, 0);
                g.lineTo(0, 8);
                g.lineTo(-nl * 0.25, 0);
                g.lineTo(0, -8);
                g.closePath();
                g.fill();
                g.fillStyle = '#e8e4ff';
                g.beginPath();
                g.moveTo(-nl * 0.5, 0);
                g.lineTo(0, 5);
                g.lineTo(0, -5);
                g.closePath();
                g.fill();
                g.restore();
                g.fillStyle = '#0a1626';
                g.beginPath();
                g.arc(0, 0, 10, 0, TAU);
                g.fill();
                ring(0, 0, 10, C.gold, 1, 2);
                if (v > 0) {
                  ring(0, 0, R + 4, C.gold, v * 0.9, 5 + 8 * v);
                }
                const deg = ((((I.ang * 180) / Math.PI) % 360) + 360) % 360;
                txt(
                  String(Math.round(deg)).padStart(3, '0') + '\u00b0',
                  0,
                  54,
                  24,
                  I.done ? C.gold : '236,232,255',
                  'center',
                  CONFIG.font.mono,
                  0.9,
                  4,
                );
                g.restore();
                if (I.done) {
                  const d = I.doneT,
                    e = E.out(clamp(d / 1.6));
                  g.save();
                  g.globalCompositeOperation = 'lighter';
                  const gr = g.createLinearGradient(X, 0, X + 700 * e, 0);
                  gr.addColorStop(0, `rgba(${C.gold},.7)`);
                  gr.addColorStop(1, `rgba(${C.gold},0)`);
                  g.fillStyle = gr;
                  g.fillRect(X, Y - 3 - 10 * (1 - e), 700 * e, 6);
                  glow(X + 600 * e, Y, 90, C.gold, 0.5 * e);
                  g.restore();
                }
              });
            },
          },
          {
            cfgKey: 'act4_scene2',
            drone: [73.4, 110, 146.8, 220],
            min: S.act4_scene2.minDur,
            camDur: S.act4_scene2.camDur,
            tr: S.act4_scene2.tr,
            cam: {
              a: S.act4_scene2.camStart,
              b: S.act4_scene2.camEnd,
              ease: S.act4_scene2.camEase,
            },
            lines: [
              {
                who: 'Pewarta Semesta',
                text: 'Arjuna menarik layar. Di bawah rasi yang sama dengan yang dulu dipakai para pelaut-sarjana, perahu kecilnya membelah samudra.',
              },
              {
                who: 'Pewarta Semesta',
                text: 'Setiap bintang adalah titik koordinat. Setiap ombak, sebuah fungsi yang belum terselesaikan.',
              },
            ],
            draw(c) {
              const t = c.t,
                cx = cam.x,
                sc = S.act4_scene2;
              sky(sc.skyTop, sc.skyBot, sc.skyMid);
              L(0.05, () => stars(41, sc.starCount, sc.starSize));
              L(0.08, () => {
                const pts = [];
                for (let i = 0; i < 9; i++)
                  pts.push([
                    300 + i * 190 + Math.sin(i * 2.3) * 40,
                    120 + Math.sin(i * 1.9) * 80 + i * 8,
                  ]);
                const k = clamp((t - 0.8) / 8);
                lineDraw(pts, k, C.cyan, 1.2, sc.constellationAlpha);
                pts.forEach((p, i) => {
                  const on = clamp(k * 8 - i);
                  if (on > 0) glow(p[0], p[1], 14 + 8 * on, C.cyan, 0.75 * on);
                });
              });
              L(0.12, () =>
                aurora(sc.auroraY, sc.auroraAmp, '0,200,180', C.violet, sc.auroraAlpha, 2),
              );
              L(0.3, () => {
                ridge(8, sc.ridgeBase, sc.ridgeAmp, sc.ridgeCol);
                glow(1900, 500, 220, C.gold, 0.8);
                txt(
                  'X',
                  1900,
                  460,
                  70,
                  C.gold,
                  'center',
                  CONFIG.font.serif,
                  0.5 + 0.3 * Math.sin(T * 2),
                );
              });
              L(0.75, () => seaFromPreset(sc, cx + sc.seaGlintOffset));
              L(1, () => {
                const sx = cx - 40,
                  sn = Math.max(1, Math.round(sc.sonarCount));
                for (let n = 0; n < sn; n++) {
                  const u = (T * 0.4 + n / sn) % 1;
                  g.strokeStyle = `rgba(${C.gold},${(1 - u) * 0.34})`;
                  g.lineWidth = 0.5 + 1.4 * (1 - u);
                  g.beginPath();
                  g.ellipse(sx + 10, sc.shipY + 18, 40 + u * 360, (40 + u * 360) * 0.15, 0, 0, TAU);
                  g.stroke();
                }
                g.save();
                g.setLineDash([3, 14]);
                g.strokeStyle = `rgba(${C.gold},.6)`;
                g.lineWidth = 2;
                g.beginPath();
                g.moveTo(sx + 110, sc.shipY + 12);
                g.quadraticCurveTo(sx + 600, sc.shipY - 8, sx + 1400, sc.shipY + 4);
                g.stroke();
                g.restore();
                ship(sx, sc.shipY, sc.shipScale, T);
                figure(
                  sx + 28,
                  sc.shipY - 8 + Math.sin(T * CONFIG.ship.bobSpeed) * 6,
                  sc.heroScale,
                  'stand',
                  T,
                  0.6,
                );
              });
            },
          },
        ],
      },
      // ================================================================ ACT V
      {
        tag: 'BABAK V',
        title: 'Lima Monolit',
        shots: [
          {
            cfgKey: 'act5_scene1',
            drone: [55, 82.4, 123.5],
            hint: 'ketuk tiap monolit untuk menyalakannya',
            outro: S.act5_scene1.outro,
            tr: S.act5_scene1.tr,
            inter: {
              type: 'multi',
              spots: [260, 450, 640, 830, 1020].map((x) => ({ x, y: 430, r: 80 })),
            },
            lines: [
              {
                who: 'Suara Batu Penjuru',
                text: 'Lima monolit berdiri bisu di reruntuhan: Rasio Dasar, Identitas dan Sudut Rangkap, Harmonik Lanjutan, Sfera Kompleks, Dimensi Mistik.',
              },
              {
                who: 'Suara Batu Penjuru',
                text: 'Mereka tidak memilih siapa pun. Mereka hanya menunggu sentuhan yang memahami.',
              },
            ],
            draw(c) {
              const { I } = c,
                sc = S.act5_scene1,
                d = I.done ? I.doneT : 0,
                XS = [260, 450, 640, 830, 1020],
                HS = [250, 290, 330, 290, 250],
                LB = ['X', 'XI', 'XII', 'I', 'II'],
                nlit = I.hits;
              sky(sc.skyTop, sc.skyBot, sc.skyMid);
              L(0.05, () => stars(51, sc.starCount, sc.starSize));
              L(0.15, () =>
                aurora(sc.auroraY, sc.auroraAmp, C.violet, C.gold, sc.auroraAlpha + 0.05 * nlit, 2),
              );
              L(0.4, () => ridge(6, sc.ridgeBase, sc.ridgeAmp, sc.ridgeCol));
              L(1, () => {
                const gy = sc.monolithBaseY,
                  mw = sc.monolithWidth;
                g.fillStyle = '#120c1e';
                g.beginPath();
                g.moveTo(-100, gy);
                for (let x = -100; x <= 1400; x += 20) g.lineTo(x, gy - 4 + Math.sin(x * 0.02) * 6);
                g.lineTo(1400, 800);
                g.lineTo(-100, 800);
                g.fill();
                const PX = XS.map((x, k) => [x, gy - HS[k]]);
                XS.forEach((x, k) => {
                  const h = HS[k],
                    lit = I.lit[k],
                    lk = lit ? clamp((T - lit) / 1.2) : 0;
                  if (lit) {
                    g.save();
                    g.translate(x, gy + 8);
                    g.scale(1, 0.22);
                    g.globalCompositeOperation = 'lighter';
                    ring(0, 0, 70 * (0.6 + lk * 0.5), C.gold, 0.5 * lk, 5);
                    ring(0, 0, 112 * (0.6 + lk * 0.5), C.gold, 0.3 * lk, 3);
                    for (let r = 0; r < 13; r++) {
                      const a = (r * TAU) / 13 + T * 0.2;
                      g.strokeStyle = `rgba(${C.gold},${0.6 * lk})`;
                      g.lineWidth = 4;
                      g.beginPath();
                      g.moveTo(Math.cos(a) * 70, Math.sin(a) * 70);
                      g.lineTo(Math.cos(a) * 82, Math.sin(a) * 82);
                      g.stroke();
                    }
                    g.restore();
                  }
                  const gr = g.createLinearGradient(x - mw, 0, x + mw, 0);
                  gr.addColorStop(0, '#1c1430');
                  gr.addColorStop(0.5, lit ? '#3a2b55' : '#2a2040');
                  gr.addColorStop(1, '#120c20');
                  g.fillStyle = gr;
                  g.beginPath();
                  g.moveTo(x - mw, gy);
                  g.lineTo(x - mw * 0.82, gy - h);
                  g.lineTo(x + 6, gy - h - 14);
                  g.lineTo(x + mw * 0.88, gy - h + 4);
                  g.lineTo(x + mw + 2, gy);
                  g.closePath();
                  g.fill();
                  g.strokeStyle = lit
                    ? `rgba(${C.gold},${0.5 + 0.5 * lk})`
                    : `rgba(${C.violet},${0.35 + 0.25 * Math.sin(T * 2 + k)})`;
                  g.lineWidth = lit ? 2.2 : 1.4;
                  g.stroke();
                  const gy2 = gy - h * 0.55;
                  g.strokeStyle = lit
                    ? `rgba(${C.gold},${0.4 + 0.6 * lk})`
                    : 'rgba(150,120,200,.35)';
                  g.lineWidth = 1.6;
                  g.beginPath();
                  g.moveTo(x, gy2 - 40);
                  g.lineTo(x, gy2 + 40);
                  g.moveTo(x - 14, gy2 - 20);
                  g.lineTo(x + 14, gy2 - 6);
                  g.moveTo(x + 12, gy2 + 14);
                  g.lineTo(x - 12, gy2 + 26);
                  g.stroke();
                  txt(
                    LB[k],
                    x,
                    gy2 + 70,
                    22,
                    lit ? C.gold : '170,150,210',
                    'center',
                    CONFIG.font.serif,
                    lit ? 1 : 0.5,
                    2,
                  );
                  if (lit) {
                    g.save();
                    g.globalCompositeOperation = 'lighter';
                    const bh = 800 * E.out(lk),
                      gb = g.createLinearGradient(0, gy - h - bh, 0, gy - h);
                    gb.addColorStop(0, `rgba(${C.gold},0)`);
                    gb.addColorStop(1, `rgba(${C.gold},.55)`);
                    g.fillStyle = gb;
                    g.fillRect(x - 5, gy - h - bh, 10, bh);
                    glow(x, gy - h, 90 * lk, C.gold, 0.6);
                    g.restore();
                  }
                });
                pulses(C.gold, 300, 1.3);
                if (d > 0) {
                  const e = E.out(clamp(d / 2.4)),
                    CX = 640,
                    CY = sc.pentagramY,
                    RR = sc.pentagramR * e;
                  g.save();
                  g.globalCompositeOperation = 'lighter';
                  glow(CX, CY, 240 * e, C.gold, 0.6);
                  const V = (k) => [
                    CX + Math.cos(-Math.PI / 2 + (k * TAU) / 5) * RR,
                    CY + Math.sin(-Math.PI / 2 + (k * TAU) / 5) * RR,
                  ];
                  PX.forEach((p, k) => {
                    const v = V([2, 0, 3, 1, 4][k]);
                    g.strokeStyle = `rgba(${C.gold},.6)`;
                    g.lineWidth = 2;
                    g.beginPath();
                    g.moveTo(p[0], p[1] - 14);
                    g.lineTo(v[0], v[1]);
                    g.stroke();
                  });
                  g.strokeStyle = `rgba(255,240,200,.95)`;
                  g.lineWidth = 2.4;
                  g.beginPath();
                  for (let k = 0; k <= 5; k++) {
                    const v = V((k * 2) % 5);
                    k ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]);
                  }
                  g.stroke();
                  ring(CX, CY, RR, C.gold, 0.5, 1.5);
                  g.restore();
                }
              });
            },
          },
          {
            cfgKey: 'act5_scene2',
            drone: [55, 82.4, 123.5, 185],
            min: S.act5_scene2.minDur,
            camDur: S.act5_scene2.camDur,
            tr: S.act5_scene2.tr,
            cam: {
              a: S.act5_scene2.camStart,
              b: S.act5_scene2.camEnd,
              ease: S.act5_scene2.camEase,
            },
            lines: [
              {
                who: 'Pewarta Semesta',
                text: 'Lima cahaya menembus langit dan bertemu pada satu titik \u2014 membentuk bintang dengan rasio emas di setiap sudutnya.',
              },
              {
                who: 'Pewarta Semesta',
                text: 'Jauh di seberang samudra, sebuah pohon yang hampir mati merasakan denyut pertamanya dalam waktu yang sangat lama.',
              },
            ],
            draw(c) {
              const t = c.t,
                sc = S.act5_scene2,
                tv = E.io(clamp((t - 8) / 6));
              sky(sc.skyTop, sc.skyBot, sc.skyMid);
              L(0.04, () => stars(61, sc.starCount, sc.starSize));
              L(0.12, () =>
                aurora(sc.auroraY, sc.auroraAmp, C.violet, C.gold, sc.auroraAlpha + 0.12 * tv),
              );
              L(0.7, () => {
                seaFromPreset(sc);
                pillarLights(C.cyan, sc.pillarAlpha + 0.5 * tv);
              });
              L(1, () => {
                const CX = sc.starX,
                  CY = sc.starY,
                  R = sc.starR;
                g.save();
                g.globalCompositeOperation = 'lighter';
                glow(CX, CY, 320, C.gold, 0.6 + 0.2 * Math.sin(T * 2));
                g.strokeStyle = 'rgba(255,240,200,.95)';
                g.lineWidth = 2.6;
                g.beginPath();
                for (let k = 0; k <= 5; k++) {
                  const a = -Math.PI / 2 + (((k * 2) % 5) * TAU) / 5 + T * 0.05;
                  k
                    ? g.lineTo(CX + Math.cos(a) * R, CY + Math.sin(a) * R)
                    : g.moveTo(CX + Math.cos(a) * R, CY + Math.sin(a) * R);
                }
                g.stroke();
                ring(CX, CY, R, C.gold, 0.45, 1.5);
                ring(CX, CY, R / PHI, C.gold, 0.3, 1);
                ring(CX, CY, R / PHI / PHI, C.gold, 0.2, 1);
                for (let k = 0; k < 5; k++) {
                  const a = -Math.PI / 2 + (k * TAU) / 5 + T * 0.05,
                    gb = g.createLinearGradient(0, CY, 0, 900);
                  gb.addColorStop(0, `rgba(${C.gold},.2)`);
                  gb.addColorStop(1, `rgba(${C.gold},0)`);
                  g.strokeStyle = gb;
                  g.lineWidth = 2;
                  g.beginPath();
                  g.moveTo(CX + Math.cos(a) * R, CY + Math.sin(a) * R);
                  g.lineTo(CX + Math.cos(a) * R * 2.2 + (k - 2) * 90, 900);
                  g.stroke();
                }
                const f = clamp((t - 5) / 4);
                if (f > 0) {
                  const y = lerp(CY + 20, 440, E.io(f));
                  glow(CX, y, 70, C.gold, 0.8);
                  g.strokeStyle = `rgba(${C.gold},${0.5 * f})`;
                  g.lineWidth = 3;
                  g.beginPath();
                  g.moveTo(CX, CY + 20);
                  g.lineTo(CX, y);
                  g.stroke();
                }
                g.restore();
                island(640, sc.seaBase, sc.islandW);
                tree(640, sc.seaBase, lerp(0.1, 0.55, tv), false, sc.treeScale);
              });
            },
          },
        ],
      },
      // ================================================================ ACT VI
      {
        tag: 'BABAK VI',
        title: 'Kodeks Purba',
        shots: [
          {
            cfgKey: 'act6_scene1',
            drone: [41.2, 61.7, 82.4],
            hint: 'usap debu dan kabut dari prasasti batu giok',
            outro: S.act6_scene1.outro,
            tr: S.act6_scene1.tr,
            inter: {
              type: 'drag',
              rect: [
                S.act6_scene1.slabX,
                S.act6_scene1.slabY,
                S.act6_scene1.slabW,
                S.act6_scene1.slabH,
              ],
              cols: 28,
              rows: 14,
              brush: S.act6_scene1.dragBrush,
              need: S.act6_scene1.dragNeed,
            },
            lines: [
              {
                who: 'Prasasti Giok Kuno',
                col: '130,224,185',
                text: 'Di kedalaman kuil batu, sebuah prasasti giok menyimpan ukiran rumus yang diselimuti kabut dan debu zaman.',
              },
              {
                who: 'Prasasti Giok Kuno',
                col: '130,224,185',
                text: 'Usap permukaannya. Biarkan ukiran trigonometri kuno bersinar kembali.',
              },
            ],
            cam: {
              a: S.act6_scene1.camStart,
              b: S.act6_scene1.camEnd,
              ease: S.act6_scene1.camEase,
            },
            camDur: S.act6_scene1.camDur,
            draw(c) {
              const { I } = c,
                sc = S.act6_scene1,
                d = I.done ? clamp(I.doneT * 1.1) : 0;
              sky(sc.skyTop, sc.skyBot);
              L(0.7, () => {
                g.fillStyle = '#0c120f';
                g.fillRect(-100, -1000, 1500, 2200);
                const bw = sc.brickW,
                  bh = sc.brickH;
                for (let r = -12; r < 14; r++)
                  for (let k = -1; k < 12; k++) {
                    const x = k * bw + (r % 2 ? bw * 0.5 : 0),
                      y = r * bh;
                    g.strokeStyle = 'rgba(84,110,92,.22)';
                    g.lineWidth = 2;
                    g.strokeRect(x, y, bw, bh);
                    if (hash(r * 13 + k) > 0.88) {
                      g.fillStyle = 'rgba(110,145,112,.06)';
                      g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
                    }
                  }
              });
              L(0.9, () => {
                for (const x of [118, 1162]) {
                  const f = 0.75 + 0.25 * Math.sin(T * 9 + x) * Math.sin(T * 5.3);
                  glow(x, 330, sc.torchGlowR * f, '255,165,70', 0.58);
                  g.fillStyle = '#2d1b0f';
                  g.fillRect(x - 6, 350, 12, 74);
                  g.fillStyle = `rgba(255,196,96,${0.92 * f})`;
                  g.beginPath();
                  g.ellipse(x, 336, 10, 18 * f, 0, 0, TAU);
                  g.fill();
                }
              });
              L(1, () => {
                const rx = sc.slabX,
                  ry = sc.slabY,
                  rw = sc.slabW,
                  rh = sc.slabH,
                  J = C.jade;
                I.rect = [rx, ry, rw, rh];
                glow(rx + rw / 2, ry + rh / 2, 480, J, 0.11 + 0.14 * d);
                const slabGr = g.createLinearGradient(rx - 22, ry - 26, rx + rw + 22, ry + rh + 22);
                slabGr.addColorStop(0, '#132820');
                slabGr.addColorStop(0.5, '#0c1d17');
                slabGr.addColorStop(1, '#081410');
                g.fillStyle = slabGr;
                g.beginPath();
                g.moveTo(rx - 6, ry - 26);
                g.lineTo(rx + rw + 6, ry - 26);
                g.lineTo(rx + rw + 26, ry - 4);
                g.lineTo(rx + rw + 26, ry + rh + 14);
                g.lineTo(rx + rw + 10, ry + rh + 24);
                g.lineTo(rx - 10, ry + rh + 24);
                g.lineTo(rx - 26, ry + rh + 14);
                g.lineTo(rx - 26, ry - 4);
                g.closePath();
                g.fill();
                g.strokeStyle = `rgba(${C.gold},${0.52 + 0.22 * d})`;
                g.lineWidth = 2.4;
                g.stroke();
                g.fillStyle = '#081510';
                g.fillRect(rx, ry, rw, rh);
                g.strokeStyle = `rgba(${J},.38)`;
                g.lineWidth = 1.2;
                g.strokeRect(rx + 6, ry + 6, rw - 12, rh - 12);
                for (let v = 0; v < 7; v++) {
                  const vx0 = rx + hash(v * 11 + 3) * rw,
                    vy0 = ry + hash(v * 19 + 5) * rh;
                  g.strokeStyle = 'rgba(180,225,205,0.05)';
                  g.lineWidth = 1.4;
                  g.beginPath();
                  g.moveTo(vx0, vy0);
                  g.quadraticCurveTo(
                    vx0 + (hash(v * 7) - 0.5) * 90,
                    vy0 + 40,
                    vx0 + (hash(v * 13) - 0.5) * 140,
                    vy0 + 85,
                  );
                  g.stroke();
                }
                [
                  [rx + 18, ry + 18],
                  [rx + rw - 18, ry + 18],
                  [rx + 18, ry + rh - 18],
                  [rx + rw - 18, ry + rh - 18],
                ].forEach(([mx, my]) => {
                  ring(mx, my, 6, C.gold, 0.65, 1.4);
                });
                txt(
                  'PRASASTI KODEKS // UKIRAN TRIGONOMETRI',
                  rx + rw / 2,
                  ry + 38,
                  16,
                  C.gold,
                  'center',
                  CONFIG.font.serif,
                  0.92,
                  2,
                );
                g.strokeStyle = `rgba(${C.gold},.35)`;
                g.beginPath();
                g.moveTo(rx + 90, ry + 50);
                g.lineTo(rx + rw - 90, ry + 50);
                g.stroke();
                [
                  'sin\u00b2\u03b8 + cos\u00b2\u03b8 = 1',
                  'a / sin A = b / sin B = c / sin C',
                  'c\u00b2 = a\u00b2 + b\u00b2 \u2212 2ab\u00b7cos C',
                  'sin(\u03b1 \u00b1 \u03b2) = sin\u03b1\u00b7cos\u03b2 \u00b1 cos\u03b1\u00b7sin\u03b2',
                  'x\u2032 = x\u00b7cos\u03b8 \u2212 y\u00b7sin\u03b8 ;  y\u2032 = x\u00b7sin\u03b8 + y\u00b7cos\u03b8',
                ].forEach((s, i) => {
                  const aGlow = (0.82 + 0.18 * Math.sin(T * 3.5 + i)) * (i ? 0.9 : 1);
                  txt(
                    s,
                    rx + 34,
                    ry + 102 + i * 60,
                    i ? 21 : 27,
                    i === 0 ? C.gold : J,
                    'left',
                    CONFIG.font.mono,
                    aGlow,
                  );
                });
                const cw = rw / I.cols,
                  ch = rh / I.rows;
                for (let cy = 0; cy < I.rows; cy++)
                  for (let cx = 0; cx < I.cols; cx++) {
                    const clr = Math.max(I.cells[cy * I.cols + cx], d),
                      a = 1 - clr;
                    if (a > 0.02) {
                      const n = hash(cx * 7 + cy * 13 + Math.floor(T * 3));
                      g.fillStyle = `rgba(${22 + n * 16},${28 + n * 18},${24 + n * 14},${0.96 * a})`;
                      g.fillRect(rx + cx * cw - 0.5, ry + cy * ch - 0.5, cw + 1, ch + 1);
                    }
                  }
                g.save();
                g.beginPath();
                g.rect(rx, ry, rw, rh);
                g.clip();
                for (let k = 0; k < 7; k++) {
                  const x = rx + ((k * 175 + T * 16) % (rw + 220)) - 110,
                    y = ry + 64 + k * 56 + Math.sin(T * 0.6 + k) * 20;
                  g.save();
                  g.globalAlpha = (1 - d) * (1 - I.v * 0.6);
                  glow(x, y, 130, '118,142,130', 0.34);
                  g.restore();
                }
                g.restore();
                if (d > 0) {
                  g.save();
                  g.globalCompositeOperation = 'lighter';
                  const sy = ry + ((T * 210) % (rh + 60));
                  glow(rx + rw / 2, sy, 220, C.gold, 0.16 * d);
                  g.restore();
                }
                if (I.down && !I.done) {
                  glow(I.x, I.y, 58, C.gold, 0.32);
                }
              });
            },
          },
          {
            cfgKey: 'act6_scene2',
            drone: [41.2, 61.7, 82.4, 123.5],
            min: S.act6_scene2.minDur,
            camDur: S.act6_scene2.camDur,
            tr: S.act6_scene2.tr,
            cam: {
              a: S.act6_scene2.camStart,
              b: S.act6_scene2.camEnd,
              ease: S.act6_scene2.camEase,
            },
            lines: [
              {
                who: 'Prasasti Giok Kuno',
                col: '130,224,185',
                text: 'sin\u00b2\u03b8 + cos\u00b2\u03b8 = 1. Titik yang berputar pada lingkaran satuan tidak pernah berbohong.',
              },
              {
                who: 'Prasasti Giok Kuno',
                col: '130,224,185',
                text: 'Bayangannya di sumbu mendatar adalah kosinus, di sumbu tegak adalah sinus \u2014 keduanya selalu setia pada satu.',
              },
              {
                who: 'Prasasti Giok Kuno',
                col: '130,224,185',
                text: 'Itulah hukum yang membuat gelombang tetap gelombang.',
              },
            ],
            draw(c) {
              const t = c.t,
                sc = S.act6_scene2,
                th = (t * sc.thetaSpeed) % TAU,
                X = sc.circleX,
                Y = sc.circleY,
                R = sc.circleR,
                co = Math.cos(th),
                si = Math.sin(th),
                P = [X + co * R, Y - si * R];
              sky(sc.skyTop, sc.skyBot);
              L(0.06, () => stars(71, sc.starCount, sc.starSize));
              L(1, () => {
                glow(X, Y, 360, '120,255,150', 0.1);
                g.strokeStyle = 'rgba(120,255,150,.35)';
                g.lineWidth = 1;
                g.beginPath();
                g.moveTo(X - R - 40, Y);
                g.lineTo(1240, Y);
                g.moveTo(X, Y - R - 40);
                g.lineTo(X, Y + R + 40);
                g.stroke();
                ring(X, Y, R, '236,232,255', 0.8, 2);
                ring(X, Y, R / PHI, C.gold, 0.12, 1);
                g.save();
                g.globalCompositeOperation = 'lighter';
                for (let k = 1; k < sc.trailCount; k++) {
                  const a = th - k * 0.035;
                  g.fillStyle = `rgba(${C.gold},${0.5 * (1 - k / sc.trailCount)})`;
                  g.beginPath();
                  g.arc(
                    X + Math.cos(a) * R,
                    Y - Math.sin(a) * R,
                    3 * (1 - k / sc.trailCount) + 0.5,
                    0,
                    TAU,
                  );
                  g.fill();
                }
                g.restore();
                g.lineWidth = 2.6;
                g.strokeStyle = `rgba(${C.cyan},.95)`;
                g.beginPath();
                g.moveTo(X, Y);
                g.lineTo(P[0], Y);
                g.stroke();
                g.strokeStyle = 'rgba(255,120,170,.95)';
                g.beginPath();
                g.moveTo(P[0], Y);
                g.lineTo(P[0], P[1]);
                g.stroke();
                g.strokeStyle = `rgba(${C.gold},1)`;
                g.beginPath();
                g.moveTo(X, Y);
                g.lineTo(P[0], P[1]);
                g.stroke();
                ring(X, Y, 34, C.gold, 0.8, 1.4);
                g.strokeStyle = `rgba(${C.gold},.8)`;
                g.beginPath();
                g.arc(X, Y, 34, 0, -th, true);
                g.stroke();
                glow(P[0], P[1], 44, C.gold, 0.9);
                g.fillStyle = '#fff';
                g.beginPath();
                g.arc(P[0], P[1], 6, 0, TAU);
                g.fill();
                txt(
                  'cos \u03b8',
                  (X + P[0]) / 2,
                  Y + 24 * (si > 0 ? 1 : -1) + 4,
                  17,
                  C.cyan,
                  'center',
                  CONFIG.font.mono,
                  0.95,
                );
                txt(
                  'sin \u03b8',
                  P[0] + 14 * (co > 0 ? 1 : -1),
                  (Y + P[1]) / 2,
                  17,
                  '255,130,175',
                  co > 0 ? 'left' : 'right',
                  CONFIG.font.mono,
                  0.95,
                );
                txt(
                  'r = 1',
                  X + co * R * 0.5 - 10,
                  Y - si * R * 0.5 - 14,
                  15,
                  C.gold,
                  'center',
                  CONFIG.font.mono,
                  0.9,
                );
                g.save();
                g.setLineDash([4, 6]);
                g.strokeStyle = 'rgba(255,255,255,.3)';
                g.beginPath();
                g.moveTo(P[0], P[1]);
                g.lineTo(700, P[1]);
                g.stroke();
                g.restore();
                g.save();
                g.globalCompositeOperation = 'lighter';
                g.strokeStyle = 'rgba(255,120,170,.95)';
                g.lineWidth = 2.4;
                g.beginPath();
                for (let x = 700; x <= 1240; x += 4) {
                  const a = th - (x - 700) * 0.014,
                    y = Y - Math.sin(a) * R;
                  x === 700 ? g.moveTo(x, y) : g.lineTo(x, y);
                }
                g.stroke();
                g.strokeStyle = `rgba(${C.cyan},.5)`;
                g.lineWidth = 1.4;
                g.beginPath();
                for (let x = 700; x <= 1240; x += 4) {
                  const a = th - (x - 700) * 0.014,
                    y = Y - Math.cos(a) * R * 0.5;
                  x === 700 ? g.moveTo(x, y) : g.lineTo(x, y);
                }
                g.stroke();
                g.restore();
                txt(
                  'y = sin \u03b8',
                  1236,
                  Y - R - 22,
                  15,
                  '255,130,175',
                  'right',
                  CONFIG.font.mono,
                  0.8,
                );
                txt(
                  'y = cos \u03b8',
                  1236,
                  Y + R * 0.5 + 36,
                  15,
                  C.cyan,
                  'right',
                  CONFIG.font.mono,
                  0.6,
                );
                const idn = clamp((t - 6) / 2.4);
                txt(
                  `${(si * si).toFixed(2)} + ${(co * co).toFixed(2)} = 1.00`,
                  X,
                  Y + R + 56,
                  26,
                  C.gold,
                  'center',
                  CONFIG.font.mono,
                  0.5 + 0.5 * idn,
                );
                if (idn > 0) {
                  g.save();
                  g.globalCompositeOperation = 'lighter';
                  glow(X, Y + R + 46, 240, C.gold, 0.25 * idn * (0.6 + 0.4 * Math.sin(T * 3)));
                  g.restore();
                }
              });
            },
          },
        ],
      },
      // ================================================================ ACT VII
      {
        tag: 'BABAK VII',
        title: 'Samudra Isometrik',
        shots: [
          {
            cfgKey: 'act7_scene1',
            drone: [49, 73.4, 98],
            hint: 'usap permukaan ombak untuk menenangkannya',
            outro: S.act7_scene1.outro,
            tr: S.act7_scene1.tr,
            inter: {
              type: 'drag',
              rect: [0, 0, W, H],
              cols: 32,
              rows: 18,
              brush: S.act7_scene1.dragBrush,
              need: S.act7_scene1.dragNeed,
            },
            cam: {
              a: S.act7_scene1.camStart,
              b: S.act7_scene1.camEnd,
              ease: S.act7_scene1.camEase,
            },
            camDur: S.act7_scene1.camDur,
            lines: [
              {
                who: 'Pewarta Ruang Isometrik',
                text: 'Samudra Mathgic bukanlah hamparan datar, melainkan bidang gelombang tiga dimensi yang mengamuk.',
              },
              {
                who: 'Pewarta Ruang Isometrik',
                text: 'Sapukan tanganmu di atasnya. Gelombang yang dipahami akan menjadi tenang.',
              },
            ],
            draw(c) {
              const { I } = c,
                sc = S.act7_scene1,
                d = I.done ? clamp(I.doneT * 0.7) : 0,
                calm = Math.max(I.p, d);
              const fl = Math.floor(T * sc.boltRate),
                fp = (T * sc.boltRate) % 1;
              if (hash(fl * 5.1) > 0.55 && fp < 0.16 && calm < 0.8) {
                if (fp < 0.03) flash = Math.max(flash, 0.22 * (1 - calm));
                const bx = 300 + hash(fl) * 700;
                L(0.3, () =>
                  bolt(
                    bx,
                    -40,
                    bx + (hash(fl + 2) - 0.5) * 200,
                    300,
                    fl * 17,
                    2.6,
                    '220,230,255',
                    sc.boltJag,
                  ),
                );
              }
              sky(
                `rgb(${lerp(8, 14, calm) | 0},${lerp(10, 26, calm) | 0},${lerp(26, 50, calm) | 0})`,
                sc.skyBot,
              );
              L(0.08, () => {
                g.save();
                g.globalAlpha = 0.55 * calm;
                stars(81, sc.starCount, sc.starSize);
                g.restore();
              });
              L(1, () => {
                isoMesh((x, y) => Math.max(cellAt(I, x, y), d), sc.isoAmp, sc.isoGlowPath);
                if (calm < 0.9) {
                  g.strokeStyle = `rgba(190,210,255,${0.3 * (1 - calm)})`;
                  g.lineWidth = 1;
                  g.beginPath();
                  for (let k = 0; k < sc.rainCount; k++) {
                    const x = ((hash(k * 3) * 1500 + T * 500) % 1400) - 60,
                      y = (hash(k * 7) * 900 + T * 900) % 800;
                    g.moveTo(x, y);
                    g.lineTo(x - 10, y + 24);
                  }
                  g.stroke();
                }
                if (I.down && !I.done) {
                  glow(I.x, I.y, 70, C.gold, 0.3);
                }
              });
            },
          },
          {
            cfgKey: 'act7_scene2',
            drone: [49, 73.4, 98, 146.8],
            min: S.act7_scene2.minDur,
            camDur: S.act7_scene2.camDur,
            tr: S.act7_scene2.tr,
            cam: {
              a: S.act7_scene2.camStart,
              b: S.act7_scene2.camEnd,
              ease: S.act7_scene2.camEase,
            },
            lines: [
              {
                who: 'Pewarta Ruang Isometrik',
                text: 'Di jalur yang tenang itu, perahu Arjuna menembus badai tanpa goyah.',
              },
              {
                who: 'Pewarta Ruang Isometrik',
                text: 'Kemiringan sudut, amplitudo, periode \u2014 kini bukan lagi ancaman, melainkan peta.',
              },
            ],
            draw(c) {
              const t = c.t,
                sc = S.act7_scene2,
                cl = clamp(t / 8);
              sky(
                `rgb(${lerp(12, 8, cl) | 0},${lerp(24, 30, cl) | 0},${lerp(46, 64, cl) | 0})`,
                sc.skyBot,
              );
              L(0.1, () => stars(91, sc.starCount, sc.starSize));
              L(0.15, () =>
                aurora(sc.auroraY, sc.auroraAmp, C.cyan, C.gold, sc.auroraAlpha + 0.16 * cl, 2),
              );
              L(1, () => {
                isoMesh(
                  (x) => sc.isoCalmBase + sc.isoCalmWaveAmp * Math.sin(x * sc.isoCalmWaveFreq + T),
                  sc.isoAmp,
                  sc.isoGlowBase + sc.isoGlowGain * cl,
                );
                ship(sc.shipX, sc.shipY, sc.shipScale, T);
                figure(
                  sc.shipX + 15 * sc.shipScale,
                  sc.shipY -
                    2 +
                    Math.sin(T * CONFIG.ship.bobSpeed) * CONFIG.ship.bobAmp * sc.shipScale,
                  sc.heroScale,
                  'stand',
                  T,
                  0.8,
                );
              });
            },
          },
        ],
      },
      // ================================================================ ACT VIII
      {
        tag: 'BABAK VIII',
        title: 'Sumpah Sang Pemulih',
        shots: [
          {
            cfgKey: 'act8_scene1',
            drone: [55, 82.4, 110, 165],
            hint: 'tahan layar \u2014 salurkan energimu ke Yggdrasil',
            outro: S.act8_scene1.outro,
            tr: S.act8_scene1.tr,
            inter: {
              type: 'hold',
              x: 640,
              y: 360,
              r: 5000,
              time: S.act8_scene1.holdTime,
              decay: 0.22,
            },
            lines: [
              {
                who: 'Roh Yggdrasil',
                col: C.gold,
                text: 'Arjuna Aksara\u2026 dengarkan aku, sebelum denyut terakhirku padam.',
              },
              {
                who: 'Roh Yggdrasil',
                col: C.gold,
                text: 'Aku tidak meminta pedang. Aku meminta akal yang setajam rumus dan sehalus gelombang.',
              },
            ],
            cam: {
              a: S.act8_scene1.camStart,
              b: S.act8_scene1.camEnd,
              ease: S.act8_scene1.camEase,
            },
            camDur: S.act8_scene1.camDur,
            draw(c) {
              const { I } = c,
                sc = S.act8_scene1,
                v = I.v,
                d = I.done ? I.doneT : 0;
              sky(sc.skyTop, sc.skyBot, sc.skyMid);
              L(0.04, () => stars(101, sc.starCount, sc.starSize));
              L(0.12, () =>
                aurora(sc.auroraY, sc.auroraAmp, C.violet, C.cyan, sc.auroraAlpha + 0.16 * v),
              );
              L(0.7, () => seaFromPreset(sc));
              L(1, () => {
                const OX = sc.spiralX,
                  OY = sc.spiralY,
                  arms = Math.max(1, Math.round(sc.spiralArms));
                island(640, sc.seaBase + 10, sc.islandW);
                tree(
                  640,
                  sc.seaBase + 10,
                  0.32 + 0.68 * Math.max(v, d ? 1 : 0),
                  I.done,
                  sc.treeScale,
                );
                g.save();
                g.globalCompositeOperation = 'lighter';
                const M = Math.floor(10 + 80 * v);
                for (let arm = 0; arm < arms; arm++)
                  for (let m = 0; m < M; m++) {
                    const u = 1 - ((m / M + T * (0.16 + 0.1 * v)) % 1),
                      th = 1 + u * 6.6,
                      r =
                        20 *
                        Math.pow(PHI, (2 * th) / Math.PI) *
                        0.5 *
                        (I.done ? Math.max(0, 1 - d) : 1),
                      a = th + (arm * TAU) / arms - T * sc.spiralSpeed;
                    g.fillStyle = `rgba(${arm === 1 ? C.cyan : C.gold},${0.8 * Math.sin(u * Math.PI)})`;
                    g.beginPath();
                    g.arc(
                      OX + Math.cos(a) * r,
                      OY + Math.sin(a) * r * 0.8,
                      1.2 + 1.8 * (1 - u),
                      0,
                      TAU,
                    );
                    g.fill();
                  }
                const cr = 16 + 36 * v;
                glow(OX, OY, cr * 4, C.gold, 0.35 + 0.6 * v);
                g.fillStyle = `rgba(255,248,225,${0.7 + 0.3 * v})`;
                g.beginPath();
                g.arc(OX, OY, cr * 0.5, 0, TAU);
                g.fill();
                ring(OX, OY, cr, C.gold, 0.7, 1.5);
                ring(OX, OY, cr * PHI, C.gold, 0.4, 1);
                if (v > 0.02) {
                  const gb = g.createLinearGradient(0, OY, 0, 460);
                  gb.addColorStop(0, `rgba(${C.gold},${0.7 * v})`);
                  gb.addColorStop(1, `rgba(${C.gold},0)`);
                  g.strokeStyle = gb;
                  g.lineWidth = 2 + 6 * v;
                  g.beginPath();
                  g.moveTo(OX, OY);
                  g.lineTo(OX, 470);
                  g.stroke();
                  for (let m = 0; m < 8; m++) {
                    const u = (m / 8 + T * 0.7) % 1;
                    g.fillStyle = `rgba(255,255,255,${v * Math.sin(u * Math.PI)})`;
                    g.fillRect(OX - 2, OY + u * 240, 4, 8);
                  }
                }
                if (d > 0)
                  for (let r = 0; r < 4; r++)
                    ring(
                      OX,
                      OY,
                      d * (300 + r * 220),
                      C.gold,
                      clamp(0.9 - d * 0.45 - r * 0.1),
                      4 - r,
                    );
                g.restore();
                if (I.down && !I.done) glow(I.x, I.y, 70, C.gold, 0.25);
              });
            },
          },
          {
            cfgKey: 'act8_scene2',
            drone: [55, 82.4, 110, 165, 220],
            min: S.act8_scene2.minDur,
            camDur: S.act8_scene2.camDur,
            tr: S.act8_scene2.tr,
            cam: {
              a: S.act8_scene2.camStart,
              b: S.act8_scene2.camEnd,
              ease: S.act8_scene2.camEase,
            },
            lines: [
              {
                who: 'Roh Yggdrasil',
                col: C.gold,
                text: 'Pecahkan teka-teki para sarjana. Taklukkan penjaga di dasar dungeon. Pulihkan lima benua, satu per satu.',
              },
              {
                who: 'Roh Yggdrasil',
                col: C.gold,
                text: 'Seluruh dunia Mathgic kini bergantung pada ketajaman akalmu.',
              },
            ],
            draw(c) {
              const t = c.t,
                sc = S.act8_scene2;
              sky(sc.skyTop, sc.skyBot, sc.skyMid);
              L(0.04, () => stars(111, sc.starCount, sc.starSize));
              L(0.1, () => aurora(sc.auroraY, sc.auroraAmp, C.gold, C.cyan, sc.auroraAlpha));
              L(0.14, () =>
                aurora(
                  sc.auroraY + 70,
                  sc.auroraAmp * 0.75,
                  C.violet,
                  C.cyan,
                  sc.auroraAlpha * 0.62,
                  2,
                ),
              );
              L(0.3, () => ridge(1.2, sc.ridgeBase, sc.ridgeAmp, sc.ridgeCol));
              L(0.7, () => {
                seaFromPreset(sc);
                pillarLights(C.gold, sc.pillarAlpha);
                fxPix('sunburst', 640, 325, 2.5, T, { alpha: sc.sunburstAlpha, additive: true });
              });
              L(0.85, () => {
                ribbons(640, 380, sc.ribbonReach, sc.ribbonAlpha);
                fxPix('blossomMotes', 360, 340, 2.2, T, { alpha: 0.65, additive: true });
                fxPix('blossomMotes', 920, 340, 2.2, T + 1.5, { alpha: 0.65, additive: true });
              });
              L(1, () => {
                island(640, sc.seaBase, sc.islandW);
                fxPix('runeCircle', 640, sc.seaBase, 1.85, T, { alpha: 0.78, additive: true });
                tree(640, sc.seaBase, 1, true, sc.treeScale);
              });
              const a = clamp((t - 7) / 3),
                n = sc.titleText || 'MATHGIC',
                tsPx = sc.titleSize || 118;
              g.save();
              g.globalCompositeOperation = 'lighter';
              glow(640, 250, 520, C.gold, 0.25 * a);
              g.restore();
              g.font = `600 ${tsPx}px ${CONFIG.font.logo}`;
              const tw = n.length * tsPx * 0.82 + 30 * Math.max(0, n.length - 1);
              let x0 = 640 - tw / 2;
              for (let i = 0; i < n.length; i++) {
                const k = clamp((t - 7.5 - i * 0.18) / 1.4),
                  cw = tsPx * 0.82;
                g.save();
                g.globalAlpha = E.out(k);
                g.translate(x0 + cw / 2, 270 + (1 - E.out(k)) * 30);
                g.shadowColor = `rgba(${C.gold},.9)`;
                g.shadowBlur = 36;
                g.fillStyle = '#fff6dc';
                g.textAlign = 'center';
                g.font = `600 ${tsPx}px ${CONFIG.font.logo}`;
                g.fillText(n[i], 0, 0);
                g.restore();
                x0 += cw + 30;
              }
              txt(
                sc.subtitleText || 'PULIHKAN GELOMBANG',
                640,
                332,
                18,
                C.gold,
                'center',
                CONFIG.font.vhs,
                clamp((t - 10.5) / 1.5) * 0.9,
                6,
              );
            },
          },
        ],
      },
      // ================================================================ ACT IX (ENDING)
      {
        id: 'ending',
        isEnding: true,
        tag: 'BABAK IX',
        title: 'Fajar Kelima Pohon',
        shots: [
          {
            cfgKey: 'act9_scene1',
            drone: [65.4, 98, 130.8, 196],
            hint: 'tahan layar \u2014 satukan resonansi kelima pohon Yggdrasil',
            outro: S.act9_scene1.outro,
            tr: S.act9_scene1.tr,
            inter: {
              type: 'hold',
              x: 640,
              y: 290,
              r: 5000,
              time: S.act9_scene1.holdTime,
              decay: 0.18,
            },
            lines: [
              {
                who: 'Roh Yggdrasil',
                col: C.gold,
                text: 'Kelima pohon bergema serentak\u2026 dari Lembah Rasio hingga Menara Mistik, seluruh akar dunia kembali bernapas.',
              },
              {
                who: 'Roh Yggdrasil',
                col: C.gold,
                text: 'Tahan layarmu dan satukan harmoni kelima pohon kehidupan!',
              },
            ],
            cam: {
              a: S.act9_scene1.camStart,
              b: S.act9_scene1.camEnd,
              ease: S.act9_scene1.camEase,
            },
            camDur: S.act9_scene1.camDur,
            draw(c) {
              const { I } = c,
                sc = S.act9_scene1,
                v = I.v,
                d = I.done ? I.doneT : 0,
                glowK = clamp(0.45 + 0.55 * Math.max(v, d ? 1 : 0));
              sky(
                `rgb(${lerp(5, 16, glowK) | 0},${lerp(8, 22, glowK) | 0},${lerp(24, 52, glowK) | 0})`,
                `rgb(${lerp(20, 48, glowK) | 0},${lerp(32, 54, glowK) | 0},${lerp(68, 92, glowK) | 0})`,
                sc.skyMid,
              );
              L(0.05, () => {
                stars(121, sc.starCount, sc.starSize);
                fxPix('shootingStar', 940, 135, 2.2, T, { alpha: 0.8, additive: true });
                fxPix('shootingStar', 320, 165, 1.8, T + 2.1, { alpha: 0.72, additive: true });
              });
              L(0.16, () => {
                aurora(sc.auroraY, sc.auroraAmp, C.gold, C.cyan, sc.auroraAlpha + 0.16 * glowK, 2);
                fxPix('godRays', 640, sc.seaBase - 2, 4.1, T, {
                  alpha: 0.42 + 0.32 * glowK,
                  additive: true,
                });
              });
              L(0.35, () => ridge(1.4, sc.ridgeBase, sc.ridgeAmp, sc.ridgeCol));
              L(0.7, () => {
                seaFromPreset(sc);
                const xs = [150, 385, 640, 895, 1130];
                fxPix('sunburst', 640, 282, 2.8 + 0.85 * glowK, T, {
                  alpha: sc.sunburstAlpha + 0.42 * glowK,
                  additive: true,
                });
                g.save();
                g.globalCompositeOperation = 'lighter';
                for (let idx = 0; idx < xs.length; idx++) {
                  if (idx !== 2) {
                    g.strokeStyle = `rgba(${idx % 2 ? C.cyan : C.gold},${0.25 + 0.4 * glowK})`;
                    g.lineWidth = 1.6 + 1.2 * glowK;
                    g.beginPath();
                    const sx = xs[idx],
                      sy = 392;
                    for (let k = 0; k <= 18; k++) {
                      const u = k / 18,
                        xx = lerp(sx, 640, u),
                        yy =
                          lerp(sy, 282, u) -
                          Math.sin(u * Math.PI) * 52 +
                          Math.sin(u * TAU * 2 - T * 3 + idx) * 9 * glowK;
                      k ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
                    }
                    g.stroke();
                  }
                }
                g.restore();
                xs.forEach((px, idx) => {
                  fxPix('holyPillar', px, sc.seaBase, idx === 2 ? 2.3 : 1.65, T + idx * 0.35, {
                    alpha: 0.25 + 0.52 * glowK,
                    additive: true,
                  });
                  fxPix('runeCircle', px, sc.seaBase - 2, idx === 2 ? 1.45 : 1.0, T + idx * 0.5, {
                    alpha: 0.55 + 0.4 * glowK,
                    additive: true,
                  });
                  tree(
                    px,
                    sc.seaBase - 6,
                    1.0,
                    true,
                    idx === 2 ? sc.treeCenterScale : sc.treeSideScale,
                    { cache: true, island: idx },
                  );
                });
              });
              L(1, () => {
                fxPix('blossomMotes', 280, 305, 2.3, T, { alpha: 0.72, additive: true });
                fxPix('blossomMotes', 640, 265, 2.5, T + 0.9, { alpha: 0.8, additive: true });
                fxPix('blossomMotes', 1000, 305, 2.3, T + 1.8, { alpha: 0.72, additive: true });
                fxPix('healLotus', 640, sc.seaBase - 6, 1.68, T, {
                  alpha: 0.6 + 0.38 * glowK,
                  additive: true,
                });
                figure(640, sc.seaBase - 10, sc.heroScale, 'channel', T, 0.95);
              });
            },
          },
          {
            cfgKey: 'act9_scene2',
            drone: [82.4, 123.5, 164.8, 246.9],
            min: S.act9_scene2.minDur,
            camDur: S.act9_scene2.camDur,
            tr: S.act9_scene2.tr,
            cam: {
              a: S.act9_scene2.camStart,
              b: S.act9_scene2.camEnd,
              ease: S.act9_scene2.camEase,
            },
            lines: [
              {
                who: 'Arjuna Aksara',
                col: C.gold,
                text: 'Seluruh kabut ingatan sirna. Kini aku tahu siapa diriku\u2026 akulah Sang Penjaga Rasio.',
              },
              {
                who: 'Roh Yggdrasil',
                col: C.gold,
                text: 'Lingkaran satuan dan gelombang sudut kini mengalir tenang di dalam dadamu selamanya.',
              },
            ],
            draw(c) {
              const t = c.t,
                sc = S.act9_scene2,
                p = E.out(clamp(t / 3.5));
              sky(sc.skyTop, sc.skyBot, sc.skyMid);
              L(0.05, () => {
                stars(131, sc.starCount, sc.starSize);
                fxPix('shootingStar', 880, 150, 2.0, T, { alpha: 0.65, additive: true });
              });
              L(0.16, () => {
                aurora(sc.auroraY, sc.auroraAmp, C.gold, C.cyan, sc.auroraAlpha, 2);
                fxPix('godRays', 640, sc.seaBase + 2, 4.1, T, { alpha: 0.42 * p, additive: true });
              });
              L(0.7, () => {
                seaFromPreset(sc);
              });
              L(0.85, () => ribbons(640, 338, sc.ribbonReach, sc.ribbonAlpha * p));
              L(1, () => {
                island(640, sc.seaBase, sc.islandW);
                glow(640, 315, 250, C.gold, 0.2);
                fxPix('sunburst', 640, 275, 2.9, T, { alpha: sc.sunburstAlpha, additive: true });
                fxPix('runeCircle', 640, sc.seaBase, 1.75, T, { alpha: 0.85, additive: true });
                tree(640, sc.seaBase - 2, 1, true, sc.treeScale, { cache: true, island: 0 });
                fxPix('healLotus', 640, sc.seaBase - 14, 1.55, T, { alpha: 0.72, additive: true });
                figure(640, sc.seaBase - 18, sc.heroScale, 'stand', T, 1);
                fxPix('blossomMotes', 420, 300, 2.3, T, { alpha: 0.75, additive: true });
                fxPix('blossomMotes', 860, 300, 2.3, T + 1.4, { alpha: 0.75, additive: true });
              });
            },
          },
          {
            cfgKey: 'act9_scene3',
            drone: [65.4, 98, 130.8, 196, 261.6],
            min: S.act9_scene3.minDur,
            camDur: S.act9_scene3.camDur,
            tr: S.act9_scene3.tr,
            cam: {
              a: S.act9_scene3.camStart,
              b: S.act9_scene3.camEnd,
              ease: S.act9_scene3.camEase,
            },
            lines: [
              {
                who: 'Pewarta Waktu',
                text: 'Harmoni dunia Mathgic telah pulih. Nama Arjuna terukir di antara bintang-bintang kartografi.',
              },
              {
                who: 'Pewarta Waktu',
                text: 'Mode Bebas, seluruh Benua, dan arsip Kodeks tetap terbuka untuk penjelajahan berikutnya.',
              },
            ],
            draw(c) {
              const t = c.t,
                sc = S.act9_scene3,
                a = clamp((t - 1.5) / 2.2),
                crA = clamp((t - 4.5) / 2.2);
              sky(sc.skyTop, sc.skyBot, sc.skyMid);
              L(0.04, () => {
                stars(141, sc.starCount, sc.starSize);
                fxPix('shootingStar', 960, 145, 1.9, T, { alpha: 0.65, additive: true });
              });
              L(0.16, () => {
                aurora(sc.auroraY, sc.auroraAmp, C.gold, C.cyan, sc.auroraAlpha, 2);
                fxPix('godRays', 640, sc.seaBase, 3.8, T, { alpha: 0.38, additive: true });
              });
              L(0.7, () => {
                seaFromPreset(sc);
              });
              L(1, () => {
                island(640, sc.seaBase, sc.islandW);
                glow(640, 345, 220, C.gold, 0.22);
                fxPix('sunburst', 640, 336, 2.4, T, { alpha: sc.sunburstAlpha, additive: true });
                fxPix('runeCircle', 640, sc.seaBase - 2, 1.42, T, { alpha: 0.82, additive: true });
                tree(640, sc.seaBase - 2, 1, true, sc.treeScale, { cache: true, island: 4 });
                fxPix('blossomMotes', 360, 325, 2.1, T, { alpha: 0.68, additive: true });
                fxPix('blossomMotes', 920, 325, 2.1, T + 1.2, { alpha: 0.68, additive: true });
              });
              g.save();
              txt(
                sc.titleText || 'SANG PENJAGA RASIO',
                640,
                124,
                sc.titleSize || 54,
                '255,246,220',
                'center',
                CONFIG.font.title,
                a,
                3,
              );
              txt(
                sc.subtitleText || 'DUNIA MATHGIC PULIH SEPENUHNYA',
                640,
                162,
                16,
                C.gold,
                'center',
                CONFIG.font.vhs,
                a * 0.92,
                4,
              );
              txt(
                'KISAH & SIMFONI TRIGONOMETRI',
                225,
                320,
                12,
                '232,226,210',
                'center',
                CONFIG.font.body,
                crA * 0.88,
                1,
              );
              txt(
                'ARJUNA AKSARA',
                225,
                344,
                15,
                C.gold,
                'center',
                CONFIG.font.title,
                crA * 0.92,
                2,
              );
              txt(
                'MODE BEBAS & ARSIP KODEKS',
                1055,
                320,
                12,
                '232,226,210',
                'center',
                CONFIG.font.body,
                crA * 0.88,
                1,
              );
              txt(
                'KINI TERBUKA SEPENUHNYA',
                1055,
                344,
                14,
                C.cyan,
                'center',
                CONFIG.font.mono,
                crA * 0.9,
                1,
              );
              g.restore();
            },
          },
        ],
      },
    ];
  }

  return {
    CONFIG,
    play,
    skip,
    next,
    prev: () => {
      if (active && !ending) {
        if (si > 0) jumpTo(ai, si - 1);
        else if (ai > 0) jumpTo(ai - 1, 0);
      }
    },
    jumpTo,
    isActive: () => active,
    setHost,
    setPaused: (p) => {
      paused = !!p;
    },
    isPaused: () => paused,
    completeInter: () => {
      if (I) {
        cap.i = shot && shot.lines ? shot.lines.length : 0;
        phase = 'outro';
        finishI();
      }
    },
    getActs: () =>
      (ACTS.length ? ACTS : buildActs()).map((a) => ({
        id: a.id || null,
        tag: a.tag,
        title: a.title,
        shots: a.shots.length,
      })),
    // test helpers (safe to ignore)
    _tap: tapAdvance,
    _state: () => {
      const ls = (shot && shot.lines) || [],
        animDur = shotAnimDur(shot);
      return {
        act: ai,
        shot: si,
        scene: si,
        actCount: ACTS.length,
        shotCount: ACTS[ai] ? ACTS[ai].shots.length : 0,
        sceneCount: ACTS[ai] ? ACTS[ai].shots.length : 0,
        cfgKey: shot ? shot.cfgKey : null,
        t: ts,
        tTotal: T,
        I,
        done: I && I.done,
        paused,
        interType: I ? I.type : null,
        phase,
        lineIndex: cap.i,
        lineCount: ls.length,
        lineReady: cap.ready,
        animDur,
        animReady: ts >= animDur,
        canAdvance:
          phase === 'dialogue' &&
          cap.ready &&
          (cap.i < ls.length - 1 || !!(shot && shot.inter) || ts >= animDur),
      };
    },
    _seek: (sec) => {
      for (let k = 0; k < Math.round(sec * 30); k++) {
        T += 1 / 30;
        update(1 / 30);
      }
    },
  };
})();

if (typeof window !== 'undefined') window.Cutscenes = Cutscenes;
if (typeof globalThis !== 'undefined') globalThis.Cutscenes = Cutscenes;
if (typeof module !== 'undefined' && module.exports) module.exports = Cutscenes;
