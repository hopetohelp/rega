/**
 * מנוע "תסריט": כל ברכה היא 10 קטעים של 2 שניות (תיבה אחת = 4 מכות ב-120 BPM).
 * הקטעים נבנים מהבחירות של הגולש (נוסח, סמל, קצב, תוספת ברכה) — וכך כל ברכה מקבלת
 * הרבה צירופים שונים, בלי לצייר כל אחד ביד. הפריים הראשון שלם: זו התמונה שרואים לפני הניגון.
 */
import { background, BEAT, beatRing, burst, composite, downbeat, flash, layer, pulse, roundImage, rule, SANS, SERIF, slam, sweep, text } from "./draw";
import { symbol, symbolByLabel, SYMBOLS, type SymbolId } from "./symbols";
import { VIDEO, type Assets, type Ctx, type Field, type Idea, type Palette, type Values } from "./types";

const { W, H } = VIDEO;

export type Seg =
  /** פתיח: סמל + שלוש שורות, שלם כבר בפריים הראשון */
  | { k: "hero"; kicker: string; title: string; sub?: string }
  /** מילה אחר מילה על המכות, ואז כל השורה */
  | { k: "words"; text: string }
  /** כותרת קטנה ⇐ שם גדול בזהב */
  | { k: "name"; label: string; name: string }
  /** הסמל (או התמונה של הגולש) בגדול, עם שורה */
  | { k: "symbol"; text: string }
  /** כותרת ⇐ ערך ⇐ שורת משנה */
  | { k: "info"; label: string; value: string; sub?: string }
  /** מספר שעולה — המספר הראשון שבטקסט עולה מאפס */
  | { k: "count"; text: string; label: string }
  /** בנייה לקראת הסיום: חצי, חצי, ואז הכל בזום */
  | { k: "rush"; text: string }
  /** סיום: סמל, כותרת, תוספת ברכה וחתימה */
  | { k: "final"; title: string; extra?: string; sign?: string };

/** הקצב: משפיע על המעברים, על הרעידה ועל ההבזקים */
export const STYLES = ["קצבי", "רגוע", "קולנועי"] as const;
type Style = (typeof STYLES)[number];

/** תוספת ברכה לסיום — משותפת לכל הברכות, כדי לשלב ברכה בברכה */
export const ADDONS = ["בלי תוספת", "שבת שלום", "שבוע טוב", "חג שמח", "חודש טוב", "בשורות טובות", "רק שמחות", "בריאות ואושר", "בהצלחה רבה", "תודה רבה"];

export const OWN = "נוסח משלי";

/** שדה נוסח: כל אפשרות היא שלוש שורות; "נוסח משלי" פותח שדה טקסט חופשי */
export function wording(sets: string[][], label = "נוסח הברכה"): Field[] {
  return [
    { id: "wording", label, kind: "select", default: sets[0].join(" · "), options: [...sets.map((s) => s.join(" · ")), OWN] },
    { id: "own", label: "הנוסח שלי — אפשר להפריד שורות בפסיק", kind: "text", default: "", max: 70, showIf: { field: "wording", is: OWN }, optional: true },
  ];
}

/** שלוש שורות הנוסח שנבחר (בנוסח חופשי: עד שלוש שורות, והשאר מהנוסח הראשון) */
export function phrases(v: Values, sets: string[][]): string[] {
  if (v.wording === OWN && v.own?.trim()) {
    let parts = v.own.split(/[,.\n،]+/).map((s) => s.trim()).filter(Boolean);
    if (parts.length === 1) {
      const w = parts[0].split(/\s+/);
      if (w.length > 4) { const k = Math.ceil(w.length / 3); parts = [w.slice(0, k), w.slice(k, 2 * k), w.slice(2 * k)].map((x) => x.join(" ")).filter(Boolean); }
    }
    return [0, 1, 2].map((i) => parts[i] ?? sets[0][i]);
  }
  return sets.find((s) => s.join(" · ") === v.wording) ?? sets[0];
}

interface Def {
  id: string;
  name: string;
  /** שורת הסבר קצרה בבחירה */
  blurb: string;
  fields: Field[];
  /** הסמלים לבחירה — הראשון הוא ברירת המחדל */
  symbols: SymbolId[];
  /** סמל מחושב (למשל לפי החג) — כשהגולש בוחר "אוטומטי" */
  autoSymbol?: (v: Values) => SymbolId;
  defaultStyle?: Style;
  /** 10 קטעים בדיוק */
  build: (v: Values) => Seg[];
}

