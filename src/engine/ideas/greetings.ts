/**
 * תשע הברכות שנבנות ממנוע התסריט. כל ברכה: נוסח (או נוסח משלי) × סמל × קצב × תוספת ברכה,
 * ועוד שדות משלה (סוג השמחה, החג, למי התודה...). הכל בלשון רבים או ניטרלית, צנוע, בלי דמויות.
 */
import { hebrewDate } from "../../lib/hebrewDate";
import { HOLIDAYS, nextHoliday, parasha, type Holiday } from "../../lib/jewish";
import { addon, OWN, phrases, scripted, signed, wording, type Seg } from "../script";
import type { SymbolId } from "../symbols";
import type { Field, Values } from "../types";

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const inDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const sign: Field = { id: "sign", label: "חתימה — ממי הברכה", kind: "text", default: "משפחת כהן", max: 30, optional: true };
const or = (s: string | undefined, d: string) => (s?.trim() ? s.trim() : d);

/** המבנה הרגיל: פתיח, שלוש שורות נוסח, שם, שלושה קטעי אמצע, בנייה וסיום */
function standard(o: { hero: Seg; ph: string[]; name: Seg; mid: [Seg, Seg, Seg]; end: string; v: Values; extra?: string }): Seg[] {
  return [
    o.hero,
    { k: "words", text: o.ph[0] },
    o.name,
    o.mid[0],
    { k: "words", text: o.ph[1] },
    o.mid[1],
    { k: "words", text: o.ph[2] },
    o.mid[2],
    { k: "rush", text: o.end },
    { k: "final", title: o.end, extra: addon(o.v) ?? o.extra, sign: signed(o.v.sign) },
  ];
}

// ───────────────────────── יום הולדת
const BDAY = [
  ["יום הולדת שמח", "עד מאה ועשרים", "בשמחה ובבריאות"],
  ["מזל טוב", "ליום ההולדת", "שנה של אור וברכה"],
  ["שתזכו לשנה טובה", "מלאה בשמחה", "ובכל טוב"],
  ["המון ברכות", "ליום המיוחד", "רק בריאות ונחת"],
  ["שנה חדשה מתחילה", "שתהיה מלאה באור", "ובהצלחה בכל"],
];
export const birthday = scripted({
  id: "birthday", name: "יום הולדת", blurb: "ברכה אישית עם שם וגיל",
  symbols: ["cake", "balloons", "gift", "star", "crown"],
  fields: [
    { id: "name", label: "למי הברכה", kind: "text", default: "יוסף", max: 24 },
    { id: "age", label: "גיל (אפשר להשאיר ריק)", kind: "text", default: "40", max: 3, optional: true },
    ...wording(BDAY), sign,
  ],
  build(v) {
    const ph = phrases(v, BDAY), name = or(v.name, "יום הולדת"), age = v.age?.replace(/\D/g, "");
    return standard({
      v, ph, end: "יום הולדת שמח",
      hero: { k: "hero", kicker: "יום הולדת שמח", title: name, sub: age ? `${age} שנים של ברכה` : "עד מאה ועשרים" },
      name: { k: "name", label: "מזל טוב", name },
      mid: [age ? { k: "count", text: age, label: "שנים של ברכה" } : { k: "symbol", text: "שנה טובה" }, { k: "symbol", text: "עד מאה ועשרים" }, { k: "info", label: "מאחלים", value: "רק טוב", sub: signed(v.sign) }],
    });
  },
});

