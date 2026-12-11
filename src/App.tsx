import { useEffect, useMemo, useRef, useState } from "react";
import { ideaById, IDEAS } from "./engine/ideas";
import { TRACKS, trackById } from "./engine/music";
import { PALETTES, paletteById } from "./engine/palettes";
import { renderVideo, type VideoFile } from "./engine/render";
import { defaults, visible, type Assets, type Field, type Idea, type Palette, type Values } from "./engine/types";
import { Preview } from "./components/Preview";
import { Info, INFO_PATHS, type InfoPath } from "./pages/Info";
import { track, trackVisit } from "./lib/track";
import { VIDEO } from "./engine/types";
import { Stats } from "./components/Stats";
import { applyTheme, savedTheme, type Theme } from "./lib/theme";
import { isClosed, reopensAt } from "./lib/shabbat";

const SUN = <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>;
const MOON = <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" /></svg>;

/** תמונה של הגולש: מוקטנת במכשיר, לא עולה לשום מקום */
async function loadImage(file: File) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
  return k < 1 ? createImageBitmap(bmp, { resizeWidth: Math.round(bmp.width * k), resizeHeight: Math.round(bmp.height * k) }) : bmp;
}

export function App() {
  const path = location.pathname.replace(/\/$/, "") as InfoPath;
  return (INFO_PATHS as readonly string[]).includes(path) ? <Info path={path} /> : <Home />;
}