export const AUTO = "לפי הברכה";

export function scripted(def: Def): Idea {
  const symbolOptions = [...(def.autoSymbol ? [AUTO] : []), ...def.symbols.map((s) => SYMBOLS[s])];
  const fields: Field[] = [
    ...def.fields,
    { id: "symbol", label: "סמל", kind: "select", default: symbolOptions[0], options: symbolOptions, group: "look" },
    { id: "style", label: "קצב", kind: "select", default: def.defaultStyle ?? "קצבי", options: [...STYLES], group: "look" },
    { id: "addon", label: "תוספת ברכה בסיום", kind: "select", default: ADDONS[0], options: ADDONS, group: "look" },
  ];
  const cache = new WeakMap<Values, Seg[]>();
  const segsOf = (v: Values) => { let s = cache.get(v); if (!s) { s = def.build(v); cache.set(v, s); } return s; };
  const symOf = (v: Values): SymbolId => (v.symbol === AUTO && def.autoSymbol ? def.autoSymbol(v) : symbolByLabel(v.symbol ?? ""));

  return {
    id: def.id,
    name: def.name,
    blurb: def.blurb,
    fields,
    cuts: [2, 4, 6, 8, 10, 12, 14, 16, 18],
    draw(c, t, v, p, a) {
      t = Math.max(0, Math.min(t, VIDEO.DUR - 1e-3));
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
      const style = (STYLES as readonly string[]).includes(v.style) ? (v.style as Style) : "קצבי";
      const calm = style === "רגוע";
      const shakeK = style === "קצבי" ? 14 : style === "קולנועי" ? 5 : 0;
      const shake = t >= 2 ? downbeat(t) * shakeK : 0;
      const cam = (1 + 0.05 * (t / VIDEO.DUR)) * (calm ? 1 : 1 + 0.012 * pulse(t));
      c.save(); c.translate(W / 2 + Math.sin(t * 91) * shake, H / 2 + Math.cos(t * 77) * shake); c.scale(cam, cam); c.translate(-W / 2, -H / 2);
      background(c, t, p);
      c.restore();
      if (!calm && t >= 2 && !(t > 7.75 && t < 8) && !(t > 15.75 && t < 16)) beatRing(c, t, p);

      const segs = segsOf(v), i = Math.min(segs.length - 1, Math.floor(t / 2)), lt = t - i * 2;
      const sym = symOf(v);
      const l = layer(), target: Ctx = l ?? c;
      target.save();
      drawSeg(target, segs[i], lt, t, sym, p, a, calm);
      target.restore();
      if (l) {
        const cut = Math.round(t / 2) * 2, d = t - cut, ci = cut / 2 - 1;
        const fxs = FX[style];
        const fx = !calm && ci >= 0 && ci < 9 && d > -0.08 && d < 0.22 ? fxs[ci % fxs.length] : "none";
        const k = fx === "none" ? 0 : Math.max(0, 1 - Math.abs(d + 0.02) / 0.22);
        composite(c, l, fx, k, cut, calm ? 1 : 1 + 0.025 * pulse(t));
      }

      if (style === "קצבי") {
        for (const cut of this.cuts) flash(c, t, cut, p, cut % 4 === 0 ? 0.45 : 0.28);
        for (const cut of [2, 8, 14]) sweep(c, t, cut - 0.1, p);
        if (t >= 17 && t < 18) for (let q = 17; q < 18; q += BEAT / 2) flash(c, t, q, p, 0.18 + 0.2 * (q - 17));
        flash(c, t, 19.5, p, 0.4);
      } else if (style === "קולנועי") {
        for (const cut of [4, 8, 12, 16]) flash(c, t, cut, p, 0.3);
        for (const cut of [2, 10, 18]) sweep(c, t, cut - 0.1, p, 0.9);
        flash(c, t, 19.5, p, 0.35);
      } else {
        for (const cut of [8, 16]) sweep(c, t, cut - 0.2, p, 1.2);
        flash(c, t, 19.5, p, 0.18);
      }
    },
  };
}

