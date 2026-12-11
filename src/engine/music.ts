/** הנעימות — כליות בלבד, 120 BPM, 20 שניות, עם עצירות ב-7.75 ו-15.75 ומכת סיום ב-19.5;
 *  כל נעימה מתאימה לכל רעיון. נוצרות ב-scripts/music.py
 *  הנחיה קבועה: סרטון תמיד עם צליל — אין אפשרות "בלי מוזיקה". */
export interface Track { id: string; label: string; file: string }

export const TRACKS: Track[] = [
  { id: "festive", label: "חגיגית", file: "/music/festive.aac" },
  { id: "beat", label: "קצבית", file: "/music/beat.aac" },
  { id: "uplift", label: "מרוממת", file: "/music/uplift.aac" },
  { id: "calm", label: "שקטה", file: "/music/calm.aac" },
];

export const trackById = (id: string) => TRACKS.find((t) => t.id === id) ?? TRACKS[0];
