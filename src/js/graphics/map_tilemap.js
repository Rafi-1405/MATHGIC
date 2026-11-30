/**
 * Mathgic Map & Tilemap Library (mathgic_map_tilemap.js)
 * Standalone world tile renderer for all 5 continental biomes:
 * - Grassland X (Continent 0)
 * - Desert XI (Continent 1)
 * - Tundra XII (Continent 2)
 * - Twilight I (Continent 3)
 * - Mystic II (Continent 4)
 * Handles animated ocean water boundaries, dirt roads, grass textures,
 * wildflowers, cobblestones, and continental little trees.
 */

const MapTilemap = (() => {
  const PAL = [
    ['#6fae5a', '#69a655'], // Continent 0: Grassland X
    ['#c9b27a', '#c2aa72'], // Continent 1: Desert XI
    ['#9aa6b0', '#929ea8'], // Continent 2: Tundra XII
    ['#6a6f96', '#646990'], // Continent 3: Twilight I
    ['#8a5a78', '#845470'], // Continent 4: Mystic II
  ];

  const TC = [
    ['#4cae52', '#3a8a42', '#8ae08a'], // Continent 0 foliage
    ['#c0a040', '#9a7a2a', '#ecd078'], // Continent 1 foliage
    ['#5a8a9a', '#436c7a', '#9ad0e0'], // Continent 2 foliage
    ['#7a6ac0', '#5a4ca0', '#b4a8f0'], // Continent 3 foliage
    ['#c0608a', '#984468', '#f0a0c4'], // Continent 4 foliage
  ];

  function mx(a, b, t) {
    const f = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const A = f(a),
      B = f(b);
    return (
      '#' +
      A.map((v, i) =>
        Math.round(v + (B[i] - v) * t)
          .toString(16)
          .padStart(2, '0'),
      ).join('')
    );
  }

  function pcirc(ctx, cx, cy, r, col) {
    ctx.fillStyle = col;
    for (let dy = -r; dy <= r; dy++) {
      const w = Math.round(Math.sqrt(r * r - dy * dy));
      ctx.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2, 1);
    }
  }

  /**
   * Overhauled PixelFX Nature Tree Renderer.
   * Renders a rich, multi-tiered organic pixel art tree with root flares,
   * shaded bark, scalloped leaf clusters, and sunlit rim highlights.
   */
  function treeD(ctx, sx, sy, c, h) {
    const t = TC[c] || TC[0];
    const j = (h >> 4) % 3;
    const variant = (h >> 2) % 4;

    // 1. Soft Elliptical Ground Shadow
    ctx.fillStyle = 'rgba(10, 15, 20, 0.32)';
    ctx.beginPath();
    ctx.ellipse(Math.round(sx + 16), Math.round(sy + 27), 13, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Trunk with Root Flares and Bark Shading
    const shadowBark = '#321d10';
    const mainBark = '#543319';
    const lightBark = '#7c4d26';

    // Root flare left & right
    ctx.fillStyle = shadowBark;
    ctx.fillRect(Math.round(sx + 11), Math.round(sy + 24), 10, 3);
    ctx.fillRect(Math.round(sx + 10), Math.round(sy + 26), 12, 2);

    // Trunk core
    ctx.fillStyle = shadowBark;
    ctx.fillRect(Math.round(sx + 13), Math.round(sy + 13), 6, 12);
    ctx.fillStyle = mainBark;
    ctx.fillRect(Math.round(sx + 14), Math.round(sy + 13), 4, 12);
    ctx.fillStyle = lightBark;
    ctx.fillRect(Math.round(sx + 14), Math.round(sy + 14), 2, 10);

    // 3. Multi-Lobe Leaf Clusters (PixelFX Nature Aesthetic)
    // t[0]: midtone, t[1]: shadow, t[2]: sunlit highlight
    const darkFoliage = mx(t[1], '#0e1810', 0.35);
    const midFoliage = t[0];
    const highFoliage = t[2];
    const rimFoliage = mx(t[2], '#ffffff', 0.28);

    // Bottom shadow tier (broad under-canopy)
    const leafClusters = [
      // Base shadow tier
      { x: 16, y: 12, r: 11, col: darkFoliage },
      { x: 11, y: 13, r: 7, col: darkFoliage },
      { x: 21, y: 13, r: 7, col: darkFoliage },

      // Midtone leaf lobes (fluffy scalloped foliage)
      { x: 16, y: 9, r: 10, col: midFoliage },
      { x: 10, y: 10, r: 6, col: midFoliage },
      { x: 22, y: 10, r: 6, col: midFoliage },
      { x: 16, y: 3, r: 8 + (j === 1 ? 1 : 0), col: midFoliage },
      { x: 12, y: 4, r: 5, col: midFoliage },
      { x: 20, y: 4, r: 5, col: midFoliage },

      // Upper crown & sunlit leaf crests
      { x: 15, y: 1, r: 6, col: highFoliage },
      { x: 11, y: 7, r: 4, col: highFoliage },
      { x: 18, y: 6, r: 5, col: highFoliage },
    ];

    leafClusters.forEach((lc) => {
      pcirc(ctx, sx + lc.x, sy + lc.y, lc.r, lc.col);
    });

    // 4. Pixel leaf notches and highlights on edges (Organic silhouette)
    ctx.fillStyle = rimFoliage;
    ctx.fillRect(Math.round(sx + 13), Math.round(sy - 3), 4, 2);
    ctx.fillRect(Math.round(sx + 10), Math.round(sy + 2), 3, 2);
    ctx.fillRect(Math.round(sx + 18), Math.round(sy + 2), 3, 2);
    ctx.fillRect(Math.round(sx + 7), Math.round(sy + 8), 2, 3);
    ctx.fillRect(Math.round(sx + 22), Math.round(sy + 7), 3, 2);

    // Deep shadow crevice pixels
    ctx.fillStyle = darkFoliage;
    ctx.fillRect(Math.round(sx + 12), Math.round(sy + 15), 3, 2);
    ctx.fillRect(Math.round(sx + 17), Math.round(sy + 15), 3, 2);
    ctx.fillRect(Math.round(sx + 15), Math.round(sy + 12), 2, 2);

    // 5. Tiny fluttering leaf detail
    if (variant === 0) {
      ctx.fillStyle = highFoliage;
      ctx.fillRect(Math.round(sx + 24), Math.round(sy + 14), 2, 2);
    } else if (variant === 1) {
      ctx.fillStyle = highFoliage;
      ctx.fillRect(Math.round(sx + 6), Math.round(sy + 15), 2, 2);
    }
  }

  function drawOceanTile(ctx, x, y, sx, sy, h, timeSec, shoreInfo) {
    const TS = 32;
    const dEdge = shoreInfo ? shoreInfo.dEdge : Math.max(0, 10 - x);
    const depth = Math.max(0, Math.min(1, dEdge / 12));
    const waveT = (Math.sin(timeSec * 1.45 + x * 0.65 + y * 0.5) + 1) / 2;
    const shallowA = '#256c8a',
      shallowB = '#2f82a3';
    const deepA = '#09243d',
      deepB = '#113a5e';
    const baseCol = depth > 0.12 ? mx(shallowA, deepA, depth) : shallowA;
    const altCol = depth > 0.12 ? mx(shallowB, deepB, depth) : shallowB;
    ctx.fillStyle = mx(baseCol, altCol, waveT);
    ctx.fillRect(Math.round(sx), Math.round(sy), TS, TS);
    if ((h + y) % 2 === 0) {
      const wx = Math.round(sx + ((h + Math.floor(timeSec * 6)) % 18));
      const wy = Math.round(sy + ((h >> 5) % 22) + 4);
      ctx.fillStyle = depth > 0.45 ? 'rgba(126, 200, 227, 0.24)' : 'rgba(255, 255, 255, 0.28)';
      ctx.fillRect(wx, wy, 9, 2);
    }
    if (shoreInfo) {
      const foamOff = Math.round(Math.sin(timeSec * 2.3 + (x + y) * 0.85) * 1.6);
      if (shoreInfo.eastLand) {
        ctx.fillStyle = 'rgba(229, 212, 165, 0.55)';
        ctx.fillRect(Math.round(sx + TS - 3), Math.round(sy), 3, TS);
        ctx.fillStyle = 'rgba(240, 252, 255, 0.62)';
        ctx.fillRect(Math.round(sx + TS - 6 + foamOff), Math.round(sy + 3), 2, TS - 6);
      }
      if (shoreInfo.westLand) {
        ctx.fillStyle = 'rgba(229, 212, 165, 0.55)';
        ctx.fillRect(Math.round(sx), Math.round(sy), 3, TS);
        ctx.fillStyle = 'rgba(240, 252, 255, 0.62)';
        ctx.fillRect(Math.round(sx + 4 - foamOff), Math.round(sy + 3), 2, TS - 6);
      }
      if (shoreInfo.southLand) {
        ctx.fillStyle = 'rgba(229, 212, 165, 0.55)';
        ctx.fillRect(Math.round(sx), Math.round(sy + TS - 3), TS, 3);
        ctx.fillStyle = 'rgba(240, 252, 255, 0.62)';
        ctx.fillRect(Math.round(sx + 3), Math.round(sy + TS - 6 + foamOff), TS - 6, 2);
      }
      if (shoreInfo.northLand) {
        ctx.fillStyle = 'rgba(229, 212, 165, 0.55)';
        ctx.fillRect(Math.round(sx), Math.round(sy), TS, 3);
        ctx.fillStyle = 'rgba(240, 252, 255, 0.62)';
        ctx.fillRect(Math.round(sx + 3), Math.round(sy + 4 - foamOff), TS - 6, 2);
      }
    }
    if (x === 4 && y === 18) {
      const bob = Math.round(Math.sin(timeSec * 2.1) * 2);
      const bx = Math.round(sx - 6),
        by = Math.round(sy + 4 + bob);
      ctx.fillStyle = 'rgba(2, 12, 24, 0.45)';
      ctx.fillRect(bx - 2, by + 18, 38, 5);
      ctx.fillStyle = '#4a2f18';
      ctx.fillRect(bx, by + 12, 34, 8);
      ctx.fillStyle = '#6c4827';
      ctx.fillRect(bx + 3, by + 9, 28, 4);
      ctx.fillStyle = '#d9b44a';
      ctx.fillRect(bx + 2, by + 11, 30, 2);
      ctx.fillStyle = '#3a2210';
      ctx.fillRect(bx + 15, by - 14, 3, 24);
      ctx.fillStyle = '#f2e8cc';
      ctx.fillRect(bx + 18, by - 11, 13, 16);
      ctx.fillStyle = '#d8caa4';
      ctx.fillRect(bx + 27, by - 8, 4, 12);
      ctx.fillStyle = '#1fd0c4';
      ctx.fillRect(bx + 14, by - 16, 7, 3);
    }
  }

  function isIslandLand(x, y, W, H) {
    if (x < 10 || x > W - 3 || y < 2 || y > H - 3) return false;
    const atL = x === 10,
      atR = x === W - 3,
      atT = y === 2,
      atB = y === H - 3;
    if ((atL || atR) && (atT || atB)) return false;
    return true;
  }

  const TREE_SANCTUARY_THEMES = [
    {
      stoneA: '#3d4c3e',
      stoneB: '#4e5f4d',
      trim: '#E5CD82',
      flame: '#3fc97a',
      glow: 'rgba(114, 214, 128, 0.35)',
    },
    {
      stoneA: '#22314a',
      stoneB: '#2d4161',
      trim: '#7EC8E3',
      flame: '#66d9ff',
      glow: 'rgba(126, 200, 227, 0.35)',
    },
    {
      stoneA: '#2a4152',
      stoneB: '#385469',
      trim: '#d2f0ff',
      flame: '#9de8ff',
      glow: 'rgba(190, 240, 255, 0.38)',
    },
    {
      stoneA: '#443324',
      stoneB: '#59432f',
      trim: '#d9b44a',
      flame: '#ffba42',
      glow: 'rgba(244, 188, 72, 0.35)',
    },
    {
      stoneA: '#1d1933',
      stoneB: '#292247',
      trim: '#FFF2B4',
      flame: '#c084fc',
      glow: 'rgba(192, 132, 252, 0.38)',
    },
  ];

  function drawTreeSanctuaryTile(ctx, x, y, sx, sy, c, timeSec) {
    const TS = 32;
    const dx = x - 28,
      dy = y - 11;
    const th = TREE_SANCTUARY_THEMES[Math.max(0, Math.min(4, c | 0))] || TREE_SANCTUARY_THEMES[0];
    const isAlt = (x + y) % 2 === 0;
    ctx.fillStyle = isAlt ? th.stoneA : th.stoneB;
    ctx.fillRect(Math.round(sx), Math.round(sy), TS, TS);
    // Masonry seam and inner bezel
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.strokeRect && ctx.fillRect(Math.round(sx), Math.round(sy), TS, 1);
    ctx.fillRect(Math.round(sx), Math.round(sy), 1, TS);

    // Outer octagonal gold/rune border inlays
    const manh = Math.abs(dx) + Math.abs(dy);
    if (manh === 4 || Math.abs(dx) === 3 || Math.abs(dy) === 3) {
      ctx.fillStyle = th.trim;
      ctx.fillRect(Math.round(sx + 4), Math.round(sy + 14), TS - 8, 3);
      ctx.fillRect(Math.round(sx + 14), Math.round(sy + 4), 3, TS - 8);
    }

    // Center plinth motif right under Great Tree root anchor (28, 11)
    if (dx === 0 && dy === 0) {
      ctx.fillStyle = th.glow;
      ctx.fillRect(Math.round(sx + 2), Math.round(sy + 2), TS - 4, TS - 4);
      ctx.fillStyle = th.trim;
      ctx.fillRect(Math.round(sx + 10), Math.round(sy + 10), 12, 12);
    }

    // Corner Guardian Braziers at diagonal sanctuary corners
    if (Math.abs(dx) === 2 && Math.abs(dy) === 2) {
      const flicker = 0.72 + 0.28 * Math.sin(timeSec * 5.2 + x + y);
      ctx.fillStyle = '#241c14';
      ctx.fillRect(Math.round(sx + 9), Math.round(sy + 16), 14, 11);
      ctx.fillStyle = th.trim;
      ctx.fillRect(Math.round(sx + 8), Math.round(sy + 14), 16, 3);
      ctx.fillStyle = th.glow;
      ctx.globalAlpha = flicker;
      ctx.fillRect(Math.round(sx + 10), Math.round(sy + 5), 12, 10);
      ctx.fillStyle = th.flame;
      ctx.fillRect(Math.round(sx + 13), Math.round(sy + 7), 6, 7);
      ctx.globalAlpha = 1;
    } else if (manh === 2 && (dx === 0 || dy === 0)) {
      // Cardinal guardian sigil tile
      ctx.fillStyle = th.glow;
      ctx.fillRect(Math.round(sx + 11), Math.round(sy + 11), 10, 10);
      ctx.fillStyle = th.trim;
      ctx.fillRect(Math.round(sx + 14), Math.round(sy + 14), 4, 4);
    }
  }

  function drawNpcPlazaTile(ctx, x, y, sx, sy, c, timeSec) {
    const TS = 32;
    const plazas = [
      { id: 'guardian', cx: 28, cy: 17, flA: '#3a4654', flB: '#485666', rim: '#E5CD82' },
      { id: 'smith', cx: 16, cy: 12, flA: '#4a362a', flB: '#594234', rim: '#d98a4a' },
      { id: 'astro', cx: 16, cy: 24, flA: '#1d2f47', flB: '#273e5c', rim: '#7EC8E3' },
      { id: 'alch', cx: 28, cy: 25, flA: '#1d3b2e', flB: '#284f3e', rim: '#88d498' },
    ];
    for (let i = 0; i < plazas.length; i++) {
      const p = plazas[i];
      const dx = Math.abs(x - p.cx),
        dy = Math.abs(y - p.cy);
      // Rasterized 8-sided polygon tile footprint
      if (dx <= 2 && dy <= 2 && dx + dy <= 3) {
        const alt = (x + y) % 2 === 0;
        ctx.fillStyle = alt ? p.flA : p.flB;
        ctx.fillRect(Math.round(sx), Math.round(sy), TS, TS);
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(Math.round(sx), Math.round(sy), TS, 1);

        // Octagon rim highlight on edge tiles
        if (dx === 2 || dy === 2 || dx + dy === 3) {
          ctx.fillStyle = p.rim;
          ctx.globalAlpha = 0.55;
          ctx.fillRect(Math.round(sx + 2), Math.round(sy + 2), TS - 4, 2);
          ctx.fillRect(Math.round(sx + 2), Math.round(sy + TS - 4), TS - 4, 2);
          ctx.globalAlpha = 1;
        }
        // Center medallion under NPC
        if (dx === 0 && dy === 0) {
          ctx.fillStyle = p.rim;
          ctx.globalAlpha = 0.25;
          ctx.fillRect(Math.round(sx + 4), Math.round(sy + 4), TS - 8, TS - 8);
          ctx.globalAlpha = 1;
        }

        // Themed Props (never placed on center NPC tile)
        const ox = x - p.cx,
          oy = y - p.cy;
        if (p.id === 'guardian') {
          if (ox === -2 && oy === 0) {
            // Left Banner
            ctx.fillStyle = '#3b2415';
            ctx.fillRect(sx + 14, sy + 4, 3, 24);
            ctx.fillStyle = '#8b2635';
            ctx.fillRect(sx + 17, sy + 6, 10, 14);
            ctx.fillStyle = '#E5CD82';
            ctx.fillRect(sx + 19, sy + 9, 6, 6);
          } else if (ox === 2 && oy === 0) {
            // Right Banner
            ctx.fillStyle = '#3b2415';
            ctx.fillRect(sx + 14, sy + 4, 3, 24);
            ctx.fillStyle = '#1e3b2f';
            ctx.fillRect(sx + 4, sy + 6, 10, 14);
            ctx.fillStyle = '#E5CD82';
            ctx.fillRect(sx + 6, sy + 9, 6, 6);
          } else if ((ox === -1 || ox === 1) && oy === -1) {
            // Warden Braziers
            ctx.fillStyle = '#2d231b';
            ctx.fillRect(sx + 10, sy + 16, 12, 10);
            ctx.fillStyle = '#f4b942';
            ctx.fillRect(sx + 13, sy + 9, 6, 7);
          }
        } else if (p.id === 'smith') {
          if (ox === -1 && oy === 0) {
            // Blacksmith Anvil
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.fillRect(sx + 6, sy + 23, 20, 4);
            ctx.fillStyle = '#4a4e57';
            ctx.fillRect(sx + 9, sy + 15, 14, 9);
            ctx.fillStyle = '#737985';
            ctx.fillRect(sx + 5, sy + 11, 22, 5);
            ctx.fillStyle = '#9aa1b0';
            ctx.fillRect(sx + 22, sy + 12, 6, 3);
          } else if (ox === 0 && oy === -1) {
            // Glowing Stone Forge
            ctx.fillStyle = '#4f4b48';
            ctx.fillRect(sx + 4, sy + 5, 24, 22);
            ctx.fillStyle = '#2b2826';
            ctx.fillRect(sx + 9, sy + 12, 14, 12);
            const fl = 0.75 + 0.25 * Math.sin(timeSec * 6);
            ctx.fillStyle = `rgba(255, 120, 32, ${fl.toFixed(2)})`;
            ctx.fillRect(sx + 10, sy + 15, 12, 8);
            ctx.fillStyle = '#ffd966';
            ctx.fillRect(sx + 13, sy + 17, 6, 5);
          } else if (ox === 1 && oy === 0) {
            // Drafting Table & Blueprint Scroll
            ctx.fillStyle = '#6c4827';
            ctx.fillRect(sx + 5, sy + 10, 22, 16);
            ctx.fillStyle = '#F3E4C9';
            ctx.fillRect(sx + 9, sy + 12, 14, 10);
            ctx.fillStyle = '#3b2415';
            ctx.fillRect(sx + 11, sy + 15, 10, 1);
            ctx.fillRect(sx + 11, sy + 18, 7, 1);
          } else if (ox === -1 && oy === 1) {
            // Supply Crate
            ctx.fillStyle = '#7d5630';
            ctx.fillRect(sx + 7, sy + 9, 18, 16);
            ctx.fillStyle = '#4a2f18';
            ctx.fillRect(sx + 7, sy + 16, 18, 2);
          }
        } else if (p.id === 'astro') {
          if (ox === -1 && oy === 0) {
            // Brass Armillary Sphere
            ctx.fillStyle = '#3b2415';
            ctx.fillRect(sx + 11, sy + 20, 10, 7);
            ctx.fillStyle = '#E5CD82';
            ctx.fillRect(sx + 8, sy + 7, 16, 2);
            ctx.fillRect(sx + 8, sy + 17, 16, 2);
            ctx.fillRect(sx + 8, sy + 7, 2, 12);
            ctx.fillRect(sx + 22, sy + 7, 2, 12);
            ctx.fillStyle = '#7EC8E3';
            ctx.fillRect(sx + 14, sy + 11, 4, 4);
          } else if (ox === 0 && oy === -1) {
            // Tripod Telescope
            ctx.fillStyle = '#4a2f18';
            ctx.fillRect(sx + 10, sy + 15, 2, 12);
            ctx.fillRect(sx + 20, sy + 15, 2, 12);
            ctx.fillStyle = '#d9b44a';
            ctx.fillRect(sx + 8, sy + 8, 16, 5);
            ctx.fillStyle = '#7EC8E3';
            ctx.fillRect(sx + 22, sy + 9, 3, 3);
          } else if (ox === 1 && oy === 0) {
            // Star-Chart Lectern
            ctx.fillStyle = '#5c3f24';
            ctx.fillRect(sx + 12, sy + 15, 8, 12);
            ctx.fillStyle = '#F3E4C9';
            ctx.fillRect(sx + 7, sy + 8, 18, 9);
            ctx.fillStyle = '#153448';
            ctx.fillRect(sx + 10, sy + 10, 12, 5);
          } else if (ox === -1 && oy === 1) {
            // Prism Crystal
            const g = 0.7 + 0.3 * Math.sin(timeSec * 3.1);
            ctx.fillStyle = `rgba(126, 200, 227, ${g.toFixed(2)})`;
            ctx.fillRect(sx + 13, sy + 7, 6, 16);
            ctx.fillStyle = '#FFF2B4';
            ctx.fillRect(sx + 15, sy + 10, 2, 8);
          }
        } else if (p.id === 'alch') {
          if (ox === -1 && oy === 0) {
            // Harmonic Tuning Forks
            ctx.fillStyle = '#3b2415';
            ctx.fillRect(sx + 8, sy + 20, 16, 6);
            ctx.fillStyle = '#E5CD82';
            ctx.fillRect(sx + 10, sy + 7, 2, 13);
            ctx.fillRect(sx + 15, sy + 7, 2, 13);
            ctx.fillStyle = '#7EC8E3';
            ctx.fillRect(sx + 20, sy + 10, 2, 10);
          } else if (ox === 1 && oy === 0) {
            // Alchemical Cauldron & Alembic
            ctx.fillStyle = '#2f383b';
            ctx.fillRect(sx + 7, sy + 12, 18, 14);
            const bub = Math.round((Math.sin(timeSec * 4) + 1) * 1.5);
            ctx.fillStyle = '#3fd49e';
            ctx.fillRect(sx + 10, sy + 10 - bub, 12, 4);
          } else if (ox === -1 && oy === -1) {
            // Scroll Rack
            ctx.fillStyle = '#5c3f24';
            ctx.fillRect(sx + 6, sy + 6, 20, 18);
            ctx.fillStyle = '#F3E4C9';
            ctx.fillRect(sx + 9, sy + 9, 14, 3);
            ctx.fillRect(sx + 9, sy + 14, 14, 3);
            ctx.fillRect(sx + 9, sy + 19, 14, 3);
          } else if (ox === 1 && oy === -1) {
            // Inscribed Stone Tablet
            ctx.fillStyle = '#55615c';
            ctx.fillRect(sx + 8, sy + 6, 16, 20);
            ctx.fillStyle = '#E5CD82';
            ctx.fillRect(sx + 11, sy + 10, 10, 2);
            ctx.fillRect(sx + 11, sy + 15, 8, 2);
          }
        }
        return true;
      }
    }
    return false;
  }

  function tileW(ctx, x, y, sx, sy, c, g, W, H, tm) {
    const TS = 32;
    const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
    const timeSec = typeof tm === 'number' ? tm : performance.now() / 1000;
    const isDock = y >= 17 && y <= 19 && x >= 5 && x <= 10;
    const onIsland = isIslandLand(x, y, W, H);

    // 1. Open sea surrounding ALL 4 edges of the island (including pan off-grid y < 0)
    if (!onIsland) {
      const eastLand = isIslandLand(x + 1, y, W, H) && !isDock;
      const westLand = isIslandLand(x - 1, y, W, H);
      const southLand = isIslandLand(x, y + 1, W, H);
      const northLand = isIslandLand(x, y - 1, W, H);
      const dEdge = Math.max(0, 10 - x, x - (W - 3), 2 - y, y - (H - 3));
      const shoreInfo =
        eastLand || westLand || southLand || northLand || dEdge <= 1
          ? { eastLand, westLand, southLand, northLand, dEdge }
          : { eastLand: false, westLand: false, southLand: false, northLand: false, dEdge };
      drawOceanTile(ctx, x, y, sx, sy, h, timeSec, shoreInfo);
      if (isDock) {
        if (y === 19) {
          ctx.fillStyle = '#2d1c0e';
          ctx.fillRect(Math.round(sx + 4), Math.round(sy + 24), 4, 8);
          ctx.fillRect(Math.round(sx + 24), Math.round(sy + 24), 4, 8);
        }
        ctx.fillStyle = '#5c3f24';
        ctx.fillRect(Math.round(sx), Math.round(sy + 2), TS, 28);
        for (let p = 0; p < 4; p++) {
          ctx.fillStyle = p % 2 ? '#7d5936' : '#6c4b2b';
          ctx.fillRect(Math.round(sx + p * 8), Math.round(sy + 3), 7, 26);
          ctx.fillStyle = '#3b2613';
          ctx.fillRect(Math.round(sx + p * 8 + 7), Math.round(sy + 3), 1, 26);
        }
        if (y === 17) {
          ctx.fillStyle = '#9c7848';
          ctx.fillRect(Math.round(sx), Math.round(sy + 1), TS, 3);
        } else if (y === 19) {
          ctx.fillStyle = '#9c7848';
          ctx.fillRect(Math.round(sx), Math.round(sy + 27), TS, 3);
        }
        if (x === 5 && (y === 17 || y === 19)) {
          ctx.fillStyle = '#3a2412';
          ctx.fillRect(Math.round(sx + 3), Math.round(sy + 8), 6, 12);
          ctx.fillStyle = '#f4d64b';
          ctx.fillRect(Math.round(sx + 4), Math.round(sy + 4), 4, 4);
          ctx.fillStyle = 'rgba(31, 208, 196, 0.35)';
          ctx.fillRect(Math.round(sx + 2), Math.round(sy + 2), 8, 8);
        }
      }
      return;
    }

    // 2. Base grass tiles with subtle checkering
    const B = PAL[c] || PAL[0];
    const dk = mx(B[0], '#000000', 0.28);
    ctx.fillStyle = B[(x + y) % 2];
    ctx.fillRect(Math.round(sx), Math.round(sy), TS, TS);

    if (h % 3 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,.05)';
      ctx.fillRect(Math.round(sx), Math.round(sy), TS, TS);
    } else if (h % 3 === 1) {
      ctx.fillStyle = 'rgba(0,0,0,.06)';
      ctx.fillRect(Math.round(sx), Math.round(sy), TS, TS);
    }

    // Coherent Beachline along ALL 4 island shores (N, S, E, W + inner corner bevels)
    const isBeach =
      x === 10 ||
      x === W - 3 ||
      y === 2 ||
      y === H - 3 ||
      ((x === 11 || x === W - 4) && (y === 3 || y === H - 4));
    if (isBeach && !isDock) {
      ctx.fillStyle = '#dfc896';
      ctx.fillRect(Math.round(sx), Math.round(sy), TS, TS);
      ctx.fillStyle = '#cbb37f';
      ctx.fillRect(Math.round(sx + ((h >> 2) % 16)), Math.round(sy + ((h >> 6) % 16)), 10, 6);
      if (h % 7 === 0) {
        ctx.fillStyle = '#f3e4c9';
        ctx.fillRect(Math.round(sx + 10), Math.round(sy + 14), 3, 2);
      }
      return;
    }

    // Dock landside bridgehead at x === 10, y 17..19
    if (isDock) {
      ctx.fillStyle = '#6c4b2b';
      ctx.fillRect(Math.round(sx), Math.round(sy + 2), TS, 28);
      for (let p = 0; p < 4; p++) {
        ctx.fillStyle = p % 2 ? '#835e3a' : '#714f2e';
        ctx.fillRect(Math.round(sx + p * 8), Math.round(sy + 3), 7, 26);
      }
      if (y === 17 || y === 19) {
        ctx.fillStyle = '#c8a656';
        ctx.fillRect(Math.round(sx + 22), Math.round(sy + 11), 5, 5);
      }
      return;
    }

    // 3. Per-Island Guardian Sanctuary Octagonal Plaza centered at (28, 11)
    const sdx = Math.abs(x - 28),
      sdy = Math.abs(y - 11);
    if (sdx <= 3 && sdy <= 3 && sdx + sdy <= 4) {
      drawTreeSanctuaryTile(ctx, x, y, sx, sy, c, timeSec);
      return;
    }

    // 3b. Job-Themed 8-Sided Polygon NPC Plazas & Environmental Props
    if (drawNpcPlazaTile(ctx, x, y, sx, sy, c, timeSec)) {
      return;
    }

    // 3c. Coherent Island Road Network:
    // Main E-W road (y === 18), N-S Sanctuary Avenue (x === 28), West Scholar Promenade (x === 16)
    const isEW = y === 18 && x >= 11 && x <= W - 5;
    const isNS = x === 28 && y >= 11 && y <= 25;
    const isWestWalk = x === 16 && y >= 12 && y <= 24;
    if (isEW || isNS || isWestWalk) {
      ctx.fillStyle = isNS ? '#8f9aa4' : '#b4986c';
      if (isEW) {
        ctx.fillRect(Math.round(sx), Math.round(sy + 4), TS, 24);
        ctx.fillStyle = '#d4ba8a';
        ctx.fillRect(Math.round(sx), Math.round(sy + 4), TS, 2);
        ctx.fillStyle = '#856b46';
        ctx.fillRect(Math.round(sx), Math.round(sy + 26), TS, 2);
      } else if (isNS) {
        ctx.fillRect(Math.round(sx + 3), Math.round(sy), 26, TS);
        ctx.fillStyle = '#626d78';
        ctx.fillRect(Math.round(sx + 3), Math.round(sy), 2, TS);
        ctx.fillRect(Math.round(sx + 27), Math.round(sy), 2, TS);
      } else {
        ctx.fillRect(Math.round(sx + 5), Math.round(sy), 22, TS);
        ctx.fillStyle = '#d4ba8a';
        ctx.fillRect(Math.round(sx + 5), Math.round(sy), 2, TS);
        ctx.fillStyle = '#856b46';
        ctx.fillRect(Math.round(sx + 25), Math.round(sy), 2, TS);
      }
      if (h % 3 === 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.fillRect(
          Math.round(sx + ((h >> 4) % 18) + 6),
          Math.round(sy + 10 + ((h >> 8) % 10)),
          4,
          3,
        );
      }
      return;
    }

    // 4. Obstacle tiles (Little Trees)
    if (g && g[y] && g[y][x]) {
      treeD(ctx, sx, sy, c, h);
      return;
    }

    // 5. Grass tufts
    if (h % 4 === 0) {
      const gx = sx + ((h >> 3) % 24) + 3;
      const gy = sy + ((h >> 7) % 20) + 8;
      ctx.fillStyle = dk;
      ctx.fillRect(Math.round(gx), Math.round(gy), 2, 5);
      ctx.fillRect(Math.round(gx + 3), Math.round(gy + 2), 2, 4);
      ctx.fillRect(Math.round(gx - 3), Math.round(gy + 3), 2, 3);
    }

    // 6. Wildflowers
    if (h % 19 === 0) {
      const flowerColors = ['#ffd84a', '#ff8aa8', '#ffffff'];
      ctx.fillStyle = flowerColors[h % 3];
      ctx.fillRect(
        Math.round(sx + ((h >> 3) % 22) + 4),
        Math.round(sy + ((h >> 7) % 22) + 4),
        3,
        3,
      );
      ctx.fillStyle = dk;
      ctx.fillRect(
        Math.round(sx + ((h >> 3) % 22) + 5),
        Math.round(sy + ((h >> 7) % 22) + 7),
        1,
        3,
      );
    }

    // 7. Ancient stone slabs / cobblestone
    if (h % 29 === 0) {
      ctx.fillStyle = 'rgba(0,0,0,.2)';
      ctx.fillRect(Math.round(sx + 7), Math.round(sy + 22), 14, 3);
      ctx.fillStyle = '#8a8a96';
      ctx.fillRect(Math.round(sx + 8), Math.round(sy + 15), 12, 8);
      ctx.fillStyle = '#b4b4c2';
      ctx.fillRect(Math.round(sx + 8), Math.round(sy + 15), 12, 3);
      ctx.fillStyle = '#6a6a78';
      ctx.fillRect(Math.round(sx + 10), Math.round(sy + 20), 3, 2);
    }
  }

  const DUNGEON_BIOMES = [
    {
      name: 'Padang Rasio',
      voidBg: '#060c09',
      wallTop: '#567858',
      wallBody: '#364d3b',
      wallMortar: '#223326',
      wallBase: '#1a271e',
      floorA: '#243429',
      floorB: '#202f25',
      mmWall: '#3b5740',
      mmFloor: '#6b946e',
      accent: '130,210,120',
      speck: '#94de84',
    },
    {
      name: 'Ngarai Sudut',
      voidBg: '#100a06',
      wallTop: '#c49d64',
      wallBody: '#8a6638',
      wallMortar: '#5c411f',
      wallBase: '#422c14',
      floorA: '#3b2c1d',
      floorB: '#342719',
      mmWall: '#7a5932',
      mmFloor: '#b8945e',
      accent: '245,196,110',
      speck: '#f2ca7e',
    },
    {
      name: 'Puncak Awan',
      voidBg: '#060b12',
      wallTop: '#8aaec4',
      wallBody: '#4a667c',
      wallMortar: '#2c4152',
      wallBase: '#1d2d3b',
      floorA: '#223344',
      floorB: '#1d2b3a',
      mmWall: '#435f75',
      mmFloor: '#7da1bd',
      accent: '180,235,255',
      speck: '#d2f0ff',
    },
    {
      name: 'Reruntuhan Kuno',
      voidBg: '#07040f',
      wallTop: '#6e5f8f',
      wallBody: '#483b66',
      wallMortar: '#2d2345',
      wallBase: '#1f1833',
      floorA: '#2a2240',
      floorB: '#241d38',
      mmWall: '#483b66',
      mmFloor: '#7767a3',
      accent: '184,148,255',
      speck: '#bfa4ff',
    },
    {
      name: 'Samudra Astral',
      voidBg: '#0c0412',
      wallTop: '#b07294',
      wallBody: '#6e3b5c',
      wallMortar: '#47213a',
      wallBase: '#301427',
      floorA: '#331c2e',
      floorB: '#2b1627',
      mmWall: '#6b385a',
      mmFloor: '#ab6a92',
      accent: '255,212,126',
      speck: '#ffe08a',
    },
  ];

  function getDungeonBiome(c) {
    return (
      DUNGEON_BIOMES[Math.max(0, Math.min(DUNGEON_BIOMES.length - 1, c | 0))] || DUNGEON_BIOMES[3]
    );
  }

  function drawDungeonTile(ctx, x, y, sx, sy, c, isWall, visible) {
    const B = getDungeonBiome(c),
      TS = 32;
    const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
    if (isWall) {
      ctx.fillStyle = B.wallBody;
      ctx.fillRect(sx, sy, TS, TS);
      ctx.fillStyle = B.wallTop;
      ctx.fillRect(sx, sy, TS, 4);
      ctx.fillStyle = B.wallMortar;
      ctx.fillRect(sx, sy + 15, TS, 2);
      ctx.fillRect(sx + (y & 1 ? 8 : 20), sy + 4, 2, 11);
      ctx.fillRect(sx + (y & 1 ? 20 : 8), sy + 17, 2, 15);
      ctx.fillStyle = B.wallBase;
      ctx.fillRect(sx, sy + TS - 3, TS, 3);
      if (c === 0 && h % 5 === 0) {
        ctx.fillStyle = '#4e8a48';
        ctx.fillRect(sx + (h % 20) + 4, sy + 4, 5, 4);
      } else if (c === 1 && h % 6 === 0) {
        ctx.fillStyle = '#dfc088';
        ctx.fillRect(sx + (h % 18) + 4, sy + 7, 6, 2);
      } else if (c === 2 && h % 4 === 0) {
        ctx.fillStyle = '#d8eefc';
        ctx.fillRect(sx + (h % 18) + 3, sy + 4, 7, 2);
        ctx.fillRect(sx + (h % 18) + 5, sy + 6, 2, 3);
      } else if (c === 3 && h % 7 === 0) {
        ctx.fillStyle = 'rgba(184,148,255,0.35)';
        ctx.fillRect(sx + 13, sy + 9, 4, 4);
      } else if (c === 4 && h % 6 === 0) {
        ctx.fillStyle = 'rgba(255,216,122,0.55)';
        ctx.fillRect(sx + (h % 20) + 5, sy + 8, 2, 2);
      }
    } else {
      ctx.fillStyle = (x + y) % 2 ? B.floorA : B.floorB;
      ctx.fillRect(sx, sy, TS, TS);
      if (h % 4 === 0) {
        ctx.fillStyle = `rgba(${B.accent},0.16)`;
        ctx.fillRect(sx + (h % 24) + 3, sy + ((h >> 6) % 24) + 3, 3, 2);
      }
      if (c === 0 && h % 9 === 0) {
        ctx.fillStyle = '#4f8548';
        ctx.fillRect(sx + (h % 18) + 6, sy + ((h >> 4) % 18) + 6, 3, 2);
      } else if (c === 1 && h % 7 === 0) {
        ctx.fillStyle = 'rgba(220,178,108,0.22)';
        ctx.fillRect(sx + 6, sy + (h % 20) + 6, 9, 1);
      } else if (c === 2 && h % 8 === 0) {
        ctx.fillStyle = 'rgba(210,242,255,0.25)';
        ctx.fillRect(sx + (h % 18) + 5, sy + 12, 4, 4);
      } else if (c === 4 && h % 11 === 0) {
        ctx.fillStyle = 'rgba(255,220,130,0.35)';
        ctx.fillRect(sx + 15, sy + 15, 2, 2);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(sx, sy, TS, 1);
      ctx.fillRect(sx, sy, 1, TS);
    }
    if (!visible) {
      ctx.fillStyle = 'rgba(0,0,12,0.55)';
      ctx.fillRect(sx, sy, TS, TS);
    }
  }

  function drawDungeonAmbience(ctx, c, VW, VH, sec) {
    const B = getDungeonBiome(c);
    ctx.save();
    for (let i = 0; i < 18; i++) {
      const seed = (i * 97 + c * 31) % 101;
      const spdX = c === 1 ? 26 : c === 2 ? 10 : i % 2 ? 6 : -6;
      const spdY = c === 2 ? 22 : c === 0 ? -7 : c === 4 ? -11 : -4;
      const px = (((seed * 37 + sec * spdX) % VW) + VW) % VW;
      const py = (((seed * 53 + Math.sin(sec * 1.4 + i) * 18 + sec * spdY) % VH) + VH) % VH;
      ctx.globalAlpha = 0.16 + 0.14 * Math.sin(sec * 2.2 + i * 1.3);
      ctx.fillStyle = B.speck;
      ctx.fillRect(Math.round(px), Math.round(py), c === 1 ? 3 : 2, 2);
    }
    ctx.restore();
  }

  function drawWorld(ctx, camX, camY, VW, VH, c, g, W, H, tm) {
    const TS = 32;
    const x0 = Math.floor(camX / TS);
    const y0 = Math.floor(camY / TS);
    const x1 = Math.floor((camX + VW) / TS) + 1;
    const y1 = Math.floor((camY + VH) / TS) + 1;

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        tileW(ctx, x, y, x * TS - camX, y * TS - camY, c, g, W, H, tm);
      }
    }
  }

  return {
    TS: 32,
    PAL,
    TC,
    DUNGEON_BIOMES,
    getDungeonBiome,
    mx,
    pcirc,
    treeD,
    tileW,
    isIslandLand,
    drawDungeonTile,
    drawDungeonAmbience,
    draw: drawWorld,
  };
})();

if (typeof window !== 'undefined') window.MapTilemap = MapTilemap;
if (typeof globalThis !== 'undefined') globalThis.MapTilemap = MapTilemap;
if (typeof module !== 'undefined' && module.exports) module.exports = MapTilemap;
