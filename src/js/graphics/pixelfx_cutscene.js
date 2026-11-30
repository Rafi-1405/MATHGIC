// pixelfx_cutscene.js
// Pre-baked pixel-art character rig & VFX engine for Mathgic cutscenes.
// Adapted from pixelfx core (3D IK skeleton rig, Bayer-dithered Painter, radial light buffer)
// and curated pixelfx effects, baked once into offscreen canvas strips for sustained 60 FPS blitting.
(function (root) {
  'use strict';

  const CONFIG = {
    fpsBake: 15,
    heroBaseH: 38,
    heroBakeFrames: 8,
    heroScaleMul: 2.95,
    vfxBake: {
      sunburst: { w: 128, h: 128, ox: 64, oy: 64, frames: 20, dur: 4.0 },
      runeCircle: { w: 136, h: 100, ox: 68, oy: 78, frames: 20, dur: 4.0 },
      healLotus: { w: 80, h: 104, ox: 40, oy: 92, frames: 18, dur: 1.9 },
      holyPillar: { w: 72, h: 156, ox: 36, oy: 146, frames: 16, dur: 2.4 },
      waveCrash: { w: 200, h: 88, ox: 100, oy: 74, frames: 18, dur: 2.8 },
      blossomMotes: { w: 140, h: 110, ox: 70, oy: 55, frames: 20, dur: 4.0 },
      godRays: { w: 192, h: 144, ox: 96, oy: 140, frames: 16, dur: 3.2 },
      shootingStar: { w: 120, h: 64, ox: 60, oy: 32, frames: 14, dur: 1.4 },
    },
    pal: {
      ink: '#0d0b14',
      gold: [
        '#3b1d2a',
        '#7a3a2c',
        '#c4652e',
        '#f0a040',
        '#ffd25e',
        '#fff0a0',
        '#fffbe0',
        '#ffffff',
      ],
      cyanGold: [
        '#081a2c',
        '#103b54',
        '#186b7c',
        '#20a8a8',
        '#4ff0ff',
        '#ffd84a',
        '#fff4b8',
        '#ffffff',
      ],
      water: [
        '#081830',
        '#0e2e5a',
        '#14508c',
        '#1c76bc',
        '#36a2e0',
        '#78ccf4',
        '#c4ecff',
        '#ffffff',
      ],
      holy: [
        '#2a1c08',
        '#5a3e10',
        '#9a6c18',
        '#d8a428',
        '#ffd84a',
        '#fff09a',
        '#fffbe6',
        '#ffffff',
      ],
      arjuna: {
        ink: '#0d0b14',
        seam: '#1a2342',
        skin: ['#f2c9a0', '#dca87c', '#ba8258', '#8f5d3c'],
        hair: ['#2d2744', '#1d182e', '#130f20', '#0c0914'],
        tunic: ['#5da2ff', '#2e6fd0', '#1e4a98', '#122c64'],
        trim: ['#fff4cc', '#f3ead8', '#c9be9e', '#8e8268'],
        trouser: ['#3a4668', '#2a3350', '#1d243a', '#141828'],
        boot: ['#8a5a32', '#6a4020', '#4d2b14', '#331c0b'],
        cape: ['#3558a8', '#243f82', '#172959', '#0f1b3d'],
        gold: '#ffd84a',
        goldDark: '#b8861e',
        goldLight: '#fff4b8',
        cyan: '#4ff0ff',
        wood: '#7a4d28',
        woodDark: '#4d2e14',
        white: '#ffffff',
      },
    },
  };

  // ---- Math & Noise (from pixelfx/src/core/math.js) ----
  const TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const invLerp = (a, b, x) => (b === a ? 0 : (x - a) / (b - a));
  const seg = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
  const smooth = (e0, e1, x) => {
    const t = seg(x, e0, e1);
    return t * t * (3 - 2 * t);
  };
  const ease = {
    linear: (t) => t,
    inQuad: (t) => t * t,
    outQuad: (t) => 1 - (1 - t) * (1 - t),
    inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    outBack: (t, s = 1.70158) =>
      t <= 0 ? 0 : t >= 1 ? 1 : 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
  };

  function hash() {
    let h = 0x9e3779b9;
    for (let i = 0; i < arguments.length; i++) {
      h = Math.imul(h ^ (arguments[i] | 0), 0x85ebca6b);
      h ^= h >>> 13;
      h = Math.imul(h, 0xc2b2ae35);
      h ^= h >>> 16;
    }
    return h >>> 0;
  }
  const rand = (...ns) => hash.apply(null, ns) / 4294967296;

  class Rng {
    constructor(seed = 1) {
      this.s = seed >>> 0 || 1;
    }
    next() {
      let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    range(a, b) {
      return a + (b - a) * this.next();
    }
    chance(p) {
      return this.next() < p;
    }
    sign() {
      return this.next() < 0.5 ? -1 : 1;
    }
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    }
  }

  function noise(x, seed = 0) {
    const i = Math.floor(x),
      f = x - i,
      u = f * f * (3 - 2 * f);
    return lerp(rand(i, seed), rand(i + 1, seed), u) * 2 - 1;
  }
  function noise2(x, y, seed = 0) {
    const ix = Math.floor(x),
      iy = Math.floor(y),
      fx = x - ix,
      fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx),
      uy = fy * fy * (3 - 2 * fy);
    return (
      lerp(
        lerp(rand(ix, iy, seed), rand(ix + 1, iy, seed), ux),
        lerp(rand(ix, iy + 1, seed), rand(ix + 1, iy + 1, seed), ux),
        uy,
      ) *
        2 -
      1
    );
  }

  // ---- Color helpers (from pixelfx/src/core/color.js) ----
  const rgb = (r, g, b) => (255 << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
  function hex(h) {
    if (typeof h === 'number') return h;
    let s = String(h).replace('#', '');
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    const v = parseInt(s.slice(0, 6), 16);
    return rgb((v >> 16) & 255, (v >> 8) & 255, v & 255);
  }
  const WHITE = hex('#ffffff');
  function fit(r, n) {
    const rr = r.map(hex);
    if (rr.length === n) return rr;
    return Array.from(
      { length: n },
      (_, i) => rr[Math.round((i * (rr.length - 1)) / Math.max(1, n - 1))],
    );
  }
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

  // ---- Frame & Painter (from pixelfx/src/core/fx.js + painter.js) ----
  function createFrame(w, h, ox = 0, oy = 0) {
    return { w, h, ox, oy, color: new Uint32Array(w * h), light: new Uint32Array(w * h) };
  }
  function clearFrame(f) {
    f.color.fill(0);
    f.light.fill(0);
    return f;
  }

  class Painter {
    constructor(frame) {
      this.frame = frame;
      this.reset();
    }
    reset() {
      const f = this.frame;
      this.w = f.w;
      this.h = f.h;
      this.ox = f.ox | 0;
      this.oy = f.oy | 0;
      this.C = f.color;
      this.L = f.light;
      this.tx = 0;
      this.ty = 0;
      this.fx = 1;
      this.cs = 1;
      this.sn = 0;
      this.fade = 1;
      this.lightK = 1;
      return this;
    }
    place(x, y, flip = false, angle = 0) {
      this.tx = x;
      this.ty = y;
      this.fx = flip ? -1 : 1;
      this.cs = Math.cos(angle);
      this.sn = Math.sin(angle);
      return this;
    }
    toX(x, y) {
      return this.tx + x * this.fx * this.cs - y * this.sn;
    }
    toY(x, y) {
      return this.ty + x * this.fx * this.sn + y * this.cs;
    }
    fromX(sx, sy) {
      const dx = sx - this.tx,
        dy = sy - this.ty;
      return (dx * this.cs + dy * this.sn) * this.fx;
    }
    fromY(sx, sy) {
      const dx = sx - this.tx,
        dy = sy - this.ty;
      return -dx * this.sn + dy * this.cs;
    }
    cellX(x, y) {
      return Math.floor(this.toX(Math.floor(x) + 0.5, Math.floor(y) + 0.5));
    }
    cellY(x, y) {
      return Math.floor(this.toY(Math.floor(x) + 0.5, Math.floor(y) + 0.5));
    }
    put(sx, sy, c, a = 1) {
      if (!c) return;
      a *= this.fade;
      if (a < 1 && a <= BAYER[((sy & 3) << 2) | (sx & 3)]) return;
      const x = sx - this.ox,
        y = sy - this.oy;
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      this.C[y * this.w + x] = c;
    }
    add(sx, sy, c, k = 1) {
      k *= this.fade * this.lightK;
      if (k <= 0.004) return;
      const x = sx - this.ox,
        y = sy - this.oy;
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      const i = y * this.w + x,
        d = this.L[i];
      const r = Math.min(255, (d & 255) + (c & 255) * k) | 0;
      const g = Math.min(255, ((d >>> 8) & 255) + ((c >>> 8) & 255) * k) | 0;
      const b = Math.min(255, ((d >>> 16) & 255) + ((c >>> 16) & 255) * k) | 0;
      this.L[i] = (255 << 24) | (b << 16) | (g << 8) | r;
    }
    blendPx(sx, sy, c, a) {
      a *= this.fade;
      if (!c || a <= 0.004) return;
      const x = sx - this.ox,
        y = sy - this.oy;
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      const i = y * this.w + x,
        d = this.C[i],
        da = (d >>> 24) / 255,
        oa = a + da * (1 - a),
        k = a / oa;
      const ch = (s) => (((c >>> s) & 255) * k + ((d >>> s) & 255) * (1 - k)) & 255;
      this.C[i] = (((oa * 255) & 255) << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0);
    }
    blend(x, y, c, a) {
      this.blendPx(this.cellX(x, y), this.cellY(x, y), c, a);
    }
    px(x, y, c) {
      this.put(this.cellX(x, y), this.cellY(x, y), c, 1);
    }
    dot(x, y, c, a = 1) {
      if (a > 0) this.put(this.cellX(x, y), this.cellY(x, y), c, a);
    }
    light(x, y, c, k = 1) {
      this.add(this.cellX(x, y), this.cellY(x, y), c, k);
    }
    each(x0, y0, x1, y1, fn) {
      let ax = Infinity,
        bx = -Infinity,
        ay = Infinity,
        by = -Infinity;
      for (let k = 0; k < 4; k++) {
        const x = k & 1 ? x1 : x0,
          y = k & 2 ? y1 : y0,
          sx = this.toX(x, y),
          sy = this.toY(x, y);
        if (sx < ax) ax = sx;
        if (sx > bx) bx = sx;
        if (sy < ay) ay = sy;
        if (sy > by) by = sy;
      }
      const sx0 = Math.max(Math.floor(ax), this.ox),
        sx1 = Math.min(Math.ceil(bx), this.ox + this.w - 1);
      const sy0 = Math.max(Math.floor(ay), this.oy),
        sy1 = Math.min(Math.ceil(by), this.oy + this.h - 1);
      for (let sy = sy0; sy <= sy1; sy++)
        for (let sx = sx0; sx <= sx1; sx++) {
          const cx = sx + 0.5,
            cy = sy + 0.5;
          fn(this.fromX(cx, cy), this.fromY(cx, cy), sx, sy);
        }
    }
    shade(x0, y0, x1, y1, fn) {
      const o = { c: 0, a: 1, l: 0, k: 0 };
      this.each(x0, y0, x1, y1, (lx, ly, sx, sy) => {
        o.c = 0;
        o.a = 1;
        o.l = 0;
        o.k = 0;
        const c = fn(lx, ly, o) || o.c;
        if (c) this.put(sx, sy, c, o.a);
        if (o.k > 0) this.add(sx, sy, o.l || c, o.k);
      });
    }
    line(x0, y0, x1, y1, c, a = 1) {
      let sx = this.cellX(x0, y0),
        sy = this.cellY(x0, y0);
      const ex = this.cellX(x1, y1),
        ey = this.cellY(x1, y1);
      const dx = Math.abs(ex - sx),
        dy = -Math.abs(ey - sy),
        stepx = sx < ex ? 1 : -1,
        stepy = sy < ey ? 1 : -1;
      const n = Math.max(dx, -dy) || 1,
        fc = typeof c === 'function',
        fa = typeof a === 'function';
      let err = dx + dy,
        i = 0;
      for (;;) {
        const u = i++ / n;
        this.put(sx, sy, fc ? c(u) : c, fa ? a(u) : a);
        if (sx === ex && sy === ey) break;
        const e2 = 2 * err;
        if (e2 >= dy) {
          err += dy;
          sx += stepx;
        }
        if (e2 <= dx) {
          err += dx;
          sy += stepy;
        }
      }
    }
    glow(x, y, r, c, k = 0.5) {
      if (r < 1 || k <= 0.004) return;
      const cx = this.toX(x, y),
        cy = this.toY(x, y);
      const x0 = Math.max(this.ox, Math.floor(cx - r)),
        x1 = Math.min(this.ox + this.w - 1, Math.ceil(cx + r));
      const y0 = Math.max(this.oy, Math.floor(cy - r)),
        y1 = Math.min(this.oy + this.h - 1, Math.ceil(cy + r));
      for (let sy = y0; sy <= y1; sy++) {
        const dy = (sy + 0.5 - cy) / r;
        for (let sx = x0; sx <= x1; sx++) {
          const dx = (sx + 0.5 - cx) / r,
            d2 = dx * dx + dy * dy;
          if (d2 >= 1) continue;
          const f = 1 - Math.sqrt(d2);
          this.add(sx, sy, c, k * f * f);
        }
      }
    }
    glowLine(x0, y0, x1, y1, r, c, k = 0.35) {
      const steps = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / Math.max(1.5, r * 0.45)));
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        this.glow(lerp(x0, x1, u), lerp(y0, y1, u), r, c, k);
      }
    }
  }

  function sparkle(p, x, y, arm, cCore, cRim, glowK = 0.4) {
    p.px(x, y, cCore);
    for (let i = 1; i <= arm; i++) {
      const a = 1 - i / (arm + 1);
      p.dot(x + i, y, i === 1 ? cCore : cRim, a);
      p.dot(x - i, y, i === 1 ? cCore : cRim, a);
      p.dot(x, y + i, i === 1 ? cCore : cRim, a);
      p.dot(x, y - i, i === 1 ? cCore : cRim, a);
    }
    if (glowK > 0) p.glow(x, y, arm * 2.5 + 2, cRim, glowK);
  }

  function cycle(t, T, n, seed, lifeFn, fn) {
    for (let i = 0; i < n; i++) {
      const R = new Rng(hash(seed, i));
      const life = typeof lifeFn === 'function' ? lifeFn(R) : lifeFn;
      const off = R.next() * T;
      const age = (((t - off) % T) + T) % T;
      if (age < life) fn(age, life, new Rng(hash(seed, i, 71)));
    }
  }

  function floorRing(p, cx, cy, r, sy, cFn, a = 1, keep = null) {
    const n = Math.ceil(r * TAU * 1.6) + 8;
    const fc = typeof cFn === 'function';
    for (let j = 0; j < n; j++) {
      const g = (j / n) * TAU;
      if (keep && !keep(g)) continue;
      p.dot(cx + Math.cos(g) * r, cy + Math.sin(g) * r * sy, fc ? cFn(g) : cFn, a);
    }
  }

  function oval(p, cx, cy, rx, ry, cFn, a = 1, keep = null) {
    if (rx < 0.5) return;
    const n = Math.ceil(Math.max(rx, ry) * TAU * 1.5) + 6,
      fc = typeof cFn === 'function';
    for (let j = 0; j < n; j++) {
      const g = (j / n) * TAU;
      if (keep && !keep(g)) continue;
      p.dot(cx + Math.cos(g) * rx, cy + Math.sin(g) * ry, fc ? cFn(g) : cFn, a);
    }
  }

  const GLYPHS = [
    ['.###.', '#...#', '.###.', '..#..', '.###.'],
    ['..#..', '.#.#.', '#...#', '.#.#.', '..#..'],
    ['#####', '..#..', '.###.', '..#..', '#####'],
  ];
  function glyph(p, idx, cx, cy, c, a, glowC) {
    const rows = GLYPHS[idx % GLYPHS.length];
    const x0 = Math.round(cx) - 2,
      y0 = Math.round(cy) - 2;
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 5; i++) {
        if (rows[j][i] === '#') p.dot(x0 + i, y0 + j, c, a);
      }
    if (glowC) p.glow(cx, cy, 4, glowC, 0.22 * a);
  }

  function compositeToImageData(frame, imgData) {
    const d = imgData.data,
      C = frame.color,
      L = frame.light,
      n = frame.w * frame.h;
    for (let i = 0; i < n; i++) {
      const c = C[i],
        l = L[i] & 0xffffff,
        ca = c >>> 24;
      let r = c & 255,
        g = (c >>> 8) & 255,
        b = (c >>> 16) & 255,
        a = ca;
      if (l) {
        const lr = l & 255,
          lg = (l >>> 8) & 255,
          lb = (l >>> 16) & 255;
        if (a < 255) {
          const pa = a / 255,
            pr = r * pa + lr,
            pg = g * pa + lg,
            pb = b * pa + lb;
          const ma = Math.min(255, Math.max(a, Math.max(lr, lg, lb) * 0.92));
          if (ma > 0) {
            const inv = 255 / ma;
            r = Math.min(255, pr * inv);
            g = Math.min(255, pg * inv);
            b = Math.min(255, pb * inv);
            a = ma;
          }
        } else {
          r = Math.min(255, r + lr);
          g = Math.min(255, g + lg);
          b = Math.min(255, b + lb);
        }
      }
      const o = i * 4;
      d[o] = r | 0;
      d[o + 1] = g | 0;
      d[o + 2] = b | 0;
      d[o + 3] = a | 0;
    }
    return imgData;
  }

  // ---- 3D Articulated Pixel-Art Rig for Arjuna Aksara (from pixelfx/src/core/rig.js) ----
  const Rig = (() => {
    const DEG = Math.PI / 180;
    const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross = (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
    const vlen = (a) => Math.hypot(a[0], a[1], a[2]);
    const unit = (a) => mul(a, 1 / (vlen(a) || 1e-6));
    const rotY = (t) => {
      const c = Math.cos(t),
        s = Math.sin(t);
      return [c, 0, s, 0, 1, 0, -s, 0, c];
    };
    const rotZ = (t) => {
      const c = Math.cos(t),
        s = Math.sin(t);
      return [c, -s, 0, s, c, 0, 0, 0, 1];
    };
    const mm = (A, B) => {
      const o = new Array(9);
      for (let r = 0; r < 3; r++)
        for (let c = 0; c < 3; c++)
          o[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c];
      return o;
    };
    const mv = (M, v) => [
      M[0] * v[0] + M[1] * v[1] + M[2] * v[2],
      M[3] * v[0] + M[4] * v[1] + M[5] * v[2],
      M[6] * v[0] + M[7] * v[1] + M[8] * v[2],
    ];

    const M = {
      pelvis: 19.7,
      spine1: 2.8,
      spine2: 4.6,
      shoulderUp: 2.5,
      shoulderOut: 5.9,
      neckUp: 4.0,
      headUp: 3.1,
      hipDown: 1.1,
      hipOut: 2.8,
      thigh: 8.6,
      shin: 8.3,
      upper: 7.6,
      fore: 7.4,
      turn: 36 * DEG,
    };
    const STAND = {
      lean: 0,
      crouch: 0,
      fx: -3,
      fy: -15,
      bx: 5,
      by: -15,
      ffx: -2,
      ffy: -4,
      fbx: 3,
      fby: -4,
    };

    function ik(a, target, L1, L2, pole) {
      let to = sub(target, a),
        d = vlen(to);
      const reach = L1 + L2 - 0.02;
      if (d > reach) {
        to = mul(to, reach / d);
        d = reach;
      }
      const u = unit(to),
        along = (L1 * L1 - L2 * L2 + d * d) / (2 * d),
        h = Math.sqrt(Math.max(0, L1 * L1 - along * along));
      let v = sub(pole, mul(u, dot(pole, u)));
      v = vlen(v) < 1e-4 ? unit(cross(u, [0, 0, 1])) : unit(v);
      return { joint: add(a, add(mul(u, along), mul(v, h))), end: add(a, to), u, v };
    }
    const boneFrame = (a, b, pole) => {
      const x = unit(sub(b, a));
      let y = sub(pole, mul(x, dot(pole, x)));
      y = vlen(y) < 1e-4 ? unit(cross(x, [0, 0, 1])) : unit(y);
      const z = cross(x, y);
      return { t: a, R: [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]] };
    };

    const BW = 112,
      BH = 96,
      OX = 56,
      OY = 74;
    const Zb = new Float32Array(BW * BH),
      Tone = new Float32Array(BW * BH),
      Part = new Uint8Array(BW * BH),
      Col = new Uint32Array(BW * BH);
    const touched = [];
    const LIGHT = unit([-0.55, 0.72, 0.5]);
    const PART = {
      pelvis: 1,
      waist: 2,
      chest: 3,
      neck: 4,
      head: 5,
      face: 6,
      upperN: 7,
      elbowN: 8,
      foreN: 9,
      handN: 10,
      upperF: 11,
      elbowF: 12,
      foreF: 13,
      handF: 14,
      thighN: 15,
      kneeN: 16,
      shinN: 17,
      footN: 18,
      thighF: 19,
      kneeF: 20,
      shinF: 21,
      footF: 22,
      staff: 23,
      cape: 24,
      eye: 25,
    };

    const PAL_A = CONFIG.pal.arjuna;
    const R_SKIN = PAL_A.skin.map(hex),
      R_HAIR = PAL_A.hair.map(hex),
      R_TUNIC = PAL_A.tunic.map(hex);
    const R_TRIM = PAL_A.trim.map(hex),
      R_TROUSER = PAL_A.trouser.map(hex),
      R_BOOT = PAL_A.boot.map(hex),
      R_CAPE = PAL_A.cape.map(hex);
    const INK = hex(PAL_A.ink),
      SEAM = hex(PAL_A.seam),
      GOLD = hex(PAL_A.gold),
      GOLD_D = hex(PAL_A.goldDark),
      GOLD_L = hex(PAL_A.goldLight);
    const CYAN = hex(PAL_A.cyan),
      WOOD = hex(PAL_A.wood),
      WOOD_D = hex(PAL_A.woodDark);

    function plot(wx, wy, z, tone, part, fixedCol) {
      const ix = OX + Math.round(wx),
        iy = OY - Math.round(wy);
      if (ix < 1 || ix >= BW - 1 || iy < 1 || iy >= BH - 1) return;
      const i = iy * BW + ix;
      if (Part[i] === 0) touched.push(i);
      else if (z <= Zb[i]) return;
      Zb[i] = z;
      Tone[i] = tone;
      Part[i] = part;
      Col[i] = fixedCol || 0;
    }
    function sphere(c, r, part, clipFloor) {
      const x0 = Math.floor(c[0] - r),
        x1 = Math.ceil(c[0] + r),
        y0 = Math.floor(c[1] - r),
        y1 = Math.ceil(c[1] + r);
      for (let wy = y0; wy <= y1; wy++)
        for (let wx = x0; wx <= x1; wx++) {
          if (clipFloor && wy < 1.2) continue;
          const dx = wx - c[0],
            dy = wy - c[1],
            d2 = dx * dx + dy * dy;
          if (d2 > r * r) continue;
          const dz = Math.sqrt(r * r - d2),
            n = [dx / r, dy / r, dz / r];
          plot(wx, wy, c[2] + dz, dot(n, LIGHT), part, 0);
        }
    }
    function sweep(a, b, ra, rb, part, clipFloor, bulge = 0) {
      const n = Math.max(2, Math.ceil(vlen(sub(b, a)) / 0.45));
      for (let k = 0; k <= n; k++) {
        const u = k / n;
        sphere(
          add(a, mul(sub(b, a), u)),
          ra + (rb - ra) * u + bulge * Math.sin(u * Math.PI),
          part,
          clipFloor,
        );
      }
    }
    function ellipsoid(c, R, r, part, clipFloor) {
      const big = Math.max(r[0], r[1], r[2]),
        x0 = Math.floor(c[0] - big),
        x1 = Math.ceil(c[0] + big),
        y0 = Math.floor(c[1] - big),
        y1 = Math.ceil(c[1] + big);
      const D = [1 / (r[0] * r[0]), 1 / (r[1] * r[1]), 1 / (r[2] * r[2])],
        A = new Array(9);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++)
          A[i * 3 + j] =
            R[i * 3] * D[0] * R[j * 3] +
            R[i * 3 + 1] * D[1] * R[j * 3 + 1] +
            R[i * 3 + 2] * D[2] * R[j * 3 + 2];
      for (let wy = y0; wy <= y1; wy++)
        for (let wx = x0; wx <= x1; wx++) {
          if (clipFloor && wy < 1.2) continue;
          const dx = wx - c[0],
            dy = wy - c[1],
            qa = A[8],
            qb = 2 * (A[2] * dx + A[5] * dy),
            qc = A[0] * dx * dx + 2 * A[1] * dx * dy + A[4] * dy * dy - 1,
            disc = qb * qb - 4 * qa * qc;
          if (disc < 0) continue;
          const dz = (-qb + Math.sqrt(disc)) / (2 * qa);
          const n = unit([
            A[0] * dx + A[1] * dy + A[2] * dz,
            A[3] * dx + A[4] * dy + A[5] * dz,
            A[6] * dx + A[7] * dy + A[8] * dz,
          ]);
          plot(wx, wy, c[2] + dz, dot(n, LIGHT), part, 0);
        }
    }

    function colorForPart(part, tIdx) {
      if (part === PART.head) return R_HAIR[tIdx];
      if (part === PART.face || part === PART.neck || part === PART.handN || part === PART.handF)
        return R_SKIN[tIdx];
      if (
        part === PART.chest ||
        part === PART.upperN ||
        part === PART.foreN ||
        part === PART.upperF ||
        part === PART.foreF
      )
        return R_TUNIC[tIdx];
      if (part === PART.waist) return R_TRIM[tIdx];
      if (
        part === PART.pelvis ||
        part === PART.thighN ||
        part === PART.kneeN ||
        part === PART.shinN ||
        part === PART.thighF ||
        part === PART.kneeF ||
        part === PART.shinF
      )
        return R_TROUSER[tIdx];
      if (part === PART.footN || part === PART.footF) return R_BOOT[tIdx];
      if (part === PART.cape) return R_CAPE[tIdx];
      return R_TUNIC[tIdx];
    }

    function solvePose(pose) {
      const q = { ...STAND, ...pose },
        lean = q.lean;
      const fwd = (q.fx - STAND.fx) / 24,
        farFwd = (q.bx - STAND.bx) / 22;
      let turn =
        M.turn + (fwd >= 0 ? -44 * DEG * Math.min(1, fwd) : 28 * DEG * Math.min(1, -fwd * 1.8));
      turn += farFwd > 0 ? 34 * DEG * Math.min(1, farFwd) : 0;
      if (q.turn !== undefined) turn = q.turn;
      const hipTurn = M.turn + (turn - M.turn) * 0.45,
        tilt = Math.atan2(lean, 13);
      const Rp = mm(rotZ(-tilt * 0.25), rotY(-hipTurn)),
        Rc = mm(rotZ(-tilt), rotY(-turn));
      const ankleN = [q.ffx, -q.ffy - 1.8, 2.4],
        ankleF = [q.fbx, -q.fby - 1.8, -2.4];
      let pelvis = [lean * 0.2, M.pelvis - q.crouch, 0];
      const hipAt = (s) => add(pelvis, mv(Rp, [0, -M.hipDown, s * M.hipOut]));
      const maxLeg = (M.thigh + M.shin) * 0.995;
      for (const [s, a] of [
        [1, ankleN],
        [-1, ankleF],
      ]) {
        const h = hipAt(s),
          dx = h[0] - a[0],
          dz = h[2] - a[2],
          flat = dx * dx + dz * dz;
        if (flat < maxLeg * maxLeg) {
          const top = a[1] + Math.sqrt(maxLeg * maxLeg - flat);
          if (h[1] > top) pelvis = [pelvis[0], pelvis[1] - (h[1] - top), pelvis[2]];
        }
      }
      const waist = add(pelvis, [
        Math.sin(tilt * 0.45) * M.spine1,
        Math.cos(tilt * 0.45) * M.spine1,
        0,
      ]);
      const chest = add(waist, [Math.sin(tilt) * M.spine2, Math.cos(tilt) * M.spine2, 0]);
      const neck = add(chest, mv(Rc, [0, M.neckUp, 0]));
      const headTurn = M.turn * 0.9 + (turn - M.turn) * 0.35,
        nod = tilt * 0.35 + (q.hy || 0) * 7 * DEG;
      const Rh = mm(rotZ(-nod), rotY(-headTurn));
      const head = add(neck, mv(Rh, [0.15, M.headUp, 0]));
      const pick = (s, target) => {
        const base = add(chest, mv(Rc, [0, M.shoulderUp, s * M.shoulderOut])),
          to = sub(target, base),
          d = vlen(to);
        return add(base, mul(unit(to), Math.min(1.8, Math.max(0, d - 11) * 0.35)));
      };
      const nearT = [q.fx, -q.fy, 4.5],
        farT = [q.bx, -q.by, -4.2];
      const sN = pick(1, nearT),
        sF = pick(-1, farT);
      const pole = (s, T, shoulder) => {
        const up = clamp((T[1] - shoulder[1] + 2) / 10);
        return [-0.55 + up * 1.1, -1 + up * 0.9, s * (0.45 + up * 0.5)];
      };
      const armN = ik(sN, nearT, M.upper, M.fore, pole(1, nearT, sN));
      const armF = ik(sF, farT, M.upper, M.fore, pole(-1, farT, sF));
      const kneePole = (s) => mv(Rp, [1, 0, s * 0.35]);
      const hipN = hipAt(1),
        hipF = hipAt(-1);
      const legN = ik(hipN, ankleN, M.thigh, M.shin, kneePole(1));
      const legF = ik(hipF, ankleF, M.thigh, M.shin, kneePole(-1));
      const footDir = (s) => {
        const t = hipTurn * 0.6 + s * 8 * DEG;
        return [Math.cos(t), 0, Math.sin(t)];
      };
      return {
        B: {
          pelvis: { t: pelvis, R: Rp },
          waist: { t: waist, R: mm(rotZ(-tilt * 0.6), rotY(-(turn + hipTurn) / 2)) },
          chest: { t: chest, R: Rc },
          head: { t: head, R: Rh },
          neck: { t: neck, R: Rh },
          footN: { t: legN.end, R: rotY(-Math.atan2(footDir(1)[2], footDir(1)[0])) },
          footF: { t: legF.end, R: rotY(-Math.atan2(footDir(-1)[2], footDir(-1)[0])) },
        },
        armN,
        armF,
        legN,
        legF,
        sN,
        sF,
        hipN,
        hipF,
        q,
      };
    }

    function rasterArjuna(frame, phase, poseName, staffGlow) {
      clearFrame(frame);
      const a = phase * TAU;
      const br = Math.sin(a) * 0.6;
      const sway = Math.sin(a) * 1.6;
      let pose;
      if (poseName === 'channel') {
        pose = {
          lean: -1.5,
          crouch: 0.4 - br * 0.5,
          turn: 0.38,
          fx: 9,
          fy: -34 + br,
          bx: -7,
          by: -20 - br,
          hy: -0.6,
          sway,
          phase,
        };
      } else if (poseName === 'lie') {
        pose = {
          lean: 1.0,
          crouch: 0.5,
          turn: 0.25,
          fx: 4,
          fy: -19 + br * 0.5,
          bx: -4,
          by: -17,
          hy: 0.4,
          sway: Math.sin(a) * 0.9,
          phase,
          noStaff: true,
        };
      } else {
        pose = {
          lean: 0.4,
          crouch: br * 0.4,
          turn: 0.48,
          fx: 8,
          fy: -23 + br,
          bx: -6,
          by: -17 + br * 0.5,
          hy: 0,
          sway,
          phase,
        };
      }
      const S = solvePose(pose),
        B = S.B,
        clip = true;

      // Flowing sapphire cloak behind torso/shoulders
      const neckP = B.neck.t;
      for (let u = 0; u <= 1; u += 0.03) {
        const wv = Math.sin(a - u * 2.8) * (1.5 + u * 2.8) + pose.sway * u;
        const px = neckP[0] - 2.5 - u * 9.5 + wv;
        const py = neckP[1] + 2 - u * 24;
        const wid = 2.6 + u * 4.8;
        for (let k = -wid; k <= wid; k += 0.7) {
          plot(
            px + k * 0.35,
            py,
            -3.5 - u * 1.5,
            0.5 - u * 0.35 + (k < 0 ? 0.2 : -0.15),
            PART.cape,
            k > wid - 1.1 ? GOLD_D : 0,
          );
        }
      }

      // Main 3D articulated body
      ellipsoid(
        add(B.pelvis.t, mv(B.pelvis.R, [0, -0.2, 0])),
        B.pelvis.R,
        [2.9, 2.6, 4.2],
        PART.pelvis,
        clip,
      );
      sweep(B.pelvis.t, B.chest.t, 3.0, 3.4, PART.waist, clip);
      ellipsoid(
        add(B.chest.t, mv(B.chest.R, [0.2, 0.9, 0])),
        B.chest.R,
        [3.5, 4.3, 5.6],
        PART.chest,
        clip,
      );
      sweep(B.neck.t, add(B.neck.t, mv(B.head.R, [0, 1.6, 0])), 1.25, 1.15, PART.neck, clip);
      ellipsoid(B.head.t, B.head.R, [3.1, 3.4, 2.9], PART.head, clip);
      ellipsoid(
        add(B.head.t, mv(B.head.R, [0.85, -0.45, 0])),
        B.head.R,
        [2.45, 2.75, 2.35],
        PART.face,
        clip,
      );
      const legDraw = (A, hip, th, kn, sh, ft, ftB) => {
        sweep(hip, A.joint, 3.1, 2.2, th, clip);
        sphere(A.joint, 1.85, kn, clip);
        sweep(A.joint, A.end, 2.1, 1.4, sh, clip, 0.4);
        sweep(
          add(ftB.t, mv(ftB.R, [-1.5, -0.6, 0])),
          add(ftB.t, mv(ftB.R, [4.6, -1.1, 0])),
          1.7,
          1.25,
          ft,
          clip,
        );
      };
      legDraw(S.legN, S.hipN, PART.thighN, PART.kneeN, PART.shinN, PART.footN, B.footN);
      legDraw(S.legF, S.hipF, PART.thighF, PART.kneeF, PART.shinF, PART.footF, B.footF);

      const armDraw = (A, sh, up, el, fo, ha) => {
        sphere(sh, 2.5, up, clip);
        sweep(sh, A.joint, 2.1, 1.6, up, clip);
        sphere(A.joint, 1.45, el, clip);
        sweep(A.joint, A.end, 1.6, 1.25, fo, clip, 0.15);
        sphere(A.end, 1.85, ha, clip);
      };
      armDraw(S.armN, S.sN, PART.upperN, PART.elbowN, PART.foreN, PART.handN);
      armDraw(S.armF, S.sF, PART.upperF, PART.elbowF, PART.foreF, PART.handF);

      // Golden sash clasp on chest + hair bang tuft + eyes
      const crest = add(B.chest.t, mv(B.chest.R, [3.2, 1.2, 1.0]));
      plot(crest[0], crest[1], crest[2] + 0.6, 0.9, PART.chest, GOLD);
      plot(crest[0], crest[1] - 1, crest[2] + 0.6, 0.9, PART.chest, GOLD_D);
      const eyeBase = add(B.head.t, mv(B.head.R, [2.7, -0.3, 1.2]));
      plot(eyeBase[0], eyeBase[1], eyeBase[2] + 0.5, 0.9, PART.eye, INK);
      const crownT = add(B.head.t, mv(B.head.R, [0.5, 3.2, 0.2]));
      plot(crownT[0], crownT[1] + 0.5, crownT[2] + 0.3, 0.9, PART.head, R_HAIR[0]);
      plot(crownT[0] + 1, crownT[1] + 0.2, crownT[2] + 0.3, 0.9, PART.head, R_HAIR[1]);

      // Sacred Trigonometric Staff held by near hand (stand / channel)
      if (!pose.noStaff) {
        const hPos = S.armN.end;
        const sx = hPos[0] + (poseName === 'channel' ? 1.5 : 0.8);
        const topY = poseName === 'channel' ? hPos[1] + 18 : hPos[1] + 16;
        const botY = Math.max(0.5, hPos[1] - 20);
        for (let wy = botY; wy <= topY; wy += 0.5) {
          const isHead = wy > topY - 4.5;
          plot(
            sx,
            wy,
            hPos[2] + 0.4,
            0.9,
            PART.staff,
            isHead ? GOLD : wy % 3 < 0.7 ? GOLD_D : WOOD,
          );
          plot(sx - 0.7, wy, hPos[2] + 0.2, 0.6, PART.staff, isHead ? GOLD_L : WOOD_D);
        }
        // Crescent & orb at staff apex
        const oy = topY + 2.5;
        plot(sx - 2, oy - 1, hPos[2] + 0.8, 1, PART.staff, GOLD);
        plot(sx + 2, oy - 1, hPos[2] + 0.8, 1, PART.staff, GOLD);
        plot(sx - 2, oy + 1, hPos[2] + 0.8, 1, PART.staff, GOLD_D);
        plot(sx + 2, oy + 1, hPos[2] + 0.8, 1, PART.staff, GOLD_D);
        plot(sx, oy, hPos[2] + 1.0, 1, PART.staff, staffGlow > 0.4 ? WHITE : CYAN);
      }

      // Quantize tones & shade parts
      const dimPart = (p) =>
        (p >= PART.upperF && p <= PART.handF) || (p >= PART.thighF && p <= PART.footF) ? 1 : 0;
      for (let k = 0; k < touched.length; k++) {
        const i = touched[k];
        if (Col[i]) continue;
        const v = Tone[i],
          p = Part[i];
        let ti = v > 0.78 ? 0 : v > 0.38 ? 1 : v > 0.06 ? 2 : 3;
        ti = Math.min(3, ti + dimPart(p));
        Col[i] = colorForPart(p, ti);
      }
      // Seams between parts
      const marks = [];
      for (let k = 0; k < touched.length; k++) {
        const i = touched[k];
        for (const d of [1, BW]) {
          const j = i + d;
          if (Part[j] === 0 || Part[j] === Part[i]) continue;
          const far = Zb[i] < Zb[j] ? i : j,
            dz = Math.abs(Zb[i] - Zb[j]);
          if (dz > 2.2 || Part[i] === PART.staff || Part[j] === PART.staff) marks.push([far, INK]);
          else marks.push([far, SEAM]);
        }
      }
      for (let k = 0; k < marks.length; k++) Col[marks[k][0]] = marks[k][1];

      // Transfer pixels + 1px ink outline into Pixelfx frame
      const p = new Painter(frame).place(0, 0);
      const ring = new Set();
      for (let k = 0; k < touched.length; k++) {
        const i = touched[k];
        const x = (i % BW) - OX,
          y = ((i / BW) | 0) - OY;
        p.px(x, y, Col[i]);
        for (const d of [-1, 1, -BW, BW]) {
          const j = i + d;
          if (Part[j] === 0) ring.add(j);
        }
      }
      ring.forEach((j) => {
        const x = (j % BW) - OX,
          y = ((j / BW) | 0) - OY;
        p.px(x, y, INK);
      });

      // Staff apex glow aura
      if (!pose.noStaff && staffGlow > 0.05) {
        const hPos = S.armN.end;
        const sx = hPos[0] + (poseName === 'channel' ? 1.5 : 0.8);
        const oy = (poseName === 'channel' ? hPos[1] + 18 : hPos[1] + 16) + 2.5;
        p.glow(sx, -oy, 9 + 7 * staffGlow, GOLD, 0.38 + 0.45 * staffGlow);
        p.glow(sx, -oy, 4, WHITE, 0.4 * staffGlow);
      }

      for (let k = 0; k < touched.length; k++) Part[touched[k]] = 0;
      touched.length = 0;
    }

    return { rasterArjuna };
  })();

  // ---- Curated Pixelfx Draw Functions (for pre-baking into sprite strips) ----
  const FX_DRAW = {
    sunburst(p, t, dur) {
      const C = fit(CONFIG.pal.holy, 8),
        N = 16,
        R0 = 9,
        CORE = 4.5,
        RING = 7.5;
      const rot = (t / dur) * ((2 * TAU) / N);
      p.glow(0, 0, 58, C[4], 0.28 + 0.06 * Math.sin((t / dur) * TAU * 2));
      for (let i = 0; i < N; i++) {
        const a = rot + ((i + 0.5) * TAU) / N,
          L = 14 + 6 * Math.sin(a * 3 + (t / dur) * TAU);
        p.line(
          Math.cos(a) * (R0 + 1),
          Math.sin(a) * (R0 + 1),
          Math.cos(a) * (R0 + L),
          Math.sin(a) * (R0 + L),
          (u) => (u < 0.3 ? C[6] : C[5]),
          (u) => 0.65 - u * 0.75,
        );
      }
      for (let i = 0; i < N; i++) {
        const a = rot + (i * TAU) / N,
          long = i % 2 === 0,
          breathe = 0.86 + 0.14 * Math.sin(a * 3 - (t / dur) * TAU * 2);
        const L = (long ? 34 : 20) * breathe,
          w0 = long ? 3.8 : 2.4;
        const ca = Math.cos(a),
          sa = Math.sin(a),
          x1 = ca * (R0 + L),
          y1 = sa * (R0 + L),
          pad = w0 + 1;
        p.shade(
          Math.min(0, x1) - pad,
          Math.min(0, y1) - pad,
          Math.max(0, x1) + pad,
          Math.max(0, y1) + pad,
          (x, y, out) => {
            const u = (x * ca + y * sa - R0) / L;
            if (u < 0 || u > 1) return;
            const across = Math.abs(-x * sa + y * ca),
              w = (w0 / 2) * (1 - u * 0.85) + 0.25;
            if (across > w) return;
            const spine = across < 0.5;
            out.c = spine
              ? u < 0.4
                ? WHITE
                : u < 0.75
                  ? C[6]
                  : C[5]
              : u < 0.3
                ? C[6]
                : u < 0.62
                  ? C[5]
                  : C[4];
            out.a = u < 0.72 ? 1 : (1 - (u - 0.72) / 0.28) * 1.2;
          },
        );
        if (long) {
          const g = ((((t / dur) * 2 + (a * 3) / TAU) % 1) + 1) % 1,
            r = R0 + g * L;
          p.px(Math.cos(a) * r, Math.sin(a) * r, WHITE);
          p.glow(Math.cos(a) * r, Math.sin(a) * r, 5, C[6], 0.42 * (1 - g));
        }
      }
      p.shade(-RING - 2, -RING - 2, RING + 2, RING + 2, (x, y, out) => {
        const d = Math.hypot(x, y);
        if (d > RING) return;
        const flick = 0.5 + 0.5 * Math.sin(Math.atan2(y, x) * 5 + (t / dur) * TAU * 3);
        out.c =
          d < CORE
            ? WHITE
            : d < CORE + 1.5
              ? flick > 0.6
                ? WHITE
                : C[6]
              : flick > 0.5
                ? C[5]
                : C[4];
      });
      p.glow(0, 0, 16, WHITE, 0.25);
    },

    runeCircle(p, t, dur) {
      const C = fit(CONFIG.pal.cyanGold, 8),
        R = 45,
        RR = 38,
        RI = 22,
        RC = 7,
        SY = 0.3,
        NR = 12;
      const ph = t / dur,
        spin = (ph * TAU) / 4,
        chase = ph * TAU * 2;
      const gap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
      const lit = (g, w) => gap(g, chase) < w || gap(g, chase + Math.PI) < w;
      const pulse = 0.85 + 0.15 * Math.sin(ph * TAU * 4);
      p.glow(0, 0, R * 1.35, C[4], 0.22 * pulse);
      for (const far of [true, false]) {
        const keep = far ? (g) => Math.sin(g) < 0 : (g) => Math.sin(g) >= 0;
        const tone = (g, hi, lo) => (Math.sin(g) < 0 ? lo : hi);
        floorRing(
          p,
          0,
          0,
          R,
          SY,
          (g) => (lit(g, 0.22) ? WHITE : lit(g, 0.5) ? C[6] : tone(g, C[5], C[4])),
          1,
          keep,
        );
        floorRing(p, 0, 0, RI, SY, (g) => tone(g, C[4], C[3]), 1, keep);
        floorRing(p, 0, 0, RC, SY, (g) => tone(g, C[6], C[5]), 1, keep);
        const pts = [0, 1, 2, 3].map((k) => {
          const g = -spin + (k * TAU) / 4 + Math.PI / 4;
          return [Math.cos(g) * RI, Math.sin(g) * RI * SY];
        });
        for (let k = 0; k < 4; k++) {
          const a = pts[k],
            b = pts[(k + 1) % 4];
          if (a[1] < 0 === far || b[1] < 0 === far)
            p.line(a[0], a[1], b[0], b[1], far ? C[3] : C[5], 0.9);
        }
        for (let k = 0; k < NR; k++) {
          const g = spin + ((k + 0.5) * TAU) / NR;
          if (Math.sin(g) < 0 !== far) continue;
          const x = Math.cos(g) * RR,
            y = Math.sin(g) * RR * SY,
            hot = lit(g, 0.24);
          glyph(
            p,
            k % 3,
            x,
            y - 1 + Math.sin(ph * TAU * 4 + 4 * g) * 0.5,
            hot ? WHITE : far ? C[4] : C[6],
            1,
            hot ? C[5] : C[4],
          );
        }
      }
      for (const g of [chase, chase + Math.PI]) {
        const x = Math.cos(g) * R,
          y = Math.sin(g) * R * SY;
        sparkle(p, x, y, 2.5, C[6], C[5], 0.45);
      }
      cycle(
        t,
        dur,
        36,
        41,
        (r) => r.range(1.1, 1.8),
        (age, life, r) => {
          const q = age / life,
            ang = r.range(0, TAU) + q * 1.1,
            rr = r.pick([R, RR, RI]) * (1 - 0.3 * q);
          const x = Math.cos(ang) * rr,
            y = Math.sin(ang) * rr * SY - (2 + ease.outQuad(q) * 44);
          const a = Math.min(1, q * 5) * (1 - smooth(0.65, 1, q));
          p.dot(x, y, r.chance(0.4) ? WHITE : C[5], a);
          p.glow(x, y, 3, C[4], 0.25 * a);
        },
      );
    },

    healLotus(p, t, dur) {
      const C = fit(CONFIG.pal.holy, 8),
        NP = 8,
        PR = 16,
        SY = 0.3,
        TOPY = -44;
      const cyclePh = (t % dur) / dur;
      for (const back of [true, false]) {
        for (let k = 0; k < NP; k++) {
          const ang = (k / NP) * TAU + 0.2 + t * 0.4;
          const near = Math.sin(ang) >= 0;
          if (near === back) continue;
          const b = 0.72 + 0.28 * Math.sin(cyclePh * TAU + k * 0.8);
          const ca = Math.cos(ang),
            sa = Math.sin(ang),
            rb = 6,
            rt = rb + 9 * b,
            h = (k % 2 ? 7 : 9) * b;
          const bx = ca * rb,
            by = sa * rb * SY,
            tx = ca * rt,
            ty = sa * rt * SY - h,
            L = Math.hypot(tx - bx, ty - by);
          if (L < 1.5) continue;
          const ux = (tx - bx) / L,
            uy = (ty - by) / L,
            W = 4.6 * (0.35 + 0.65 * Math.abs(sa)),
            pad = W + 1;
          p.each(
            Math.min(bx, tx) - pad,
            Math.min(by, ty) - pad,
            Math.max(bx, tx) + pad,
            Math.max(by, ty) + pad,
            (x, y, sx, sy) => {
              const dx = x - bx,
                dy = y - by,
                u = (dx * ux + dy * uy) / L;
              if (u < 0 || u > 1) return;
              const hw = W * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.6)), 0.7) + 0.2,
                v = Math.abs(-dx * uy + dy * ux) / hw;
              if (v > 1) return;
              if (u > 0.9) return p.put(sx, sy, WHITE, 1);
              if (v > 0.7) return p.put(sx, sy, u < 0.35 ? C[3] : C[5], 1);
              p.blendPx(sx, sy, u < 0.45 ? C[4] : C[5], back ? 0.55 : 0.42);
            },
          );
          p.glow(tx, ty, 5, C[5], 0.3 * b);
        }
        const hoopU = cyclePh;
        const hy = lerp(-2, TOPY, ease.inOutSine(hoopU)),
          hr = lerp(PR, 11, hoopU);
        const keep = back ? (g) => Math.sin(g) < 0 : (g) => Math.sin(g) >= 0;
        oval(
          p,
          0,
          hy,
          hr,
          hr * SY,
          (g) => (Math.sin(g) > 0.5 ? WHITE : C[6]),
          back ? 0.65 : 0.95,
          keep,
        );
      }
      for (let k = 0; k < 10; k++) {
        const u = (cyclePh + k / 10) % 1,
          g = u * TAU * 1.4 + k * 0.7,
          rr = lerp(PR * 0.85, 8, u);
        const mx = Math.cos(g) * rr,
          my = Math.sin(g) * rr * SY - u * 48;
        const a = Math.sin(u * Math.PI);
        if (k % 3 === 0) sparkle(p, mx, my, 2, WHITE, C[5], 0.35 * a);
        else {
          p.dot(mx, my, C[6], a);
          p.glow(mx, my, 4, C[4], 0.3 * a);
        }
      }
    },

    holyPillar(p, t, dur) {
      const C = fit(CONFIG.pal.holy, 8),
        ph = t / dur;
      p.glow(0, -10, 32, C[4], 0.32);
      p.shade(-18, -142, 18, 2, (x, y, out) => {
        const ax = Math.abs(x),
          hy = clamp(-y / 140);
        const w = lerp(12, 7, Math.pow(hy, 0.7)) + Math.sin(hy * 10 - ph * TAU * 2) * 1.1;
        if (ax > w) return;
        const edge = ax / w,
          vfade = 1 - smooth(0.55, 1, hy);
        out.c = ax < 2.2 ? WHITE : edge < 0.55 ? C[6] : C[5];
        out.a = (1 - edge * edge) * vfade * 0.72;
        out.k = (1 - edge) * vfade * 0.32;
        out.l = C[5];
      });
      floorRing(p, 0, 0, 18, 0.3, C[5], 0.9);
      for (let i = 0; i < 14; i++) {
        const u = (ph * 1.5 + i / 14) % 1,
          x = Math.sin(i * 5.2) * 11,
          y = -u * 135,
          a = Math.sin(u * Math.PI);
        p.dot(x, y, i % 3 === 0 ? WHITE : C[6], a);
        p.glow(x, y, 4, C[5], 0.35 * a);
      }
    },

    waveCrash(p, t, dur) {
      const C = fit(CONFIG.pal.water, 8),
        S = 6;
      const u = (t % dur) / dur;
      const env = Math.sin(Math.PI * clamp(u));
      const crestX = -46 + 92 * ease.inOutSine(u);
      const crestH = 3 + 22 * env;
      for (let X = -84; X < 84; X++) {
        const edge = (1 - smooth(52, 84, Math.abs(X))) * env;
        if (edge <= 0.03) continue;
        const dx = X - crestX,
          fw = dx < 0 ? 26 : 10;
        const h = crestH * Math.exp(-((dx / fw) ** 2));
        if (h < 1.5) continue;
        const near = Math.exp(-((dx / 9) ** 2));
        for (let Y = Math.floor(-h); Y < -1; Y++) {
          const botFade = smooth(-0.5, -5.5, Y);
          if (botFade <= 0.05) continue;
          const depth = Y + h,
            uu = depth / h;
          let c;
          if (depth < 1.3)
            c = near > 0.35 && crestH > 10 && noise(X * 0.55 + t * 8, S) > -0.35 ? WHITE : C[6];
          else if (depth < 2.8 && near > 0.25 && crestH > 10) c = C[7];
          else c = C[clamp(Math.floor(3 + (1 - uu) * 2.5 + near * 1.4), 2, 6)];
          p.blendPx(p.cellX(X, Y), p.cellY(X, Y), c, edge * botFade * 0.82);
        }
      }
      if (u > 0.38 && u < 0.92) {
        const k = Math.sin((Math.PI * (u - 0.38)) / 0.54);
        for (let i = 0; i < 18; i++) {
          const spA = -Math.PI * (0.12 + (i / 17) * 0.76),
            rad = 6 + k * (12 + (i % 4) * 5);
          const sx = crestX + 6 + Math.cos(spA) * rad,
            sy = -crestH * 0.72 + Math.sin(spA) * rad;
          p.blend(sx, sy, i % 2 ? WHITE : C[6], 0.85 * k);
        }
      }
    },

    blossomMotes(p, t, dur) {
      const C = fit(CONFIG.pal.cyanGold, 8),
        ph = t / dur;
      cycle(
        t,
        dur,
        22,
        91,
        (r) => r.range(1.6, 3.2),
        (age, life, r) => {
          const q = age / life;
          const x = r.range(-56, 56) + Math.sin(q * TAU * 1.5 + r.next() * 4) * 14 + ph * 8;
          const y = r.range(-44, 24) + q * 34;
          const a = Math.sin(q * Math.PI);
          const col = r.chance(0.55) ? C[5] : r.chance(0.5) ? C[4] : C[6];
          p.dot(x, y, col, a);
          p.dot(x + 1, y, WHITE, a * 0.6);
          p.glow(x, y, 4, col, 0.28 * a);
        },
      );
      cycle(t, dur, 10, 113, 0.9, (age, life, r) => {
        const q = age / life,
          a = Math.sin(q * Math.PI);
        sparkle(
          p,
          r.range(-54, 54),
          r.range(-42, 34),
          1 + Math.round(a * 1.8),
          WHITE,
          C[5],
          0.35 * a,
        );
      });
    },

    godRays(p, t, dur) {
      const C = fit(CONFIG.pal.holy, 8),
        ph = t / dur;
      const rays = [
        [-54, 0.25, 22],
        [-18, 0.11, 28],
        [18, -0.1, 26],
        [54, -0.24, 21],
      ];
      for (let idx = 0; idx < rays.length; idx++) {
        const [rx, tilt, rw] = rays[idx];
        const pulse = 0.68 + 0.32 * Math.sin(ph * TAU * 2 + idx * 1.4);
        p.each(-94, -138, 94, 0, (x, y, sx, sy) => {
          const hy = clamp(-y / 136);
          const cx = rx + -y * tilt,
            halfW = rw * (0.45 + 0.55 * (1 - hy));
          const d = Math.abs(x - cx) / halfW;
          if (d >= 1) return;
          const k = (1 - d * d) * (1 - smooth(0.45, 1, hy)) * smooth(0, 0.12, hy) * pulse * 0.22;
          if (k <= 0.015) return;
          p.blendPx(sx, sy, C[5], k);
          p.add(sx, sy, C[4], k * 0.5);
        });
      }
    },

    shootingStar(p, t, dur) {
      const C = fit(CONFIG.pal.holy, 8),
        u = (t % dur) / dur;
      const x0 = 42,
        y0 = -20,
        x1 = -42,
        y1 = 18;
      const hx = lerp(x0, x1, ease.outCubic(u)),
        hy = lerp(y0, y1, ease.outCubic(u));
      const a = Math.sin(u * Math.PI),
        L = 34 * Math.min(1, u * 3);
      const dx = x1 - x0,
        dy = y1 - y0,
        nl = Math.hypot(dx, dy) || 1,
        ux = dx / nl,
        uy = dy / nl;
      for (let d = 0; d <= L; d += 1) {
        const v = d / L;
        p.dot(hx - ux * d, hy - uy * d, v < 0.15 ? WHITE : v < 0.5 ? C[5] : C[4], a * (1 - v));
      }
      sparkle(p, hx, hy, 2 + Math.round(2 * a), WHITE, C[5], 0.5 * a);
    },
  };

  // ---- Spritesheet Cache (baked once on demand -> hardware drawImage at 60 FPS) ----
  const sheetCache = new Map();
  let scratchImg = null;
  let scratchCv = null,
    scratchCtx = null;

  function canBakePixels() {
    return (
      typeof document !== 'undefined' &&
      typeof ImageData !== 'undefined' &&
      typeof document.createElement === 'function'
    );
  }

  function frameToCanvasRegion(srcFrame, dstCtx, dx, dy) {
    if (!canBakePixels()) return false;
    if (!scratchCv) {
      scratchCv = document.createElement('canvas');
      scratchCtx = scratchCv ? scratchCv.getContext('2d') : null;
    }
    if (
      !scratchCtx ||
      typeof scratchCtx.createImageData !== 'function' ||
      typeof scratchCtx.putImageData !== 'function'
    )
      return false;
    if (scratchCv.width !== srcFrame.w || scratchCv.height !== srcFrame.h) {
      scratchCv.width = srcFrame.w;
      scratchCv.height = srcFrame.h;
      scratchImg = scratchCtx.createImageData(srcFrame.w, srcFrame.h);
    } else if (!scratchImg) {
      scratchImg = scratchCtx.createImageData(srcFrame.w, srcFrame.h);
    }
    compositeToImageData(srcFrame, scratchImg);
    scratchCtx.putImageData(scratchImg, 0, 0);
    dstCtx.drawImage(scratchCv, dx, dy);
    return true;
  }

  function getHeroSheet(pose, staffGlow) {
    const glowBucket = staffGlow > 0.65 ? 2 : staffGlow > 0.15 ? 1 : 0;
    const key = 'hero:' + pose + ':' + glowBucket;
    if (sheetCache.has(key)) return sheetCache.get(key);
    const w = 76,
      h = 84,
      ox = 38,
      oy = 74,
      n = CONFIG.heroBakeFrames;
    if (!canBakePixels()) {
      const dummy = { empty: true, w, h, ox, oy, n, dur: 2.0 };
      sheetCache.set(key, dummy);
      return dummy;
    }
    const cv = document.createElement('canvas');
    cv.width = w * n;
    cv.height = h;
    const ctx = cv.getContext ? cv.getContext('2d') : null;
    if (!ctx) {
      const dummy = { empty: true, w, h, ox, oy, n, dur: 2.0 };
      sheetCache.set(key, dummy);
      return dummy;
    }
    const f = createFrame(w, h, -ox, -oy);
    const sgVal = glowBucket === 2 ? 0.95 : glowBucket === 1 ? 0.45 : 0.05;
    for (let i = 0; i < n; i++) {
      Rig.rasterArjuna(f, i / n, pose, sgVal);
      if (!frameToCanvasRegion(f, ctx, i * w, 0)) {
        const dummy = { empty: true, w, h, ox, oy, n, dur: 2.0 };
        sheetCache.set(key, dummy);
        return dummy;
      }
    }
    const entry = { cv, w, h, ox, oy, n, dur: pose === 'lie' ? 2.4 : 2.0 };
    sheetCache.set(key, entry);
    return entry;
  }

  function getFxSheet(id) {
    const key = 'fx:' + id;
    if (sheetCache.has(key)) return sheetCache.get(key);
    const spec = CONFIG.vfxBake[id];
    const fn = FX_DRAW[id];
    if (!spec || !fn || !canBakePixels()) {
      const dummy = {
        empty: true,
        w: spec ? spec.w : 64,
        h: spec ? spec.h : 64,
        ox: spec ? spec.ox : 32,
        oy: spec ? spec.oy : 32,
        n: 1,
        dur: 1,
      };
      sheetCache.set(key, dummy);
      return dummy;
    }
    const cv = document.createElement('canvas');
    cv.width = spec.w * spec.frames;
    cv.height = spec.h;
    const ctx = cv.getContext ? cv.getContext('2d') : null;
    if (!ctx) {
      const dummy = {
        empty: true,
        w: spec.w,
        h: spec.h,
        ox: spec.ox,
        oy: spec.oy,
        n: 1,
        dur: spec.dur,
      };
      sheetCache.set(key, dummy);
      return dummy;
    }
    const f = createFrame(spec.w, spec.h, -spec.ox, -spec.oy);
    for (let i = 0; i < spec.frames; i++) {
      clearFrame(f);
      const p = new Painter(f).place(0, 0);
      fn(p, (i / spec.frames) * spec.dur, spec.dur);
      if (!frameToCanvasRegion(f, ctx, i * spec.w, 0)) {
        const dummy = {
          empty: true,
          w: spec.w,
          h: spec.h,
          ox: spec.ox,
          oy: spec.oy,
          n: 1,
          dur: spec.dur,
        };
        sheetCache.set(key, dummy);
        return dummy;
      }
    }
    const entry = {
      cv,
      w: spec.w,
      h: spec.h,
      ox: spec.ox,
      oy: spec.oy,
      n: spec.frames,
      dur: spec.dur,
    };
    sheetCache.set(key, entry);
    return entry;
  }

  /**
   * Draws Arjuna Aksara using pre-baked 3D articulated pixel-art frames at 60 FPS.
   * Falls back cleanly to a minimal pixel silhouette in mocked canvas environments.
   */
  function drawHero(ctx, x, y, s, pose, t, staffGlow = 0) {
    if (!ctx) return;
    const sheet = getHeroSheet(pose || 'stand', staffGlow);
    const mult = (s || 1) * CONFIG.heroScaleMul;
    ctx.save();
    ctx.translate(x, y);
    if (pose === 'lie') ctx.rotate(Math.PI / 2 + 0.05);
    ctx.imageSmoothingEnabled = false;
    if (!sheet.empty && sheet.cv) {
      const idx =
        Math.floor((((((t || 0) % sheet.dur) + sheet.dur) % sheet.dur) / sheet.dur) * sheet.n) %
        sheet.n;
      ctx.drawImage(
        sheet.cv,
        idx * sheet.w,
        0,
        sheet.w,
        sheet.h,
        -sheet.ox * mult,
        -sheet.oy * mult,
        sheet.w * mult,
        sheet.h * mult,
      );
    } else {
      // Safe vector proxy only when running under headless Node without ImageData
      ctx.fillStyle = CONFIG.pal.arjuna.tunic[1];
      ctx.fillRect(-5 * mult, -26 * mult, 10 * mult, 16 * mult);
      ctx.fillStyle = CONFIG.pal.arjuna.skin[0];
      ctx.fillRect(-3 * mult, -34 * mult, 6 * mult, 6 * mult);
    }
    ctx.restore();
  }

  /**
   * Draws a pre-baked pixelfx animation sprite strip onto canvas with crisp nearest-neighbor scaling.
   */
  function drawFx(ctx, id, x, y, scale, t, opts) {
    if (!ctx) return;
    const sheet = getFxSheet(id);
    const alpha = opts && opts.alpha !== undefined ? opts.alpha : 1;
    if (alpha <= 0.01) return;
    const sc = scale || 1;
    ctx.save();
    if (alpha < 1) ctx.globalAlpha *= alpha;
    if (opts && opts.additive) ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingEnabled = false;
    if (!sheet.empty && sheet.cv) {
      const idx =
        Math.floor((((((t || 0) % sheet.dur) + sheet.dur) % sheet.dur) / sheet.dur) * sheet.n) %
        sheet.n;
      ctx.drawImage(
        sheet.cv,
        idx * sheet.w,
        0,
        sheet.w,
        sheet.h,
        x - sheet.ox * sc,
        y - sheet.oy * sc,
        sheet.w * sc,
        sheet.h * sc,
      );
    }
    ctx.restore();
  }

  function preload() {
    ['stand', 'lie', 'channel'].forEach((p) => getHeroSheet(p, 0.9));
    Object.keys(CONFIG.vfxBake).forEach((id) => getFxSheet(id));
  }

  const PixelfxCutscene = { CONFIG, drawHero, drawFx, preload, getHeroSheet, getFxSheet };
  if (root) root.PixelfxCutscene = PixelfxCutscene;
  if (typeof window !== 'undefined') window.PixelfxCutscene = PixelfxCutscene;
  if (typeof globalThis !== 'undefined') globalThis.PixelfxCutscene = PixelfxCutscene;
  if (typeof module !== 'undefined' && module.exports) module.exports = PixelfxCutscene;
})(typeof window !== 'undefined' ? window : globalThis);
