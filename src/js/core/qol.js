// updateJS/31_to_47_qol.js
// Implementation of QOL items 31 to 47

// Ensure default settings for new items
if (typeof SETTINGS !== 'undefined') {
  if (SETTINGS.vibrate === undefined) SETTINGS.vibrate = 0;
  if (!SETTINGS.handMode) SETTINGS.handMode = 'center';
}

// Focus order, Enter confirm, and Escape routing are handled cleanly in src/js/core/game.js's primary input handler.

// ------------------- QOL 32: Orientation and small-screen responsive portrait layout -------------------
(function () {
  if (typeof document === 'undefined') return;
  const oldHint = document.getElementById('rotate-hint');
  if (oldHint && oldHint.parentNode) oldHint.parentNode.removeChild(oldHint);
  const styleId = 'style-qol-32';
  if (!document.getElementById(styleId)) {
    const st = document.createElement('style');
    st.id = styleId;
    st.textContent = `
      @media (max-height: 500px) {
        #dg-top { height: 40px !important; }
        .vitals { padding: 2px 6px !important; }
        #cards { max-height: calc(100% - 130px) !important; }
        #dg-right { max-height: calc(100% - 50px) !important; }
        .pad { gap: 2px !important; }
        .kp-b { height: 24px !important; font-size: 11px !important; }
      }
      @media (max-width: 540px) {
        #hud { padding: 4px !important; gap: 4px !important; flex-wrap: wrap !important; }
        .hud-panel { height: auto !important; min-height: 36px !important; padding: 4px 8px !important; gap: 6px !important; }
        .hud-energy { width: 100% !important; }
        .hud-quest { width: 100% !important; min-width: 0 !important; max-width: none !important; }
        .hud-menu { width: 100% !important; justify-content: space-between !important; flex-wrap: wrap !important; gap: 4px !important; }
        .hud-btn { height: 28px !important; min-height: 28px !important; min-width: auto !important; padding: 0 7px !important; font-size: 11px !important; }
        .hud-kb { display: none !important; }
        #dg-top { top: 4px !important; left: 4px !important; right: 4px !important; flex-wrap: wrap !important; height: auto !important; gap: 3px !important; }
        #dg-top > * { font-size: 10px !important; }
        #dg-top .vitals { width: auto !important; flex: 1 1 135px !important; min-width: 0 !important; padding: 2px 6px !important; gap: 2px 4px !important; grid-template-columns: 28px 1fr auto !important; }
        #dg-top .vitals label { font-size: 9px !important; }
        #dg-top .vitals b { font-size: 10px !important; min-width: 36px !important; }
        #dg-top .sheet.hscroll { order: 3 !important; width: 100% !important; box-sizing: border-box !important; height: auto !important; padding: 2px 24px !important; gap: 6px !important; justify-content: space-between !important; }
        #dg-top .threat { width: 88px !important; }
        #dg-top .stat b { font-size: 12px !important; }
        #dg-top .menu { gap: 3px !important; }
        #dg-top .menu button { height: 26px !important; min-height: 26px !important; min-width: auto !important; padding: 0 6px !important; font-size: 10px !important; }
        #dg-mm-box { top: 82px !important; left: 6px !important; padding: 2px !important; }
        #mm { width: 76px !important; height: 57px !important; }
        #dh.in-combat #dg-mm-box, #dh.in-combat #dg-hint-banner { display: none !important; }
        #dg-combat { width: calc(100% - 10px) !important; bottom: 4px !important; max-height: calc(100dvh - 86px) !important; overflow-y: auto !important; overflow-x: hidden !important; padding: 4px 7px !important; }
        .dg-combat-grid { grid-template-columns: 1fr !important; gap: 3px !important; }
        #cards { margin-bottom: 2px !important; }
        #dg-combat .mini-enemy-card { padding: 2px 5px !important; min-width: 60px !important; }
        #dg-combat .mini-enemy-card > div:nth-child(2) { height: 16px !important; }
        #dg-combat .figure { height: 48px !important; max-height: 48px !important; margin-bottom: 2px !important; }
        #dg-combat .figure svg { max-height: 44px !important; }
        #dg-combat .kp-b, #dg-combat .flee-btn, #dg-helper-strip button { min-height: 21px !important; min-width: auto !important; padding: 1px 6px !important; font-size: 10.5px !important; margin: 0 !important; }
        #dg-combat .kp-b { height: 21px !important; font-size: 11.5px !important; }
        #dg-combat #inp { height: 22px !important; font-size: 12.5px !important; }
        #dh .actions { margin-top: 3px !important; }
        #dh .actions .flee, #dh .submit { height: 28px !important; min-height: 28px !important; font-size: 11px !important; }
        #pn { top: calc(50% - 14px) !important; left: 50% !important; transform: translate(-50%, -50%) !important; width: calc(100% - 14px) !important; max-height: calc(100dvh - 52px) !important; padding: 10px 12px !important; font-size: 13px !important; }
        #pn button { min-height: 34px !important; min-width: auto !important; }
        #savemark { top: auto !important; bottom: 6px !important; left: 8px !important; right: auto !important; font-size: 10.5px !important; padding: 2px 8px !important; }
        #tst { top: auto !important; bottom: 104px !important; font-size: 11px !important; padding: 4px 10px !important; }
        body.dg-in-combat #tst { top: 76px !important; bottom: auto !important; }
      }
    `;
    if (document.head) document.head.appendChild(st);
  }
})();

