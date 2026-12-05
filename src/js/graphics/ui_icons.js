/**
 * mathgic_ui_icons.js - Vector UI Sprite & Icon Templates for Mathgic
 *
 * Provides crisp, high-contrast SVG templates for UI components,
 * including Dungeon objects (Chests, Exit Portals, Potions, Traps),
 * action buttons (Retry, Review, Flee), and HUD badges.
 */

const MathgicIcons = (() => {
  /**
   * Treasure Chest SVG
   * Golden trimmed adventurer's chest with lockplate and radiant glow
   */
  function getChestSVG(size = 48) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:inline-block;vertical-align:middle;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.4))">
      <!-- Outer glow -->
      <circle cx="32" cy="34" r="26" fill="rgba(255,216,74,0.15)"/>
      <!-- Chest Base -->
      <rect x="10" y="26" width="44" height="28" rx="4" fill="#6d411b" stroke="#381d05" stroke-width="2.5"/>
      <rect x="12" y="28" width="40" height="24" rx="2" fill="#8c5324"/>
      <!-- Iron / Gold bands -->
      <rect x="16" y="26" width="6" height="28" fill="#ffd24a" stroke="#8c6400" stroke-width="1.5"/>
      <rect x="42" y="26" width="6" height="28" fill="#ffd24a" stroke="#8c6400" stroke-width="1.5"/>
      <circle cx="19" cy="40" r="1.5" fill="#381d05"/>
      <circle cx="45" cy="40" r="1.5" fill="#381d05"/>
      <!-- Chest Lid -->
      <path d="M 8 26 C 8 16 20 12 32 12 C 44 12 56 16 56 26 Z" fill="#9c5f2d" stroke="#381d05" stroke-width="2.5"/>
      <!-- Lid Bands -->
      <path d="M 16 26 C 16 18 20 14 22 13 L 26 13 C 22 15 20 20 20 26 Z" fill="#ffd24a" stroke="#8c6400" stroke-width="1"/>
      <path d="M 48 26 C 48 18 44 14 42 13 L 38 13 C 42 15 44 20 44 26 Z" fill="#ffd24a" stroke="#8c6400" stroke-width="1"/>
      <!-- Lock Hasps & Keyhole plate -->
      <rect x="27" y="22" width="10" height="14" rx="2.5" fill="#ffd84a" stroke="#523800" stroke-width="2"/>
      <circle cx="32" cy="27" r="2" fill="#291604"/>
      <polygon points="31,27 33,27 33.5,32 30.5,32" fill="#291604"/>
      <!-- Sparkle Highlights -->
      <polygon points="50,14 52,19 57,21 52,23 50,28 48,23 43,21 48,19" fill="#fff5c0"/>
      <polygon points="14,34 15,37 18,38 15,39 14,42 13,39 10,38 13,37" fill="#fff5c0"/>
    </svg>`;
  }

  /**
   * Exit Door / Portal ("X") SVG
   * Radiant golden stone portal marked with runic EXIT header
   */
  function getExitDoorSVG(size = 48) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:inline-block;vertical-align:middle;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.5))">
      <!-- Portal ambient aura -->
      <ellipse cx="32" cy="36" rx="24" ry="20" fill="rgba(255,216,74,0.2)"/>
      <!-- Stone Archway -->
      <path d="M 12 54 L 12 28 C 12 14 20 8 32 8 C 44 8 52 14 52 28 L 52 54 Z" fill="#3a2a4d" stroke="#1d1329" stroke-width="3"/>
      <!-- Portal Void / Radiant Gold Core -->
      <path d="M 18 54 L 18 29 C 18 19 24 15 32 15 C 40 15 46 19 46 29 L 46 54 Z" fill="url(#exitGlowGrad)"/>
      <defs>
        <linearGradient id="exitGlowGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fff8db"/>
          <stop offset="45%" stop-color="#ffd84a"/>
          <stop offset="100%" stop-color="#d48812"/>
        </linearGradient>
      </defs>
      <!-- Arch Stones Detail -->
      <rect x="8" y="50" width="8" height="6" rx="1" fill="#584370" stroke="#1d1329" stroke-width="1.5"/>
      <rect x="48" y="50" width="8" height="6" rx="1" fill="#584370" stroke="#1d1329" stroke-width="1.5"/>
      <!-- Keystone Sign: EXIT -->
      <rect x="20" y="24" width="24" height="12" rx="3" fill="#1b1226" stroke="#ffd84a" stroke-width="1.5"/>
      <text x="32" y="33" text-anchor="middle" font-family="'Courier New', monospace" font-size="9" font-weight="900" fill="#ffd84a" letter-spacing="1">EXIT</text>
      <!-- Light rays radiating upward -->
      <line x1="32" y1="38" x2="32" y2="52" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="26" y1="41" x2="22" y2="52" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.8"/>
      <line x1="38" y1="41" x2="42" y2="52" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.8"/>
    </svg>`;
  }

  /**
   * Health Potion SVG
   */
  function getPotionSVG(size = 40) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:inline-block;vertical-align:middle">
      <ellipse cx="24" cy="40" rx="14" ry="4" fill="rgba(0,0,0,0.3)"/>
      <!-- Cork & Neck -->
      <rect x="20" y="6" width="8" height="5" rx="1" fill="#a06030" stroke="#4a2505" stroke-width="1.5"/>
      <rect x="21" y="11" width="6" height="5" fill="#cfedf2" stroke="#254d58" stroke-width="1.5"/>
      <!-- Glass Flask Body -->
      <path d="M 21 16 L 14 26 C 11 31 12 40 24 40 C 36 40 37 31 34 26 L 27 16 Z" fill="rgba(255,255,255,0.3)" stroke="#1a3d47" stroke-width="2"/>
      <!-- Health Liquid -->
      <path d="M 15 28 C 13 32 14 38 24 38 C 34 38 35 32 33 28 C 30 30 27 27 24 28 C 21 29 18 27 15 28 Z" fill="#38c172" stroke="#1d683b" stroke-width="1.5"/>
      <circle cx="21" cy="33" r="1.5" fill="#a3f7bf"/>
      <circle cx="27" cy="31" r="2" fill="#a3f7bf"/>
      <path d="M 16 26 L 18 19" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"/>
    </svg>`;
  }

  /**
   * Spike Trap SVG
   */
  function getSpikesSVG(size = 40) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:inline-block;vertical-align:middle">
      <rect x="4" y="34" width="40" height="8" rx="2" fill="#2b2038" stroke="#140d1e" stroke-width="2"/>
      <!-- Spikes -->
      <polygon points="10,34 14,14 18,34" fill="#b0b5c0" stroke="#484f5c" stroke-width="1.5"/>
      <polygon points="20,34 24,10 28,34" fill="#d2d7e0" stroke="#484f5c" stroke-width="1.5"/>
      <polygon points="30,34 34,14 38,34" fill="#9da2ad" stroke="#484f5c" stroke-width="1.5"/>
      <!-- Danger blood tip cue -->
      <polygon points="23,17 24,10 25,17" fill="#e53e3e"/>
    </svg>`;
  }

  /**
   * Retry / Reload Icon SVG
   */
  function getRetrySVG(size = 24, strokeColor = 'currentColor') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${strokeColor}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle">
      <path d="M21.5 2v6h-6"/>
      <path d="M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-1.19"/>
    </svg>`;
  }

  /**
   * Review Kesalahan Spellbook SVG
   */
  function getReviewSVG(size = 28) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:inline-block;vertical-align:middle">
      <path d="M4 6 C8 4 12 4 16 7 C20 4 24 4 28 6 L28 26 C24 24 20 24 16 27 C12 24 8 24 4 26 Z" fill="#fcf6e8" stroke="#663e18" stroke-width="2" stroke-linejoin="round"/>
      <line x1="16" y1="7" x2="16" y2="27" stroke="#663e18" stroke-width="2"/>
      <line x1="8" y1="12" x2="13" y2="12" stroke="#b08250" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="8" y1="16" x2="13" y2="16" stroke="#b08250" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="19" y1="12" x2="24" y2="12" stroke="#b08250" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="19" y1="16" x2="24" y2="16" stroke="#b08250" stroke-width="1.5" stroke-linecap="round"/>
      <circle cx="24" cy="8" r="4.5" fill="#e53e3e" stroke="#fff" stroke-width="1.5"/>
      <text x="24" y="11" text-anchor="middle" font-family="sans-serif" font-size="7" font-weight="bold" fill="#fff">!</text>
    </svg>`;
  }

  /* =========================================================================
   * IN-DUNGEON CANVAS RENDERING (Faithfully matches SVG templates)
   * ========================================================================= */

  /**
   * Draw Treasure Chest on Dungeon Canvas (32x32)
   */
  function drawChest(ctx, x, y, sec) {
    const pulse = Math.sin(sec * 3.5) * 0.08;
    // Ambient gold glow
    ctx.fillStyle = 'rgba(255, 216, 74, ' + (0.18 + pulse) + ')';
    ctx.beginPath();
    ctx.arc(x + 16, y + 18, 13, 0, 6.283);
    ctx.fill();

    // Chest Body (Wood base)
    ctx.fillStyle = '#5c3312';
    ctx.fillRect(x + 4, y + 13, 24, 15);
    ctx.fillStyle = '#7d451b';
    ctx.fillRect(x + 5, y + 14, 22, 13);

    // Arched Lid
    ctx.fillStyle = '#381d05';
    ctx.beginPath();
    ctx.arc(x + 16, y + 13, 13, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#9c5f2d';
    ctx.beginPath();
    ctx.arc(x + 16, y + 13, 12, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#b36d34';
    ctx.fillRect(x + 4, y + 11, 24, 2);

    // Gold Vertical Bands (Lid + Body)
    ctx.fillStyle = '#ffd24a';
    ctx.fillRect(x + 7, y + 4, 3, 23);
    ctx.fillRect(x + 22, y + 4, 3, 23);
    ctx.fillStyle = '#8c6400';
    ctx.fillRect(x + 7, y + 13, 3, 1);
    ctx.fillRect(x + 22, y + 13, 3, 1);

    // Gold Trim Rim
    ctx.fillStyle = '#ffd84a';
    ctx.fillRect(x + 4, y + 12, 24, 2);

    // Gold Lockplate & Keyhole
    ctx.fillStyle = '#ffd84a';
    ctx.fillRect(x + 13, y + 10, 6, 7);
    ctx.strokeStyle = '#523800';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 13, y + 10, 6, 7);
    ctx.fillStyle = '#291604';
    ctx.fillRect(x + 15, y + 12, 2, 2);
    ctx.fillRect(x + 15.5, y + 14, 1, 2);

    // Sparkle Highlight
    if (Math.floor(sec * 4) % 2 === 0) {
      ctx.fillStyle = '#fff9db';
      ctx.fillRect(x + 23, y + 3, 2, 2);
    }
  }

  /**
   * Draw Health Potion Flask on Dungeon Canvas (32x32)
   */
  function drawPotion(ctx, x, y, sec) {
    const bob = Math.sin(sec * 4) * 1.5;
    const py = y + bob;

    // Green ambient glow aura
    ctx.fillStyle = 'rgba(56, 193, 114, 0.22)';
    ctx.beginPath();
    ctx.arc(x + 16, py + 18, 12, 0, 6.283);
    ctx.fill();

    // Wooden Cork
    ctx.fillStyle = '#4a2505';
    ctx.fillRect(x + 13, py + 4, 6, 4);
    ctx.fillStyle = '#a06030';
    ctx.fillRect(x + 14, py + 5, 4, 3);

    // Glass Neck / Collar
    ctx.fillStyle = '#254d58';
    ctx.fillRect(x + 12.5, py + 8, 7, 3);
    ctx.fillStyle = '#cfedf2';
    ctx.fillRect(x + 13.5, py + 8, 5, 2.5);

    // Glass Body Outline
    ctx.fillStyle = '#1a3d47';
    ctx.beginPath();
    ctx.moveTo(x + 13.5, py + 10);
    ctx.lineTo(x + 8, py + 18);
    ctx.lineTo(x + 8, py + 24);
    ctx.arcTo(x + 8, py + 28, x + 16, py + 28, 4);
    ctx.arcTo(x + 24, py + 28, x + 24, py + 24, 4);
    ctx.lineTo(x + 24, py + 18);
    ctx.lineTo(x + 18.5, py + 10);
    ctx.closePath();
    ctx.fill();

    // Emerald Green Liquid
    ctx.fillStyle = '#38c172';
    ctx.beginPath();
    ctx.moveTo(x + 14, py + 14);
    ctx.lineTo(x + 9.5, py + 20);
    ctx.lineTo(x + 9.5, py + 23);
    ctx.arcTo(x + 9.5, py + 26.5, x + 16, py + 26.5, 3);
    ctx.arcTo(x + 22.5, py + 26.5, x + 22.5, py + 23, 3);
    ctx.lineTo(x + 22.5, py + 20);
    ctx.lineTo(x + 18, py + 14);
    ctx.closePath();
    ctx.fill();

    // Liquid Highlight Surface Wave
    ctx.fillStyle = '#68d391';
    ctx.fillRect(x + 12, py + 15, 8, 2);

    // Effervescent Bubbles
    const b1 = Math.floor(sec * 3) % 2;
    ctx.fillStyle = '#a3f7bf';
    if (b1) {
      ctx.fillRect(x + 13, py + 22, 2, 2);
      ctx.fillRect(x + 18, py + 19, 2, 2);
    } else {
      ctx.fillRect(x + 14, py + 19, 2, 2);
      ctx.fillRect(x + 17, py + 22, 2, 2);
    }

    // Glass Specular Sheen (Curved white reflection)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 10, py + 19);
    ctx.lineTo(x + 10, py + 24);
    ctx.stroke();
  }

  /**
   * Draw Stone Portal Exit on Dungeon Canvas (32x32)
   */
  function drawExit(ctx, x, y, sec) {
    const pulse = Math.sin(sec * 4);

    // Ambient gold aura on ground
    ctx.fillStyle = 'rgba(255, 216, 74, ' + (0.22 + 0.08 * pulse) + ')';
    ctx.beginPath();
    ctx.arc(x + 16, y + 18, 15 + pulse, 0, 6.283);
    ctx.fill();

    // Dark Portal Arch Outer Boundary
    ctx.fillStyle = '#1d1329';
    ctx.beginPath();
    ctx.arc(x + 16, y + 14, 13, Math.PI, 0);
    ctx.lineTo(x + 29, y + 30);
    ctx.lineTo(x + 3, y + 30);
    ctx.closePath();
    ctx.fill();

    // Stone Archway Pillars & Lintel (Purple-grey runic stone)
    ctx.fillStyle = '#3a2a4d';
    ctx.beginPath();
    ctx.arc(x + 16, y + 14, 11.5, Math.PI, 0);
    ctx.lineTo(x + 27.5, y + 30);
    ctx.lineTo(x + 4.5, y + 30);
    ctx.closePath();
    ctx.fill();

    // Radiant Gold Portal Core
    ctx.fillStyle = '#d48812';
    ctx.beginPath();
    ctx.arc(x + 16, y + 16, 8.5, Math.PI, 0);
    ctx.lineTo(x + 24.5, y + 30);
    ctx.lineTo(x + 7.5, y + 30);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffd84a';
    ctx.beginPath();
    ctx.arc(x + 16, y + 17, 6.5, Math.PI, 0);
    ctx.lineTo(x + 22.5, y + 30);
    ctx.lineTo(x + 9.5, y + 30);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff8db';
    ctx.fillRect(x + 13, y + 18, 6, 12);

    // Base Stone Pedestals
    ctx.fillStyle = '#584370';
    ctx.fillRect(x + 3, y + 26, 6, 4);
    ctx.fillRect(x + 23, y + 26, 6, 4);

    // Radiant Light Beams
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 1.2;
    const rayP = Math.floor(sec * 6) % 3;
    ctx.beginPath();
    ctx.moveTo(x + 16, y + 18);
    ctx.lineTo(x + 16, y + 28);
    ctx.moveTo(x + 12 + rayP, y + 20);
    ctx.lineTo(x + 12 + rayP, y + 28);
    ctx.stroke();

    // Keystone / Header Plaque: "EXIT"
    ctx.fillStyle = '#1b1226';
    ctx.fillRect(x + 7, y + 4, 18, 9);
    ctx.strokeStyle = '#ffd84a';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 7, y + 4, 18, 9);

    ctx.fillStyle = '#ffd84a';
    ctx.font = 'bold 7px PixelGame,"Pixelify Sans",monospace';
    ctx.textAlign = 'center';
    ctx.fillText('EXIT', x + 16, y + 11);
  }

  /**
   * Draw Spike Trap on Dungeon Canvas (32x32)
   */
  function drawSpikes(ctx, x, y, sec) {
    // Dark metallic floor frame
    ctx.fillStyle = '#140d1e';
    ctx.fillRect(x + 3, y + 22, 26, 6);
    ctx.fillStyle = '#2b2038';
    ctx.fillRect(x + 4, y + 23, 24, 4);

    // 3 Sharp Metallic Spikes
    // Left Spike
    ctx.fillStyle = '#9da2ad';
    ctx.beginPath();
    ctx.moveTo(x + 6, y + 22);
    ctx.lineTo(x + 9.5, y + 10);
    ctx.lineTo(x + 13, y + 22);
    ctx.closePath();
    ctx.fill();

    // Center Spike (Tallest with danger red tip)
    ctx.fillStyle = '#d2d7e0';
    ctx.beginPath();
    ctx.moveTo(x + 12.5, y + 22);
    ctx.lineTo(x + 16, y + 6);
    ctx.lineTo(x + 19.5, y + 22);
    ctx.closePath();
    ctx.fill();

    // Danger Tip on Center Spike
    ctx.fillStyle = '#e53e3e';
    ctx.beginPath();
    ctx.moveTo(x + 14.5, y + 11);
    ctx.lineTo(x + 16, y + 6);
    ctx.lineTo(x + 17.5, y + 11);
    ctx.closePath();
    ctx.fill();

    // Right Spike
    ctx.fillStyle = '#b0b5c0';
    ctx.beginPath();
    ctx.moveTo(x + 19, y + 22);
    ctx.lineTo(x + 22.5, y + 10);
    ctx.lineTo(x + 26, y + 22);
    ctx.closePath();
    ctx.fill();
  }

  function getGearSVG(size = 18, color = '#d49819') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 16 16" shape-rendering="crispEdges" style="image-rendering:pixelated;vertical-align:middle" aria-hidden="true">
      <rect x="6" y="1" width="4" height="2" fill="${color}"/>
      <rect x="6" y="13" width="4" height="2" fill="${color}"/>
      <rect x="1" y="6" width="2" height="4" fill="${color}"/>
      <rect x="13" y="6" width="2" height="4" fill="${color}"/>
      <rect x="3" y="3" width="2" height="2" fill="${color}"/>
      <rect x="11" y="3" width="2" height="2" fill="${color}"/>
      <rect x="3" y="11" width="2" height="2" fill="${color}"/>
      <rect x="11" y="11" width="2" height="2" fill="${color}"/>
      <rect x="3" y="3" width="10" height="10" rx="2" fill="${color}"/>
      <rect x="5" y="5" width="6" height="6" fill="#2b1e10"/>
      <rect x="6" y="6" width="4" height="4" fill="#f3d485"/>
    </svg>`;
  }

  function getTrophySVG(size = 18, color = '#ffd84a') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 16 16" shape-rendering="crispEdges" style="image-rendering:pixelated;vertical-align:middle" aria-hidden="true">
      <rect x="2" y="3" width="2" height="4" fill="#a87012"/>
      <rect x="12" y="3" width="2" height="4" fill="#a87012"/>
      <rect x="4" y="2" width="8" height="6" fill="${color}"/>
      <rect x="5" y="8" width="6" height="2" fill="#d49819"/>
      <rect x="7" y="10" width="2" height="3" fill="#a87012"/>
      <rect x="4" y="13" width="8" height="2" fill="#6a4612"/>
      <rect x="5" y="3" width="2" height="3" fill="#fff3b8"/>
    </svg>`;
  }

  function getWardrobeSVG(size = 18) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 16 16" shape-rendering="crispEdges" style="image-rendering:pixelated;vertical-align:middle" aria-hidden="true">
      <rect x="4" y="2" width="8" height="3" fill="#8b5a2b"/>
      <rect x="2" y="4" width="3" height="5" fill="#4f8b64"/>
      <rect x="11" y="4" width="3" height="5" fill="#4f8b64"/>
      <rect x="4" y="4" width="8" height="10" fill="#3a6b4f"/>
      <rect x="7" y="4" width="2" height="10" fill="#ffd84a"/>
      <rect x="6" y="3" width="4" height="2" fill="#f3e6c8"/>
    </svg>`;
  }

  function drawShrine(ctx, x, y, t) {
    if (!ctx) return;
    const p = Math.round(Math.sin((t || 0) * 3.5) * 1.5);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x + 4, y + 25, 24, 4);
    ctx.fillStyle = '#4c5e56';
    ctx.fillRect(x + 5, y + 18, 22, 9);
    ctx.fillStyle = '#738c80';
    ctx.fillRect(x + 7, y + 13, 18, 6);
    ctx.fillStyle = '#c9953c';
    ctx.fillRect(x + 9, y + 11, 14, 2);
    // Floating carved jade orb above altar
    ctx.fillStyle = '#2d8f6f';
    ctx.fillRect(x + 11, y + 3 + p, 10, 8);
    ctx.fillStyle = '#6bcb77';
    ctx.fillRect(x + 12, y + 4 + p, 8, 6);
    ctx.fillStyle = '#f2ffd8';
    ctx.fillRect(x + 14, y + 5 + p, 3, 3);
  }

  function drawRiddleChest(ctx, x, y, t) {
    if (!ctx) return;
    const g = 0.65 + 0.35 * Math.sin((t || 0) * 4);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x + 4, y + 24, 24, 4);
    ctx.fillStyle = '#3b2561';
    ctx.fillRect(x + 5, y + 11, 22, 14);
    ctx.fillStyle = '#6c49a8';
    ctx.fillRect(x + 5, y + 9, 22, 5);
    ctx.fillStyle = '#d4a017';
    ctx.fillRect(x + 5, y + 13, 22, 2);
    ctx.fillRect(x + 14, y + 12, 4, 5);
    ctx.fillStyle = `rgba(255,216,74,${g.toFixed(2)})`;
    ctx.fillRect(x + 15, y + 14, 2, 2);
    ctx.fillStyle = '#ffd84a';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('?', x + 16, y + 7);
  }

  // ---- Game-Icons.net Inspired Intricate Vector SVG Library (24x24 viewBox) ----
  const SVG_DEFS = {
    compass:
      '<circle cx="12" cy="12" r="9.5" stroke="currentColor" stroke-width="1.5" fill="none"/><circle cx="12" cy="12" r="6.5" stroke="currentColor" stroke-width="0.7" stroke-dasharray="2 2" fill="none"/><polygon points="12,3.5 14.3,11 12,12.5 9.7,11" fill="#f4d64b"/><polygon points="12,20.5 14.3,13 12,11.5 9.7,13" fill="#1fd0c4"/><circle cx="12" cy="12" r="1.4" fill="#fff"/>',
    compassRose:
      '<path d="M12 1l2.2 8.2L22 12l-7.8 2.2L12 23l-2.2-8.8L2 12l7.8-2.2z" fill="none" stroke="currentColor" stroke-width="1.4"/><polygon points="12,2 13.5,10 12,12 10.5,10" fill="#f4d64b"/><polygon points="12,22 13.5,14 12,12 10.5,14" fill="currentColor" opacity="0.7"/><circle cx="12" cy="12" r="1.8" fill="#1fd0c4"/>',
    map: '<path d="M3 6l6-2.5 6 2.5 6-2.5v15l-6 2.5-6-2.5-6 2.5V6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 3.5v15M15 6v15" stroke="currentColor" stroke-width="1.2" opacity="0.75"/><circle cx="12" cy="12" r="2" fill="#f4d64b"/>',
    scroll:
      '<path d="M7 4h11a2 2 0 0 1 2 2v2h-2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2h2V6a2 2 0 0 1 2-2z" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M9 8h6M9 11.5h6M9 15h4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
    codex:
      '<path d="M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-0.5V19c-2.5-1.5-5.5-1.5-8 0.5-2.5-2-5.5-2-8-0.5V5.5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><line x1="12" y1="6" x2="12" y2="19.5" stroke="currentColor" stroke-width="1.3"/><path d="M6.5 9.5h3M6.5 13h3M14.5 9.5h3M14.5 13h3" stroke="#f4d64b" stroke-width="1.3" stroke-linecap="round"/>',
    book: '<path d="M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-0.5V19c-2.5-1.5-5.5-1.5-8 0.5-2.5-2-5.5-2-8-0.5V5.5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><line x1="12" y1="6" x2="12" y2="19.5" stroke="currentColor" stroke-width="1.3"/><path d="M6.5 9.5h3M6.5 13h3M14.5 9.5h3M14.5 13h3" stroke="#f4d64b" stroke-width="1.3" stroke-linecap="round"/>',
    pillar:
      '<path d="M5 4h14M6 6.5h12M7.5 6.5v11M12 6.5v11M16.5 6.5v11M6 17.5h12M4.5 20h15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="12" cy="12" r="2.2" fill="#1fd0c4"/>',
    tree: '<path d="M12 21V11M12 15l-4-3M12 13l4-3.5M12 11c-4.5 0-7-2.5-7-5.5C5 3 8 2 12 2s7 1 7 3.5C19 8.5 16.5 11 12 11z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="6.5" r="1.8" fill="#1fd0c4"/>',
    shard:
      '<polygon points="12,2 19,9.5 12,22 5,9.5" fill="rgba(31,208,196,0.22)" stroke="#1fd0c4" stroke-width="1.6" stroke-linejoin="round"/><polygon points="12,2 15.5,9.5 12,22 12,9.5" fill="rgba(255,255,255,0.28)"/>',
    trophy:
      '<path d="M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8" fill="none" stroke="#f4d64b" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
    medal:
      '<circle cx="12" cy="14" r="5.5" fill="none" stroke="#f4d64b" stroke-width="1.6"/><path d="M8.5 3l3.5 6L15.5 3M7 3h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><polygon points="12,11 13,13.5 15.5,13.5 13.5,15 14.2,17.5 12,16 9.8,17.5 10.5,15 8.5,13.5 11,13.5" fill="#f4d64b"/>',
    crown:
      '<path d="M3 18L5 7l4.5 5L12 5l2.5 7L19 7l2 11H3zM4 20h16" fill="none" stroke="#f4d64b" stroke-width="1.6" stroke-linejoin="round"/>',
    sword:
      '<path d="M19 3l-8 8M20 4l-3 5-6 6-3-3 6-6 6-2zM6.5 14.5L3 18l3 3 3.5-3.5M6 12l6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
    crossedSwords:
      '<path d="M4 20L19 5M15 4h5v5M20 20L5 5M9 4H4v5M7 17l3-3M17 17l-3-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
    shield:
      '<path d="M12 2.5L4.5 5.5v6c0 5 3.2 8.7 7.5 10 4.3-1.3 7.5-5 7.5-10v-6L12 2.5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 6.5v11M8.5 11h7" stroke="#1fd0c4" stroke-width="1.3" stroke-linecap="round"/>',
    relic:
      '<polygon points="12,2.5 20.5,12 12,21.5 3.5,12" fill="none" stroke="#f4d64b" stroke-width="1.5"/><circle cx="12" cy="12" r="3.2" fill="#1fd0c4"/>',
    shop: '<path d="M4 9l1.5-5h13L20 9M5 9v10h14V9M9 19v-5h6v5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
    chest:
      '<rect x="3.5" y="7.5" width="17" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3.5 11.5h17M12 10v3.5" stroke="#f4d64b" stroke-width="1.6" stroke-linecap="round"/>',
    temple:
      '<path d="M3 10l9-6 9 6H3zM5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
    archway:
      '<path d="M4 20V11a8 8 0 0 1 16 0v9M2 20h6M16 20h6M7 20v-8a5 5 0 0 1 10 0v8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="13" r="2.2" fill="#1fd0c4"/>',
    portal:
      '<ellipse cx="12" cy="12" rx="7" ry="9" fill="rgba(31,208,196,0.18)" stroke="#1fd0c4" stroke-width="1.6"/><ellipse cx="12" cy="12" rx="3.5" ry="5.5" fill="none" stroke="#f4d64b" stroke-width="1.3"/>',
    sun: '<circle cx="12" cy="12" r="4.5" fill="rgba(244,214,75,0.28)" stroke="#f4d64b" stroke-width="1.6"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8" stroke="#f4d64b" stroke-width="1.6" stroke-linecap="round"/>',
    circle:
      '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><line x1="12" y1="12" x2="18" y2="7" stroke="#1fd0c4" stroke-width="1.5" stroke-linecap="round"/><circle cx="12" cy="12" r="1.6" fill="#f4d64b"/>',
    chart:
      '<path d="M4 19.5h16M6 16l4-5 4 3 4.5-7" fill="none" stroke="#1fd0c4" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="11" r="1.4" fill="#f4d64b"/><circle cx="18.5" cy="7" r="1.4" fill="#f4d64b"/>',
    heart:
      '<path d="M12 20.5S4 15 4 9.5A4.5 4.5 0 0 1 12 6.8 4.5 4.5 0 0 1 20 9.5C20 15 12 20.5 12 20.5z" fill="rgba(229,62,62,0.3)" stroke="#ff6b6b" stroke-width="1.6"/>',
    flame:
      '<path d="M12 2.5c2 3.5 6 6.2 6 10.5a6 6 0 0 1-12 0c0-2.7 1.4-4.8 3-6.5.2 1.8 1.2 2.8 2 3.2-0.4-2.5 0-5.2 1-7.2z" fill="rgba(244,214,75,0.22)" stroke="#f4d64b" stroke-width="1.6" stroke-linejoin="round"/>',
    bolt: '<polygon points="13.5,2 5.5,13 11.5,13 9.5,22 18.5,10.5 12.5,10.5" fill="#f4d64b" stroke="#f4d64b" stroke-width="1.1" stroke-linejoin="round"/>',
    clock:
      '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 7v5.5l3.5 2" fill="none" stroke="#f4d64b" stroke-width="1.6" stroke-linecap="round"/>',
    lock: '<rect x="5.5" y="10.5" width="13" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    check:
      '<path d="M4.5 12.5l5 5 10-11" fill="none" stroke="#6bcb77" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
    cross:
      '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="#ff7a7a" stroke-width="2.1" stroke-linecap="round"/>',
    close:
      '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="#ff7a7a" stroke-width="2.1" stroke-linecap="round"/>',
    warn: '<polygon points="12,3 21.5,19.5 2.5,19.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><line x1="12" y1="9" x2="12" y2="14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="16.8" r="1.1" fill="currentColor"/>',
    sparkle:
      '<path d="M12 2l1.8 6.8L20.5 10.5l-6.7 1.7L12 19l-1.8-6.8-6.7-1.7 6.7-1.7zM18.5 3l.7 2.2 2.3.7-2.3.7-.7 2.2-.7-2.2-2.3-.7 2.3-.7z" fill="#f4d64b"/>',
    target:
      '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="#1fd0c4" stroke-width="1.4"/><circle cx="12" cy="12" r="1.5" fill="#f4d64b"/>',
    soundOn:
      '<path d="M4 9.5h4l5-4v13l-5-4H4v-5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="#1fd0c4" stroke-width="1.5" stroke-linecap="round"/>',
    soundOff:
      '<path d="M4 9.5h4l5-4v13l-5-4H4v-5zM16.5 9l5 6M21.5 9l-5 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
    music:
      '<path d="M9 17V6l10-2v11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="6.5" cy="17.5" r="2.5" fill="#f4d64b"/><circle cx="16.5" cy="15.5" r="2.5" fill="#1fd0c4"/>',
    wind: '<path d="M3 9h12a2.5 2.5 0 1 0-2.5-2.5M3 13h16a2.5 2.5 0 1 1-2.5 2.5M5 17h7a2 2 0 1 1-2 2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    droplet:
      '<path d="M12 3s6 6.8 6 11a6 6 0 0 1-12 0c0-4.2 6-11 6-11z" fill="rgba(31,208,196,0.22)" stroke="#1fd0c4" stroke-width="1.6"/>',
    user: '<circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    feather:
      '<path d="M20 4C13 4 7.5 9 6 16l-2 4 4-2c7-1.5 12-7 12-14zM6 16L16 8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
    eye: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="2.6" fill="#1fd0c4"/>',
    sliders:
      '<path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="9" cy="7" r="2" fill="#f4d64b"/><circle cx="15" cy="12" r="2" fill="#1fd0c4"/><circle cx="8" cy="17" r="2" fill="#f4d64b"/>',
    trash:
      '<path d="M4.5 7h15M9 7V4.5h6V7M7 7v12.5h10V7M10 10.5v5.5M14 10.5v5.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
    refresh:
      '<path d="M4.5 12a7.5 7.5 0 0 1 13.5-4.5M19 4v4h-4M19.5 12a7.5 7.5 0 0 1-13.5 4.5M5 20v-4h4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
    reset:
      '<path d="M4.5 12a7.5 7.5 0 0 1 13.5-4.5M19 4v4h-4M19.5 12a7.5 7.5 0 0 1-13.5 4.5M5 20v-4h4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
    arrowLeft:
      '<path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    arrowRight:
      '<path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    play: '<polygon points="6,4 20,12 6,20" fill="#f4d64b"/>',
    pause:
      '<rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/>',
    triangleRuler:
      '<path d="M4 20L20 4v16H4zM10 16h6v-6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
    star: '<polygon points="12,2.5 14.9,8.5 21.5,9.4 16.7,14 17.9,20.5 12,17.4 6.1,20.5 7.3,14 2.5,9.4 9.1,8.5" fill="rgba(244,214,75,0.28)" stroke="#f4d64b" stroke-width="1.4" stroke-linejoin="round"/>',
    quest:
      '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 7v6M12 16.5v.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    wardrobe:
      '<path d="M12 4.5a2 2 0 1 1 2 2l-2 1.5L5 13h14l-7-5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M6.5 13l-1 7h13l-1-7" fill="rgba(31,208,196,0.16)" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><line x1="12" y1="8.5" x2="12" y2="20" stroke="#f4d64b" stroke-width="1.3"/>',
    mcoin:
      '<circle cx="12" cy="12" r="9.5" fill="#ffd84a" stroke="#6b440e" stroke-width="1.8"/><circle cx="12" cy="12" r="7" fill="none" stroke="#9e6b12" stroke-width="1.1"/><path d="M7.5 16V8.2l4.5 4.3 4.5-4.3V16" fill="none" stroke="#3b2415" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    bell: '<path d="M18 8.5A6 6 0 0 0 6 8.5c0 5-2 6.8-2 6.8h16s-2-1.8-2-6.8z" fill="rgba(244,214,75,0.22)" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M10 18.5a2.2 2.2 0 0 0 4 0" fill="none" stroke="#f4d64b" stroke-width="1.6" stroke-linecap="round"/>',
    gift: '<rect x="3.5" y="10" width="17" height="10.5" rx="1.5" fill="rgba(244,214,75,0.16)" stroke="currentColor" stroke-width="1.5"/><rect x="2.5" y="7" width="19" height="3.2" rx="1" fill="rgba(31,208,196,0.25)" stroke="#1fd0c4" stroke-width="1.4"/><line x1="12" y1="7" x2="12" y2="20.5" stroke="#f4d64b" stroke-width="1.6"/><path d="M12 7c-1.8-2.8-4.5-2.5-4.5-.6S10.2 7 12 7zm0 0c1.8-2.8 4.5-2.5 4.5-.6S13.8 7 12 7z" fill="none" stroke="#f4d64b" stroke-width="1.4"/>',
    route:
      '<circle cx="5.5" cy="18.5" r="2.2" fill="#1fd0c4" stroke="currentColor" stroke-width="1.2"/><circle cx="12" cy="12" r="2.3" fill="#f4d64b" stroke="currentColor" stroke-width="1.2"/><circle cx="18.5" cy="5.5" r="2.5" fill="#ffd84a" stroke="currentColor" stroke-width="1.2"/><path d="M7.2 16.8L10.3 13.7M13.7 10.3L16.7 7.3" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2 2" stroke-linecap="round"/>',
    theta:
      '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><ellipse cx="12" cy="12" rx="4.2" ry="6.4" fill="none" stroke="currentColor" stroke-width="1.7"/><line x1="7.8" y1="12" x2="16.2" y2="12" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    genderMale:
      '<circle cx="10" cy="14" r="5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M13.6 10.4L19 5M14.5 5H19v4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    genderFemale:
      '<circle cx="12" cy="9.5" r="5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 14.5V21M9 18h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    gear: '<circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  };

  function getMCoinSVG(size = 18) {
    return `<svg class="mg-ico mg-ico-mcoin" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" style="display:inline-block;vertical-align:middle;flex-shrink:0" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#6b440e"/>
      <circle cx="12" cy="12" r="8.5" fill="#d9a521" stroke="#fff3b0" stroke-width="0.9"/>
      <circle cx="12" cy="12" r="6.4" fill="#ffd84a" stroke="#9e6b12" stroke-width="1"/>
      <path d="M8.2 15.6V8.4l3.8 4 3.8-4v7.2" fill="none" stroke="#3b2415" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <ellipse cx="9" cy="7.2" rx="2.2" ry="0.9" fill="rgba(255,255,255,0.6)" transform="rotate(-25 9 7.2)"/>
    </svg>`;
  }

  function get(name, size = 16, color = 'currentColor', cls = '') {
    const inner = SVG_DEFS[name] || SVG_DEFS.sparkle;
    const classAttr = cls ? ` class="mg-ico ${cls}"` : ' class="mg-ico"';
    return `<svg${classAttr} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" style="display:inline-block;vertical-align:middle;color:${color};flex-shrink:0" aria-hidden="true">${inner}</svg>`;
  }

  function animateIn(rootEl) {
    if (typeof document === 'undefined' || typeof anime !== 'function') return;
    if (typeof SETTINGS !== 'undefined' && SETTINGS && SETTINGS.reducedMotion) return;
    const scope = rootEl || document;
    const host = scope && scope.dataset ? scope : null;
    if (host && host.dataset.animDone) return;
    if (host) host.dataset.animDone = '1';
    try {
      const cardTargets = Array.from(scope.querySelectorAll('.card, .hub-card-btn')).slice(0, 6);
      if (cardTargets.length) {
        // Keep opacity always readable (never hide question/stat cards at opacity 0 if rAF pauses)
        cardTargets.forEach((el) => {
          if (el && el.style && el.style.opacity === '0') el.style.opacity = '';
        });
        anime({
          targets: cardTargets,
          translateY: [4, 0],
          duration: 120,
          easing: 'easeOutCubic',
          delay: anime.stagger(12),
        });
      }
    } catch (e) {
      /* safe no-op in headless mocks */
    }
  }

  return {
    get,
    animateIn,
    getChestSVG,
    getExitDoorSVG,
    getPotionSVG,
    getSpikesSVG,
    getRetrySVG,
    getReviewSVG,
    getGearSVG,
    getTrophySVG,
    getWardrobeSVG,
    getMCoinSVG,
    drawChest,
    drawPotion,
    drawExit,
    drawSpikes,
    drawShrine,
    drawRiddleChest,
  };
})();

function ico(name, size, color, cls) {
  return MathgicIcons.get(name, size || 16, color || 'currentColor', cls || '');
}

function animateMathgicUI(rootEl) {
  if (MathgicIcons && MathgicIcons.animateIn) MathgicIcons.animateIn(rootEl);
}

if (typeof window !== 'undefined') {
  window.MathgicIcons = MathgicIcons;
  window.ico = ico;
  window.animateMathgicUI = animateMathgicUI;
}
if (typeof globalThis !== 'undefined') {
  globalThis.MathgicIcons = MathgicIcons;
  globalThis.ico = ico;
  globalThis.animateMathgicUI = animateMathgicUI;
}