// ───────────────────────── מזל טוב
const MZL = [
  ["מזל טוב", "שתרוו רוב נחת", "ורק שמחות"],
  ["ברכות חמות", "לרגל השמחה", "שתמיד נשמח יחד"],
  ["איזו בשורה טובה", "שמחים בשמחתכם", "שתזכו לעוד הרבה"],
  ["מזל טוב מכל הלב", "המון נחת ושמחה", "בעזרת השם"],
  ["סימן טוב ומזל טוב", "יהא לנו", "ולכל ישראל"],
];
const MZL_OCC = ["הולדת הבן", "הולדת הנכד", "לרגל הלידה", "בר המצווה", "חנוכת הבית", "סיום המסכת", "הכנסת ספר תורה", "סיום הלימודים"];
const MZL_SYM: Record<string, SymbolId> = { "חנוכת הבית": "house", "סיום המסכת": "book", "הכנסת ספר תורה": "torah", "סיום הלימודים": "medal", "בר המצווה": "star" };
export const mazaltov = scripted({
  id: "mazaltov", name: "מזל טוב", blurb: "ברכה לשמחה של אחרים",
  symbols: ["gift", "star", "balloons", "house", "book", "torah", "medal", "crown"],
  autoSymbol: (v) => MZL_SYM[v.occasion] ?? "gift",
  fields: [
    { id: "occasion", label: "לרגל", kind: "select", default: MZL_OCC[0], options: MZL_OCC },
    { id: "to", label: "למי", kind: "text", default: "משפחת לוי", max: 24 },
    ...wording(MZL), sign,
  ],
  build(v) {
    const ph = phrases(v, MZL), to = or(v.to, "לכם");
    return standard({
      v, ph, end: "מזל טוב",
      hero: { k: "hero", kicker: "מזל טוב", title: to, sub: `לרגל ${v.occasion}` },
      name: { k: "name", label: "ברכות חמות", name: to },
      mid: [{ k: "info", label: "לרגל", value: v.occasion }, { k: "symbol", text: "שמחים איתכם" }, { k: "symbol", text: "שנזכה לשמוח יחד" }],
    });
  },
});

// ───────────────────────── שבת שלום
const SHB = [
  ["שבת שלום", "ומבורך", "מנוחה ושמחה"],
  ["שבת של אור", "שבת של משפחה", "שבת של ברכה"],
  ["שבת שלום ומבורך", "שתהיה שבת שלווה", "ומלאה בנחת"],
  ["שבת מנוחה", "שבת קודש", "שבת שלום"],
  ["מאחלים לכם", "שבת נעימה", "בשמחה ובבריאות"],
];
export const shabbat = scripted({
  id: "shabbat", name: "שבת שלום", blurb: "עם פרשת השבוע",
  symbols: ["candles", "goblet", "star", "crown", "book"],
  defaultStyle: "רגוע",
  fields: [
    { id: "parasha", label: "פרשת השבוע (אפשר למחוק)", kind: "text", default: parasha(), max: 20, optional: true },
    ...wording(SHB), sign,
  ],
  build(v) {
    const ph = phrases(v, SHB), p = v.parasha?.trim();
    return standard({
      v, ph, end: "שבת שלום",
      hero: { k: "hero", kicker: p ? `פרשת ${p}` : "ערב שבת", title: "שבת שלום", sub: signed(v.sign) ?? "ומבורך" },
      name: p ? { k: "name", label: "פרשת", name: p } : { k: "symbol", text: "שבת קודש" },
      mid: [{ k: "symbol", text: "נרות של שבת" }, { k: "symbol", text: "מנוחה ושמחה" }, { k: "words", text: "אור לבית" }],
    });
  },
});