// ------------------- QOL 33: Touch-drag movement for exploration -------------------
(function () {
  if (typeof window === 'undefined') return;
  let dragStart = null;
  const tc = document.getElementById('tc') || (typeof $ === 'function' ? $('#tc') : null);
  if (tc) {
    let dragPad = document.getElementById('tc-drag-zone');
    if (!dragPad || !dragPad.styleText) {
      if (!dragPad) dragPad = document.createElement('div');
      dragPad.id = 'tc-drag-zone';
      dragPad.setAttribute(
        'style',
        'position:absolute;left:-10px;bottom:-10px;width:120px;height:120px;border-radius:50%;background:rgba(255,255,255,0.06);border:1.5px dashed rgba(255,216,74,0.3);touch-action:none;pointer-events:auto;z-index:1',
      );
      tc.appendChild(dragPad);
    }

    const onPointerDown = (e) => {
      dragStart = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e) => {
      if (!dragStart || typeof K === 'undefined') return;
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      if (Math.hypot(dx, dy) > 10) {
        K.r = dx > 12 ? 1 : 0;
        K.l = dx < -12 ? 1 : 0;
        K.d = dy > 12 ? 1 : 0;
        K.u = dy < -12 ? 1 : 0;
      }
    };
    const onPointerEnd = () => {
      dragStart = null;
      if (typeof K !== 'undefined') {
        K.l = K.r = K.u = K.d = 0;
      }
    };

    dragPad.onpointerdown = onPointerDown;
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerEnd);
    window.addEventListener('pointercancel', onPointerEnd);
  }
})();

// ------------------- QOL 34: Mobile keypad haptic feedback on tap -------------------
function triggerHaptic() {
  if (typeof SETTINGS !== 'undefined' && SETTINGS.vibrate) {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(15);
      } catch (e) {}
    }
  }
}

// ------------------- QOL 35: One-handed combat keypad alignment -------------------
function cycleHandMode() {
  if (typeof SETTINGS === 'undefined') return;
  SETTINGS.handMode =
    SETTINGS.handMode === 'center' ? 'right' : SETTINGS.handMode === 'right' ? 'left' : 'center';
  if (typeof saveSettings === 'function') saveSettings();
  if (typeof openSettings === 'function') openSettings();
  if (typeof ansR === 'function') ansR();
}

