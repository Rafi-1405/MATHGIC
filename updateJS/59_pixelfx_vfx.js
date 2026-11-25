// updateJS/59_pixelfx_vfx.js
// Procedural Pixel Art VFX Engine for Mathgic inspired by PixelFX (Hugo Duprez specification)
// Features: Collect Bursts, Boss Screen Shatter, Holy Heal Aura, and Arcane Rune Circles.

(function () {
  const CONFIG = {
    DEFAULT_PARTICLE_CAP: 400,
    SHOCK_RING_SPEED: 40,
    HEAL_AURA_CROSS_COUNT: 12,
    FATALITY_DURATION_MS: 1200,
    FATALITY_SHARD_COUNT: 20
  };

  const activeParticles = [];
  const PALETTES = {
    gold: ['#4a3000', '#8c5d14', '#d49819', '#ffd84a', '#ffffff'],
    cyan: ['#003840', '#007580', '#00b4cc', '#00f5d4', '#ffffff'],
    violet: ['#1e0b36', '#49187a', '#7b2cbf', '#b5179e', '#f72585'],
    heal: ['#0d381e', '#1e6b37', '#38b000', '#70e000', '#ffffff'],
    shatter: ['#101524', '#1f2d4d', '#3d5a80', '#98c1d9', '#e0fbfc']
  };

  function rng() {
    if (typeof MathgicPRNG !== 'undefined' && MathgicPRNG.cosmetic) {
      return MathgicPRNG.cosmetic().next();
    }
    return 0.5;
  }

  function isReducedMotion() {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  }

  // 1. Procedural Collect Burst (inspired by PixelFX pickups/collect-burst)
  function spawnCollectBurst(x, y, paletteKey) {
    if (isReducedMotion()) return;
    const pal = PALETTES[paletteKey] || PALETTES.gold;
    const count = 16;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (rng() * 0.4 - 0.2);
      const speed = 40 + rng() * 60;
      activeParticles.push({
        type: 'collect_mote',
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: pal[Math.floor(rng() * pal.length)],
        life: 0.6 + rng() * 0.4,
        maxLife: 1.0,
        size: rng() > 0.5 ? 3 : 2
      });
    }
    // Expanding shock ring
    activeParticles.push({
      type: 'shock_ring',
      x: x,
      y: y,
      radius: 4,
      maxRadius: 28,
      color: pal[3] || '#ffd84a',
      life: 0.35,
      maxLife: 0.35
    });
  }

  // 2. Procedural Holy Heal Aura (inspired by PixelFX holy/heal)
  function spawnHealAura(targetX, targetY) {
    if (isReducedMotion()) return;
    const pal = PALETTES.heal;
    // Rising sparkles and cross symbols
    for (let i = 0; i < CONFIG.HEAL_AURA_CROSS_COUNT; i++) {
      const ox = (rng() - 0.5) * 36;
      activeParticles.push({
        type: 'heal_cross',
        x: targetX + ox,
        y: targetY + 10 + rng() * 10,
        vy: -(30 + rng() * 40),
        vx: (rng() - 0.5) * 10,
        color: pal[Math.floor(rng() * pal.length)],
        life: 0.8 + rng() * 0.4,
        maxLife: 1.2,
        size: 3
      });
    }
    // Ground bloom ring
    activeParticles.push({
      type: 'ground_bloom',
      x: targetX,
      y: targetY + 14,
      radiusX: 6,
      radiusY: 3,
      maxRadiusX: 26,
      maxRadiusY: 13,
      color: pal[2],
      life: 0.6,
      maxLife: 0.6
    });
  }

  // 3. Clean Fatality Victory Notification (distracting shattered glass canvas removed)
  function spawnShatterFatality(onComplete) {
    if (typeof document === 'undefined') {
      if (typeof onComplete === 'function') onComplete();
      return;
    }
    const ov = document.createElement('div');
    ov.id = 'fatality-fx-overlay';
    ov.style.cssText = `
      position: fixed; inset: 0; z-index: 10000;
      background: rgba(12, 7, 20, 0.75);
      display: flex; align-items: center; justify-content: center;
      flex-direction: column; cursor: pointer; pointer-events: auto;
      transition: opacity 0.3s ease;
      backdrop-filter: blur(2px);
    `;
    const boltIco = (typeof ico === 'function') ? ico('bolt', 28, '#f4d64b') : '';
    ov.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;font-family:var(--f-arcade,'Press Start 2P',monospace);font-size:clamp(22px, 4vw, 34px);font-weight:900;color:#f4d64b;letter-spacing:3px;text-shadow:0 0 18px rgba(31,208,196,0.6),0 0 4px #fff">
        ${boltIco}<span>FATALITY</span>${boltIco}
      </div>
      <div style="font-size:15px;color:#e4d9be;margin-top:10px;font-weight:600;letter-spacing:1px">
        Musuh Utama Berhasil Ditaklukkan!
      </div>
    `;

    const finish = () => {
      if (ov.parentNode) ov.parentNode.removeChild(ov);
      if (typeof onComplete === 'function') onComplete();
    };

    ov.addEventListener('click', finish);
    if (document.body) {
      document.body.appendChild(ov);
    }

    // Unobtrusive display duration: 850ms
    setTimeout(finish, 850);
  }

  // 4. Update and Render Particles on Canvas
  function updateAndDraw(ctx, dt, cam = [0, 0]) {
    if (!ctx || activeParticles.length === 0) return;
    const delta = dt || 0.016;
    const camX = (cam && cam[0]) || 0;
    const camY = (cam && cam[1]) || 0;

    for (let i = activeParticles.length - 1; i >= 0; i--) {
      const p = activeParticles[i];
      p.life -= delta;
      if (p.life <= 0) {
        activeParticles.splice(i, 1);
        continue;
      }

      const progress = 1 - (p.life / p.maxLife);
      ctx.save();

      if (p.type === 'collect_mote') {
        p.x += p.vx * delta;
        p.y += p.vy * delta;
        p.vx *= 0.94;
        p.vy *= 0.94;
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x - camX), Math.round(p.y - camY), p.size, p.size);
      } else if (p.type === 'shock_ring') {
        const curR = p.radius + (p.maxRadius - p.radius) * progress;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 1 - progress;
        ctx.beginPath();
        ctx.arc(p.x - camX, p.y - camY, curR, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.type === 'heal_cross') {
        p.x += p.vx * delta;
        p.y += p.vy * delta;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 1 - progress * 0.7;
        const s = p.size;
        // Plus sign pixel cross
        ctx.fillRect(p.x - camX - s, p.y - camY, s * 2 + 1, 1);
        ctx.fillRect(p.x - camX, p.y - camY - s, 1, s * 2 + 1);
      } else if (p.type === 'ground_bloom') {
        const curRx = p.radiusX + (p.maxRadiusX - p.radiusX) * progress;
        const curRy = p.radiusY + (p.maxRadiusY - p.radiusY) * progress;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 1 - progress;
        ctx.beginPath();
        ctx.ellipse(p.x - camX, p.y - camY, curRx, curRy, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  const PixelVFX = {
    PALETTES,
    spawnCollectBurst,
    spawnHealAura,
    spawnShatterFatality,
    updateAndDraw,
    getActiveCount: () => activeParticles.length
  };

  if (typeof window !== 'undefined') {
    window.PixelVFX = PixelVFX;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.PixelVFX = PixelVFX;
  }
})();
