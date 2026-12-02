import React, { useEffect, useRef } from 'react';
import { CandleColorId, PlatformSurface } from '../types/devotional';
import { CANDLE_VARIATIONS } from '../data/candles';

interface CandleCanvasProps {
  color: CandleColorId;
  surface: PlatformSurface;
  isLit: boolean;
  breathPacer: boolean;
  burnProgress: number; // 0 (fresh) to 1 (consumed)
  remainingSeconds: number;
  onIgniteOrExtinguish: () => void;
}

interface SmokeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

interface WaxDrip {
  offsetX: number;
  width: number;
  maxLen: number;
  threshold: number;
  curve: number;
}

const WAX_DRIPS: WaxDrip[] = [
  { offsetX: -17, width: 4.2, maxLen: 48, threshold: 0.06, curve: -1.6 },
  { offsetX: 12, width: 3.6, maxLen: 36, threshold: 0.2, curve: 1.4 },
  { offsetX: -5, width: 3.0, maxLen: 28, threshold: 0.42, curve: -0.9 },
  { offsetX: 19, width: 4.0, maxLen: 54, threshold: 0.6, curve: 1.8 },
];

export const CandleCanvas: React.FC<CandleCanvasProps> = ({
  color,
  surface,
  isLit,
  breathPacer,
  burnProgress,
  remainingSeconds,
  onIgniteOrExtinguish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const grainPatternRef = useRef<CanvasPattern | null>(null);

  const stateRef = useRef({
    color,
    surface,
    isLit,
    breathPacer,
    burnProgress,
    remainingSeconds,
    ignition: isLit ? 1 : 0,
    prevLit: isLit,
    emberGlow: 0,
    windTarget: 0,
    windCurrent: 0,
    tiltWind: 0,
    dragMatch: {
      active: false,
      x: 0,
      y: 0,
      startX: 0,
      startY: 0,
      moved: false,
    },
    smoke: [] as SmokeParticle[],
    motes: [] as DustMote[],
  });

  useEffect(() => {
    const s = stateRef.current;
    if (s.prevLit && !isLit) {
      s.emberGlow = 1;
      const canvas = canvasRef.current;
      const w = canvas ? canvas.clientWidth : 400;
      const h = canvas ? canvas.clientHeight : 640;
      const { wickTopY } = getCandleGeometry(h, s.burnProgress);
      for (let i = 0; i < 28; i++) {
        s.smoke.push({
          x: w / 2 + (Math.random() - 0.5) * 2.5,
          y: wickTopY - 2 - i * 1.35,
          vx: (Math.random() - 0.5) * 0.25,
          vy: -0.55 - Math.random() * 0.65,
          radius: 2.0 + Math.random() * 4.5,
          alpha: 0.24 + Math.random() * 0.2,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }
    if (!s.prevLit && isLit) {
      s.ignition = 0;
      s.emberGlow = 0;
    }
    s.prevLit = isLit;
    s.color = color;
    s.surface = surface;
    s.isLit = isLit;
    s.breathPacer = breathPacer;
    s.burnProgress = burnProgress;
    s.remainingSeconds = remainingSeconds;
  }, [color, surface, isLit, breathPacer, burnProgress, remainingSeconds]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Pre-bake subtle organic wax/stone micro-grain once for zero per-frame overhead
    if (!grainPatternRef.current) {
      const grainCanvas = document.createElement('canvas');
      grainCanvas.width = 64;
      grainCanvas.height = 64;
      const gCtx = grainCanvas.getContext('2d');
      if (gCtx) {
        const img = gCtx.createImageData(64, 64);
        for (let i = 0; i < img.data.length; i += 4) {
          const v = Math.random() > 0.5 ? 255 : 0;
          img.data[i] = v;
          img.data[i + 1] = v;
          img.data[i + 2] = v;
          img.data[i + 3] = Math.floor(Math.random() * 11);
        }
        gCtx.putImageData(img, 0, 0);
        grainPatternRef.current = ctx.createPattern(grainCanvas, 'repeat');
      }
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (stateRef.current.motes.length === 0) {
      for (let i = 0; i < 16; i++) {
        stateRef.current.motes.push({
          x: Math.random(),
          y: Math.random(),
          vx: (Math.random() - 0.5) * 0.00018,
          vy: -0.00011 - Math.random() * 0.00018,
          size: 0.75 + Math.random() * 1.4,
          alpha: 0.1 + Math.random() * 0.24,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }

    let rafId = 0;
    let lastTime = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (typeof e.gamma === 'number') {
        const clamped = Math.max(-35, Math.min(35, e.gamma));
        stateRef.current.tiltWind = -(clamped / 35) * 7.5;
      }
    };
    window.addEventListener('deviceorientation', handleOrientation);

    const render = (now: number) => {
      // Throttle animation work when tab is hidden to save battery
      if (document.hidden) {
        lastTime = now;
        rafId = requestAnimationFrame(render);
        return;
      }

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now / 1000;

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const s = stateRef.current;

      if (s.isLit) {
        s.ignition = Math.min(1, s.ignition + dt * 0.56);
      } else {
        s.ignition = Math.max(0, s.ignition - dt * 5.0);
      }

      s.windTarget *= Math.pow(0.08, dt);
      const combinedWind = s.windTarget + s.tiltWind;
      s.windCurrent += (combinedWind - s.windCurrent) * Math.min(1, dt * 7.5);
      s.emberGlow = Math.max(0, s.emberGlow - dt * 0.28);

      ctx.clearRect(0, 0, w, h);

      const variation =
        CANDLE_VARIATIONS.find((v) => v.id === s.color) || CANDLE_VARIATIONS[0];
      const cx = w / 2;
      const { baseY, candleTopY, candleWidth, wickTopY } = getCandleGeometry(
        h,
        s.burnProgress,
      );

      const endTaper =
        s.isLit && s.remainingSeconds > 0 && s.remainingSeconds <= 12
          ? Math.max(0.28, s.remainingSeconds / 12)
          : 1;

      const motionScale = prefersReducedMotion ? 0.12 : 1;
      const flicker =
        1 +
        motionScale *
          (Math.sin(t * 6.7) * 0.032 +
            Math.sin(t * 14.1) * 0.02 +
            Math.cos(t * 23.3) * 0.014);
      const heightPulse =
        1 + motionScale * (Math.sin(t * 4.3) * 0.035 + Math.cos(t * 9.8) * 0.018);
      const sway =
        s.windCurrent +
        motionScale * (Math.sin(t * 1.9) * 2.1 + Math.sin(t * 5.1) * 0.85);

      const flameReveal = Math.max(0, Math.min(1, (s.ignition - 0.32) / 0.52));
      const roomGlow = Math.max(0, Math.min(1, (s.ignition - 0.45) / 0.55)) * endTaper;

      // Quiet Breath Pacer: 14s cycle (4s inhale -> 2s hold -> 6s exhale -> 2s rest)
      let breathMod = 1;
      if (s.breathPacer && roomGlow > 0.1) {
        const cycle = t % 14;
        if (cycle < 4) {
          breathMod = 0.84 + (cycle / 4) * 0.32;
        } else if (cycle < 6) {
          breathMod = 1.16;
        } else if (cycle < 12) {
          breathMod = 1.16 - ((cycle - 6) / 6) * 0.32;
        } else {
          breathMod = 0.84;
        }
      }

      // 1. Multi-octave Volumetric Room Illumination
      if (roomGlow > 0.01) {
        const bloomR = Math.max(w, h) * 0.68 * flicker * breathMod;
        const bloom = ctx.createRadialGradient(
          cx + sway * 0.35,
          wickTopY - 24,
          2,
          cx,
          wickTopY - 8,
          bloomR,
        );
        bloom.addColorStop(0, `rgba(255, 218, 148, ${0.28 * roomGlow * breathMod})`);
        bloom.addColorStop(0.22, variation.ambientTint.replace(/[\d.]+\)$/, `${0.22 * roomGlow})`));
        bloom.addColorStop(0.55, `rgba(88, 44, 12, ${0.09 * roomGlow})`);
        bloom.addColorStop(1, 'rgba(8, 7, 6, 0)');
        ctx.fillStyle = bloom;
        ctx.fillRect(0, 0, w, h);
      }

      // 2. Physical Platform (Stone or Aged Wood) + Soft Umbra/Penumbra Shadow
      drawPlatform(
        ctx,
        cx,
        baseY,
        w,
        s.surface,
        roomGlow,
        candleWidth,
        grainPatternRef.current,
      );

      // 3. Photorealistic 3D Cylindrical Wax Body + Subsurface Glow + Molten Pool + Drips
      drawTallCandle(
        ctx,
        cx,
        baseY,
        candleTopY,
        candleWidth,
        variation,
        s.burnProgress,
        roomGlow,
        flicker,
        grainPatternRef.current,
      );

      // 4. Curved Braided Wick + Glowing Junction Ember
      const wickBaseX = cx;
      const wickBaseY = candleTopY + 3;
      const wickTipX = cx + 1.2;
      const wickTipY = wickTopY;

      ctx.save();
      ctx.strokeStyle = '#19130E';
      ctx.lineWidth = 2.3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(wickBaseX, wickBaseY);
      ctx.quadraticCurveTo(cx + 2.1, (wickBaseY + wickTipY) / 2, wickTipX, wickTipY);
      ctx.stroke();

      // Glowing orange ember right at the charred wick tip while burning or just extinguished
      const activeEmber = s.isLit ? flameReveal * 0.85 : s.emberGlow;
      if (activeEmber > 0.02) {
        const ember = ctx.createRadialGradient(wickTipX, wickTipY, 0.3, wickTipX, wickTipY, 5.5);
        ember.addColorStop(0, `rgba(255, 165, 68, ${activeEmber})`);
        ember.addColorStop(0.5, `rgba(255, 84, 18, ${activeEmber * 0.55})`);
        ember.addColorStop(1, 'rgba(255, 40, 5, 0)');
        ctx.fillStyle = ember;
        ctx.beginPath();
        ctx.arc(wickTipX, wickTipY, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Stage 1-2 Ignition: Wooden matchstick gliding in, lighting wick, and withdrawing
      if (s.isLit && s.ignition > 0.01 && s.ignition < 0.62) {
        const approach = Math.min(1, s.ignition / 0.32);
        const retreat = s.ignition > 0.36 ? (s.ignition - 0.36) / 0.26 : 0;
        const alpha = s.ignition < 0.12 ? s.ignition / 0.12 : Math.max(0, 1 - retreat);

        const headX = wickTipX + (1 - approach) * 44 + retreat * 36;
        const headY = wickTipY - (1 - approach) * 16 - retreat * 10;

        ctx.save();
        ctx.globalAlpha = alpha;
        // Slender wooden matchstick
        ctx.strokeStyle = '#8E6A47';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(headX, headY);
        ctx.lineTo(headX + 56, headY + 18);
        ctx.stroke();

        // Charred match head
        ctx.fillStyle = '#2B1B15';
        ctx.beginPath();
        ctx.arc(headX, headY, 2.8, 0, Math.PI * 2);
        ctx.fill();

        // Match flame
        const matchGlow = ctx.createRadialGradient(headX, headY - 5, 1, headX, headY - 5, 16);
        matchGlow.addColorStop(0, 'rgba(255, 240, 185, 0.96)');
        matchGlow.addColorStop(0.45, 'rgba(255, 150, 48, 0.6)');
        matchGlow.addColorStop(1, 'rgba(255, 100, 20, 0)');
        ctx.fillStyle = matchGlow;
        ctx.beginPath();
        ctx.arc(headX, headY - 5, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // 5. Additive-Blended Multi-Zone Flame (Blue Base + Golden Plume + Luminous Core)
      if (flameReveal > 0.01) {
        const scale = flameReveal * endTaper * flicker;
        drawFlame(ctx, wickTipX, wickTipY + 1, scale, heightPulse, sway);
      }

      // 6. Subtle Atmospheric Dust Motes
      if (roomGlow > 0.15) {
        s.motes.forEach((m) => {
          m.x += m.vx + Math.sin(t + m.phase) * 0.00007;
          m.y += m.vy;
          if (m.y < 0.05) {
            m.y = 0.84;
            m.x = 0.25 + Math.random() * 0.5;
          }
          const mx = m.x * w;
          const my = m.y * h;
          const dist = Math.hypot(mx - cx, my - (wickTipY - 26));
          const proximity = Math.max(0, 1 - dist / (Math.min(w, h) * 0.42));
          if (proximity > 0.05) {
            ctx.fillStyle = `rgba(255, 224, 170, ${m.alpha * proximity * roomGlow})`;
            ctx.beginPath();
            ctx.arc(mx, my, m.size, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      }

      // 7. Rising Smoke Wisps after Extinguish
      if (s.smoke.length > 0) {
        for (let i = s.smoke.length - 1; i >= 0; i--) {
          const p = s.smoke[i];
          p.x += p.vx + Math.sin(t * 2.3 + p.phase) * 0.3 + s.windCurrent * 0.05;
          p.y += p.vy;
          p.radius += 0.065;
          p.alpha -= dt * 0.13;
          if (p.alpha <= 0) {
            s.smoke.splice(i, 1);
            continue;
          }
          const sg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius);
          sg.addColorStop(0, `rgba(218, 212, 202, ${p.alpha})`);
          sg.addColorStop(1, 'rgba(218, 212, 202, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 8. Interactive Swipe-to-Light Matchstick when dragging while unlit
      if (!s.isLit && s.dragMatch.active && s.dragMatch.moved) {
        const mx = s.dragMatch.x;
        const my = s.dragMatch.y;
        ctx.save();
        ctx.strokeStyle = '#8E6A47';
        ctx.lineWidth = 3.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(mx + 58, my + 20);
        ctx.stroke();

        ctx.fillStyle = '#2B1B15';
        ctx.beginPath();
        ctx.arc(mx, my, 2.8, 0, Math.PI * 2);
        ctx.fill();

        const mg = ctx.createRadialGradient(mx, my - 5, 1, mx, my - 5, 18);
        mg.addColorStop(0, 'rgba(255, 242, 190, 0.98)');
        mg.addColorStop(0.45, 'rgba(255, 152, 46, 0.65)');
        mg.addColorStop(1, 'rgba(255, 100, 20, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mx, my - 5, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (stateRef.current.isLit) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    stateRef.current.dragMatch = {
      active: true,
      x,
      y,
      startX: x,
      startY: y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!stateRef.current.isLit) {
      const dm = stateRef.current.dragMatch;
      if (!dm.active) return;
      dm.x = e.clientX - rect.left;
      dm.y = e.clientY - rect.top;
      if (Math.hypot(dm.x - dm.startX, dm.y - dm.startY) > 12) {
        dm.moved = true;
      }
      if (dm.moved) {
        const { wickTopY } = getCandleGeometry(rect.height, stateRef.current.burnProgress);
        const distToWick = Math.hypot(dm.x - rect.width / 2, dm.y - wickTopY);
        if (distToWick < 46) {
          dm.active = false;
          dm.moved = false;
          onIgniteOrExtinguish();
        }
      }
      return;
    }

    const relX = e.clientX - rect.left - rect.width / 2;
    const relY = e.clientY - rect.top - rect.height * 0.42;
    const dist = Math.hypot(relX, relY);
    if (dist < 160) {
      const influence = (1 - dist / 160) * 12;
      stateRef.current.windTarget = (relX >= 0 ? -1 : 1) * influence;
    }
  };

  const handlePointerUp = () => {
    stateRef.current.dragMatch.active = false;
    stateRef.current.dragMatch.moved = false;
  };

  return (
    <canvas
      ref={canvasRef}
      onClick={() => {
        if (!stateRef.current.dragMatch.moved) {
          onIgniteOrExtinguish();
        }
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      role="button"
      tabIndex={0}
      aria-label={isLit ? 'Candle canvas, click to extinguish' : 'Candle canvas, click to light'}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onIgniteOrExtinguish();
        }
      }}
      className="candle-canvas"
    />
  );
};

function getCandleGeometry(canvasHeight: number, burnProgress: number) {
  const baseY = canvasHeight * 0.58;
  const maxCandleHeight = Math.min(220, Math.max(140, canvasHeight * 0.30));
  const minCandleHeight = 42;
  const clamped = Math.max(0, Math.min(1, burnProgress));
  const currentHeight = maxCandleHeight - clamped * (maxCandleHeight - minCandleHeight);
  const candleTopY = baseY - currentHeight;
  const candleWidth = 50;
  const wickTopY = candleTopY - 11;
  return { baseY, candleTopY, candleWidth, wickTopY };
}

function drawPlatform(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  canvasWidth: number,
  surface: PlatformSurface,
  roomGlow: number,
  candleWidth: number,
  grainPattern: CanvasPattern | null,
): void {
  ctx.save();
  const platformW = Math.min(canvasWidth * 0.84, 440);
  const platformY = baseY + 2;

  const platGrad = ctx.createRadialGradient(
    cx,
    platformY,
    8,
    cx,
    platformY + 12,
    platformW * 0.55,
  );
  if (surface === 'stone') {
    platGrad.addColorStop(0, `rgba(56, 49, 44, ${0.78 + roomGlow * 0.22})`);
    platGrad.addColorStop(0.55, '#1D1A18');
    platGrad.addColorStop(1, 'rgba(8, 7, 6, 0)');
  } else {
    platGrad.addColorStop(0, `rgba(72, 48, 30, ${0.8 + roomGlow * 0.2})`);
    platGrad.addColorStop(0.55, '#21160F');
    platGrad.addColorStop(1, 'rgba(8, 7, 6, 0)');
  }

  ctx.fillStyle = platGrad;
  ctx.beginPath();
  ctx.ellipse(cx, platformY + 6, platformW / 2, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  if (grainPattern) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, platformY + 6, platformW * 0.45, 22, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = grainPattern;
    ctx.fillRect(cx - platformW / 2, platformY - 20, platformW, 54);
    ctx.restore();
  }

  // Warm candlelight reflection on platform
  if (roomGlow > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const refl = ctx.createRadialGradient(cx, platformY + 4, 4, cx, platformY + 4, 145);
    refl.addColorStop(0, `rgba(255, 194, 96, ${0.24 * roomGlow})`);
    refl.addColorStop(1, 'rgba(255, 194, 96, 0)');
    ctx.fillStyle = refl;
    ctx.beginPath();
    ctx.ellipse(cx, platformY + 4, 145, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Soft penumbra + dark umbra contact shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 3, candleWidth * 0.85, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 2, candleWidth * 0.56, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawTallCandle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  topY: number,
  width: number,
  variation: (typeof CANDLE_VARIATIONS)[number],
  burnProgress: number,
  roomGlow: number,
  flicker: number,
  grainPattern: CanvasPattern | null,
): void {
  ctx.save();
  const halfW = width / 2;
  const height = Math.max(20, baseY - topY);

  // Cooled wax pooling softly around the base on longer burns
  if (burnProgress > 0.32) {
    const basePoolAlpha = Math.min(0.65, (burnProgress - 0.32) * 0.95);
    ctx.save();
    ctx.globalAlpha = basePoolAlpha;
    ctx.fillStyle = variation.waxMid;
    ctx.beginPath();
    ctx.ellipse(cx - 2, baseY + 1.5, halfW * 1.24, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = variation.waxHighlight;
    ctx.beginPath();
    ctx.ellipse(cx + 3, baseY + 1, halfW * 1.08, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Organic scalloped rim depth increases as the candle melts
  const meltDepth = Math.min(1, burnProgress * 1.8);
  const leftDip = 2.5 * meltDepth;
  const rightDip = 3.2 * meltDepth;
  const centerDip = 4.2 * meltDepth;

  // 3D Cylindrical Wax Body with uneven melted top silhouette
  const bodyGrad = ctx.createLinearGradient(cx - halfW, topY, cx + halfW, topY);
  bodyGrad.addColorStop(0, variation.waxShadow);
  bodyGrad.addColorStop(0.18, variation.waxMid);
  bodyGrad.addColorStop(0.44, variation.waxHighlight);
  bodyGrad.addColorStop(0.74, variation.waxMid);
  bodyGrad.addColorStop(0.94, variation.waxShadow);
  bodyGrad.addColorStop(1, variation.waxMid);

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(cx - halfW, topY + 5 + leftDip);
  ctx.bezierCurveTo(
    cx - halfW * 0.45,
    topY + 2 + centerDip * 0.6,
    cx + halfW * 0.45,
    topY + 3 + centerDip,
    cx + halfW,
    topY + 5 + rightDip,
  );
  ctx.lineTo(cx + halfW, baseY - 3);
  ctx.quadraticCurveTo(cx, baseY + 5.5, cx - halfW, baseY - 3);
  ctx.closePath();
  ctx.fill();

  // Subtle wax micro-grain
  if (grainPattern) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = grainPattern;
    ctx.fillRect(cx - halfW, topY, width, height + 6);
    ctx.restore();
  }

  // Subsurface wax translucency penetrating upper wax wall when lit
  if (roomGlow > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const subH = Math.min(height, 92);
    const subGrad = ctx.createRadialGradient(
      cx,
      topY + 8,
      3,
      cx,
      topY + 26,
      subH,
    );
    subGrad.addColorStop(0, variation.subsurfaceGlow);
    subGrad.addColorStop(0.55, variation.ambientTint);
    subGrad.addColorStop(1, 'rgba(255, 175, 80, 0)');
    ctx.globalAlpha = roomGlow * (0.92 + (flicker - 1) * 0.9);
    ctx.fillStyle = subGrad;
    ctx.fillRect(cx - halfW, topY + 2, width, subH);
    ctx.restore();
  }

  // Uneven melted wax rim crown
  const rimY = topY + 5 + centerDip * 0.55;
  ctx.fillStyle = variation.waxMid;
  ctx.beginPath();
  ctx.ellipse(cx, rimY, halfW, 6.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sunken liquid molten-wax crater
  const craterY = rimY + 1.2 + meltDepth * 1.4;
  const poolGrad = ctx.createRadialGradient(cx, craterY, 1, cx, craterY, halfW - 2.5);
  if (roomGlow > 0.04) {
    poolGrad.addColorStop(0, '#FFF5D6');
    poolGrad.addColorStop(0.32, variation.waxPool);
    poolGrad.addColorStop(0.78, variation.waxMid);
    poolGrad.addColorStop(1, variation.waxShadow);
  } else {
    poolGrad.addColorStop(0, variation.waxMid);
    poolGrad.addColorStop(1, variation.waxShadow);
  }
  ctx.fillStyle = poolGrad;
  ctx.beginPath();
  ctx.ellipse(cx, craterY, halfW - 3.0, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glossy meniscus reflection ring inside the liquid wax pool when lit
  if (roomGlow > 0.08) {
    ctx.strokeStyle = `rgba(255, 240, 195, ${0.42 * roomGlow * flicker})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(cx, craterY + 0.3, halfW - 5.2, 3.3, 0, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  // Organic wax drips spilling over rim notches with warm top sheen
  WAX_DRIPS.forEach((drip) => {
    if (burnProgress > drip.threshold) {
      const progress = Math.min(1, (burnProgress - drip.threshold) / 0.32);
      const len = Math.min(height - 10, 5 + progress * drip.maxLen);
      if (len > 4) {
        const dx = cx + drip.offsetX;
        const startY = rimY + 1.5;
        const tipX = dx + drip.curve * progress;
        const tipY = startY + len;

        // Soft cast shadow under the drip ridge
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.lineWidth = drip.width + 1.1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(dx + 0.7, startY + 1);
        ctx.quadraticCurveTo(
          dx + drip.curve * 0.4 + 0.7,
          startY + len * 0.55 + 1,
          tipX + 0.7,
          tipY + 1,
        );
        ctx.stroke();

        // Translucent drip body
        const dripGrad = ctx.createLinearGradient(dx, startY, tipX, tipY);
        dripGrad.addColorStop(0, roomGlow > 0.1 ? variation.waxPool : variation.waxHighlight);
        dripGrad.addColorStop(0.5, variation.waxHighlight);
        dripGrad.addColorStop(1, variation.waxMid);

        ctx.strokeStyle = dripGrad;
        ctx.lineWidth = drip.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(dx, startY);
        ctx.quadraticCurveTo(dx + drip.curve * 0.4, startY + len * 0.55, tipX, tipY);
        ctx.stroke();

        // Rounded wax bead at drip tip
        ctx.fillStyle = variation.waxHighlight;
        ctx.beginPath();
        ctx.arc(tipX, tipY, drip.width * 0.64, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  ctx.restore();
}

function drawFlame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  heightPulse: number,
  sway: number,
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  const flameHeight = 58 * scale * heightPulse;
  const flameWidth = 13.5 * scale;
  const tipX = x + sway;
  const tipY = y - flameHeight;

  // 1. Soft atmospheric flame halo
  const halo = ctx.createRadialGradient(
    x + sway * 0.35,
    y - flameHeight * 0.42,
    2,
    x + sway * 0.35,
    y - flameHeight * 0.42,
    flameHeight * 1.05,
  );
  halo.addColorStop(0, 'rgba(255, 176, 62, 0.36)');
  halo.addColorStop(0.45, 'rgba(240, 110, 22, 0.13)');
  halo.addColorStop(1, 'rgba(240, 110, 22, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x + sway * 0.35, y - flameHeight * 0.42, flameHeight * 1.05, 0, Math.PI * 2);
  ctx.fill();

  // 2. Yellow-orange outer plume
  const bodyGrad = ctx.createLinearGradient(x, y, tipX, tipY);
  bodyGrad.addColorStop(0, 'rgba(255, 116, 20, 0.78)');
  bodyGrad.addColorStop(0.38, 'rgba(255, 188, 64, 0.92)');
  bodyGrad.addColorStop(0.82, 'rgba(255, 238, 172, 0.84)');
  bodyGrad.addColorStop(1, 'rgba(255, 250, 232, 0.14)');

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(x, y + 1);
  ctx.bezierCurveTo(
    x - flameWidth * 1.15,
    y - flameHeight * 0.22,
    x - flameWidth * 0.68 + sway * 0.4,
    y - flameHeight * 0.66,
    tipX,
    tipY,
  );
  ctx.bezierCurveTo(
    x + flameWidth * 0.68 + sway * 0.4,
    y - flameHeight * 0.66,
    x + flameWidth * 1.15,
    y - flameHeight * 0.22,
    x,
    y + 1,
  );
  ctx.fill();

  // 3. Incandescent inner core
  const coreH = flameHeight * 0.56;
  const coreW = flameWidth * 0.46;
  const coreGrad = ctx.createLinearGradient(x, y - 2, x + sway * 0.3, y - coreH);
  coreGrad.addColorStop(0, 'rgba(255, 248, 220, 0.92)');
  coreGrad.addColorStop(1, 'rgba(255, 232, 165, 0.12)');

  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.moveTo(x, y - 1);
  ctx.bezierCurveTo(
    x - coreW * 1.1,
    y - coreH * 0.28,
    x - coreW * 0.65 + sway * 0.2,
    y - coreH * 0.72,
    x + sway * 0.35,
    y - coreH,
  );
  ctx.bezierCurveTo(
    x + coreW * 0.65 + sway * 0.2,
    y - coreH * 0.72,
    x + coreW * 1.1,
    y - coreH * 0.28,
    x,
    y - 1,
  );
  ctx.fill();

  // 4. Luminous blue-violet oxygen cup at flame base
  const blueGrad = ctx.createRadialGradient(x, y - 2, 1, x, y - 3, flameWidth * 0.68);
  blueGrad.addColorStop(0, 'rgba(64, 128, 255, 0.85)');
  blueGrad.addColorStop(0.55, 'rgba(72, 132, 255, 0.32)');
  blueGrad.addColorStop(1, 'rgba(72, 132, 255, 0)');
  ctx.fillStyle = blueGrad;
  ctx.beginPath();
  ctx.ellipse(x, y - 2.5, flameWidth * 0.55, 6.8 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
