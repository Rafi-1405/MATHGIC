/**
 * yggdrasil.js  —  Mathgic Yggdrasil v3 ("Phi Tree", fully tunable)
 *
 * Everything is generated from a handful of constants:
 *   φ  = 1.618…   golden ratio      -> branch length ratios (0.618 side / 0.786 forward)
 *   GA = 137.507° golden angle      -> leaf phyllotaxis, canopy seed-spiral
 *   F  = 1,1,2,3,5,8,13…            -> branching rule, ring glyph counts, ray counts
 *   logarithmic spiral r = a·φ^(2θ/π) -> aura arms that carry sap motes
 *   rhodonea r = R·cos(8/5·θ)       -> mandala that blooms when vitality is high
 *
 * v3 changes
 *   • CROWN FILL    : extra "filler" twigs sprout inward/upward from the mid-depth branches, so the
 *                     middle of the canopy is no longer hollow (fill_* settings).
 *   • STUMP         : the trunk base is a real stump: flared silhouette, buttress roots, bark ridges,
 *                     cracks, moss, glowing sap seams (stump_* settings).
 *   • LEAVES        : every leaf grows from size 0 -> max along with its branch (no popping), staggered
 *                     per leaf and per layer. One leaf = N stacked leaf layers, each with its own
 *                     base->tip gradient (leaves_layers).
 *   • FADES         : every effect (glow, rays, spirals, mandala, halo, roots, ground, sap, leaves, buds,
 *                     ash, motes, whole tree) has [pFrom, pFull, delaySeconds] and fades in/out smoothly
 *                     (fx map, fx_fade_time, fx_intro_duration).
 *   • ENTRIES       : golden spirals, mandala and the phyllotaxis halo draw themselves in once when they appear,
 *                     then keep looping normally (set *_exit: true to also get an exit cycle).
 *   • PRUNING      : leaf spots are chosen once (min spacing, caps) and any branch that would not lead to a
 *                     leaf is never generated. Branch growth is a front along path length, so a leaf starts
 *                     the instant its branch is done (leaves_spacing, leaves_max_count, fill_leaves_max_count).
 *   • FULL CONTROL  : every number lives in one flat settings object. Change at runtime:
 *                       Yggdrasil.configure({ fill_levels: 4, leaves_size: 24, fx: { spirals: [0.1, 0.5, 1] } })
 *                       Yggdrasil.getSettings()   Yggdrasil.resetSettings()   Yggdrasil.resetIntro(key?)
 *
 * Vitality p (0..1) is the whole story:
 *   p=0  : bare, drooping skeleton, grey ash falling, dead runes, no light
 *   p→1  : deeper Fibonacci generations grow in, sap pulses race root→tip, leaves unfurl,
 *          spirals + mandala ignite
 *   awakened (active=true): god-rays, 2nd spiral set, white-gold sap
 *
 * API
 *   Yggdrasil.draw(ctx, x, y, p, awakened, tSeconds, opts?)
 *        opts: { scale=1, key='default', wind=1, alpha=1, roots=true, ground=true, aura=true, leaves=true, smooth=true }
 *   Yggdrasil.getSVG(p, awakened)   -> inner SVG markup for viewBox "-24 -56 48 64"
 *   Yggdrasil.getVitality(continentId, current, target) -> { p, s:[label,color] }
 *   Yggdrasil.bounds(scale)         -> { w, h, top }
 */