// ───────────────────────── חג שמח
type Tone = "חגיגי" | "משפחתי" | "מסורתי";
const TONES: Tone[] = ["חגיגי", "משפחתי", "מסורתי"];
const CHAG: Record<Holiday, { end: string; sym: SymbolId; line: string; t: Record<Tone, string[]> }> = {
  "ראש השנה": { end: "שנה טובה ומתוקה", sym: "pomegranate", line: "כתיבה וחתימה טובה", t: {
    "חגיגי": ["שנה טובה", "שנה של שמחה", "שנה של ברכה"], "משפחתי": ["שנה מתוקה", "מלאה בנחת", "לכל המשפחה"], "מסורתי": ["שתתחדש עלינו", "שנה טובה ומתוקה", "כתיבה וחתימה טובה"] } },
  "יום כיפור": { end: "גמר חתימה טובה", sym: "shofar", line: "צום קל ומועיל", t: {
    "חגיגי": ["גמר חתימה טובה", "צום קל", "ושנה טובה"], "משפחתי": ["מבקשים סליחה", "על הכל", "גמר חתימה טובה"], "מסורתי": ["גמר חתימה טובה", "שנזכה לשנה טובה", "שנת חיים ושלום"] } },
  "סוכות": { end: "חג סוכות שמח", sym: "sukkah", line: "ושמחת בחגך", t: {
    "חגיגי": ["חג סוכות שמח", "ימים של שמחה", "בצל הסוכה"], "משפחתי": ["כולם בסוכה", "יחד בשמחה", "חג שמח"], "מסורתי": ["מועדים לשמחה", "חגים וזמנים לששון", "ושמחת בחגך"] } },
  "שמחת תורה": { end: "חג שמח", sym: "torah", line: "שישו ושמחו בשמחת תורה", t: {
    "חגיגי": ["שמחת תורה", "רוקדים עם התורה", "חג שמח"], "משפחתי": ["חג שמח", "לכל המשפחה", "בשמחה ובריקודים"], "מסורתי": ["שישו ושמחו", "בשמחת תורה", "חג שמח"] } },
  "חנוכה": { end: "חג אורים שמח", sym: "menorah", line: "נס גדול היה פה", t: {
    "חגיגי": ["חנוכה שמח", "חג של אור", "ושל ניסים"], "משפחתי": ["כולם סביב החנוכייה", "אור וסופגניות", "חנוכה שמח"], "מסורתי": ["נס גדול היה פה", "מוסיף והולך", "חג אורים שמח"] } },
  "ט״ו בשבט": { end: "ט״ו בשבט שמח", sym: "tree", line: "חג לאילנות", t: {
    "חגיגי": ["ט״ו בשבט שמח", "חג לאילנות", "שנה של צמיחה"], "משפחתי": ["פירות וברכות", "לכל המשפחה", "ט״ו בשבט שמח"], "מסורתי": ["ראש השנה לאילן", "שנזכה לפירות", "ולברכה"] } },
  "פורים": { end: "פורים שמח", sym: "mask", line: "משלוח מנות ושמחה", t: {
    "חגיגי": ["פורים שמח", "שמחה וצחוק", "ומשלוחי מנות"], "משפחתי": ["כולם מחופשים", "כולם שמחים", "פורים שמח"], "מסורתי": ["ליהודים הייתה אורה", "ושמחה וששון", "פורים שמח"] } },
  "פסח": { end: "חג כשר ושמח", sym: "matzah", line: "חג החירות", t: {
    "חגיגי": ["חג כשר ושמח", "חג של חירות", "ושל משפחה"], "משפחתי": ["כולם סביב השולחן", "ליל סדר שמח", "חג כשר ושמח"], "מסורתי": ["בכל דור ודור", "חג החירות", "חג כשר ושמח"] } },
  "ל״ג בעומר": { end: "ל״ג בעומר שמח", sym: "flame", line: "הילולא דרשב״י", t: {
    "חגיגי": ["ל״ג בעומר שמח", "מדורות ושמחה", "ואור גדול"], "משפחתי": ["כולם סביב המדורה", "יחד בשמחה", "ל״ג בעומר שמח"], "מסורתי": ["הילולא דרשב״י", "אור ושמחה", "ל״ג בעומר שמח"] } },
  "שבועות": { end: "חג שבועות שמח", sym: "torah", line: "זמן מתן תורתנו", t: {
    "חגיגי": ["חג שבועות שמח", "חג מתן תורה", "וחג הביכורים"], "משפחתי": ["חג שמח", "לכל המשפחה", "באור התורה"], "מסורתי": ["זמן מתן תורתנו", "קבלת התורה בשמחה", "חג שמח"] } },
};
export const chag = scripted({
  id: "chag", name: "חג שמח", blurb: "לכל חג — לפי החג הקרוב",
  symbols: ["menorah", "pomegranate", "shofar", "sukkah", "torah", "tree", "mask", "matzah", "flame", "star"],
  autoSymbol: (v) => CHAG[v.holiday as Holiday]?.sym ?? "star",
  fields: [
    { id: "holiday", label: "איזה חג", kind: "select", default: nextHoliday(), options: [...HOLIDAYS] },
    { id: "wording", label: "סגנון הברכה", kind: "select", default: TONES[0], options: [...TONES, OWN] },
    { id: "own", label: "הנוסח שלי — אפשר להפריד שורות בפסיק", kind: "text", default: "", max: 70, showIf: { field: "wording", is: OWN }, optional: true },
    sign,
  ],
  build(v) {
    const h = CHAG[v.holiday as Holiday] ?? CHAG["ראש השנה"];
    const tone = (TONES as string[]).includes(v.wording) ? (v.wording as Tone) : "חגיגי";
    const ph = v.wording === OWN ? phrases(v, [h.t["חגיגי"]]) : h.t[tone];
    return standard({
      v, ph, end: h.end,
      hero: { k: "hero", kicker: v.holiday, title: h.end, sub: signed(v.sign) ?? h.line },
      name: { k: "name", label: "מאחלים לכם", name: h.end },
      mid: [{ k: "symbol", text: h.line }, { k: "symbol", text: v.holiday }, { k: "words", text: "מכל הלב" }],
    });
  },
});