// ------------------- QOL 36: Auto-focus active enemy card on mobile -------------------
function autoFocusEnemyCard() {
  if (typeof document === 'undefined') return;
  const cardsEl = document.getElementById('cards');
  if (!cardsEl) return;
  const activeCard = cardsEl.querySelector('.card.sel') || cardsEl.querySelector('.card.row.sel');
  if (activeCard && typeof activeCard.scrollIntoView === 'function') {
    activeCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

// ------------------- QOL 37: Mobile viewport lock against address-bar jumping -------------------
(function () {
  if (typeof window === 'undefined') return;
  let lockedHeight = window.innerHeight;
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (typeof scr !== 'undefined' && (scr === 'dg' || scr === 'world')) {
        const st = document.getElementById('st');
        if (st) st.style.maxHeight = lockedHeight + 'px';
      } else {
        lockedHeight = window.innerHeight;
      }
    }, 200);
  });
})();

// ------------------- QOL 38: Wrong-answer retry option before enemy attack -------------------
function retryProblem() {
  const d = typeof DG !== 'undefined' ? DG : null;
  const e = typeof cur === 'function' ? cur() : null;
  if (!d || !d.lastWrong || !e) return;
  e.pr = d.lastWrong.pr;
  e.dr = d.lastWrong.dr || '';
  d.lastWrong = null;
  d.wrongExp = null;
  if (d.expTimer) {
    clearTimeout(d.expTimer);
    d.expTimer = null;
  }
  if (typeof toast === 'function') toast('Coba lagi soal sebelumnya');
  if (typeof ansR === 'function') ansR();
}