const Yggdrasil = (() => {
  'use strict';

  const PHI = (1 + Math.sqrt(5)) / 2,
    IPHI = 1 / PHI,
    SQ_IPHI = Math.sqrt(IPHI);
  const GA = Math.PI * (3 - Math.sqrt(5)); // golden angle
  const TAU = Math.PI * 2,
    HALF = Math.PI / 2;
  const FIB = [1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377];

  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${clamp(a)})`;
  const hash = (n) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const mulberry = (s) => () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const sstep = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  };
  const ramp = (v, a, b) => (a === b ? (v >= a ? 1 : 0) : sstep((v - a) / (b - a))); // a>b gives a falling ramp
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

  // =======================================================================
  //  SETTINGS — every knob in one place
  // =======================================================================
  const DEFAULTS = {
    // ---------------- tree skeleton ----------------
    tree_seed: 1618,
    tree_max_branch_depth: 10,
    tree_trunk_length: 84,
    tree_trunk_width: 15,
    tree_initial_growth_depth: 3,
    tree_trunk_side_branch_depth: 4,
    tree_trunk_side_branch_count: 2,
    tree_inner_branch_depth: 5,
    tree_inner_branch_count: 2,
    tree_inner_branch_angle: 0.48,
    tree_inner_branch_length_ratio: 0.82,
    tree_inner_branch_width_ratio: 0.58,
    tree_spire_trunk_depth: 7,
    tree_trunk_angle: 0,
    tree_branch_angle_jitter: 0,
    tree_branch_angle_floor: 0.5,
    tree_branch_angle_taper_start: 1,
    tree_branch_angle_taper_per_depth: 0.05,
    tree_branch_angle_limit: 0.48,
    tree_branch_angle_start: 0.1,
    tree_branch_angle_per_limb_depth: 0.075,
    tree_branch_length_ratio: SQ_IPHI,
    tree_side_branch_length_ratio: IPHI,
    tree_spire_width_ratio: 0.5,
    tree_branch_width_ratio: 0.6,
    tree_trunk_side_branch_width_ratio: 0.62,
    tree_branch_bend_amount: 0.3,
    tree_droop_amount: 0.62,
    tree_keep_skeleton_depth: 1, // branches up to this depth always exist (bare trunk + first forks); every other branch exists ONLY if it leads to a leaf

    // ---------------- crown filler (fills the hollow middle) ----------------
    fill_enabled: true,
    fill_seed: 2584,
    fill_from_depth: 1, // parent branch depth range that may sprout fillers
    fill_to_depth: 6,
    fill_every: 2, // every Nth eligible branch sprouts one (1 = all, denser)
    fill_levels: 3, // generations inside one filler (1 = single twig)
    fill_fork_count: 2, // children per filler node
    fill_angle: 0.38, // first twig leans this many radians off vertical, toward the centre
    fill_fork_angle: 0.42, // fan-out between sibling twigs
    fill_angle_jitter: 0.16,
    fill_length_ratio: 1.0, // first twig length vs parent length
    fill_level_length_ratio: 0.74, // each next generation vs previous
    fill_width_ratio: 0.5,
    fill_leaf_from_level: 1, // first filler generation that carries leaves
    fill_leaves_count: 6.5,
    fill_leaves_size_ratio: 0.85,

    // ---------------- leaves ----------------
    leaves_count: 3, // leaves per leaf-bearing branch (each leaf = all layers below stacked)
    leaves_size: 20.5,
    leaves_size_per_depth: -1.2,
    leaves_width_ratio: 0.36,
    leaves_angle_spread: 0.8,
    leaves_angle_variation: 0.35,
    leaves_min_depth: 7, // OUTER canopy: only branches at/after this depth may carry leaves
    // Leaf placement is decided once, at generation time, by random thinning with a minimum spacing, so leaves are
    // spread evenly instead of clumping. Branches that would not lead to a leaf are never generated.
    leaves_spacing: 13.5, // min distance (tree px) between leaf-bearing branch tips. Bigger = fewer, airier leaves
    leaves_max_count: 300, // hard cap of leaf-bearing branches in the outer canopy  (frame-rate knob)
    fill_leaves_max_count: 170, // same for the centre fillers
    // A leaf starts growing the moment its branch finishes growing. Units = path length (px) behind the growth front.
    leaves_grow_length: 24, // how far the growth front travels while a leaf goes 0 -> full size
    leaves_stagger: 5, // extra delay per leaf in a cluster
    leaves_layer_delay: 5, // extra delay per stacked layer
    leaves_gradient: true, // false = flat colour, much cheaper
    // One leaf = these layers on top of each other. Each layer has its own base->tip gradient.
    // sets[] are colour variants picked per twig. Colours are mixed toward dead-leaf brown at low vitality.
    leaves_layers: [
      {
        scale: 1.0,
        width: 1.0,
        angle: 0.0,
        alpha: [0.8, 0.95],
        sets: [
          { base: [110, 205, 120], tip: [96, 240, 215] },
          { base: [240, 190, 90], tip: [255, 225, 150] },
        ],
      },
      {
        scale: 0.62,
        width: 0.8,
        angle: 0.16,
        alpha: [0.5, 0.9],
        sets: [
          { base: [60, 235, 195], tip: [210, 255, 245] },
          { base: [255, 214, 110], tip: [255, 246, 205] },
        ],
      },
    ],

    // ---------------- stump (trunk base) ----------------
    stump_enabled: true,
    stump_seed: 777,
    stump_base_width: 58,
    stump_top_width: 17,
    stump_flare_height: 0.42, // fraction of trunk height that flares
    stump_flare_power: 2.2, // higher = sharper flare near the ground
    stump_roughness: 2.2, // px wobble on the silhouette
    stump_root_count: 7,
    stump_root_length: 46,
    stump_root_width: 15,
    stump_ridge_count: 11,
    stump_crack_count: 20,
    stump_moss_count: 5,
    stump_moss_amount: 1,
    stump_glow: 1, // glowing sap seams (0 = off)
    stump_color_dead: [92, 80, 70],
    stump_color_live: [112, 78, 52],
    stump_moss_color: [84, 128, 80],

    // ---------------- background crown centering ----------------
    background_center_x: null, // null = auto canonical crown centroid at 100% vitality
    background_center_y: null, // null = auto canonical crown centroid at 100% vitality
    background_radius: null, // null = auto canonical crown radius at 100% vitality

    // ---------------- golden spirals ----------------
    spiral_count: 8, // number of spirals (primary knob)
    spiral_arms: 8, // backwards-compatible alias for spiral_count
    spiral_count_awake: 4, // number of spirals when awakened
    spiral_arms_awake: 4, // backwards-compatible alias for spiral_count_awake
    spiral_turns: 7, // how many turns / loops the spiral makes
    spiral_reach: 2.1, // how far the spiral extends outward (radius multiplier on RC)
    spiral_spin: 0.1, // base spin speed (rad/sec)
    spiral_speed_scale: 0.5, // scale controlling speed: higher spiral count = faster spin
    spiral_spin_direction: 0, // 0 = alternating (even cw, odd ccw), 1 = all cw, -1 = all ccw
    spiral_entry_time: 5, // seconds an arm takes to draw itself in (starts when the effect appears)
    spiral_exit: false, // false = after the entry just keep looping normally; true = also un-draw on a cycle
    spiral_period: 11, // (exit only) seconds per draw-in / hold / draw-out cycle
    spiral_out: 0.3, // (exit only) fraction of cycle spent un-drawing
    spiral_rest: 0.06, // (exit only) fraction of silence before the next cycle
    spiral_arm_stagger: 2, // seconds between arms starting
    spiral_opacity: 0.22,
    spiral_line_width: 2,
    spiral_segments: 28, // fade resolution along an arm
    spiral_edge: 0.6, // 0 = hard ends, 1 = very soft ends
    spiral_motes: 34,
    spiral_mote_speed: 0.035,

    // ---------------- mandala (rhodonea) ----------------
    mandala_layers: 1,
    mandala_layers_awake: 2,
    mandala_radius: 1.28, // radius multiplier on RC
    mandala_layer_gap: 0.22, // extra radius per layer
    mandala_k: 1.6, // rhodonea petal factor k = 8/5 = 1.6
    mandala_loops: 10, // span in pi-radians (10 = 5 full petal cycles)
    mandala_spin: 0.05, // spin speed
    mandala_line_width: 1,
    mandala_entry_time: 6,
    mandala_exit: false,
    mandala_period: 13,
    mandala_out: 0.32,
    mandala_rest: 0.05,
    mandala_layer_stagger: 1.8,
    mandala_opacity: 0.43,
    mandala_segments: 26,
    mandala_edge: 0.55,

    // ---------------- god rays ----------------
    rays_count: 13,
    rays_reach: 4.2,
    rays_spin: 0.045,

    // ---------------- phyllotaxis halo ----------------
    halo_count: 1000,
    halo_radius: 1.12,
    halo_entry_time: 6,
    halo_exit: false,
    halo_period: 14,
    halo_out: 0.34,
    halo_rest: 0.04,
    halo_fringe: 70, // dots over which the head/tail fade

    // ---------------- fades ----------------
    fx_fade_time: 3.0, // seconds an effect needs to go 0 -> full (it can never appear faster than this)
    fx_intro_duration: 1.6, // seconds each effect takes to fade in after its delay
    // [pFrom, pFull, delaySeconds]  — effect fades from 0 at pFrom to 1 at pFull, after delay since first draw
    fx: {
      master: [0, 0, 0],
      glow: [0.02, 0.3, 0.0],
      rays: [0.02, 0.3, 0.4], // driven by "awakened"
      spirals: [0.08, 0.4, 0.5],
      mandala: [0.45, 0.8, 0.8],
      halo: [0.18, 0.6, 0.6],
      roots: [0.0, 0.1, 0.2],
      ground: [0.0, 0.02, 0.1],
      sap: [0.03, 0.3, 0.4],
      leaves: [0.0, 0.02, 0.3], // intro fade only: leaf timing follows its branch, not vitality
      fillLeaves: [0.0, 0.02, 0.3],
      buds: [0.3, 0.6, 0.9],
      ash: [0.85, 0.55, 0.2], // falling ramp: visible when vitality is low
      motes: [0.2, 0.5, 0.7],
    },
  };

  const S = clone(DEFAULTS); // live settings (mutated by configure)
  const TREE_SETTINGS = S; // backwards-compatible alias

  // ---- palette ---------------------------------------------------------
  const PAL = {
    barkDead: [86, 74, 66],
    barkLive: [98, 66, 44],
    sapLow: [255, 150, 60],
    sapHigh: [255, 222, 120],
    sapTip: [110, 255, 225],
    sapAwake: [255, 250, 225],
    leafLow: [150, 118, 66],
    leafMid: [110, 205, 120],
    leafHigh: [60, 235, 195],
    leafGold: [255, 214, 110],
    ash: [150, 140, 135],
    violet: [150, 110, 255],
  };

  // Per-island leaf & sap palettes (0..4) saved directly in tree sprite
  const ISLAND_PALETTES = [
    {
      // 0: Lembah Rasio — Meadow Emerald & Sunlit Gold
      name: 'Lembah Rasio',
      sapLow: [165, 205, 78],
      sapHigh: [225, 232, 112],
      sapTip: [115, 245, 160],
      sapAwake: [255, 250, 225],
      leafLow: [142, 122, 70],
      leafMid: [74, 192, 96],
      leafHigh: [142, 238, 152],
      leafGold: [244, 212, 98],
      violet: [120, 210, 140],
      layers: [
        {
          scale: 1.0,
          width: 1.0,
          angle: 0.0,
          alpha: [0.82, 0.96],
          sets: [
            { base: [64, 185, 88], tip: [152, 240, 158] },
            { base: [228, 186, 78], tip: [255, 228, 145] },
          ],
        },
        {
          scale: 0.62,
          width: 0.8,
          angle: 0.16,
          alpha: [0.54, 0.92],
          sets: [
            { base: [82, 222, 134], tip: [212, 255, 220] },
            { base: [248, 210, 102], tip: [255, 246, 200] },
          ],
        },
      ],
    },
    {
      // 1: Ngarai Identitas — Canyon Autumn Crimson & Saffron Amber
      name: 'Ngarai Identitas',
      sapLow: [255, 110, 62],
      sapHigh: [255, 192, 96],
      sapTip: [255, 150, 110],
      sapAwake: [255, 242, 210],
      leafLow: [138, 86, 62],
      leafMid: [220, 108, 48],
      leafHigh: [255, 178, 84],
      leafGold: [255, 215, 115],
      violet: [220, 95, 70],
      layers: [
        {
          scale: 1.0,
          width: 1.0,
          angle: 0.0,
          alpha: [0.84, 0.96],
          sets: [
            { base: [212, 86, 46], tip: [255, 168, 78] },
            { base: [238, 148, 52], tip: [255, 220, 128] },
          ],
        },
        {
          scale: 0.62,
          width: 0.8,
          angle: 0.16,
          alpha: [0.55, 0.92],
          sets: [
            { base: [242, 118, 68], tip: [255, 214, 156] },
            { base: [255, 198, 92], tip: [255, 244, 195] },
          ],
        },
      ],
    },
    {
      // 2: Gletser Harmonik — Glacial Frost Cyan & Sapphire Ice
      name: 'Gletser Harmonik',
      sapLow: [90, 190, 235],
      sapHigh: [175, 238, 255],
      sapTip: [120, 250, 255],
      sapAwake: [235, 252, 255],
      leafLow: [110, 128, 148],
      leafMid: [76, 198, 232],
      leafHigh: [180, 244, 255],
      leafGold: [195, 235, 255],
      violet: [95, 158, 245],
      layers: [
        {
          scale: 1.0,
          width: 1.0,
          angle: 0.0,
          alpha: [0.82, 0.96],
          sets: [
            { base: [62, 182, 224], tip: [176, 242, 255] },
            { base: [108, 160, 236], tip: [214, 244, 255] },
          ],
        },
        {
          scale: 0.62,
          width: 0.8,
          angle: 0.16,
          alpha: [0.55, 0.92],
          sets: [
            { base: [110, 234, 252], tip: [230, 254, 255] },
            { base: [168, 214, 255], tip: [242, 250, 255] },
          ],
        },
      ],
    },
    {
      // 3: Labyrinth Sudut — Twilight Amethyst & Orchid Violet
      name: 'Labyrinth Sudut',
      sapLow: [164, 108, 238],
      sapHigh: [222, 166, 255],
      sapTip: [204, 150, 255],
      sapAwake: [248, 232, 255],
      leafLow: [120, 96, 132],
      leafMid: [154, 98, 228],
      leafHigh: [218, 164, 255],
      leafGold: [240, 190, 255],
      violet: [185, 110, 255],
      layers: [
        {
          scale: 1.0,
          width: 1.0,
          angle: 0.0,
          alpha: [0.82, 0.96],
          sets: [
            { base: [142, 86, 224], tip: [212, 162, 255] },
            { base: [192, 106, 218], tip: [246, 198, 255] },
          ],
        },
        {
          scale: 0.62,
          width: 0.8,
          angle: 0.16,
          alpha: [0.55, 0.92],
          sets: [
            { base: [176, 134, 252], tip: [238, 212, 255] },
            { base: [226, 148, 246], tip: [255, 232, 255] },
          ],
        },
      ],
    },
    {
      // 4: Menara Mistik — Celestial Starlight Gold & Aurora Rose
      name: 'Menara Mistik',
      sapLow: [240, 174, 82],
      sapHigh: [255, 232, 138],
      sapTip: [255, 178, 206],
      sapAwake: [255, 250, 228],
      leafLow: [142, 114, 88],
      leafMid: [240, 196, 78],
      leafHigh: [255, 238, 158],
      leafGold: [255, 228, 128],
      violet: [235, 112, 160],
      layers: [
        {
          scale: 1.0,
          width: 1.0,
          angle: 0.0,
          alpha: [0.84, 0.96],
          sets: [
            { base: [238, 188, 68], tip: [255, 240, 165] },
            { base: [224, 98, 146], tip: [255, 192, 216] },
          ],
        },
        {
          scale: 0.62,
          width: 0.8,
          angle: 0.16,
          alpha: [0.55, 0.92],
          sets: [
            { base: [255, 218, 108], tip: [255, 250, 216] },
            { base: [248, 140, 178], tip: [255, 224, 236] },
          ],
        },
      ],
    },
  ];

  function getIslandPalette(island) {
    if (island == null || Number.isNaN(+island)) return PAL;
    const len = ISLAND_PALETTES.length;
    const idx = (((island | 0) % len) + len) % len;
    return ISLAND_PALETTES[idx];
  }

  // =======================================================================
  //  The Fibonacci tree (rebuilt whenever settings change)
  // =======================================================================
  let N = [],
    NN = 0,
    MAXD = 10,
    SMAX = 1,
    F0 = 0;
  let X0, Y0, X1, Y1, AB, CUM, GR;

  function build() {
    N = [];
    MAXD = Math.max(1, S.tree_max_branch_depth | 0);
    const R = mulberry(S.tree_seed | 0),
      RF = mulberry(S.fill_seed | 0);
    let fillCount = 0,
      fillToggle = 1;

    function push(parent, d, type, rel, len, w, fl, rng) {
      const n = {
        i: N.length,
        p: parent,
        d: Math.min(d, MAXD),
        type,
        rel,
        len,
        w,
        bend: (rng() - 0.5) * S.tree_branch_bend_amount,
        ph: rng() * TAU,
        fill: fl >= 0,
        fl,
        c0: 0,
      };
      N.push(n);
      return n;
    }

    // Crown filler: a small branching twig that leans toward the centre line.
    function genFill(parentIdx, parentAbs, d, level, len, w, targetAbs) {
      const n = push(parentIdx, d, 'F', targetAbs - parentAbs, len, w, level, RF);
      if (level + 1 >= S.fill_levels) return;
      const forks = Math.max(1, S.fill_fork_count | 0);
      for (let k = 0; k < forks; k++) {
        const dir = forks === 1 ? 0 : (k / (forks - 1)) * 2 - 1;
        genFill(
          n.i,
          targetAbs,
          d + 1,
          level + 1,
          len * S.fill_level_length_ratio,
          w * S.fill_width_ratio,
          targetAbs + dir * S.fill_fork_angle + (RF() - 0.5) * S.fill_angle_jitter,
        );
      }
    }
    function spawnFill(n, d, na) {
      const c = Math.cos(na);
      const side = c < -0.08 ? 1 : c > 0.08 ? -1 : (fillToggle = -fillToggle);
      genFill(
        n.i,
        na,
        d + 1,
        0,
        n.len * S.fill_length_ratio,
        n.w * S.fill_width_ratio,
        -HALF + side * S.fill_angle + (RF() - 0.5) * S.fill_angle_jitter,
      );
    }

    // cs = curl sign, o = fork side, dl = depth since this limb was born.
    function gen(parent, d, type, o, cs, len, w, abs, dl, trunk) {
      let rel;
      if (trunk) rel = (d % 2 ? 1 : -1) * S.tree_trunk_angle;
      else if (type === 'B')
        rel =
          o *
          Math.max(
            S.tree_branch_angle_floor,
            S.tree_branch_angle_taper_start - S.tree_branch_angle_taper_per_depth * d,
          );
      else
        rel =
          cs *
          Math.min(
            S.tree_branch_angle_limit,
            S.tree_branch_angle_start + S.tree_branch_angle_per_limb_depth * dl,
          );
      rel += (R() - 0.5) * S.tree_branch_angle_jitter;
      const n = push(parent, d, type, rel, len, w, -1, R);
      const na = abs + rel;
      if (
        S.fill_enabled &&
        parent >= 0 &&
        d < MAXD &&
        d >= S.fill_from_depth &&
        d <= S.fill_to_depth
      ) {
        if (fillCount++ % Math.max(1, S.fill_every | 0) === 0) spawnFill(n, d, na);
      }
      if (d >= MAXD) return;
      if (trunk) {
        gen(
          n.i,
          d + 1,
          'A',
          0,
          1,
          len * S.tree_branch_length_ratio,
          w * S.tree_spire_width_ratio,
          na,
          0,
          d < S.tree_spire_trunk_depth,
        );
        if (d < S.tree_inner_branch_depth) {
          const innerBranchSides = [1, -1].slice(0, S.tree_inner_branch_count);
          for (const side of innerBranchSides) {
            gen(
              n.i,
              d + 1,
              'C',
              side,
              -side,
              len * S.tree_inner_branch_length_ratio,
              w * S.tree_inner_branch_width_ratio,
              na,
              0,
              false,
            );
          }
        }
        if (d < S.tree_trunk_side_branch_depth) {
          const branchSides = [1, -1].slice(0, S.tree_trunk_side_branch_count);
          for (const side of branchSides)
            gen(
              n.i,
              d + 1,
              'B',
              side,
              -side,
              len * S.tree_side_branch_length_ratio,
              w * S.tree_trunk_side_branch_width_ratio,
              na,
              0,
              false,
            );
        } else
          gen(
            n.i,
            d + 1,
            'B',
            d % 2 ? 1 : -1,
            d % 2 ? -1 : 1,
            len * S.tree_side_branch_length_ratio,
            w * S.tree_branch_width_ratio,
            na,
            0,
            false,
          );
      } else if (type === 'A') {
        gen(
          n.i,
          d + 1,
          'A',
          0,
          cs,
          len * S.tree_branch_length_ratio,
          w * S.tree_spire_width_ratio,
          na,
          dl + 1,
          false,
        );
        gen(
          n.i,
          d + 1,
          'B',
          -cs,
          cs,
          len * S.tree_side_branch_length_ratio,
          w * S.tree_branch_width_ratio,
          na,
          0,
          false,
        );
      } else
        gen(
          n.i,
          d + 1,
          'A',
          0,
          -Math.sign(rel),
          len * S.tree_branch_length_ratio,
          w * S.tree_spire_width_ratio,
          na,
          1,
          false,
        );
    }
    gen(-1, 0, 'A', 0, 1, S.tree_trunk_length, S.tree_trunk_width, -HALF, 0, true);

    // ---- decide where leaves go, then delete every branch that does not lead to one ----
    (function prune() {
      const n0 = N.length,
        ang = new Float64Array(n0),
        tx = new Float64Array(n0),
        ty = new Float64Array(n0);
      for (let i = 0; i < n0; i++) {
        // full-grown geometry (no wind / droop)
        const nd = N[i];
        let a,
          x0 = 0,
          y0 = 0,
          sp = 0;
        if (nd.p < 0) a = -HALF;
        else {
          a = ang[nd.p] + nd.rel;
          x0 = tx[nd.p];
          y0 = ty[nd.p];
          sp = N[nd.p].s1;
        }
        ang[i] = a;
        tx[i] = x0 + Math.cos(a) * nd.len;
        ty[i] = y0 + Math.sin(a) * nd.len;
        nd.s0 = sp;
        nd.s1 = sp + nd.len;
        nd.leaf = false; // s0/s1 = path length from the root at the branch start / tip
      }
      const RS = mulberry((S.tree_seed | 0) + 31),
        taken = [],
        r2 = S.leaves_spacing * S.leaves_spacing;
      const pick = (wantFill, maxCount) => {
        const list = N.filter(
          (nd) =>
            nd.fill === wantFill &&
            (wantFill ? nd.fl >= S.fill_leaf_from_level : nd.d >= S.leaves_min_depth),
        );
        for (let i = list.length - 1; i > 0; i--) {
          const j = Math.floor(RS() * (i + 1)),
            t = list[i];
          list[i] = list[j];
          list[j] = t;
        }
        let cnt = 0;
        for (const nd of list) {
          if (cnt >= maxCount) break;
          const x = tx[nd.i],
            y = ty[nd.i];
          let ok = true;
          for (let k = 0; k < taken.length; k++) {
            const dx = taken[k][0] - x,
              dy = taken[k][1] - y;
            if (dx * dx + dy * dy < r2) {
              ok = false;
              break;
            }
          }
          if (!ok) continue;
          taken.push([x, y]);
          nd.leaf = true;
          cnt++;
        }
      };
      pick(true, S.fill_leaves_max_count | 0); // centre first so it keeps its density
      pick(false, S.leaves_max_count | 0);
      const keep = new Uint8Array(n0);
      for (let i = n0 - 1; i >= 0; i--) {
        // children come after parents: one reverse pass marks all ancestors
        const nd = N[i];
        if (nd.leaf || (!nd.fill && nd.d <= S.tree_keep_skeleton_depth)) keep[i] = 1;
        if (keep[i] && nd.p >= 0) keep[nd.p] = 1;
      }
      const map = new Int32Array(n0).fill(-1),
        out = [];
      for (let i = 0; i < n0; i++)
        if (keep[i]) {
          const nd = N[i];
          map[i] = out.length;
          nd.p = nd.p < 0 ? -1 : map[nd.p];
          nd.i = out.length;
          nd.tip = true;
          out.push(nd);
        }
      for (const nd of out) if (nd.p >= 0) out[nd.p].tip = false;
      N = out;
      let smax = 1,
        f0 = Infinity;
      for (const nd of N) {
        smax = Math.max(smax, nd.s1);
        if (nd.fill || nd.d >= S.tree_initial_growth_depth) f0 = Math.min(f0, nd.s0);
      }
      SMAX = smax;
      F0 = isFinite(f0) ? f0 : smax;
    })();

    NN = N.length;
    X0 = new Float32Array(NN);
    Y0 = new Float32Array(NN);
    X1 = new Float32Array(NN);
    Y1 = new Float32Array(NN);
    AB = new Float32Array(NN);
    CUM = new Float32Array(NN);
    GR = new Float32Array(NN);
    updateFullCrown();
  }

  let CROWN_CX = 0,
    CROWN_CY = -235,
    CROWN_RC = 175;
  function updateFullCrown() {
    const rawAng = new Float32Array(NN),
      rawX1 = new Float32Array(NN),
      rawY1 = new Float32Array(NN);
    for (let i = 0; i < NN; i++) {
      const n = N[i];
      let a,
        x0 = 0,
        y0 = 0;
      if (n.p < 0) a = -HALF;
      else {
        a = rawAng[n.p] + n.rel;
        x0 = rawX1[n.p];
        y0 = rawY1[n.p];
      }
      rawAng[i] = a;
      rawX1[i] = x0 + Math.cos(a) * n.len;
      rawY1[i] = y0 + Math.sin(a) * n.len;
    }
    let cx = 0,
      cy = 0,
      cn = 0,
      rmax = 1;
    for (let i = 0; i < NN; i++) {
      if (N[i].leaf && !N[i].fill) {
        cx += rawX1[i];
        cy += rawY1[i];
        cn++;
      }
    }
    if (cn) {
      cx /= cn;
      cy /= cn;
    } else {
      cx = 0;
      cy = -150;
    }
    for (let i = 0; i < NN; i++) {
      if (N[i].leaf && !N[i].fill) {
        rmax = Math.max(rmax, Math.hypot(rawX1[i] - cx, rawY1[i] - cy));
      }
    }
    CROWN_CX = cx;
    CROWN_CY = cy;
    CROWN_RC = rmax * 0.95;
  }
  build();

  // Growth is a FRONT travelling along path length (px from the root). A branch starts when the front reaches its base
  // and is finished when it reaches its tip; its leaf starts the instant it is finished. No depth ordering involved.
  const leafOvershoot = () =>
    S.leaves_grow_length +
    Math.max(0, Math.max(S.leaves_count, S.fill_leaves_count) - 1) * S.leaves_stagger +
    Math.max(0, S.leaves_layers.length - 1) * S.leaves_layer_delay;
  const growFor = (p) => F0 + p * (SMAX + leafOvershoot() - F0);

  // ---- layout: positions for a given growth / droop / wind ----------------
  function layout(t, grow, droop, wind, stiff) {
    for (let i = 0; i < NN; i++) {
      const n = N[i],
        g = !n.fill && n.d < S.tree_initial_growth_depth ? 1 : clamp((grow - n.s0) / n.len);
      GR[i] = g;
      let raw, x0, y0, c0;
      if (n.p < 0) {
        raw = -HALF;
        x0 = 0;
        y0 = 0;
        c0 = 0;
      } else {
        raw = AB[n.p] + n.rel;
        x0 = X1[n.p];
        y0 = Y1[n.p];
        c0 = CUM[n.p];
      }
      const sway = wind * Math.sin(t * 0.9 + n.ph + n.d * 0.45) * 0.011 * (1 + n.d * 0.3) * stiff;
      const dr = droop * (n.d / MAXD) * S.tree_droop_amount * Math.cos(raw);
      const a = raw + sway + dr;
      AB[i] = a;
      const L = n.len * g;
      X0[i] = x0;
      Y0[i] = y0;
      X1[i] = x0 + Math.cos(a) * L;
      Y1[i] = y0 + Math.sin(a) * L;
      CUM[i] = c0 + L;
      n.c0 = c0;
    }
  }

  // ---- per-instance smoothing + fade state ---------------------------------------
  const STATES = {};
  function smoothState(key, p, aw, t, doSmooth, reuseState) {
    let s = STATES[key],
      first = false;
    if (reuseState && s) return s;
    if (!s) {
      s = STATES[key] = {
        sp: p,
        sa: aw ? 1 : 0,
        t,
        t0: t,
        dt: 0,
        snap: true,
        fx: {},
        raw: {},
        born: {},
      };
      first = true;
    }
    const dt = t - s.t;
    s.t = t;
    if (dt < 0) s.t0 = t; // time was reset: replay the intro
    const snap = first || !doSmooth || dt < 0 || dt > 0.5;
    if (snap) {
      s.sp = p;
      s.sa = aw ? 1 : 0;
      s.dt = 0;
    } else {
      s.sp += (p - s.sp) * (1 - Math.exp(-dt * 2.2));
      s.sa += ((aw ? 1 : 0) - s.sa) * (1 - Math.exp(-dt * 1.6));
      s.dt = dt;
    }
    s.snap = snap;
    return s;
  }

  // ---- helpers -----------------------------------------------------------
  function curve(ctx, i, sc, ox, oy, fy, fx) {
    const g = GR[i],
      n = N[i];
    const x0 = ox + X0[i] * sc * fx,
      y0 = oy + Y0[i] * sc * fy,
      x1 = ox + X1[i] * sc * fx,
      y1 = oy + Y1[i] * sc * fy;
    const dx = x1 - x0,
      dy = y1 - y0,
      b = n.bend * g;
    ctx.moveTo(x0, y0);
    if (typeof ctx.quadraticCurveTo === 'function')
      ctx.quadraticCurveTo((x0 + x1) / 2 - dy * b, (y0 + y1) / 2 + dx * b, x1, y1);
    else ctx.lineTo(x1, y1);
  }
  function curveRoot(ctx, i, sc, ex, ey, RS) {
    const n = N[i],
      g = GR[i];
    const x0 = ex + X0[i] * sc * 1.15,
      y0 = ey - Y0[i] * sc * RS,
      x1 = ex + X1[i] * sc * 1.15,
      y1 = ey - Y1[i] * sc * RS;
    const dx = x1 - x0,
      dy = y1 - y0,
      b = n.bend * g * 1.4;
    ctx.moveTo(x0, y0);
    if (typeof ctx.quadraticCurveTo === 'function')
      ctx.quadraticCurveTo((x0 + x1) / 2 - dy * b, (y0 + y1) / 2 + dx * b, x1, y1);
    else ctx.lineTo(x1, y1);
  }
  function glyph(ctx, seed, s) {
    // tiny rune: 3-4 strokes on a 3x4 grid
    const R = mulberry(seed * 977 + 13);
    ctx.beginPath();
    ctx.moveTo(0, -2 * s);
    ctx.lineTo(0, 2 * s);
    for (let k = 0; k < 3; k++) {
      const a = [((R() * 3) | 0) - 1, ((R() * 5) | 0) - 2],
        b = [((R() * 3) | 0) - 1, ((R() * 5) | 0) - 2];
      ctx.moveTo(a[0] * s, a[1] * s);
      ctx.lineTo(b[0] * s, b[1] * s);
    }
    ctx.stroke();
  }
  const linGrad = (ctx, x0, y0, x1, y1, stops) => {
    if (typeof ctx.createLinearGradient !== 'function')
      return rgba(stops[Math.floor(stops.length / 2)][1], 1);
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (const [o, c] of stops) g.addColorStop(o, typeof c === 'string' ? c : rgba(c, 1));
    return g;
  };

  // Entry animation (and optional exit cycle). te = seconds since the effect appeared.
  // Returns the visible range [a,b] of a 0..1 parameter.
  function life(te, entry, doExit, period, fout, rest) {
    if (te < 0) return { a: 1, b: 0 };
    entry = Math.max(0.01, entry);
    if (!doExit) return { a: 0, b: sstep(te / entry) }; // draw in once, then stay fully drawn
    period = Math.max(entry + 0.1, period);
    const u = (te / period) % 1,
      tIn = entry / period,
      tOut = Math.max(0.001, fout),
      tRest = clamp(rest, 0, 0.9);
    const outStart = Math.max(tIn, 1 - tRest - tOut);
    return { a: sstep((u - outStart) / tOut), b: sstep(u / tIn) };
  }
  // Stroke a parametric curve over [a,b] in fading segments so both ends dissolve softly.
  const PT = [0, 0];
  function strokeSpan(ctx, fn, a, b, segs, totalPts, col, base, edge) {
    const span = b - a,
      K = Math.max(2, Math.ceil(span * segs));
    const n = Math.max(2, Math.ceil((totalPts * span) / K));
    for (let j = 0; j < K; j++) {
      const q = (j + 0.5) / K,
        env = Math.pow(Math.sin(Math.PI * q), edge);
      ctx.strokeStyle = rgba(col, base * env);
      ctx.beginPath();
      for (let k = 0; k <= n; k++) {
        fn(a + span * ((j + k / n) / K), PT);
        k ? ctx.lineTo(PT[0], PT[1]) : ctx.moveTo(PT[0], PT[1]);
      }
      ctx.stroke();
    }
  }

  // ======================================================================
  //  STUMP — flared base, buttress roots, ridged bark, cracks, moss, sap seams
  // ======================================================================
  function drawStump(ctx, ex, ey, sc, p, t, sapC, sapFx) {
    const H = -Y1[0] * sc;
    if (H < 2) return;
    const topW = (S.stump_top_width / 2) * sc,
      baseW = (S.stump_base_width / 2) * sc;
    const flare = clamp(S.stump_flare_height, 0.02, 1),
      fpow = S.stump_flare_power;
    const topX = X1[0] * sc;
    const cxAt = (s) => ex + topX * s,
      yAt = (s) => ey - H * s;
    const hw = (s) => topW + (baseW - topW) * (s < flare ? Math.pow(1 - s / flare, fpow) : 0);
    const col = mixc(S.stump_color_dead, S.stump_color_live, p);
    const dark = mixc(col, [8, 5, 16], 0.58),
      light = mixc(col, [255, 238, 215], 0.24),
      mid = mixc(col, dark, 0.45);
    const rough = S.stump_roughness * sc;

    // contact shadow
    ctx.save();
    ctx.translate(ex, ey + 2 * sc);
    ctx.scale(1, 0.22);
    if (typeof ctx.createRadialGradient === 'function') {
      const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, baseW * 2.5);
      sg.addColorStop(0, 'rgba(0,0,0,0.5)');
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg;
    } else ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.arc(0, 0, baseW * 2.5, 0, TAU);
    ctx.fill();
    ctx.restore();

    // buttress roots (behind the body)
    const RR = mulberry(S.stump_seed | 0),
      K = Math.max(0, S.stump_root_count | 0);
    for (let k = 0; k < K; k++) {
      const dir = clamp((K === 1 ? 0 : (k / (K - 1)) * 2 - 1) + (RR() - 0.5) * (0.6 / K), -1, 1),
        ad = Math.abs(dir);
      const sgn = dir < 0 ? -1 : 1;
      const s0 = flare * (0.5 + 0.35 * RR()),
        xs = cxAt(s0) + dir * hw(s0) * 0.85,
        ys = yAt(s0);
      const len = S.stump_root_length * sc * (0.28 + 0.72 * ad) * (0.75 + 0.5 * RR());
      const xe = xs + sgn * len,
        ye = ey + RR() * 2 * sc;
      const cxq = xs + (xe - xs) * 0.22,
        cyq = ye - 2 * sc,
        th0 = S.stump_root_width * sc * (0.6 + 0.6 * RR());
      const A = [],
        B = [],
        M = 14;
      for (let m = 0; m <= M; m++) {
        const u = m / M,
          a = (1 - u) * (1 - u),
          b = 2 * (1 - u) * u,
          c = u * u;
        const px = a * xs + b * cxq + c * xe,
          py = a * ys + b * cyq + c * ye;
        const tx = 2 * (1 - u) * (cxq - xs) + 2 * u * (xe - cxq),
          ty = 2 * (1 - u) * (cyq - ys) + 2 * u * (ye - cyq);
        const tl = Math.hypot(tx, ty) || 1,
          nx = -ty / tl,
          ny = tx / tl,
          th = th0 * Math.pow(1 - u, 0.9) + 0.3 * sc;
        A.push([px + (nx * th) / 2, py + (ny * th) / 2]);
        B.push([px - (nx * th) / 2, py - (ny * th) / 2]);
      }
      ctx.beginPath();
      ctx.moveTo(A[0][0], A[0][1]);
      for (let m = 1; m <= M; m++) ctx.lineTo(A[m][0], A[m][1]);
      for (let m = M; m >= 0; m--) ctx.lineTo(B[m][0], B[m][1]);
      ctx.closePath();
      ctx.fillStyle = rgba(mixc(dark, col, 0.55), 1);
      ctx.fill();
      ctx.strokeStyle = rgba(dark, 0.7);
      ctx.lineWidth = Math.max(0.6, sc);
      ctx.stroke();
    }

    // body silhouette
    const NS = 28;
    const trace = () => {
      ctx.beginPath();
      for (let i = 0; i <= NS; i++) {
        const s = 1 - i / NS,
          w = i === 0 ? 0 : (hash(i * 3.3 + S.stump_seed) - 0.5) * rough;
        const x = cxAt(s) - hw(s) + w,
          y = yAt(s);
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      if (typeof ctx.quadraticCurveTo === 'function')
        ctx.quadraticCurveTo(ex, ey + 5 * sc, cxAt(0) + hw(0), ey);
      else ctx.lineTo(cxAt(0) + hw(0), ey);
      for (let i = 0; i <= NS; i++) {
        const s = i / NS,
          w = i === NS ? 0 : (hash(i * 5.1 + S.stump_seed + 40) - 0.5) * rough;
        ctx.lineTo(cxAt(s) + hw(s) + w, yAt(s));
      }
      ctx.closePath();
    };
    trace();
    ctx.fillStyle = linGrad(ctx, ex - baseW, 0, ex + baseW, 0, [
      [0, mid],
      [0.22, light],
      [0.5, col],
      [0.82, mid],
      [1, dark],
    ]);
    ctx.fill();

    // texture clipped to the body
    ctx.save();
    ctx.clip();
    if (typeof ctx.createLinearGradient === 'function') {
      const bg = ctx.createLinearGradient(0, ey, 0, yAt(flare * 0.9));
      bg.addColorStop(0, 'rgba(0,0,0,0.42)');
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.fillRect(ex - baseW * 2, yAt(flare * 0.9), baseW * 4, ey - yAt(flare * 0.9) + 6 * sc);
    }
    const R2 = mulberry((S.stump_seed | 0) + 5),
      RN = Math.max(0, S.stump_ridge_count | 0);
    ctx.lineCap = 'round';
    for (let k = 0; k < RN; k++) {
      const f = -0.92 + (1.84 * (k + 0.5)) / RN + (R2() - 0.5) * (1.4 / RN);
      let s = R2() * 0.08;
      while (s < 1) {
        const s1 = Math.min(1, s + 0.18 + 0.5 * R2()),
          lw = (1.1 + 1.3 * R2()) * sc;
        const pts = [];
        for (let m = 0; m <= 7; m++) {
          const ss = lerp(s, s1, m / 7);
          pts.push([cxAt(ss) + f * hw(ss) * (1 + 0.05 * Math.sin(ss * 9 + k)), yAt(ss)]);
        }
        ctx.strokeStyle = rgba(dark, 0.55);
        ctx.lineWidth = lw;
        ctx.beginPath();
        pts.forEach((q, m) => (m ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
        ctx.stroke();
        ctx.strokeStyle = rgba(light, 0.17);
        ctx.lineWidth = Math.max(0.5, lw * 0.6);
        ctx.beginPath();
        pts.forEach((q, m) =>
          m ? ctx.lineTo(q[0] + 1.5 * sc, q[1]) : ctx.moveTo(q[0] + 1.5 * sc, q[1]),
        );
        ctx.stroke();
        if (S.stump_glow > 0 && sapFx > 0.003 && k % 3 === 0) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = rgba(
            sapC,
            0.38 * p * sapFx * S.stump_glow * (0.5 + 0.5 * Math.sin(t * 1.3 + k * GA + s * 6)),
          );
          ctx.lineWidth = Math.max(0.5, 0.9 * sc);
          ctx.beginPath();
          pts.forEach((q, m) => (m ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
          ctx.stroke();
          ctx.globalCompositeOperation = 'source-over';
        }
        s = s1 + 0.04 + 0.1 * R2();
      }
    }
    // short horizontal cracks
    ctx.strokeStyle = rgba(dark, 0.3);
    ctx.lineWidth = Math.max(0.5, sc);
    for (let k = 0, C = Math.max(0, S.stump_crack_count | 0); k < C; k++) {
      const s = 0.02 + 0.93 * R2(),
        f = (R2() * 2 - 1) * 0.85,
        x = cxAt(s) + f * hw(s),
        y = yAt(s),
        l = (3 + 6 * R2()) * sc;
      ctx.beginPath();
      ctx.moveTo(x - l / 2, y);
      ctx.lineTo(x + l / 2, y + (R2() - 0.5) * 2 * sc);
      ctx.stroke();
    }
    // moss on the low, shaded side
    const mossA = 0.3 * (0.35 + 0.65 * p) * S.stump_moss_amount;
    for (let k = 0, C = Math.max(0, S.stump_moss_count | 0); k < C; k++) {
      const s = Math.pow(R2(), 1.8) * 0.8,
        f = (R2() * 2 - 1) * 0.95 - 0.2,
        r = (3 + 6 * R2()) * sc;
      ctx.save();
      ctx.translate(cxAt(s) + f * hw(s), yAt(s));
      ctx.scale(1.4, 0.8);
      ctx.fillStyle = rgba(S.stump_moss_color, mossA);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // rim + top cap where the branches begin
    trace();
    ctx.strokeStyle = rgba(dark, 0.65);
    ctx.lineWidth = Math.max(0.8, 1.2 * sc);
    ctx.stroke();
    ctx.save();
    ctx.translate(cxAt(1), yAt(1));
    ctx.scale(1, 0.4);
    ctx.fillStyle = rgba(mixc(col, light, 0.4), 1);
    ctx.beginPath();
    ctx.arc(0, 0, topW, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // ======================================================================
  //  MAIN DRAW
  // ======================================================================
  function draw(ctx, ex, ey, vitality, awakened, t, opts) {
    opts = opts || {};
    const sc = opts.scale || 1,
      wind = opts.wind == null ? 1 : opts.wind,
      alpha = opts.alpha == null ? 1 : opts.alpha;
    const fast = !!(opts.light || opts.fast);
    const pal = opts.leafPalette || (opts.island != null ? getIslandPalette(opts.island) : PAL);
    const layer = opts.layer || 'all',
      drawBg = layer === 'all' || layer === 'bg',
      drawFg = layer === 'all' || layer === 'fg';
    const key = opts.key || 'default';
    const reuse = !!opts.reuseState && !!STATES[key];
    const st = smoothState(key, clamp(vitality), !!awakened, t, opts.smooth !== false, reuse);
    const p = st.sp,
      av = st.sa,
      dead = 1 - p,
      tt = Math.max(0, t - st.t0);

    // ---- fades: every effect eases toward target = ramp(vitality) × intro(delay) ----
    const fx = st.fx,
      raw = st.raw,
      born = st.born,
      stepMax = st.snap ? 1e9 : st.dt / Math.max(0.05, S.fx_fade_time);
    const skipIntro = opts.smooth === false;
    if (!reuse) {
      const setFx = (name, on, v) => {
        const e = S.fx[name] || [0, 0, 0];
        const g = skipIntro ? 1 : sstep((tt - (e[2] || 0)) / Math.max(0.001, S.fx_intro_duration));
        const tg = on ? ramp(v, e[0], e[1]) * g : 0;
        let cur = raw[name] == null ? tg : raw[name];
        cur += clamp(tg - cur, -stepMax, stepMax); // never faster than fx_fade_time, however fast vitality moves
        raw[name] = cur;
        fx[name] = sstep(cur);
        if (cur > 0.003) {
          if (born[name] == null) born[name] = t;
        } else born[name] = null; // entry animations start here
      };
      const aura = !fast && opts.aura !== false,
        leavesOn = opts.leaves !== false;
      setFx('master', true, p);
      setFx('glow', aura, p);
      setFx('rays', aura, av);
      setFx('spirals', aura, p);
      setFx('mandala', aura, p);
      setFx('halo', aura, p);
      setFx('roots', fast ? opts.roots === true : opts.roots !== false, p);
      setFx('ground', fast ? opts.ground === true : opts.ground !== false, p);
      setFx('sap', true, p);
      setFx('leaves', leavesOn, p);
      setFx('buds', !fast && leavesOn && opts.buds !== false, p);
      setFx('fillLeaves', leavesOn, p);
      setFx('ash', !fast && opts.particles !== false, p);
      setFx('motes', !fast && opts.particles !== false, p);
    }

    const grow = growFor(p);
    layout(t, grow, dead * dead, wind, 0.35 + 0.65 * p);

    ctx.save();
    ctx.globalAlpha = alpha * fx.master;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // centroid of the crown (ALWAYS fixed at 100% vitality canonical center)
    const cx = S.background_center_x != null ? S.background_center_x : CROWN_CX;
    const cy = S.background_center_y != null ? S.background_center_y : CROWN_CY;
    const Rc = S.background_radius != null ? S.background_radius : CROWN_RC;
    const CX = ex + cx * sc,
      CY = ey + cy * sc,
      RC = Rc * sc;

    const sapLow = pal.sapLow || PAL.sapLow,
      sapHigh = pal.sapHigh || PAL.sapHigh,
      sapTip = pal.sapTip || PAL.sapTip,
      sapAwake = pal.sapAwake || PAL.sapAwake;
    const leafLow = pal.leafLow || PAL.leafLow,
      leafGold = pal.leafGold || PAL.leafGold,
      violetCol = pal.violet || PAL.violet;
    const sapC =
      av > 0.05
        ? mixc(mixc(sapLow, sapHigh, p), sapAwake, av)
        : mixc(sapLow, sapHigh, clamp(p * 1.6));

    if (drawBg) {
      // ---- 1. sky glow + god-rays ------------------------------------------------------
      ctx.globalCompositeOperation = 'lighter';
      if (fx.glow > 0.003) {
        const gr = ctx.createRadialGradient(CX, CY, 0, CX, CY, RC * (2.4 + av));
        gr.addColorStop(0, rgba(sapC, (0.2 * p + 0.12 * av) * fx.glow));
        gr.addColorStop(0.45, rgba(violetCol, 0.07 * p * fx.glow));
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gr;
        ctx.fillRect(CX - RC * 4, CY - RC * 4, RC * 8, RC * 8);
      }
      if (fx.rays > 0.003) {
        const rayCount = Math.max(3, Math.round((S.rays_count || 13) * (0.35 + 0.65 * clamp(p))));
        const rayReach = RC * (S.rays_reach || 4.2) * (0.55 + 0.45 * clamp(p));
        const rg = ctx.createRadialGradient(CX, CY, RC * 0.2, CX, CY, rayReach);
        rg.addColorStop(0, rgba(sapAwake, 0.09 * fx.rays));
        rg.addColorStop(1, 'rgba(255,230,160,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        for (let k = 0; k < rayCount; k++) {
          const a = (k * TAU) / rayCount + t * (S.rays_spin || 0.045),
            w = 0.028 + 0.016 * Math.sin(t * 0.7 + k * GA);
          ctx.moveTo(CX, CY);
          ctx.lineTo(CX + Math.cos(a - w) * rayReach, CY + Math.sin(a - w) * rayReach);
          ctx.lineTo(CX + Math.cos(a + w) * rayReach, CY + Math.sin(a + w) * rayReach);
        }
        ctx.fill();
      }

      // ---- 2. golden spirals r = a·φ^(2θ/π): each arm draws in, holds, un-draws, rests ------------
      if (fx.spirals > 0.003) {
        const arms = Math.max(
          1,
          (av > 0.3
            ? S.spiral_count_awake || S.spiral_arms_awake
            : S.spiral_count || S.spiral_arms) | 0,
        );
        const thMin = 0.4;
        const turns = Math.max(0.5, S.spiral_turns);
        const thMax = turns * HALF;
        const reach = Math.max(0.2, S.spiral_reach || 2.1);
        const a0 = (RC * reach) / Math.pow(PHI, (2 * thMax) / Math.PI);
        const te0 = t - (born.spirals == null ? t : born.spirals);
        const totalPts = Math.max(10, (thMax - thMin) / 0.05);

        for (let arm = 0; arm < arms; arm++) {
          // Speed scaling: higher spiral count spins faster (both total count & arm index)
          const armCount = arm + 1;
          const countRate = 1 + (arms - 1) * (S.spiral_speed_scale * 0.4);
          const armRate = 1 + (armCount - 1) * S.spiral_speed_scale;
          const speedMult = countRate * armRate;

          const dir =
            S.spiral_spin_direction === 1
              ? 1
              : S.spiral_spin_direction === -1
                ? -1
                : arm % 2
                  ? -0.75
                  : 1;
          const armSpin = t * S.spiral_spin * speedMult * dir;
          const off = (arm * TAU) / arms + armSpin;

          const vis = (arm < 2 ? 1 : av) * fx.spirals;
          if (vis < 0.003) continue;

          const lf = life(
            te0 - arm * S.spiral_arm_stagger,
            S.spiral_entry_time,
            S.spiral_exit,
            S.spiral_period * (1 + 0.13 * arm),
            S.spiral_out,
            S.spiral_rest,
          );
          // Vitality controls how much spiral/iteration is unrolled
          const armVit = clamp((p - (arm >= 2 ? (arm - 1) * 0.12 : 0)) * 1.25);
          const span = (lf.b - lf.a) * armVit;
          if (span < 0.003) continue;

          const bEnd = lf.a + span;
          const col = arm % 2 ? sapTip : sapC;
          const pt = (u, o) => {
            const th = thMin + u * (thMax - thMin);
            const r = a0 * Math.pow(PHI, (2 * th) / Math.PI);
            o[0] = CX + Math.cos(th + off) * r;
            o[1] = CY + Math.sin(th + off) * r * 0.92;
          };

          ctx.lineWidth = Math.max(0.8, 1.3 * sc * S.spiral_line_width);
          strokeSpan(
            ctx,
            pt,
            lf.a,
            bEnd,
            S.spiral_segments,
            totalPts,
            col,
            S.spiral_opacity * vis,
            S.spiral_edge,
          );

          // motes ride only the visible part of the arm
          const M = S.spiral_motes | 0,
            P2 = [0, 0];
          const moteSpeed = (S.spiral_mote_speed + 0.008 * arm) * speedMult;
          for (let m = 0; m < M; m++) {
            const u = (m / M + tt * moteSpeed) % 1;
            const su = lf.a + u * span;
            const f = Math.sin(u * Math.PI);
            pt(su, P2);
            ctx.fillStyle = rgba(col, 0.85 * f * vis);
            ctx.beginPath();
            ctx.arc(P2[0], P2[1], (0.8 + 1.8 * f) * sc * (0.6 + su), 0, TAU);
            ctx.fill();
          }
        }
      }

      // ---- 3. rhodonea mandala r = R·cos(kθ), k = 8/5 — also draws in and out --------------------
      if (fx.mandala > 0.003) {
        const layers = av > 0.3 ? S.mandala_layers_awake : S.mandala_layers,
          te0 = t - (born.mandala == null ? t : born.mandala);
        const vitIter = clamp(p * 1.25);
        const loops = Math.max(2, S.mandala_loops || 10);
        const kFreq = S.mandala_k || 1.6;
        for (let layer = 0; layer < layers; layer++) {
          const vis = (layer ? av : 1) * fx.mandala;
          if (vis < 0.003) continue;
          const R = RC * ((S.mandala_radius || 1.28) + layer * (S.mandala_layer_gap || 0.22));
          const rot = t * (S.mandala_spin || 0.05) * (layer ? -1 : 1);
          const lf = life(
            te0 - layer * S.mandala_layer_stagger,
            S.mandala_entry_time,
            S.mandala_exit,
            S.mandala_period * (1 + 0.17 * layer),
            S.mandala_out,
            S.mandala_rest,
          );
          const span = (lf.b - lf.a) * vitIter;
          if (span < 0.003) continue;
          const bEnd = lf.a + span;
          const pt = (u, o) => {
            const th = u * loops * Math.PI;
            const r = R * Math.cos(kFreq * th);
            o[0] = CX + Math.cos(th + rot) * r;
            o[1] = CY + Math.sin(th + rot) * r * 0.94;
          };
          ctx.lineWidth = Math.max(0.7, sc * (S.mandala_line_width || 1));
          strokeSpan(
            ctx,
            pt,
            lf.a,
            bEnd,
            S.mandala_segments,
            (loops * Math.PI) / 0.04,
            layer ? sapTip : sapC,
            (S.mandala_opacity + 0.08 * av) * vis,
            S.mandala_edge,
          );
        }
      }

      // ---- 4. phyllotaxis halo (Vogel): r = c√n, θ = n·GA — blooms from the core, dissolves from the core ----
      if (fx.halo > 0.003) {
        const NP = S.halo_count | 0,
          visN = NP * (0.4 + 0.6 * clamp(p));
        const lf = life(
          t - (born.halo == null ? t : born.halo),
          S.halo_entry_time,
          S.halo_exit,
          S.halo_period,
          S.halo_out,
          S.halo_rest,
        );
        const headN = visN * lf.b,
          tailN = visN * lf.a,
          fr = Math.max(1, S.halo_fringe);
        for (let n = Math.max(1, Math.floor(tailN)); n < headN; n++) {
          const e = Math.min(sstep((headN - n) / fr), sstep((n - tailN) / fr));
          if (e <= 0.01) continue;
          const f = n / NP,
            r = RC * (S.halo_radius || 1.12) * Math.sqrt(f),
            th = n * GA + t * 0.035;
          const tw = 0.55 + 0.45 * Math.sin(t * 2.1 + n * 0.37);
          const col = mixc(leafGold, mixc(sapTip, violetCol, f * f), f);
          ctx.fillStyle = rgba(col, (0.5 - 0.22 * f) * tw * clamp(p * 1.3) * fx.halo * e);
          ctx.beginPath();
          ctx.arc(
            CX + Math.cos(th) * r,
            CY + Math.sin(th) * r * 0.9,
            (0.6 + 1.9 * f) * sc * (0.8 + 0.4 * tw) * (0.4 + 0.6 * e),
            0,
            TAU,
          );
          ctx.fill();
        }
      }
      ctx.globalCompositeOperation = 'source-over';

      // ---- 5. roots: the tree mirrored below ground ------------------------------------------------
      if (fx.roots > 0.003) {
        const RS = 0.62,
          rootCol = mixc([46, 38, 36], [58, 40, 30], p);
        for (let pass = 0; pass < 2; pass++) {
          if (pass === 1 && p < 0.01) break;
          for (let d = 0; d <= 8; d++) {
            ctx.beginPath();
            for (let i = 0; i < NN; i++)
              if (!N[i].fill && N[i].d === d && GR[i] > 0) curveRoot(ctx, i, sc, ex, ey, RS);
            if (pass === 0) {
              ctx.strokeStyle = rgba(rootCol, 0.9 * fx.roots);
              ctx.lineWidth = Math.max(0.6, 11 * Math.pow(0.74, d) * sc * RS);
            } else {
              ctx.globalCompositeOperation = 'lighter';
              ctx.strokeStyle = rgba(violetCol, (0.16 * p + 0.18 * av * p) * fx.roots);
              ctx.lineWidth = Math.max(0.4, 4 * Math.pow(0.72, d) * sc * RS);
            }
            ctx.stroke();
            ctx.globalCompositeOperation = 'source-over';
          }
        }
      }

      // ---- 6. ground: Fibonacci rune rings ----------------------------------------------------------
      if (fx.ground > 0.003) {
        ctx.save();
        ctx.translate(ex, ey);
        ctx.scale(1, 0.2);
        const radii = [FIB[7] * 2.4, FIB[8] * 2.4, FIB[9] * 2.2],
          counts = [FIB[5], FIB[6], FIB[7]];
        const thr = 0.7 * dead * sstep((dead - 0.35) / 0.3);
        for (let r = 0; r < 3; r++) {
          const R = radii[r] * sc,
            dir = r % 2 ? -1 : 1,
            rot = t * 0.12 * dir * (0.3 + p);
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = rgba(
            p > 0.02 ? sapC : PAL.ash,
            (p > 0.02 ? 0.25 + 0.2 * p : 0.12) * (r === 1 ? 1.3 : 1) * fx.ground,
          );
          ctx.lineWidth = Math.max(1, (r === 1 ? 3 : 1.6) * sc * 2);
          ctx.beginPath();
          ctx.arc(0, 0, R, 0, TAU);
          ctx.stroke();
          for (let k = 0; k < counts[r]; k++) {
            const th = (k * TAU) / counts[r] + rot;
            const pres = sstep((hash(k * 7 + r * 31) - thr) * 10 + 0.5); // dead runes fade out smoothly
            if (pres < 0.02) continue;
            const wave = Math.pow(Math.max(0, Math.cos(th - t * 1.3 * dir)), 6);
            const lum = 0.2 + 0.8 * wave * (0.2 + p) + 0.3 * av;
            ctx.save();
            ctx.translate(Math.cos(th) * R, Math.sin(th) * R);
            ctx.rotate(th + HALF);
            ctx.strokeStyle = rgba(
              p > 0.02 ? mixc(sapC, sapTip, wave) : PAL.ash,
              clamp(lum * (p > 0.02 ? 0.9 : 0.35)) * pres * fx.ground,
            );
            ctx.lineWidth = Math.max(1, 1.4 * sc * 2.2);
            glyph(ctx, k + r * 50, Math.max(1.5, 2.2 * sc) * 1.6 * (r + 1) * 0.75);
            ctx.restore();
          }
        }
        ctx.restore();
        ctx.globalCompositeOperation = 'source-over';
      }
    }

    if (drawFg) {
      // ---- 7. stump + bark --------------------------------------------------------------------------
      if (S.stump_enabled) drawStump(ctx, ex, ey, sc, p, t, sapC, fx.sap);
      const d0 = S.stump_enabled ? 1 : 0;
      const bark = mixc(PAL.barkDead, PAL.barkLive, p);
      for (let d = d0; d <= MAXD; d++) {
        ctx.beginPath();
        for (let i = 0; i < NN; i++) if (N[i].d === d && GR[i] > 0) curve(ctx, i, sc, ex, ey, 1, 1);
        ctx.strokeStyle = rgba(bark, 1);
        ctx.lineWidth = Math.max(0.7, 12 * Math.pow(0.74, d) * sc * (d === 0 ? 1.6 : 1));
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'lighter';
      for (let d = d0; d <= 4; d++) {
        ctx.beginPath();
        for (let i = 0; i < NN; i++)
          if (N[i].d === d && GR[i] > 0) curve(ctx, i, sc, ex - 1.2 * sc, ey, 1, 1);
        ctx.strokeStyle = rgba(mixc(bark, [255, 255, 255], 0.2), 0.16 + 0.1 * p);
        ctx.lineWidth = Math.max(0.5, 3.2 * Math.pow(0.74, d) * sc);
        ctx.stroke();
      }

      // ---- 8. sap veins: pulses race root -> tip ------------------------------------------------------
      if (fx.sap > 0.003 && !fast) {
        const PER = 110 * sc,
          PUL = (16 + 22 * av) * sc,
          speed = 46 + 60 * p + 40 * av;
        for (let pass = 0; pass < 2; pass++) {
          for (let d = 0; d <= MAXD; d++) {
            for (let i = 0; i < NN; i++) {
              const n = N[i];
              if (n.d !== d || GR[i] <= 0) continue;
              ctx.beginPath();
              curve(ctx, i, sc, ex, ey, 1, 1);
              const tipMix = clamp((d - 3) / (MAXD - 3)) * p;
              const col = mixc(sapC, sapTip, tipMix * 0.8);
              const w = Math.max(0.45, 12 * Math.pow(0.74, d) * 0.17 * sc);
              if (pass === 0) {
                ctx.setLineDash([]);
                ctx.strokeStyle = rgba(col, (0.16 * p + 0.12 * av) * fx.sap);
                ctx.lineWidth = w;
              } else {
                ctx.setLineDash([PUL, PER - PUL]);
                ctx.lineDashOffset = n.c0 * sc - speed * t;
                ctx.strokeStyle = rgba(col, 0.9 * clamp(p * 1.4) * fx.sap);
                ctx.lineWidth = w * 1.5;
              }
              ctx.stroke();
            }
          }
        }
        ctx.setLineDash([]);
        ctx.lineDashOffset = 0;
      }
      ctx.globalCompositeOperation = 'source-over';

      // ---- 9. leaves: each grows 0 -> full with its branch; one leaf = stacked gradient layers ---------
      // Outer canopy and centre fillers have separate fade-ins (fx.leaves / fx.fillLeaves).
      if (fx.leaves > 0.003 || fx.fillLeaves > 0.003) {
        const layers = pal.layers || S.leaves_layers,
          tint = clamp(p * 1.6),
          span = Math.max(0.01, S.leaves_grow_length);
        const mkPrep = (f) =>
          layers.map((Ly) =>
            Ly.sets.map((c) => [
              rgba(mixc(leafLow, c.base, tint), Ly.alpha[0] * f),
              rgba(mixc(leafLow, c.tip, tint), Ly.alpha[1] * f),
            ]),
          );
        const prepOut = mkPrep(fx.leaves),
          prepFill = mkPrep(fx.fillLeaves);
        const useGrad =
          !fast && S.leaves_gradient && typeof ctx.createLinearGradient === 'function';
        for (let i = 0; i < NN; i++) {
          const n = N[i],
            isF = n.fill,
            fxl = isF ? fx.fillLeaves : fx.leaves;
          if (fxl <= 0.003) continue;
          if (!n.leaf) continue;
          const gl = grow - n.s1;
          if (gl <= 0) continue; // starts the instant its branch is finished
          const bloom = 1;
          const cnt = isF ? S.fill_leaves_count : S.leaves_count,
            prep = isF ? prepFill : prepOut;
          const size = Math.max(
            1,
            (S.leaves_size +
              (isF ? 1 : Math.max(1, n.d - (S.leaves_min_depth - 1))) * S.leaves_size_per_depth) *
              (isF ? S.fill_leaves_size_ratio : 1),
          );
          const bx = ex + X1[i] * sc,
            by = ey + Y1[i] * sc;
          for (let k = 0; k < cnt; k++) {
            const ang =
              AB[i] +
              (k - (cnt - 1) / 2) * S.leaves_angle_spread +
              Math.sin(i * GA + k) * S.leaves_angle_variation +
              Math.sin(t * 1.3 + i + k) * 0.05 * wind;
            const gk = gl - k * S.leaves_stagger;
            if (gk <= 0) continue;
            for (let li = 0; li < layers.length; li++) {
              const Ly = layers[li],
                lg = sstep((gk - li * S.leaves_layer_delay) / span);
              if (lg <= 0.003) continue;
              const a2 = ang + Ly.angle * ((i + k) & 1 ? 1 : -1),
                c = Math.cos(a2),
                sn = Math.sin(a2);
              const L = size * Ly.scale * sc * bloom * lg * fxl,
                Wd = L * S.leaves_width_ratio * Ly.width;
              const tx = bx + c * L,
                ty = by + sn * L,
                colr = prep[li][i % prep[li].length];
              ctx.beginPath();
              ctx.moveTo(bx, by);
              ctx.quadraticCurveTo(bx + c * L * 0.5 - sn * Wd, by + sn * L * 0.5 + c * Wd, tx, ty);
              ctx.quadraticCurveTo(bx + c * L * 0.5 + sn * Wd, by + sn * L * 0.5 - c * Wd, bx, by);
              if (useGrad) {
                const g = ctx.createLinearGradient(bx, by, tx, ty);
                g.addColorStop(0, colr[0]);
                g.addColorStop(1, colr[1]);
                ctx.fillStyle = g;
              } else ctx.fillStyle = colr[0];
              ctx.fill();
            }
          }
        }
      }
      // glowing bud at every tip
      if (fx.buds > 0.003) {
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < NN; i++) {
          const n = N[i];
          if (!n.tip || !n.leaf || GR[i] < 1) continue;
          const tw = 0.5 + 0.5 * Math.sin(t * 2.4 + i * GA),
            a = clamp((p - 0.3) * 1.5) * fx.buds;
          ctx.fillStyle = rgba(i & 1 ? leafGold : sapTip, 0.22 * a * tw + 0.06 * a);
          ctx.beginPath();
          ctx.arc(
            ex + X1[i] * sc,
            ey + Y1[i] * sc,
            (1.4 + 1.8 * tw) * sc * sstep((grow - n.s1) / Math.max(0.01, S.leaves_grow_length)),
            0,
            TAU,
          );
          ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
      }

      // ---- 10. particles: ash when dying, sap-motes when alive ---------------------------------------
      if (fx.ash > 0.003) {
        ctx.fillStyle = rgba(PAL.ash, 0.5 * Math.max(dead, 0.15) * fx.ash);
        for (let k = 0; k < 40; k++) {
          const u = (hash(k * 5.3) + t * 0.018 * (0.6 + hash(k))) % 1;
          const x = CX + (hash(k * 3.1) - 0.5) * RC * 4 + Math.sin(t * 0.7 + k) * 14 * sc,
            y = CY - RC * 0.6 + u * (ey - CY + RC * 0.6 + 40 * sc);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(t * 0.5 + k);
          ctx.fillRect(-1.4 * sc, -0.8 * sc, 2.8 * sc, 1.6 * sc);
          ctx.restore();
        }
      }
      if (fx.motes > 0.003) {
        ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 28; k++) {
          const u = (hash(k * 2.7) + t * (0.03 + 0.03 * hash(k))) % 1,
            a = Math.sin(u * Math.PI);
          const x = ex + Math.sin(k * GA + t * 0.4) * (30 + u * 80) * sc,
            y = ey - u * (RC * 1.6 + 120 * sc);
          ctx.fillStyle = rgba(k & 1 ? leafGold : sapTip, 0.6 * a * p * fx.motes);
          ctx.beginPath();
          ctx.arc(x, y, (0.9 + hash(k) * 1.3) * sc, 0, TAU);
          ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    ctx.restore();
  }

  // ======================================================================
  //  SVG ICON (static, same math)
  // ======================================================================
  function getSVG(vitality, awakened) {
    const p = clamp(vitality),
      dead = 1 - p,
      grow = growFor(p);
    layout(0, grow, dead * dead, 0, 1);
    let minx = 1e9,
      maxx = -1e9,
      miny = 1e9,
      maxy = -1e9;
    for (let i = 0; i < NN; i++)
      if (GR[i] > 0) {
        minx = Math.min(minx, X1[i]);
        maxx = Math.max(maxx, X1[i]);
        miny = Math.min(miny, Y1[i]);
        maxy = Math.max(maxy, Y1[i]);
      }
    const w = Math.max(1, maxx - minx),
      h = Math.max(1, maxy - miny),
      s = Math.min(44 / w, 52 / h),
      mx = (minx + maxx) / 2;
    const f = (v) => +v.toFixed(2),
      P = (x, y) => `${f((x - mx) * s)},${f(y * s)}`;
    const bark = mixc(PAL.barkDead, PAL.barkLive, p),
      sap = mixc(PAL.sapLow, PAL.sapHigh, p);
    let out = '';
    if (awakened || p > 0.6)
      out += `<circle cx="0" cy="${f(miny * s * 0.55)}" r="${f(24 + 6 * (awakened ? 1 : 0))}" fill="${rgba(awakened ? PAL.sapAwake : sap, awakened ? 0.16 : 0.08)}"/>`;
    out += `<ellipse cx="0" cy="1.5" rx="18" ry="3" fill="none" stroke="${rgba(p > 0.02 ? sap : PAL.ash, 0.5)}" stroke-width=".5"/>`;
    if (S.stump_enabled) {
      const bw = (S.stump_base_width / 2) * s * 0.9,
        tw = (S.stump_top_width / 2) * s,
        th = Y1[0] * s;
      const sc2 = mixc(S.stump_color_dead, S.stump_color_live, p);
      out += `<path d="M${f(-mx * s - bw)},0Q${f(-mx * s - tw * 1.1)},${f(th * 0.3)} ${f(-mx * s - tw)},${f(th)}L${f(-mx * s + tw)},${f(th)}Q${f(-mx * s + tw * 1.1)},${f(th * 0.3)} ${f(-mx * s + bw)},0Z" fill="${rgba(sc2, 1)}"/>`;
    }
    for (let i = 0; i < NN; i++) {
      if (GR[i] <= 0 || N[i].d > 9 || (S.stump_enabled && N[i].d === 0)) continue;
      const n = N[i],
        sw = Math.max(0.35, 12 * Math.pow(0.74, n.d) * s);
      const x0 = X0[i],
        y0 = Y0[i],
        x1 = X1[i],
        y1 = Y1[i],
        dx = x1 - x0,
        dy = y1 - y0,
        b = n.bend;
      const d = `M${P(x0, y0)}Q${P((x0 + x1) / 2 - dy * b, (y0 + y1) / 2 + dx * b)} ${P(x1, y1)}`;
      out += `<path d="${d}" fill="none" stroke="${rgba(bark, 1)}" stroke-width="${f(sw)}" stroke-linecap="round"/>`;
      if (p > 0.1 && n.d > 1)
        out += `<path d="${d}" fill="none" stroke="${rgba(sap, 0.5 * p)}" stroke-width="${f(sw * 0.3)}" stroke-linecap="round"/>`;
    }
    if (p > 0.15) {
      for (let i = 0; i < NN; i++)
        if (N[i].leaf && GR[i] >= 1 && i % 2 === 0) {
          out += `<circle cx="${f((X1[i] - mx) * s)}" cy="${f(Y1[i] * s)}" r="${f(0.7 + 0.9 * p)}" fill="${rgba(i & 1 ? PAL.leafGold : mixc(PAL.leafMid, PAL.leafHigh, p), 0.9)}"/>`;
        }
    }
    return out;
  }

  function getVitality(continentId, currentEnergy, targetEnergy) {
    const target = targetEnergy > 0 ? targetEnergy : 100,
      p = clamp(currentEnergy / target);
    let s = ['Subur', '#6bcb77'];
    if (p < 0.01) s = ['Layu / Mati', '#a89a8a'];
    else if (p < 0.34) s = ['Sekarat', '#c09a5a'];
    else if (p < 0.67) s = ['Pulih', '#b0d060'];
    return { p, s };
  }
  function bounds(sc = 1) {
    return { w: 330 * sc, h: 235 * sc, top: 235 * sc };
  }

  // ======================================================================
  //  RUNTIME CONTROL
  // ======================================================================
  function configure(patch) {
    for (const k in patch || {}) {
      const v = patch[k];
      if (isObj(v) && isObj(S[k]))
        Object.assign(S[k], clone(v)); // e.g. fx: { spirals: [..] } merges per effect
      else S[k] = clone(v);
    }
    if (patch) {
      if (patch.spiral_count != null) S.spiral_arms = S.spiral_count;
      else if (patch.spiral_arms != null) S.spiral_count = S.spiral_arms;
      if (patch.spiral_count_awake != null) S.spiral_arms_awake = S.spiral_count_awake;
      else if (patch.spiral_arms_awake != null) S.spiral_count_awake = S.spiral_arms_awake;
    }
    build(); // skeleton depends on tree_* / fill_*; cheap
    return S;
  }
  function resetSettings() {
    for (const k in S) delete S[k];
    Object.assign(S, clone(DEFAULTS));
    build();
    return S;
  }
  function getSettings() {
    return clone(S);
  }
  function resetIntro(key) {
    if (key) delete STATES[key];
    else for (const k in STATES) delete STATES[k];
  }

  const CONFIG = {
    PHI,
    IPHI,
    SQ_IPHI,
    GA,
    FIB,
    PAL,
    ISLAND_PALETTES,
    DEFAULTS,
    SETTINGS: S,
    TREE_SETTINGS: S,
    get MAXD() {
      return MAXD;
    },
    get NODES() {
      return NN;
    },
    get CROWN_CX() {
      return CROWN_CX;
    },
    get CROWN_CY() {
      return CROWN_CY;
    },
    get CROWN_RC() {
      return CROWN_RC;
    },
  };

  return {
    PHI,
    GA,
    FIB,
    CONFIG,
    ISLAND_PALETTES,
    getIslandPalette,
    draw,
    getSVG,
    getVitality,
    bounds,
    configure,
    getSettings,
    resetSettings,
    resetIntro,
  };
})();

if (typeof window !== 'undefined') window.Yggdrasil = Yggdrasil;
if (typeof globalThis !== 'undefined') globalThis.Yggdrasil = Yggdrasil;
if (typeof module !== 'undefined' && module.exports) module.exports = Yggdrasil;
