// updateJS/62_combat_juice.js
// PixelFX Combat Juice, Hit-Stop Micro-Freeze, and Floating Combat Text Engine
// Adheres to Global Code Architecture: Centralized CONFIG, Zero Magic Numbers, Dynamic Modularity.

const CombatJuice = (() => {
  const CONFIG = {
    HIT_STOP_DURATION_MS: 65,
    FLOATING_TEXT_LIFESPAN_SEC: 0.85,
    FLOATING_TEXT_SPEED_Y: 38,
    RUNE_CIRCLE_RADIUS: 24,
    RUNE_CIRCLE_ROTATION_SPEED: 0.8,
    SPARK_COUNT_MIN: 8,
    SPARK_COUNT_MAX: 12,
    SPARK_SPEED_MIN: 70,
    SPARK_SPEED_MAX: 140,
    SPARK_LIFE_SEC: 0.35,
  };

  const floatingTexts = [];
  const sparks = [];
  let isHitStopActive = false;
  let hitStopEndTime = 0;

  function rng() {
    if (typeof MathgicPRNG !== 'undefined' && MathgicPRNG.cosmetic) {
      return MathgicPRNG.cosmetic().next();
    }
    return Math.random();
  }

  /**
   * Triggers a hit-stop micro freeze for high-impact combat feedback.
   * @param {number} durationMs - Optional duration override
   */
  function triggerHitStop(durationMs) {
    const dur = durationMs || CONFIG.HIT_STOP_DURATION_MS;
    isHitStopActive = true;
    hitStopEndTime = performance.now() + dur;
    setTimeout(() => {
      isHitStopActive = false;
    }, dur);
  }

  function isPaused() {
    return isHitStopActive && performance.now() < hitStopEndTime;
  }

  /**
   * Spawns floating combat damage / status text.
   * @param {number} x - World canvas X
   * @param {number} y - World canvas Y
   * @param {string} text - Message or damage number
   * @param {string} color - Text hex color
   * @param {boolean} isCrit - Whether to apply critical bounce styling
   */
  function spawnFloatingText(x, y, text, color = '#ffd84a', isCrit = false) {
    floatingTexts.push({
      x,
      y,
      text: String(text),
      color,
      isCrit: !!isCrit,
      life: CONFIG.FLOATING_TEXT_LIFESPAN_SEC,
      maxLife: CONFIG.FLOATING_TEXT_LIFESPAN_SEC,
      vy: -CONFIG.FLOATING_TEXT_SPEED_Y,
    });
  }

  /**
   * Spawns directional impact sparks radiating from a hit point.
   * @param {number} x - Hit origin X
   * @param {number} y - Hit origin Y
   * @param {number} angle - Impact direction angle in radians
   * @param {string} color - Spark color
   */
  function spawnImpactSparks(x, y, angle = 0, color = '#ffeb99') {
    const count = Math.floor(
      CONFIG.SPARK_COUNT_MIN + rng() * (CONFIG.SPARK_COUNT_MAX - CONFIG.SPARK_COUNT_MIN),
    );
    for (let i = 0; i < count; i++) {
      const spread = angle + (rng() - 0.5) * 1.2;
      const speed =
        CONFIG.SPARK_SPEED_MIN + rng() * (CONFIG.SPARK_SPEED_MAX - CONFIG.SPARK_SPEED_MIN);
      sparks.push({
        x,
        y,
        vx: Math.cos(spread) * speed,
        vy: Math.sin(spread) * speed,
        color,
        life: CONFIG.SPARK_LIFE_SEC,
        maxLife: CONFIG.SPARK_LIFE_SEC,
        size: rng() > 0.6 ? 3 : 2,
      });
    }
  }

  /**
   * Draws a rotating trigonometric rune circle on canvas beneath an entity.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} cx - Center X
   * @param {number} cy - Center Y
   * @param {number} timeSec - Game clock
   * @param {string} color - Rune ring color
   */
  function drawRuneCircle(ctx, cx, cy, timeSec, color = 'rgba(79, 240, 255, 0.45)') {
    if (!ctx) return;
    const r = CONFIG.RUNE_CIRCLE_RADIUS;
    const rot = timeSec * CONFIG.RUNE_CIRCLE_ROTATION_SPEED;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    // Outer circle
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Inner inscribed hexagon
    ctx.setLineDash([]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const hx = Math.cos(a) * (r * 0.72);
      const hy = Math.sin(a) * (r * 0.72);
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Updates and renders all floating texts and directional sparks.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} dt - Frame delta time
   * @param {Array<number>} cam - Camera offset [camX, camY]
   */
  function updateAndDraw(ctx, dt, cam = [0, 0]) {
    if (!ctx) return;
    const safeDt = Math.min(0.05, dt || 0.016);
    const camX = (cam && cam[0]) || 0;
    const camY = (cam && cam[1]) || 0;

    // 1. Draw Sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= safeDt;
      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * safeDt;
      s.y += s.vy * safeDt;

      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - camX, s.y - camY, s.size, s.size);
      ctx.restore();
    }

    // 2. Draw Floating Texts
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life -= safeDt;
      if (ft.life <= 0) {
        floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * safeDt;

      const alpha = Math.max(0, ft.life / ft.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = ft.isCrit ? 'bold 15px sans-serif' : 'bold 12px sans-serif';
      ctx.textAlign = 'center';

      // Outline
      ctx.strokeStyle = '#0e0a1c';
      ctx.lineWidth = 3;
      ctx.strokeText(ft.text, ft.x - camX, ft.y - camY);

      // Fill
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x - camX, ft.y - camY);
      ctx.restore();
    }
  }

  return {
    CONFIG,
    triggerHitStop,
    isPaused,
    spawnFloatingText,
    spawnImpactSparks,
    drawRuneCircle,
    updateAndDraw,
    getActiveTextCount: () => floatingTexts.length,
    getActiveSparkCount: () => sparks.length,
    clearAll: () => {
      floatingTexts.length = 0;
      sparks.length = 0;
      isHitStopActive = false;
    },
  };
})();

if (typeof window !== 'undefined') {
  window.CombatJuice = CombatJuice;
}
if (typeof globalThis !== 'undefined') {
  globalThis.CombatJuice = CombatJuice;
}
if (typeof global !== 'undefined') {
  global.CombatJuice = CombatJuice;
}