// ───────────────────────── ברכה יומית
type Daily = "בוקר טוב" | "שבוע טוב" | "חודש טוב" | "ערב טוב" | "יום מבורך";
const DAILY: Record<Daily, { sym: SymbolId; t: string[][] }> = {
  "בוקר טוב": { sym: "sun", t: [["בוקר טוב", "שיהיה יום נפלא", "מלא בהצלחה"], ["בוקר של אור", "יום של שמחה", "ורק בשורות טובות"], ["קמים לעוד יום", "עם חיוך", "ועם הרבה כוח"]] },
  "שבוע טוב": { sym: "goblet", t: [["שבוע טוב", "ומבורך", "שבוע של הצלחה"], ["שבוע של אור", "שבוע של שמחה", "שבוע של בשורות טובות"], ["שבוע טוב", "מלא בבריאות", "ובנחת"]] },
  "חודש טוב": { sym: "sprout", t: [["חודש טוב", "ומבורך", "חודש של ברכה"], ["שיתחדש עלינו", "חודש טוב", "לטובה ולברכה"], ["חודש של שמחה", "של בריאות", "ושל הצלחה"]] },
  "ערב טוב": { sym: "star", t: [["ערב טוב", "ולילה שקט", "מנוחה נעימה"], ["ערב של שלווה", "סוף יום טוב", "לילה טוב"], ["ערב טוב", "שתנוחו היטב", "ומחר יום חדש"]] },
  "יום מבורך": { sym: "sun", t: [["יום מבורך", "יום של הצלחה", "יום של שמחה"], ["שיהיה יום טוב", "מלא באור", "ובבשורות טובות"], ["יום מבורך", "בריאות ונחת", "ורק טוב"]] },
};
const DAILY_KINDS = Object.keys(DAILY) as Daily[];
const VER = ["נוסח א", "נוסח ב", "נוסח ג"];
export const daily = scripted({
  id: "daily", name: "בוקר טוב", blurb: "בוקר, ערב, שבוע וחודש טוב",
  symbols: ["sun", "sprout", "star", "goblet", "tree"],
  autoSymbol: (v) => DAILY[v.kind as Daily]?.sym ?? "sun",
  defaultStyle: "רגוע",
  fields: [
    { id: "kind", label: "איזו ברכה", kind: "select", default: DAILY_KINDS[0], options: DAILY_KINDS },
    { id: "wording", label: "נוסח", kind: "select", default: VER[0], options: [...VER, OWN] },
    { id: "own", label: "הנוסח שלי — אפשר להפריד שורות בפסיק", kind: "text", default: "", max: 70, showIf: { field: "wording", is: OWN }, optional: true },
    { ...sign, default: "" },
  ],
  build(v) {
    const d = DAILY[v.kind as Daily] ?? DAILY["בוקר טוב"], k = v.kind || "בוקר טוב";
    const ph = v.wording === OWN ? phrases(v, [d.t[0]]) : d.t[Math.max(0, VER.indexOf(v.wording))];
    return standard({
      v, ph, end: k,
      hero: { k: "hero", kicker: "ברכה קטנה", title: k, sub: signed(v.sign) ?? "מכל הלב" },
      name: { k: "symbol", text: k },
      mid: [{ k: "symbol", text: "שיהיה רק טוב" }, { k: "words", text: "בשמחה ובבריאות" }, { k: "symbol", text: "מכל הלב" }],
    });
  },
});

