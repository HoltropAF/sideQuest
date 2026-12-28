// Own-made canvas effects: confetti, hearts, fireworks and snow. No library.
// Each draws on one overlay that lets every tap through and is removed when done.
import { funPrefs, motionOn } from "./prefs";

type Shape = "rect" | "heart" | "dot" | "flake";
type Particle = { x: number; y: number; vx: number; vy: number; size: number; turn: number; spin: number; colour: string; shape: Shape; life: number };

const palette = ["#e9b949", "#e2574c", "#3f9d6c", "#4f8fd6", "#b565c9", "#f08a3c"];
const rand = (min: number, max: number) => min + Math.random() * (max - min);

function overlay() {
  const canvas = document.createElement("canvas");
  canvas.className = "fun-canvas";
  canvas.setAttribute("aria-hidden", "true");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);
  return { canvas, ctx: canvas.getContext("2d") };
}

function heart(ctx: CanvasRenderingContext2D, size: number) {
  ctx.beginPath();
  ctx.moveTo(0, size * 0.35);
  ctx.bezierCurveTo(-size, -size * 0.3, -size * 0.4, -size, 0, -size * 0.4);
  ctx.bezierCurveTo(size * 0.4, -size, size, -size * 0.3, 0, size * 0.35);
  ctx.fill();
}

function draw(ctx: CanvasRenderingContext2D, p: Particle) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.turn);
  ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
  ctx.fillStyle = p.colour;
  if (p.shape === "heart") heart(ctx, p.size);
  else if (p.shape === "rect") ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
  else { ctx.beginPath(); ctx.arc(0, 0, p.size / (p.shape === "flake" ? 2.4 : 3), 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

// Runs until every particle has faded, or after a time limit, then removes the canvas.
function play(make: (width: number, height: number) => Particle[], gravity: number, seconds: number, fade: number) {
  const { canvas, ctx } = overlay();
  if (!ctx) { canvas.remove(); return; }
  const particles = make(canvas.width, canvas.height);
  const end = performance.now() + seconds * 1000;
  const frame = (now: number) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = 0;
    for (const p of particles) {
      p.vy += gravity;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.turn += p.spin;
      p.life -= fade;
      if (p.life > 0 && p.y < canvas.height + 30) { draw(ctx, p); alive += 1; }
    }
    if (alive && now < end && !document.hidden) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}

const allowed = () => { const prefs = funPrefs(); return prefs.celebrations && motionOn(prefs); };

export function confetti(big = false) {
  if (!allowed()) return;
  play((width, height) => Array.from({ length: big ? 150 : 80 }, () => ({
    x: width / 2 + rand(-40, 40), y: height * 0.55, vx: rand(-7, 7), vy: rand(-15, -6), size: rand(7, 12), turn: rand(0, 6), spin: rand(-0.3, 0.3),
    colour: palette[Math.floor(rand(0, palette.length))], shape: "rect" as Shape, life: 1,
  })), 0.32, 3.2, 0.007);
}

export function hearts() {
  if (!allowed()) return;
  play((width, height) => Array.from({ length: 28 }, () => ({
    x: rand(width * 0.1, width * 0.9), y: height + 10, vx: rand(-0.6, 0.6), vy: rand(-7, -3.5), size: rand(9, 16), turn: rand(-0.4, 0.4), spin: rand(-0.02, 0.02),
    colour: ["#e2574c", "#f06b8a", "#ff9bb0"][Math.floor(rand(0, 3))], shape: "heart" as Shape, life: 1,
  })), -0.02, 3.5, 0.006);
}

export function fireworks() {
  if (!allowed()) return;
  play((width, height) => [0, 1, 2].flatMap(() => {
    const cx = rand(width * 0.2, width * 0.8), cy = rand(height * 0.15, height * 0.4), colour = palette[Math.floor(rand(0, palette.length))];
    return Array.from({ length: 36 }, (_, i) => {
      const angle = (i / 36) * Math.PI * 2, speed = rand(2, 5);
      return { x: cx, y: cy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, size: rand(5, 8), turn: 0, spin: 0, colour, shape: "dot" as Shape, life: 1 };
    });
  }), 0.05, 2.6, 0.012);
}

// Slow snow while the tab is shown. Returns what stops it.
export function snow(): () => void {
  const { canvas, ctx } = overlay();
  if (!ctx) { canvas.remove(); return () => {}; }
  const count = Math.round(Math.min(70, Math.max(24, (canvas.width * canvas.height) / 14000)));
  const flakes: Particle[] = Array.from({ length: count }, () => ({
    x: rand(0, canvas.width), y: rand(0, canvas.height), vx: rand(-0.25, 0.25), vy: rand(0.4, 1.1), size: rand(3, 7), turn: 0, spin: 0, colour: "#ffffff", shape: "flake", life: rand(0.45, 0.85),
  }));
  let frameId = 0;
  const frame = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const f of flakes) {
      f.x += f.vx + Math.sin((f.y + f.size * 40) / 60) * 0.25;
      f.y += f.vy;
      if (f.y > canvas.height + 8) { f.y = -8; f.x = rand(0, canvas.width); }
      draw(ctx, f);
    }
    frameId = requestAnimationFrame(frame);
  };
  const visible = () => { cancelAnimationFrame(frameId); if (!document.hidden) frameId = requestAnimationFrame(frame); };
  const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
  document.addEventListener("visibilitychange", visible);
  window.addEventListener("resize", resize);
  visible();
  return () => {
    cancelAnimationFrame(frameId);
    document.removeEventListener("visibilitychange", visible);
    window.removeEventListener("resize", resize);
    canvas.remove();
  };
}
