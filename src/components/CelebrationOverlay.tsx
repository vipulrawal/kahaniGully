import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Star, Trophy } from "lucide-react";

export interface CelebrationEvent {
  id: number;
  stars: number;
  title: string;
  subtitle: string;
  intensity: "mini" | "grand";
}

interface CelebrationOverlayProps {
  event: CelebrationEvent | null;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  shape: "rect" | "circle" | "star";
  alpha: number;
}

const CONFETTI_COLORS = [
  "#F59E0B", // Marigold gold
  "#EA580C", // Warm saffron
  "#10B981", // Emerald
  "#2563EB", // Peacock blue
  "#FBBF24", // Bright lantern gold
  "#EC4899", // Festive rose
];

function drawStarShape(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const outerAngle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    const innerAngle = outerAngle + Math.PI / 5;
    const ox = Math.cos(outerAngle) * r;
    const oy = Math.sin(outerAngle) * r;
    const ix = Math.cos(innerAngle) * (r * 0.45);
    const iy = Math.sin(innerAngle) * (r * 0.45);
    if (i === 0) ctx.moveTo(ox, oy);
    else ctx.lineTo(ox, oy);
    ctx.lineTo(ix, iy);
  }
  ctx.closePath();
  ctx.fill();
}

export function CelebrationOverlay({ event }: CelebrationOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!event || prefersReducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = event.intensity === "grand" ? 115 : 52;
    const particles: ConfettiParticle[] = [];

    for (let i = 0; i < count; i++) {
      // Launch from dual side cannons on grand celebrations, or top-center burst on mini
      const fromLeft = i % 2 === 0;
      const isGrand = event.intensity === "grand";
      const startX = isGrand
        ? fromLeft
          ? width * 0.14 + Math.random() * 40
          : width * 0.86 - Math.random() * 40
        : width * 0.5 + (Math.random() - 0.5) * Math.min(260, width * 0.4);
      const startY = isGrand ? height * 0.55 + (Math.random() - 0.5) * 80 : height * 0.24;

      const angle = isGrand
        ? fromLeft
          ? -Math.PI / 3 + (Math.random() - 0.5) * 0.8
          : (-2 * Math.PI) / 3 + (Math.random() - 0.5) * 0.8
        : -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const speed = (isGrand ? 9 : 6.5) + Math.random() * (isGrand ? 8 : 6);

      const shapes: ConfettiParticle["shape"][] = ["rect", "rect", "star", "circle"];
      particles.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.5,
        size: 6 + Math.random() * 6,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.22,
        shape: shapes[i % shapes.length],
        alpha: 1,
      });
    }

    let rafId = 0;
    const startTime = performance.now();
    const durationMs = event.intensity === "grand" ? 2900 : 2100;

    const render = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, width, height);

      const fadeStart = durationMs * 0.65;
      let anyVisible = false;

      for (const p of particles) {
        p.vy += 0.24; // gravity
        p.vx *= 0.992; // gentle air drag
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vRot;

        if (elapsed > fadeStart) {
          p.alpha = Math.max(0, 1 - (elapsed - fadeStart) / (durationMs - fadeStart));
        }
        if (p.alpha > 0.01 && p.y < height + 40) {
          anyVisible = true;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;

          if (p.shape === "star") {
            drawStarShape(ctx, p.size * 0.85);
          } else if (p.shape === "circle") {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.65);
          }
          ctx.restore();
        }
      }

      if (elapsed < durationMs && anyVisible) {
        rafId = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [event, prefersReducedMotion]);

  return (
    <>
      {/* Pointer-events-none Confetti Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 w-full h-full"
      />

      {/* Spring-Animated Star Reward Celebration Card */}
      <div className="pointer-events-none fixed top-20 inset-x-0 z-50 flex justify-center px-4">
        <AnimatePresence mode="wait">
          {event && (
            <motion.div
              key={event.id}
              role="status"
              aria-live="polite"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -28, scale: 0.82 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -18, scale: 0.92 }}
              transition={{ type: "spring", stiffness: 380, damping: 22, mass: 0.85 }}
              className="max-w-md w-full rounded-2xl bg-white/95 dark:bg-[#131B31]/95 backdrop-blur-md border border-amber-400/70 dark:border-amber-500/60 shadow-xl shadow-amber-900/10 px-5 py-4 flex items-center gap-4"
            >
              <motion.div
                initial={prefersReducedMotion ? false : { rotate: -24, scale: 0.5 }}
                animate={prefersReducedMotion ? undefined : { rotate: [0, -10, 10, 0], scale: 1 }}
                transition={{ type: "spring", stiffness: 420, damping: 14, delay: 0.06 }}
                className="w-12 h-12 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0 shadow-sm"
              >
                {event.intensity === "grand" ? (
                  <Trophy className="w-6 h-6" />
                ) : (
                  <Star className="w-6 h-6 fill-current" />
                )}
              </motion.div>

              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-xs font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                  +{event.stars} {event.stars === 1 ? "Habit Star" : "Habit Stars"}
                </p>
                <p className="text-base font-display font-extrabold text-slate-900 dark:text-white leading-tight truncate">
                  {event.title}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1">{event.subtitle}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