// ───────────────────────── רפואה שלמה
const REF = [
  ["רפואה שלמה", "ובריאות איתנה", "בקרוב ממש"],
  ["מתפללים עליכם", "שתחזרו לכוחות", "מהר ובשמחה"],
  ["רפואה שלמה ומהירה", "רפואת הנפש והגוף", "בתוך שאר חולי ישראל"],
  ["חזקו ואמצו", "אנחנו איתכם", "רק בריאות"],
];
export const refua = scripted({
  id: "refua", name: "רפואה שלמה", blurb: "ברכה ותפילה להחלמה",
  symbols: ["sprout", "sun", "star", "book"],
  defaultStyle: "רגוע",
  fields: [
    { id: "name", label: "שם — כמו שנהוג להתפלל", kind: "text", default: "יוסף", max: 30, optional: true },
    ...wording(REF), sign,
  ],
  build(v) {
    const ph = phrases(v, REF), name = v.name?.trim();
    return standard({
      v, ph, end: "רפואה שלמה", extra: "בשורות טובות",
      hero: { k: "hero", kicker: "מתפללים ומאחלים", title: "רפואה שלמה", sub: name || signed(v.sign) || "ובריאות איתנה" },
      name: name ? { k: "name", label: "מתפללים לרפואת", name } : { k: "symbol", text: "ובריאות איתנה" },
      mid: [{ k: "symbol", text: "חזקו ואמצו" }, { k: "symbol", text: "שנשמע רק בשורות טובות" }, { k: "words", text: "אנחנו איתכם" }],
    });
  },
});

// ───────────────────────── תודה
const TODA = [
  ["תודה רבה", "על כל מה שעשיתם", "מכל הלב"],
  ["אין מילים", "להודות לכם", "על הכל"],
  ["הכרת הטוב", "על הלב הגדול", "ועל הנתינה"],
  ["תודה ענקית", "בלעדיכם זה לא היה קורה", "אתם מדהימים"],
  ["רצינו לומר", "תודה", "פשוט תודה"],
];
const TO = ["לצוות", "לרב", "למורה", "לשכנים", "למארחים", "למתנדבים", "לחברים", "למשפחה"];
export const todah = scripted({
  id: "todah", name: "תודה", blurb: "להודות למי שעשה טוב",
  symbols: ["gift", "medal", "star", "sprout", "crown"],
  fields: [
    { id: "to", label: "למי", kind: "select", default: TO[0], options: TO },
    { id: "name", label: "שם (אפשר להשאיר ריק)", kind: "text", default: "", max: 24, optional: true },
    { id: "why", label: "על מה (אפשר להשאיר ריק)", kind: "text", default: "", max: 34, optional: true },
    ...wording(TODA), sign,
  ],
  build(v) {
    const ph = phrases(v, TODA), who = v.name?.trim() || v.to.replace(/^ל/, ""), why = v.why?.trim();
    return standard({
      v, ph, end: "תודה רבה",
      hero: { k: "hero", kicker: `תודה ${v.to}`, title: "תודה רבה", sub: v.name?.trim() || signed(v.sign) || "מכל הלב" },
      name: { k: "name", label: "תודה גדולה", name: who },
      mid: [why ? { k: "info", label: "על", value: why } : { k: "symbol", text: "על הכל" }, { k: "symbol", text: "מכל הלב" }, { k: "words", text: "בזכותכם" }],
    });
  },
});