const FX = {
  "קצבי": ["glitch", "whip", "punch", "glitch", "iris", "whip", "glitch", "punch", "glitch"],
  "קולנועי": ["iris", "punch", "whip", "punch", "iris", "whip", "punch", "iris", "punch"],
  "רגוע": ["none"],
} as const;

/** שורה ארוכה נשברת לשתיים (במקום להתכווץ עד שאי אפשר לקרוא) */
function split2(s: string): [string, string] | null {
  if (s.length <= 15) return null;
  const w = s.split(" ");
  if (w.length < 2) return null;
  let best = 1, diff = Infinity;
  for (let k = 1; k < w.length; k++) { const d = Math.abs(w.slice(0, k).join(" ").length - w.slice(k).join(" ").length); if (d < diff) { diff = d; best = k; } }
  return [w.slice(0, best).join(" "), w.slice(best).join(" ")];
}

type SlamOpts = { gold?: Palette; from?: number; weight?: number };
function line(c: Ctx, s: string, y: number, size: number, font: string, color: string, lt: number, calm: boolean, o: SlamOpts = {}) {
  const opts = { ...o, from: calm ? 0.08 : o.from };
  const two = split2(s);
  if (!two) { slam(c, s, y, size, font, color, calm ? lt * 0.6 : lt, opts); return; }
  const sz = size * 0.82;
  slam(c, two[0], y - sz * 0.62, sz, font, color, calm ? lt * 0.6 : lt, opts);
  slam(c, two[1], y + sz * 0.62, sz, font, color, calm ? lt * 0.6 : lt, opts);
}

function stat(c: Ctx, s: string, y: number, size: number, font: string, color: string, a: number, weight = 700) {
  const two = split2(s);
  if (!two) { text(c, s, y, size, font, color, a, weight); return; }
  const sz = size * 0.82;
  text(c, two[0], y - sz * 0.6, sz, font, color, a, weight);
  text(c, two[1], y + sz * 0.6, sz, font, color, a, weight);
}

const fade = (lt: number, at: number, k = 6) => Math.min(1, Math.max(0, (lt - at) * k));

