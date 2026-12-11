/**
 * החבילה האחידה של HTH, מותאמת לרגע:
 * הלוגו עם השורה, קישור דילוג, תפריט נגישות, מתג יום/לילה ותחתית אחידה.
 * המקור: site-kit (brand/, a11y/, theme/, legal/). ההגדרות נשמרות במכשיר בלבד.
 */
import { useEffect, useRef, useState } from "react";
import { HTH_INNER, HTH_VIEWBOX } from "./hthLogo";
import { applyTheme, savedTheme, type Theme } from "../lib/theme";

export const CONTACT_EMAIL = "hopetohelp.il@gmail.com";

export function HthLogo({ big = false }: { big?: boolean }) {
  return (
    <span className={big ? "hth-tagline" : "hth-corner"} title="מבית HTH">
      <svg viewBox={HTH_VIEWBOX} role="img" aria-label="HTH · אנשים · נתונים · משמעות" focusable="false" dangerouslySetInnerHTML={{ __html: HTH_INNER }} />
    </span>
  );
}

export function SkipLink() {
  return <a className="skip-link" href="#main-content">דילוג לתוכן הראשי</a>;
}

/* ---------- תפריט נגישות ---------- */
type A11yKey = "contrast" | "links" | "font" | "still";
type A11y = Partial<Record<A11yKey, boolean>> & { text?: number };
const A11Y_STORE = "rega-a11y";
const SIZES = ["100%", "115%", "130%", "150%"];
const OPTS: { k: A11yKey; label: string }[] = [
  { k: "contrast", label: "ניגודיות גבוהה" },
  { k: "links", label: "הדגשת קישורים וכפתורים" },
  { k: "font", label: "גופן קריא" },
  { k: "still", label: "עצירת אנימציות" },
];

export function loadA11y(): A11y {
  try { return JSON.parse(localStorage.getItem(A11Y_STORE) || "{}") as A11y; } catch { return {}; }
}

export function applyA11y(s: A11y) {
  const r = document.documentElement;
  if (s.text) r.setAttribute("data-a11y-text", String(s.text)); else r.removeAttribute("data-a11y-text");
  for (const { k } of OPTS) { if (s[k]) r.setAttribute(`data-a11y-${k}`, ""); else r.removeAttribute(`data-a11y-${k}`); }
  try { localStorage.setItem(A11Y_STORE, JSON.stringify(s)); } catch { /* מצב פרטי — לא נזכר */ }
}

const A11Y_ICON = <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="4.6" r="1.8" fill="currentColor" stroke="none" /><path d="M5 8.2c2.3.7 4.6 1 7 1s4.7-.3 7-1M12 9.2v5.3M12 14.5l-3 6M12 14.5l3 6" /></svg>;
const SUN = <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>;
const MOON = <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" /></svg>;

export function A11yMenu() {
  const [s, setS] = useState<A11y>(loadA11y);
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const update = (n: A11y) => { setS(n); applyA11y(n); };

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector("button")?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    const click = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !btn.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("keydown", key); document.addEventListener("click", click);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("click", click); };
  }, [open]);

  const text = s.text ?? 0;
  return (
    <div className="a11y-wrap">
      <button ref={btn} type="button" className="pill icon" aria-expanded={open} aria-controls="a11yPanel" aria-label="תפריט נגישות" onClick={() => setOpen(!open)}>{A11Y_ICON}</button>
      <div ref={panel} className="a11y-panel" id="a11yPanel" role="group" aria-label="הגדרות נגישות" hidden={!open}>
        <p className="a11y-title">נגישות</p>
        <div className="a11y-row" role="group" aria-label="גודל טקסט">
          <span>גודל טקסט</span>
          <button type="button" aria-label="הקטנת טקסט" disabled={!text} onClick={() => update({ ...s, text: Math.max(0, text - 1) || undefined })}>א-</button>
          <output aria-live="polite">{SIZES[text]}</output>
          <button type="button" aria-label="הגדלת טקסט" disabled={text >= 3} onClick={() => update({ ...s, text: Math.min(3, text + 1) })}>א+</button>
        </div>
        {OPTS.map(({ k, label }) => (
          <button key={k} type="button" className="a11y-opt" aria-pressed={!!s[k]} onClick={() => update({ ...s, [k]: !s[k] || undefined })}>{label}</button>
        ))}
        <div className="a11y-foot">
          <button type="button" onClick={() => update({})}>איפוס</button>
          <a href="/accessibility">הצהרת נגישות</a>
        </div>
      </div>
    </div>
  );
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(savedTheme());
  const toggle = () => { const t: Theme = theme === "dark" ? "light" : "dark"; setTheme(t); applyTheme(t); };
  return (
    <button type="button" className="pill icon" aria-label={theme === "dark" ? "מעבר לתצוגת יום" : "מעבר לתצוגת לילה"} onClick={toggle}>{theme === "dark" ? SUN : MOON}</button>
  );
}

/** הסרגל העליון האחיד: שם האתר והלוגו HTH הקטן, נגישות ויום/לילה */
export function TopBar({ home = false }: { home?: boolean }) {
  const name = <>רגע לברך<i>.</i></>;
  return (
    <header className="top">
      <div className="brand">
        {home ? <span className="logo">{name}</span> : <a href="/" className="logo" style={{ textDecoration: "none" }}>{name}</a>}
        <HthLogo />
      </div>
      <div className="actions">
        <A11yMenu />
        <ThemeToggle />
      </div>
    </header>
  );
}

/** התחתית האחידה: הלוגו הגדול, קישורי מידע והמייל היחיד של צוות האתר */
export function KitFooter() {
  return (
    <div className="kit-foot">
      <nav className="links" aria-label="מידע על האתר">
        <a href="/about">על רגע לברך</a><a href="/privacy">פרטיות</a><a href="/accessibility">הצהרת נגישות</a><a href="/terms">תנאי שימוש</a><a href="/contact">פנייה אלינו</a>
      </nav>
      <p className="mail">צוות האתר: <a href={`mailto:${CONTACT_EMAIL}`} dir="ltr">{CONTACT_EMAIL}</a></p>
      <HthLogo big />
    </div>
  );
}