// ───────────────────────── מבצע לעסק
const BIZ = [
  ["מבצע מיוחד", "רק לזמן מוגבל", "אל תפספסו"],
  ["חדש אצלנו", "בואו להתרשם", "מחכים לכם"],
  ["הזדמנות פז", "מחירים שלא היו", "מהרו להגיע"],
  ["פתיחה חגיגית", "הנחות לכבוד הפתיחה", "בואו לחגוג איתנו"],
  ["לכבוד החג", "מבצעים מיוחדים", "לכל המשפחה"],
];
export const business = scripted({
  id: "business", name: "מבצע לעסק", blurb: "מבצע, פתיחה או חדש בעסק",
  symbols: ["tag", "megaphone", "gift", "star", "medal"],
  fields: [
    { id: "biz", label: "שם העסק", kind: "text", default: "המאפייה של משה", max: 26 },
    { id: "offer", label: "המבצע", kind: "text", default: "20% הנחה", max: 26 },
    { id: "until", label: "בתוקף עד", kind: "date", default: inDays(7), optional: true },
    { id: "contact", label: "טלפון או כתובת", kind: "text", default: "רחוב הרצל 10", max: 30, optional: true },
    ...wording(BIZ),
  ],
  build(v) {
    const ph = phrases(v, BIZ), biz = or(v.biz, "העסק שלנו"), offer = or(v.offer, "מבצע מיוחד"), d = v.until ? hebrewDate(v.until) : null;
    return [
      { k: "hero", kicker: ph[0], title: offer, sub: biz },
      { k: "words", text: ph[0] },
      { k: "name", label: "רק אצל", name: biz },
      /\d/.test(offer) ? { k: "count", text: offer.match(/\d+%?/)![0], label: offer.replace(/\d+%?/, "").trim() || "הנחה" } : { k: "symbol", text: offer },
      { k: "words", text: ph[1] },
      { k: "symbol", text: offer },
      d ? { k: "info", label: "בתוקף עד", value: d.hebrew, sub: `${d.weekday} · ${d.greg}` } : { k: "words", text: ph[2] },
      v.contact?.trim() ? { k: "info", label: "איפה?", value: v.contact.trim() } : { k: "symbol", text: "מחכים לכם" },
      { k: "rush", text: ph[2] },
      { k: "final", title: biz, extra: addon(v) ?? offer, sign: v.contact?.trim() || undefined },
    ];
  },
});

// ───────────────────────── הודעה לקהילה
const COM = [
  ["הנכם מוזמנים", "יחד נתחזק", "כולם מוזמנים"],
  ["אל תחמיצו", "ערב מיוחד", "מחכים לכם"],
  ["בואו בהמוניכם", "ביחד אנחנו חזקים", "נשמח לראותכם"],
  ["הזמנה לכל הקהילה", "ערב של אחדות", "נתראה שם"],
];
const COM_KIND = ["שיעור תורה", "אירוע קהילתי", "ערב התרמה", "תפילה משותפת", "כנס", "אסיפת דיירים"];
const COM_SYM: Record<string, SymbolId> = { "שיעור תורה": "book", "תפילה משותפת": "torah", "ערב התרמה": "gift", "אסיפת דיירים": "house", "כנס": "megaphone" };
export const community = scripted({
  id: "community", name: "הודעה לקהילה", blurb: "שיעור, אירוע או התרמה",
  symbols: ["book", "megaphone", "star", "house", "torah", "gift"],
  autoSymbol: (v) => COM_SYM[v.kind] ?? "star",
  fields: [
    { id: "kind", label: "מה קורה", kind: "select", default: COM_KIND[0], options: COM_KIND },
    { id: "topic", label: "נושא", kind: "text", default: "פרשת השבוע", max: 30 },
    { id: "who", label: "מוסר השיעור או המארגן", kind: "text", default: "הרב משה לוי", max: 30, optional: true },
    { id: "date", label: "תאריך", kind: "date", default: inDays(5) },
    { id: "time", label: "שעה", kind: "time", default: "20:30" },
    { id: "place", label: "מקום", kind: "text", default: "בית הכנסת המרכזי", max: 34 },
    ...wording(COM), { ...sign, default: "ועד הקהילה" },
  ],
  build(v) {
    const ph = phrases(v, COM), topic = or(v.topic, v.kind), d = hebrewDate(v.date), who = v.who?.trim();
    return [
      { k: "hero", kicker: v.kind, title: topic, sub: who || signed(v.sign) },
      { k: "words", text: ph[0] },
      who ? { k: "name", label: v.kind === "שיעור תורה" ? "מוסר השיעור" : "בהשתתפות", name: who } : { k: "symbol", text: topic },
      d ? { k: "info", label: d.weekday, value: d.hebrew, sub: d.greg } : { k: "symbol", text: v.kind },
      { k: "words", text: ph[1] },
      { k: "info", label: "בשעה", value: v.time || "—" },
      { k: "symbol", text: topic },
      { k: "info", label: "מקום", value: or(v.place, "יפורסם") },
      { k: "rush", text: ph[2] },
      { k: "final", title: topic, extra: addon(v) ?? [d?.weekday, v.time].filter(Boolean).join(" · "), sign: signed(v.sign) },
    ];
  },
});
