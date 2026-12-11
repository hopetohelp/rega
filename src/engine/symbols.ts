/**
 * סמלים מצוירים בקוד — בלי דמויות אנשים. כל סמל ממורכז ב-(cx, cy), בגודל בסיס של כ-520 פיקסלים,
 * בצבע ההדגשה של הפלטה, עם תנועה עדינה לפי הזמן (להבות מרצדות, סיבוב איטי).
 */
import { ornament } from "./draw";
import type { Ctx, Palette } from "./types";

export const SYMBOLS = {
  rings: "טבעות זהב",
  candles: "נרות שבת",
  goblet: "גביע קידוש",
  menorah: "חנוכייה",
  shofar: "שופר",
  pomegranate: "רימון",
  star: "מגן דוד",
  sukkah: "סוכה",
  matzah: "מצה",
  flame: "מדורה",
  tree: "עץ",
  torah: "ספר תורה",
  crown: "כתר",
  cake: "עוגה",
  balloons: "בלונים",
  gift: "מתנה",
  house: "בית",
  sun: "זריחה",
  sprout: "נבט",
  medal: "מדליה",
  megaphone: "רמקול",
  tag: "תווית מבצע",
  book: "ספר פתוח",
  mask: "מסכה",
} as const;

export type SymbolId = keyof typeof SYMBOLS;
export const symbolByLabel = (label: string): SymbolId => (Object.entries(SYMBOLS).find(([, l]) => l === label)?.[0] as SymbolId) ?? "rings";

const TAU = Math.PI * 2;

function flameAt(c: Ctx, x: number, y: number, h: number, t: number, p: Palette, seed = 0) {
  const w = h * 0.42, f = 1 + 0.08 * Math.sin(t * 13 + seed * 2.3) + 0.05 * Math.sin(t * 7.1 + seed);
  c.save(); c.translate(x, y); c.scale(1, f);
  c.fillStyle = p.acc; c.globalAlpha *= 0.95;
  c.beginPath(); c.moveTo(0, -h); c.bezierCurveTo(w, -h * 0.45, w * 0.9, 0, 0, 0); c.bezierCurveTo(-w * 0.9, 0, -w, -h * 0.45, 0, -h); c.fill();
  c.globalAlpha *= 0.55; c.fillStyle = p.ink;
  c.beginPath(); c.moveTo(0, -h * 0.55); c.bezierCurveTo(w * 0.4, -h * 0.25, w * 0.35, 0, 0, 0); c.bezierCurveTo(-w * 0.35, 0, -w * 0.4, -h * 0.25, 0, -h * 0.55); c.fill();
  c.restore();
}