function drawSeg(c: Ctx, s: Seg, lt: number, t: number, sym: SymbolId, p: Palette, a: Assets, calm: boolean) {
  const b = Math.min(3, Math.floor(lt / BEAT)), blt = lt - b * BEAT;
  switch (s.k) {
    case "hero": {
      symbol(c, sym, t, W / 2, 640, 0.95 + 0.06 * pulse(t), p, 0.9);
      text(c, s.kicker, 1080, 76, SANS, p.acc, 1, 500);
      stat(c, s.title, 1230, 150, SERIF, p.ink, 1, 900);
      rule(c, 1380, 120, p, 1);
      if (s.sub) stat(c, s.sub, 1480, 84, SERIF, p.acc, 1, 700);
      burst(c, lt, 1, W / 2, 640, p, 36);
      return;
    }
    case "words": {
      const w = s.text.split(/\s+/).filter(Boolean);
      const groups = w.length <= 3 ? w.map((x) => [x]) : [w.slice(0, Math.ceil(w.length / 3)), w.slice(Math.ceil(w.length / 3), Math.ceil((2 * w.length) / 3)), w.slice(Math.ceil((2 * w.length) / 3))];
      if (groups.length <= 1 || calm) { line(c, s.text, 960, 150, SERIF, p.ink, lt, calm, { from: 0.4 }); return; }
      if (b < groups.length) { slam(c, groups[b].join(" "), 960, 220, SERIF, b % 2 ? p.acc : p.ink, blt); return; }
      line(c, s.text, 960, 130, SERIF, p.ink, lt - b * BEAT + (b - groups.length) * BEAT, calm, { from: 0.3 });
      return;
    }
    case "name": {
      if (b === 0 && !calm) { slam(c, s.label, 960, 180, SERIF, p.soft, blt); return; }
      const nl = calm ? lt : lt - BEAT;
      symbol(c, sym, t, W / 2, 620, (0.6 + 0.18 * (1 - Math.exp(-nl * 5))) * (1 + 0.04 * pulse(t)), p, Math.min(1, Math.max(0, nl) * 5));
      text(c, s.label, 930, 80, SANS, p.soft, calm ? fade(lt, 0, 3) : 1, 500);
      line(c, s.name, 1110, 200, SERIF, p.ink, nl, calm, { gold: p, from: 0.4 });
      burst(c, nl, 0, W / 2, 1110, p, 60);
      return;
    }
    case "symbol": {
      if (a.image) roundImage(c, a.image, W / 2, 760, 250 * (1 + 0.04 * pulse(t)), p, Math.min(1, lt * (calm ? 2 : 8)));
      else symbol(c, sym, t, W / 2, 760, (0.85 + 0.25 * (1 - Math.exp(-lt * 4))) * (1 + 0.04 * pulse(t)), p, Math.min(1, lt * (calm ? 2 : 8)));
      line(c, s.text, 1340, 130, SERIF, p.ink, lt, calm, { gold: p, from: 0.3 });
      burst(c, lt, 0, W / 2, 760, p, 50);
      return;
    }
    case "info": {
      if (calm) {
        text(c, s.label, 760, 90, SANS, p.soft, fade(lt, 0, 3), 500);
        stat(c, s.value, 960, 150, SERIF, p.ink, fade(lt, 0.2, 3), 900);
        if (s.sub) text(c, s.sub, 1180, 80, SANS, p.acc, fade(lt, 0.6, 3), 500);
        return;
      }
      if (b === 0) { slam(c, s.label, 960, 190, SERIF, p.soft, blt); return; }
      text(c, s.label, 720, 76, SANS, p.soft, 1, 500);
      line(c, s.value, 940, 160, SERIF, p.ink, lt - BEAT, false, { from: 0.35 });
      if (s.sub) text(c, s.sub, 1180, 80, SANS, p.acc, fade(lt, 1, 8), 500);
      rule(c, 1100, 140 * Math.min(1, (lt - BEAT) * 3), p, 1);
      return;
    }
    case "count": {
      const m = s.text.match(/\d+/);
      const k = 1 - Math.pow(1 - Math.min(1, lt / 1.4), 3);
      const shown = m ? s.text.replace(m[0], String(Math.round(Number(m[0]) * k))) : s.text;
      text(c, shown, 900, 300, SERIF, p.acc, Math.min(1, lt * 6), 900);
      text(c, s.label, 1150, 100, SERIF, p.ink, fade(lt, 0.3), 700);
      if (lt >= 1.4) burst(c, lt, 1.4, W / 2, 900, p, 50);
      return;
    }
    case "rush": {
      const w = s.text.split(/\s+/), half = Math.ceil(w.length / 2);
      if (!calm && b === 0 && w.length > 1) { slam(c, w.slice(0, half).join(" "), 960, 220, SERIF, p.ink, blt); return; }
      if (!calm && b === 1 && w.length > 1) { slam(c, w.slice(half).join(" "), 960, 220, SERIF, p.acc, blt); return; }
      const zl = calm ? lt : lt - (w.length > 1 ? 2 * BEAT : 0), sc = 1 + 0.08 * Math.max(0, zl);
      c.save(); c.translate(W / 2, H / 2); c.scale(sc, sc); c.translate(-W / 2, -H / 2);
      line(c, s.text, 960, 150, SERIF, p.ink, zl, calm, { from: 0.3 });
      c.restore();
      if (!calm) burst(c, t, 17, W / 2, 960, p, 40);
      return;
    }
    case "final": {
      symbol(c, sym, t, W / 2, 680, 0.8 + 0.08 * pulse(t) + (t >= 19.5 ? 0.1 * Math.exp(-(t - 19.5) * 4) : 0), p, 1);
      line(c, s.title, 1210, 110, SERIF, p.ink, lt, calm, { from: 0.3 });
      if (s.extra) text(c, s.extra, 1400, 84, SERIF, p.acc, fade(lt, 0.25), 700);
      if (s.sign) text(c, s.sign, s.extra ? 1510 : 1400, 66, SANS, p.soft, fade(lt, 0.5), 500);
      burst(c, lt, 0, W / 2, 680, p, 70);
      burst(c, t, 19.5, W / 2, 680, p, 80);
      return;
    }
  }
}

/** תוספת הברכה שנבחרה, או כלום */
export const addon = (v: Values) => (v.addon && v.addon !== ADDONS[0] ? v.addon : undefined);
/** חתימה: "מ..." אם יש */
export const signed = (s?: string) => (s?.trim() ? s.trim() : undefined);
