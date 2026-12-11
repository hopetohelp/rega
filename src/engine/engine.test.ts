import { IDEAS } from "./ideas";
import { TRACKS } from "./music";
import { ADDONS, OWN, STYLES } from "./script";
import { nextHoliday, parasha, HOLIDAYS } from "../lib/jewish";
import { PALETTES } from "./palettes";
import { VIDEO, defaults, type Values } from "./types";

const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

describe("רעיונות", () => {
  it.each(IDEAS.map((i) => [i.id, i] as const))("%s: כל מעבר על רשת של 2 שניות, בתוך הסרטון", (_, idea) => {
    for (const c of idea.cuts) {
      expect(c % VIDEO.SEG).toBe(0);
      expect(c).toBeGreaterThan(0);
      expect(c).toBeLessThan(VIDEO.DUR);
    }
  });
  it.each(IDEAS.map((i) => [i.id, i] as const))("%s: לפחות 5 התאמות אישיות (כולל צבע, מוזיקה ותמונה)", (_, idea) => {
    expect(idea.fields.length + 3).toBeGreaterThanOrEqual(5);
    expect(Object.keys(defaults(idea))).toHaveLength(idea.fields.length);
  });
});

describe("צבעים", () => {
  it.each(PALETTES.map((p) => [p.label, p] as const))("%s: טקסט קריא על הרקע", (_, p) => {
    expect(contrast(p.ink, p.bg)).toBeGreaterThanOrEqual(7);
    expect(contrast(p.ink, p.bg2)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.soft, p.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.acc, p.bg)).toBeGreaterThanOrEqual(3);
  });
});

describe("ציור", () => {
  it.each(IDEAS.map((i) => [i.id, i] as const))("%s: זמנים בקצוות לא מפילים את הציור", (_, idea) => {
    const noop = () => {};
    const ctx = new Proxy({}, { get: (_t, k) => (k === "measureText" ? () => ({ width: 10 }) : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop: noop }) : noop), set: () => true }) as unknown as CanvasRenderingContext2D;
    for (const t of [-0.01, 0, 1.999, 2, 19.999, 20]) expect(() => idea.draw(ctx, t, defaults(idea), PALETTES[0], { image: null })).not.toThrow();
  });
});

const proxyCtx = () => {
  const noop = () => {};
  return new Proxy({}, { get: (_t, k) => (k === "measureText" ? () => ({ width: 10 }) : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop: noop }) : noop), set: () => true }) as unknown as CanvasRenderingContext2D;
};

describe("עשר ברכות", () => {
  it("יש עשר ברכות עם מזהים שונים", () => {
    expect(IDEAS).toHaveLength(10);
    expect(new Set(IDEAS.map((i) => i.id)).size).toBe(10);
  });
  it.each(IDEAS.map((i) => [i.id, i] as const))("%s: ברירות המחדל נמצאות ברשימות, והמזהים לא חוזרים", (_, idea) => {
    expect(new Set(idea.fields.map((f) => f.id)).size).toBe(idea.fields.length);
    for (const f of idea.fields) if (f.kind === "select") expect(f.options).toContain(f.default);
    for (const f of idea.fields) if (f.showIf) expect(idea.fields.some((g) => g.id === f.showIf!.field && g.options?.includes(f.showIf!.is))).toBe(true);
  });
  it.each(IDEAS.map((i) => [i.id, i] as const))("%s: כל אפשרות בכל רשימה מציירת את כל הסרטון בלי שגיאה", (_, idea) => {
    const ctx = proxyCtx();
    const times = Array.from({ length: 41 }, (_, k) => k * 0.5).concat([0.26, 7.8, 15.8, 17.2, 19.6]);
    for (const f of idea.fields.filter((x) => x.kind === "select")) {
      for (const o of f.options!) {
        const v: Values = { ...defaults(idea), [f.id]: o, own: o === OWN ? "שורה אחת, שורה שנייה, שורה שלישית" : "" };
        for (const t of times) expect(() => idea.draw(ctx, t, v, PALETTES[1], { image: null })).not.toThrow();
      }
    }
    const empty: Values = Object.fromEntries(idea.fields.map((f) => [f.id, f.kind === "select" ? f.default : ""]));
    for (const t of times) expect(() => idea.draw(ctx, t, empty, PALETTES[0], { image: null })).not.toThrow();
  });
  it("הרבה צירופים: נוסח × סמל × קצב × תוספת × צבע × מוזיקה × תמונה", () => {
    const total = IDEAS.reduce((sum, idea) => sum + idea.fields.filter((f) => f.kind === "select").reduce((n, f) => n * f.options!.length, 1) * PALETTES.length * TRACKS.length * 2, 0);
    expect(STYLES).toHaveLength(3);
    expect(ADDONS.length).toBeGreaterThanOrEqual(8);
    expect(total).toBeGreaterThan(1_000_000);
  });
  it("החג הקרוב ופרשת השבוע מחושבים", () => {
    expect(HOLIDAYS).toContain(nextHoliday(new Date(2026, 11, 11)));
    expect(nextHoliday(new Date(2026, 11, 11))).toBe("חנוכה");
    expect(nextHoliday(new Date(2027, 0, 1))).toBe("ט״ו בשבט");
    expect(parasha(new Date(2026, 11, 11))).toBe("מקץ");
  });
});