// ------------------- QOL 39: Interactive cheatsheet quick-jump to current problem formula -------------------
function highlightCurrentFormula() {
  const cx = document.getElementById('cx') || (typeof $ === 'function' ? $('#cx') : null);
  const e = typeof cur === 'function' ? cur() : null;
  if (!cx || !e || !e.pr) return;
  const y = e.pr.y;
  const aliasMap = { elev: 'pyth', rule: 'sine', '3d': 'd3' };
  const altY = aliasMap[y] || y;
  if (typeof cx.querySelectorAll === 'function') {
    cx.querySelectorAll('.card').forEach((c) => {
      c.style.outline = '';
      c.style.boxShadow = '';
    });
  }
  const targetCard =
    cx.querySelector(`[data-y="${y}"]`) ||
    cx.querySelector(`[data-y~="${y}"]`) ||
    cx.querySelector(`[data-y~="${altY}"]`) ||
    cx.querySelector('.card');
  if (targetCard) {
    targetCard.style.outline = '2px solid #4ff0ff';
    targetCard.style.boxShadow = '0 0 10px rgba(79,240,255,0.7)';
    if (typeof targetCard.scrollIntoView === 'function') {
      targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
}

// ------------------- QOL 40: Math formula breakdown in mistake notebook -------------------
function getMistakeBadge(w) {
  if (w && w.badge) return w.badge;
  return 'Salah Hitung';
}
function jumpToKodeksTopic(topic) {
  if (typeof cl === 'function') cl();
  if (typeof cdx === 'function') cdx(topic);
}

// ------------------- QOL 41: Visual unit circle reference widget in Kodeks -------------------
function renderUnitCircleWidget(opts) {
  const compact = !!(opts && opts.compact);
  const sz = compact ? 112 : 182;
  return `<div class="card" style="margin:${compact ? '2px 0' : '6px 0'};padding:${compact ? '4px 6px' : '7px'};text-align:center;background:#fffdf7;color:#18100a;border:1px solid #a8875a;border-radius:4px">
    <b style="color:#3f1f09;font-family:var(--f-title);font-size:${compact ? '10.5px' : '12.5px'};display:inline-flex;align-items:center;gap:4px">${typeof ico === 'function' ? ico('triangleRuler', 12, '#3f1f09') : ''} Lingkaran Satuan</b>
    <div style="font-size:${compact ? '9px' : '10.5px'};margin:1px 0;color:#4a321d">Kuadran: <b style="color:#18100a">Semua (+), Sin (+), Tan (+), Cos (+)</b></div>
    <svg width="${sz}" height="${sz}" viewBox="-115 -115 230 230" style="margin:${compact ? '2px' : '5px'} auto;display:block;background:#f4ead2;border-radius:50%;border:1.5px solid #7d5432">
      <line x1="-100" y1="0" x2="100" y2="0" stroke="#7d5432" stroke-width="1.5" />
      <line x1="0" y1="-100" x2="0" y2="100" stroke="#7d5432" stroke-width="1.5" />
      <circle cx="0" cy="0" r="80" fill="none" stroke="#3f1f09" stroke-width="2" />
      <line x1="0" y1="0" x2="69.28" y2="-40" stroke="#1a3a68" stroke-width="1.5" stroke-dasharray="2 2" />
      <circle cx="69.28" cy="-40" r="3" fill="#1a3a68" />
      <text x="74" y="-42" fill="#1a3a68" font-size="10" font-weight="700" font-family="'Perfect DOS VGA 437', monospace">30°</text>
      <line x1="0" y1="0" x2="56.57" y2="-56.57" stroke="#1a3a68" stroke-width="1.5" stroke-dasharray="2 2" />
      <circle cx="56.57" cy="-56.57" r="3" fill="#1a3a68" />
      <text x="60" y="-60" fill="#1a3a68" font-size="10" font-weight="700" font-family="'Perfect DOS VGA 437', monospace">45°</text>
      <line x1="0" y1="0" x2="40" y2="-69.28" stroke="#1a3a68" stroke-width="1.5" stroke-dasharray="2 2" />
      <circle cx="40" cy="-69.28" r="3" fill="#1a3a68" />
      <text x="42" y="-74" fill="#1a3a68" font-size="10" font-weight="700" font-family="'Perfect DOS VGA 437', monospace">60°</text>
      <text x="22" y="-18" fill="#144d26" font-size="10" font-weight="bold">KI (Semua+)</text>
      <text x="-84" y="-18" fill="#5e3a06" font-size="10" font-weight="bold">KII (Sin+)</text>
      <text x="-84" y="34" fill="#7a2c09" font-size="10" font-weight="bold">KIII (Tan+)</text>
      <text x="20" y="34" fill="#7d1818" font-size="10" font-weight="bold">KIV (Cos+)</text>
    </svg>
    <div style="font-size:${compact ? '9px' : '10.5px'};color:#3a2413">sin = y · cos = x · tan = y/x</div>
  </div>`;
}

// ------------------- QOL 42: Step-by-step hint button for stuck problems -------------------
function stepHint() {
  const d = typeof DG !== 'undefined' ? DG : null;
  const e = typeof cur === 'function' ? cur() : null;
  if (!d || !e || !e.pr) return;
  const p = e.pr;
  // Grant 3-second threat/timer freeze
  e.at = (e.at || d.tm) + 3;
  let hint = '';
  if (p.k === 'ch') {
    hint = 'Langkah: Eliminasi pilihan bertanda salah sesuai kuadran target.';
  } else if (p.y === 'ratio' || p.y === 'sp') {
    hint = 'Langkah 1: Identifikasi posisi sisi: depan, samping, atau miring.';
  } else if (p.y === 'eq') {
    hint = 'Langkah 1: Cari sudut kuadran I, lalu tentukan akar di kuadran berikutnya.';
  } else {
    hint = 'Langkah 1: Gunakan identitas dasar atau aturan Sinus/Cosinus.';
  }
  d.stepHintText = hint;
  if (typeof Telemetry !== 'undefined' && Telemetry.recordHintUsed) {
    try { Telemetry.recordHintUsed(p, 'step_hint'); } catch (_e) {}
  }
  if (typeof toast === 'function') toast('Petunjuk aktif (+3 detik)');
  if (typeof ansR === 'function') ansR();
}

// ------------------- QOL 43: Combat retreat tension pulse and audible escape countdown -------------------
function playRetreatFx(e) {
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('whoosh');
  if (e) e.fleePulse = 1;
}

// ------------------- QOL 44: Enemy attack telegraph runic tether -------------------
function drawAttackTether(X, cx, cy, d, sec) {
  if (!d || !d.en || !X) return;
  d.en.forEach((e) => {
    if (!e.eng) return;
    const rem = Math.max(0, e.at - d.tm);
    if (rem < 1.0) {
      const ex = e.x * TS - cx + TS / 2;
      const ey = e.y * TS - cy + TS / 2;
      const px = d.x * TS - cx + TS / 2;
      const py = d.y * TS - cy + TS / 2;
      const pulse = 0.45 + Math.sin(sec * 16) * 0.25;
      X.save();
      X.strokeStyle = `rgba(232, 93, 93, ${pulse})`;
      X.lineWidth = 2.5;
      X.setLineDash([5, 5]);
      X.beginPath();
      X.moveTo(ex, ey);
      X.lineTo(px, py);
      X.stroke();
      X.restore();
    }
  });
}

// ------------------- QOL 45: Dynamic target lock-on ground reticle in combat -------------------
function drawTargetReticle(X, cx, cy, d, sec) {
  if (!d || !d.sel || !X) return;
  const e = d.en.find((z) => z.id === d.sel && z.eng);
  if (!e) return;
  const sx = e.x * TS - cx + TS / 2;
  const sy = e.y * TS - cy + TS - 2;
  const p = Math.sin(sec * 6) * 2;
  X.save();
  X.strokeStyle = '#ffd84a';
  X.lineWidth = 1.5;
  X.shadowColor = '#ffd84a';
  X.shadowBlur = 6;
  X.beginPath();
  X.ellipse(sx, sy, 14 + p, 6 + p * 0.4, 0, 0, Math.PI * 2);
  X.stroke();
  X.restore();
}

// ------------------- QOL 46: Danger vignette and audio heartbeat on low HP -------------------
function drawLowHpVignette(X, d, sec) {
  if (!d || !X || d.hp >= 25) return;
  const vigEnabled = typeof SETTINGS === 'undefined' || SETTINGS.lowHpVignette !== 0;
  if (!vigEnabled) return;
  X.save();
  const grad = X.createRadialGradient(VW / 2, VH / 2, VW * 0.35, VW / 2, VH / 2, VW * 0.72);
  const pulse = 0.2 + Math.sin(sec * 6) * 0.08;
  grad.addColorStop(0, 'rgba(180, 20, 20, 0)');
  grad.addColorStop(1, `rgba(180, 20, 20, ${Math.min(0.35, pulse)})`);
  X.fillStyle = grad;
  X.fillRect(0, 0, VW, VH);
  X.restore();

  // Heartbeat sound every 1.4s
  if (d.tm - (d.lastHeartbeat || 0) >= 1.4) {
    d.lastHeartbeat = d.tm;
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('heartbeat');
  }
}

// ------------------- QOL 47: Dungeon floor discovery chime and room label -------------------
function checkRoomDiscovery(d) {
  if (!d || !d.Rs) return;
  d.roomsVisited = d.roomsVisited || new Set();
  d.Rs.forEach((r, idx) => {
    if (d.x >= r.x && d.x < r.x + r.w && d.y >= r.y && d.y < r.y + r.h) {
      if (!d.roomsVisited.has(idx)) {
        d.roomsVisited.add(idx);
        const hasChest =
          d.items &&
          d.items.some(
            (it) =>
              it.k === 'ch' && it.x >= r.x && it.x < r.x + r.w && it.y >= r.y && it.y < r.y + r.h,
          );
        const label =
          idx === 0 ? 'Ruang Awal' : hasChest ? 'Ruang Harta Karun' : `Kamar ${idx + 1}`;
        const inCombat = d.en && d.en.some((e) => e.eng);
        if (!inCombat && typeof toast === 'function') toast(`Menjelajahi ${label}`);
        if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('chime');
      }
    }
  });
}
