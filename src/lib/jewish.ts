import { HDate, HebrewCalendar, Locale, Sedra } from "@hebcal/core";

/** החגים שיש להם ברכה — בסדר השנה */
export const HOLIDAYS = ["ראש השנה", "יום כיפור", "סוכות", "שמחת תורה", "חנוכה", "ט״ו בשבט", "פורים", "פסח", "ל״ג בעומר", "שבועות"] as const;
export type Holiday = (typeof HOLIDAYS)[number];

const KEYS: [RegExp, Holiday][] = [
  [/^(Erev )?Rosh Hashana/, "ראש השנה"],
  [/^(Erev )?Yom Kippur/, "יום כיפור"],
  [/^(Erev )?Sukkot/, "סוכות"],
  [/^Shmini Atzeret|^Simchat Torah/, "שמחת תורה"],
  [/^Chanukah/, "חנוכה"],
  [/^Tu BiShvat/, "ט״ו בשבט"],
  [/^(Erev )?Purim$|^Shushan Purim$/, "פורים"],
  [/^(Erev )?Pesach(?! Sheni)/, "פסח"],
  [/^Lag BaOmer/, "ל״ג בעומר"],
  [/^(Erev )?Shavuot/, "שבועות"],
];

const strip = (s: string) => s.replace(/[֑-ׇ]/g, "");

/** החג הקרוב (כולל חג שנמשך היום, כמו חנוכה) — לפי לוח ארץ ישראל */
export function nextHoliday(now = new Date()): Holiday {
  try {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const end = new Date(start); end.setDate(end.getDate() + 400);
    const ev = HebrewCalendar.calendar({ start, end, il: true, noMinorFast: true, noModern: true, noRoshChodesh: true, noSpecialShabbat: true });
    for (const e of ev) { const k = KEYS.find(([re]) => re.test(e.getDesc())); if (k) return k[1]; }
  } catch { /* נופלים לברירת מחדל */ }
  return "ראש השנה";
}

/** פרשת השבוע של השבת הקרובה, בלי ניקוד ("מקץ"), או שם החג אם אין פרשה */
export function parasha(now = new Date()): string {
  try {
    const hd = new HDate(now).onOrAfter(6);
    const p = new Sedra(hd.getFullYear(), true).lookup(hd);
    if (p.chag || !p.parsha?.length) return "";
    return p.parsha.map((x) => strip(Locale.gettext(x, "he"))).join("־");
  } catch { return ""; }
}