function glow(c: Ctx, x: number, y: number, r: number, p: Palette, a: number) {
  const n = parseInt(p.acc.slice(1), 16), rgb = `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();
}

const line = (c: Ctx, pts: number[]) => { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); };
const circle = (c: Ctx, x: number, y: number, r: number, fill = false) => { c.beginPath(); c.arc(x, y, r, 0, TAU); if (fill) c.fill(); else c.stroke(); };
const rect = (c: Ctx, x: number, y: number, w: number, h: number, r = 0) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };

const DRAW: Record<SymbolId, (c: Ctx, t: number, p: Palette) => void> = {
  rings: () => {},
  candles: (c, t, p) => {
    for (const x of [-90, 90]) {
      rect(c, x - 34, -60, 68, 260, 10); c.fill(); c.stroke();
      line(c, [x, -60, x, -82]);
      glow(c, x, -130, 150, p, 0.35); flameAt(c, x, -82, 110, t, p, x);
    }
    line(c, [-200, 210, 200, 210]);
  },
  goblet: (c) => {
    c.beginPath(); c.moveTo(-130, -200); c.lineTo(130, -200); c.quadraticCurveTo(120, 20, 0, 40); c.quadraticCurveTo(-120, 20, -130, -200); c.fill(); c.stroke();
    line(c, [0, 40, 0, 170]); line(c, [-110, 200, 110, 200]); c.beginPath(); c.ellipse(0, 190, 110, 22, 0, 0, TAU); c.stroke();
    line(c, [-90, -150, 90, -150]);
  },
  menorah: (c, t, p) => {
    line(c, [0, -150, 0, 200]); line(c, [-120, 230, 120, 230]); line(c, [-50, 200, 50, 200]);
    for (let i = 1; i <= 4; i++) {
      const r = i * 50;
      c.beginPath(); c.arc(0, -150, r, 0, Math.PI); c.stroke();
    }
    for (let i = -4; i <= 4; i++) {
      const x = i * 50, top = i === 0 ? -190 : -150;
      line(c, [x, top, x, top - 20]);
      glow(c, x, top - 60, 60, p, 0.3); flameAt(c, x, top - 20, 52, t, p, i);
    }
  },
  shofar: (c) => {
    c.lineWidth *= 1.6;
    c.beginPath(); c.moveTo(-230, 120); c.bezierCurveTo(-120, 200, 120, 160, 170, -40); c.stroke();
    c.lineWidth /= 1.6; c.lineWidth *= 4.5;
    c.beginPath(); c.moveTo(-60, 175); c.bezierCurveTo(60, 170, 150, 80, 175, -40); c.stroke();
    c.lineWidth /= 4.5;
    c.beginPath(); c.ellipse(190, -80, 60, 34, -1.2, 0, TAU); c.fill(); c.stroke();
  },
  pomegranate: (c) => {
    circle(c, 0, 30, 190, true); circle(c, 0, 30, 190);
    c.beginPath(); c.moveTo(-60, -150); c.lineTo(-40, -210); c.lineTo(-15, -165); c.lineTo(0, -225); c.lineTo(15, -165); c.lineTo(40, -210); c.lineTo(60, -150); c.stroke();
    for (const [x, y] of [[-60, 10], [0, -20], [60, 10], [-30, 70], [30, 70], [0, 120], [-90, 80], [90, 80]]) circle(c, x, y, 16);
  },
  star: (c, t) => {
    c.save(); c.rotate(Math.sin(t * 0.6) * 0.08);
    for (const k of [0, 1]) {
      c.beginPath();
      for (let i = 0; i < 3; i++) { const q = (i / 3) * TAU + k * Math.PI - Math.PI / 2; const x = Math.cos(q) * 230, y = Math.sin(q) * 230; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
      c.closePath(); c.stroke();
    }
    c.restore();
  },
  sukkah: (c) => {
    rect(c, -200, -120, 400, 320); c.stroke();
    for (let i = -3; i <= 3; i++) line(c, [i * 60 - 30, -170, i * 60 + 30, -120]);
    line(c, [-230, -125, 230, -125]);
    line(c, [-200, 40, 200, 40]);
    circle(c, -90, 100, 22, true); circle(c, 90, 100, 22, true);
  },
  matzah: (c) => {
    c.save(); c.rotate(-0.08); rect(c, -210, -170, 420, 340, 18); c.fill(); c.stroke();
    for (let r = -120; r <= 120; r += 60) for (let x = -160; x <= 160; x += 32) circle(c, x + ((r / 60) % 2) * 16, r, 5, true);
    c.restore();
  },
  flame: (c, t, p) => {
    glow(c, 0, -40, 330, p, 0.35);
    flameAt(c, 0, 140, 330, t, p, 1); flameAt(c, -100, 140, 200, t, p, 2); flameAt(c, 100, 140, 210, t, p, 3);
    line(c, [-200, 200, 200, 150]); line(c, [-200, 150, 200, 200]);
  },
  tree: (c, t) => {
    c.lineWidth *= 2; line(c, [0, 230, 0, 0]); line(c, [0, 60, -80, -20]); line(c, [0, 30, 90, -40]); c.lineWidth /= 2;
    for (const [x, y, r] of [[0, -110, 130], [-130, -40, 90], [130, -50, 95], [-60, -190, 80], [70, -190, 85]]) {
      c.save(); c.translate(x, y); c.rotate(Math.sin(t * 1.4 + x) * 0.04); circle(c, 0, 0, r, true); circle(c, 0, 0, r); c.restore();
    }
  },
  torah: (c) => {
    for (const x of [-140, 140]) { rect(c, x - 45, -200, 90, 400, 30); c.fill(); c.stroke(); line(c, [x, -250, x, -200]); line(c, [x, 200, x, 250]); }
    rect(c, -95, -150, 190, 300); c.stroke();
    for (let y = -110; y <= 110; y += 40) line(c, [-70, y, 70, y]);
  },
  crown: (c) => {
    c.beginPath(); c.moveTo(-220, 140); c.lineTo(-220, -100); c.lineTo(-110, 10); c.lineTo(0, -170); c.lineTo(110, 10); c.lineTo(220, -100); c.lineTo(220, 140); c.closePath(); c.fill(); c.stroke();
    line(c, [-220, 90, 220, 90]);
    for (const [x, y] of [[-220, -120], [0, -195], [220, -120]]) circle(c, x, y, 22, true);
  },
  cake: (c, t, p) => {
    rect(c, -210, 20, 420, 180, 16); c.fill(); c.stroke();
    rect(c, -150, -110, 300, 130, 14); c.fill(); c.stroke();
    c.beginPath(); for (let x = -210; x <= 210; x += 42) c.arc(x + 21, 20, 21, 0, Math.PI); c.stroke();
    for (const x of [-80, 0, 80]) { line(c, [x, -110, x, -170]); flameAt(c, x, -172, 56, t, p, x); }
  },
  balloons: (c, t) => {
    const b: [number, number, number][] = [[-120, -80, 110], [0, -150, 120], [120, -70, 105]];
    b.forEach(([x, y, r], i) => {
      const dy = Math.sin(t * 1.6 + i) * 14;
      c.beginPath(); c.ellipse(x, y + dy, r * 0.82, r, 0, 0, TAU); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(x, y + dy + r); c.quadraticCurveTo(x + 30, y + r + 120, 0, 240); c.stroke();
    });
  },
  gift: (c) => {
    rect(c, -200, -60, 400, 260, 10); c.fill(); c.stroke();
    rect(c, -225, -130, 450, 80, 10); c.fill(); c.stroke();
    line(c, [0, -130, 0, 200]);
    c.beginPath(); c.ellipse(-60, -165, 60, 32, 0.4, 0, TAU); c.stroke(); c.beginPath(); c.ellipse(60, -165, 60, 32, -0.4, 0, TAU); c.stroke();
  },
  house: (c, _t, p) => {
    c.beginPath(); c.moveTo(-240, -20); c.lineTo(0, -240); c.lineTo(240, -20); c.stroke();
    rect(c, -180, -40, 360, 250); c.fill(); c.stroke();
    rect(c, -45, 70, 90, 140, 8); c.stroke();
    rect(c, 70, 10, 70, 70); c.stroke();
    glow(c, -105, 45, 70, p, 0.4); rect(c, -140, 10, 70, 70); c.stroke();
  },
  sun: (c, t, p) => {
    glow(c, 0, 40, 340, p, 0.4);
    c.beginPath(); c.arc(0, 60, 150, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
    for (let i = 0; i <= 8; i++) { const q = Math.PI + (i / 8) * Math.PI, r1 = 190, r2 = 260 + 15 * Math.sin(t * 3 + i); line(c, [Math.cos(q) * r1, 60 + Math.sin(q) * r1, Math.cos(q) * r2, 60 + Math.sin(q) * r2]); }
    line(c, [-260, 60, 260, 60]); line(c, [-190, 120, 190, 120]); line(c, [-110, 175, 110, 175]);
  },
  sprout: (c, t) => {
    c.lineWidth *= 1.5; c.beginPath(); c.moveTo(0, 220); c.quadraticCurveTo(-20, 40, 0, -120); c.stroke(); c.lineWidth /= 1.5;
    const sway = Math.sin(t * 1.5) * 0.05;
    for (const [s, y] of [[-1, 20], [1, -60]]) {
      c.save(); c.translate(0, y); c.rotate(s * 0.5 + sway); c.beginPath(); c.ellipse(s * 90, 0, 95, 42, 0, 0, TAU); c.fill(); c.stroke(); c.restore();
    }
    c.beginPath(); c.ellipse(0, 230, 150, 30, 0, 0, TAU); c.stroke();
  },
  medal: (c) => {
    c.beginPath(); c.moveTo(-90, -240); c.lineTo(-20, -60); c.moveTo(90, -240); c.lineTo(20, -60); c.stroke();
    circle(c, 0, 60, 150, true); circle(c, 0, 60, 150); circle(c, 0, 60, 105);
    c.beginPath();
    for (let i = 0; i < 10; i++) { const q = (i / 10) * TAU - Math.PI / 2, r = i % 2 ? 30 : 70; const x = Math.cos(q) * r, y = 60 + Math.sin(q) * r; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
    c.closePath(); c.stroke();
  },
  megaphone: (c, t) => {
    c.beginPath(); c.moveTo(-170, -60); c.lineTo(110, -190); c.lineTo(110, 190); c.lineTo(-170, 60); c.closePath(); c.fill(); c.stroke();
    rect(c, -230, -60, 60, 120, 8); c.stroke(); line(c, [-140, 60, -110, 200, -60, 200, -80, 75]);
    for (let i = 1; i <= 3; i++) { const k = ((t * 1.2 + i / 3) % 1); c.save(); c.globalAlpha *= 1 - k; c.beginPath(); c.arc(110, 0, 70 + k * 160, -0.6, 0.6); c.stroke(); c.restore(); }
  },
  tag: (c) => {
    c.save(); c.rotate(-0.25);
    c.beginPath(); c.moveTo(-230, -120); c.lineTo(120, -120); c.lineTo(240, 0); c.lineTo(120, 120); c.lineTo(-230, 120); c.closePath(); c.fill(); c.stroke();
    circle(c, 140, 0, 26); line(c, [-150, 60, -40, -60]); circle(c, -150, -40, 22); circle(c, -40, 50, 22);
    c.restore();
  },
  book: (c) => {
    c.beginPath(); c.moveTo(0, -150); c.quadraticCurveTo(-120, -200, -240, -150); c.lineTo(-240, 170); c.quadraticCurveTo(-120, 120, 0, 170); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(0, -150); c.quadraticCurveTo(120, -200, 240, -150); c.lineTo(240, 170); c.quadraticCurveTo(120, 120, 0, 170); c.closePath(); c.fill(); c.stroke();
    for (let y = -90; y <= 90; y += 45) { line(c, [-200, y, -40, y]); line(c, [40, y, 200, y]); }
  },
  mask: (c) => {
    c.beginPath(); c.moveTo(-240, -60); c.quadraticCurveTo(0, -150, 240, -60); c.quadraticCurveTo(230, 90, 60, 80); c.quadraticCurveTo(0, 20, -60, 80); c.quadraticCurveTo(-230, 90, -240, -60); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(-110, -10, 55, 32, 0.15, 0, TAU); c.stroke(); c.beginPath(); c.ellipse(110, -10, 55, 32, -0.15, 0, TAU); c.stroke();
    line(c, [240, -60, 300, -200]);
  },
};

/** מצייר סמל. s — קנה מידה (1 = כ-520 פיקסלים), a — שקיפות */
export function symbol(c: Ctx, id: SymbolId, t: number, cx: number, cy: number, s: number, p: Palette, a = 1) {
  if (a <= 0 || s <= 0) return;
  if (id === "rings") { ornament(c, t, cx, cy, s, p, a); return; }
  c.save(); c.translate(cx, cy); c.scale(s, s); c.globalAlpha *= a;
  c.strokeStyle = p.acc; c.lineWidth = 10; c.lineCap = "round"; c.lineJoin = "round";
  c.fillStyle = mixAlpha(p.acc, 0.16);
  DRAW[id](c, t, p);
  c.restore();
}

function mixAlpha(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