function Home() {
  const [closed, setClosed] = useState(isClosed());
  useEffect(() => { const id = setInterval(() => setClosed(isClosed()), 60_000); return () => clearInterval(id); }, []);
  const [theme, setTheme] = useState<Theme>(savedTheme());
  const [ideaId, setIdeaId] = useState(() => ideaById(new URLSearchParams(location.search).get("b")).id);
  const idea = ideaById(ideaId);
  const [values, setValues] = useState<Values>(() => defaults(idea));
  const [paletteId, setPaletteId] = useState(PALETTES[0].id);
  const [trackId, setTrackId] = useState(TRACKS[0].id);
  const [assets, setAssets] = useState<Assets>({ image: null });
  const [progress, setProgress] = useState<number | null>(null);
  const [video, setVideo] = useState<(VideoFile & { url: string }) | null>(null);
  const [error, setError] = useState("");
  const palette = paletteById(paletteId);
  const fileName = useMemo(() => video?.name ?? "", [video]);
  useEffect(() => { if (!closed) trackVisit(); }, [closed]);

  if (closed) return (
    <main className="closed">
      <span className="logo">רגע לברך<i>.</i></span>
      <h1>סגור בשבת ובחג</h1>
      <p>נשמח לברך איתכם שוב {reopensAt()}.</p>
    </main>
  );

  const set = (id: string, v: string) => { setValues({ ...values, [id]: v }); setVideo(null); };
  const choose = (i: Idea) => {
    if (i.id === idea.id) return;
    setIdeaId(i.id); setValues(defaults(i)); setVideo(null);
    const u = new URL(location.href); u.searchParams.set("b", i.id); history.replaceState(null, "", u);
  };
  const isInvite = idea.id === "simcha";
  const field = (f: Field) => !visible(f, values) ? null : f.kind === "select" ? (
    <label key={f.id}>{f.label}
      <select value={values[f.id]} onChange={(e) => set(f.id, e.target.value)}>{f.options!.map((o) => <option key={o}>{o}</option>)}</select>
    </label>
  ) : (
    <label key={f.id}>{f.label}
      <input type={f.kind} value={values[f.id]} maxLength={f.max} required={!f.optional} onChange={(e) => set(f.id, e.target.value)} />
    </label>
  );
  const toggleTheme = () => { const t = theme === "dark" ? "light" : "dark"; setTheme(t); applyTheme(t); };

  async function make() {
    setError(""); setVideo(null); setProgress(0);
    try {
      const f = await renderVideo({ idea, values, palette, assets, music: trackById(trackId).file }, setProgress);
      setVideo({ ...f, url: URL.createObjectURL(f.blob) });
      track("create", { idea: idea.id, palette: paletteId, music: trackId, ms: Math.round(f.ms) });
    } catch {
      setError("משהו השתבש. אפשר לנסות שוב.");
    } finally { setProgress(null); }
  }

  async function share() {
    if (!video) return;
    const file = new File([video.blob], video.name, { type: video.type });
    track("share", { idea: idea.id });
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: "רגע לברך" }).catch(() => {});
    else { const a = document.createElement("a"); a.href = video.url; a.download = video.name; a.click(); }
  }

  /** הברכה כתמונה — למי שמקבל בטלפון בלי וידאו */
  function poster() {
    const c = document.createElement("canvas"); c.width = VIDEO.W; c.height = VIDEO.H;
    idea.draw(c.getContext("2d")!, 0, values, palette, assets);
    c.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `rega-${idea.id}.jpg`; a.click();
      track("image", { idea: idea.id });
    }, "image/jpeg", 0.92);
  }

  return (
    <div className="page">
      <header className="top">
        <div className="brand"><span className="logo">רגע לברך<i>.</i></span></div>
        <div className="actions">
          <button type="button" className="pill icon" aria-label={theme === "dark" ? "מעבר לתצוגת יום" : "מעבר לתצוגת לילה"} onClick={toggleTheme}>{theme === "dark" ? SUN : MOON}</button>
        </div>
      </header>

      <section className="hero">
        <h1>רגע אחד,<br />והברכה מוכנה.</h1>
        <p>סרטון ברכה אישי — לשמחה, לחג, לשבת או לעסק. מוכן לשליחה בוואטסאפ. בחינם.</p>
      </section>

      <main className="main">
        <section className="pick" aria-labelledby="pick-h">
          <h2 className="step" id="pick-h"><b>01</b>על מה מברכים?</h2>
          <div className="ideas" role="group" aria-labelledby="pick-h">
            {IDEAS.map((i) => (
              <button key={i.id} type="button" className="idea" aria-pressed={i.id === idea.id} onClick={() => choose(i)}>
                <span className="thumb" aria-hidden="true"><Thumb idea={i} palette={palette} /></span>
                <span className="txt"><span className="nm">{i.name}</span>{i.blurb && <span className="mt">{i.blurb}</span>}</span>
              </button>
            ))}
          </div>
        </section>

        <form className="form" onSubmit={(e) => { e.preventDefault(); void make(); }}>
          <h2 className="step"><b>02</b>מה לכתוב?</h2>
          {idea.fields.filter((f) => f.group !== "look").map(field)}
          <h2 className="step" style={{ marginTop: 8 }}><b>03</b>צבע, צליל וסגנון</h2>
          <div className="swatches" role="group" aria-label="צבעים">
            {PALETTES.map((p) => <button key={p.id} type="button" className="swatch" style={{ background: p.swatch }} aria-label={p.label} aria-pressed={p.id === paletteId} onClick={() => { setPaletteId(p.id); setVideo(null); }} />)}
          </div>
          {idea.fields.filter((f) => f.group === "look").map(field)}
          <label>מוזיקה
            <select value={trackId} onChange={(e) => { setTrackId(e.target.value); setVideo(null); }}>{TRACKS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select>
          </label>
          <label className="ghost" style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", color: "var(--ink)", cursor: "pointer" }}>
            {assets.image ? "החלפת התמונה" : "+ תמונה או לוגו"}
            <input type="file" accept="image/*" className="sr" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setAssets({ image: await loadImage(f) }); setVideo(null); } }} />
          </label>
          {assets.image && <button type="button" className="ghost" onClick={() => { setAssets({ image: null }); setVideo(null); }}>הסרת התמונה</button>}
          <button className="go" type="submit" disabled={progress !== null}>{progress === null ? "לברך" : `עוד רגע… ${Math.round(progress * 100)}%`}</button>
          {error && <p role="alert" style={{ margin: 0, color: "var(--acc)" }}>{error}</p>}
        </form>

        <div className="stage" aria-live="polite">
          {video ? (
            <>
              <div className="screen"><video src={video.url} controls playsInline autoPlay /></div>
              <div className="result">
                <div className="acts">
                  <button type="button" className="primary" onClick={() => void share()}>שליחה</button>
                  <a href={video.url} download={fileName} onClick={() => track("download", { idea: idea.id })}>הורדה</a>
                  <button type="button" className="wide" onClick={poster}>{isInvite ? "ההזמנה גם כתמונה" : "הברכה גם כתמונה"}</button>
                </div>
                <button type="button" className="pill" onClick={() => setVideo(null)}>חזרה לעריכה</button>
              </div>
            </>
          ) : <Preview idea={idea} values={values} palette={palette} assets={assets} music={trackById(trackId).file} />}
        </div>
      </main>

      <Stats />

      <footer className="foot">
        <About />
      </footer>
    </div>
  );
}

/** תמונה קטנה של כל ברכה — הפריים הראשון שלה, בצבע שנבחר */
function Thumb({ idea, palette }: { idea: Idea; palette: Palette }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let off = false;
    const paint = () => {
      const el = ref.current; if (off || !el) return;
      const big = document.createElement("canvas"); big.width = VIDEO.W; big.height = VIDEO.H;
      try { idea.draw(big.getContext("2d")!, 0, defaults(idea), palette, { image: null }); } catch { return; }
      const c = el.getContext("2d"); if (!c) return;
      c.drawImage(big, 0, 0, el.width, el.height);
    };
    const run = () => (window.requestIdleCallback ? window.requestIdleCallback(paint) : setTimeout(paint, 30));
    void (document.fonts?.ready ?? Promise.resolve()).then(run);
    return () => { off = true; };
  }, [idea, palette]);
  return <canvas ref={ref} width={216} height={384} />;
}

function About() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="pill" aria-expanded={open} onClick={() => setOpen(!open)} style={{ color: "var(--soft)" }}>אודות</button>
      {open && <div className="links"><a href="/about">על רגע לברך</a><a href="/privacy">פרטיות</a><a href="/accessibility">הצהרת נגישות</a><a href="/terms">תנאי שימוש</a><a href="/contact">פנייה אלינו</a></div>}
    </>
  );
}
