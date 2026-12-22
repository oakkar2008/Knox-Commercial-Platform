import { useEffect, useRef } from 'react';

interface InteractiveCanvasProps {
  enabled?: boolean;
}

interface NodePoint {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

interface TrailPoint {
  x: number;
  y: number;
  alpha: number;
  radius: number;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  alpha: number;
}

/**
 * Interactive cursor/touch-reactive live canvas background for the Knox Home page.
 * Moving or dragging across the surface creates fluid silver light trails,
 * soft ripple waves, and subtle magnetic connections between floating nodes.
 */
export function InteractiveCanvas({ enabled = true }: InteractiveCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId = 0;

    const pointer = {
      x: -9999,
      y: -9999,
      active: false,
      down: false,
    };

    const nodes: NodePoint[] = [];
    const trails: TrailPoint[] = [];
    const ripples: Ripple[] = [];

    function initNodes() {
      nodes.length = 0;
      const count = Math.max(24, Math.min(58, Math.floor((width * height) / 14000)));
      for (let i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.45,
          vy: (Math.random() - 0.5) * 0.45,
          radius: 1.4 + Math.random() * 1.8,
        });
      }
    }

    function resize() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      initNodes();
    }

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    function addTrail(x: number, y: number, boost = false) {
      trails.push({
        x,
        y,
        alpha: boost ? 0.55 : 0.34,
        radius: boost ? 36 : 22,
      });
      if (trails.length > 44) trails.shift();
    }

    function addRipple(x: number, y: number) {
      ripples.push({ x, y, radius: 6, alpha: 0.55 });
      if (ripples.length > 10) ripples.shift();
    }

    function onPointerMove(e: PointerEvent) {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;

      if (!inside) {
        pointer.active = false;
        return;
      }

      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
      addTrail(pointer.x, pointer.y, pointer.down);
      if (pointer.down && Math.random() < 0.32) {
        addRipple(pointer.x, pointer.y);
      }
    }

    function onPointerDown(e: PointerEvent) {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        pointer.down = true;
        pointer.x = e.clientX - rect.left;
        pointer.y = e.clientY - rect.top;
        pointer.active = true;
        addRipple(pointer.x, pointer.y);
      }
    }

    function onPointerUp() {
      pointer.down = false;
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });

    function render() {
      if (!ctx) return;

      // Deep graphite studio gradient base
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, '#17191f');
      bg.addColorStop(0.55, '#111217');
      bg.addColorStop(1, '#1c1f28');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Soft ambient spotlight following pointer
      if (pointer.active && enabled) {
        const glow = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          8,
          pointer.x,
          pointer.y,
          240
        );
        glow.addColorStop(0, 'rgba(226, 232, 240, 0.17)');
        glow.addColorStop(0.5, 'rgba(148, 163, 184, 0.06)');
        glow.addColorStop(1, 'rgba(17, 18, 23, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
      }

      // Fluid drag/move trails
      for (let i = trails.length - 1; i >= 0; i--) {
        const t = trails[i];
        t.alpha *= 0.94;
        t.radius *= 1.018;
        if (t.alpha < 0.015) {
          trails.splice(i, 1);
          continue;
        }
        const rg = ctx.createRadialGradient(t.x, t.y, 0, t.x, t.y, t.radius);
        rg.addColorStop(0, `rgba(241, 245, 249, ${t.alpha})`);
        rg.addColorStop(1, 'rgba(241, 245, 249, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Expanding tactile ripple rings on click/drag
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += 2.6;
        r.alpha *= 0.955;
        if (r.alpha < 0.02) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(226, 232, 240, ${r.alpha})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Update & draw magnetic hardware nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (enabled) {
          n.x += n.vx;
          n.y += n.vy;

          if (n.x < 0 || n.x > width) n.vx *= -1;
          if (n.y < 0 || n.y > height) n.vy *= -1;

          if (pointer.active) {
            const dx = pointer.x - n.x;
            const dy = pointer.y - n.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 170 && dist > 1) {
              const pull = pointer.down ? 0.022 : 0.009;
              n.x += dx * pull;
              n.y += dy * pull;
            }
          }
        }

        ctx.fillStyle = 'rgba(226, 232, 240, 0.58)';
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fill();

        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const dist = Math.hypot(n.x - m.x, n.y - m.y);
          if (dist < 118) {
            const lineAlpha = (1 - dist / 118) * 0.18;
            ctx.strokeStyle = `rgba(203, 213, 225, ${lineAlpha})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.stroke();
          }
        }

        if (pointer.active) {
          const pDist = Math.hypot(pointer.x - n.x, pointer.y - n.y);
          if (pDist < 155) {
            const pAlpha = (1 - pDist / 155) * 0.36;
            ctx.strokeStyle = `rgba(248, 250, 252, ${pAlpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }

      if (enabled) {
        rafId = window.requestAnimationFrame(render);
      }
    }

    render();

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [enabled]);

  return <canvas ref={canvasRef} className="interactive-live-canvas" aria-hidden="true" />;
}
