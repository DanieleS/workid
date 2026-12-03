import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { LEVELS } from "../content";
import { onPoke } from "../input";
import { sound } from "../sound";
import { levelOf, levelProgress, useStore } from "../store";

/* ---------- top menu bar with XP ---------- */
export function MenuBar() {
  const xp = useStore((s) => s.xp);
  const muted = useStore((s) => s.muted);
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 10000);
    return () => clearInterval(iv);
  }, []);
  const lvl = Math.min(levelOf(xp), LEVELS.length - 1);
  const pct = levelProgress(xp) * 100;
  return (
    <div className="menubar">
      <b>Terminale</b>
      <span>File</span><span>Modifica</span><span>Vista</span><span>Finestra</span>
      <span className="sp" />
      <span className="xp" title={`${xp} XP`}>
        ⭐ Liv. {lvl + 1} · {LEVELS[lvl]}
        <span className="xpbar"><motion.i animate={{ width: `${pct}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} /></span>
      </span>
      <span
        className="mute"
        data-noclick
        onPointerDown={(e) => { e.stopPropagation(); sound.toggle(); useStore.getState().set({ muted: !muted }); }}
      >
        {muted ? "🔇" : "🔊"}
      </span>
      <span>
        {now.toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" })}{"  "}
        {now.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}
      </span>
    </div>
  );
}

/* ---------- dock ---------- */
const APPS = [
  { id: "finder", e: "🗂️", n: "File" },
  { id: "term", e: "💻", n: "Terminale" },
  { id: "browser", e: "🌐", n: "Browser" },
  { id: "chat", e: "💬", n: "Chat" },
  { id: "music", e: "🎵", n: "Musica" },
  { id: "paint", e: "🎨", n: "Disegno" },
  { id: "trash", e: "🗑️", n: "Cestino" },
];
export function Dock() {
  const dock = useStore((s) => s.dock);
  const browser = useStore((s) => s.browser);
  const [bounce, setBounce] = useState<{ id: string; n: number } | null>(null);
  useEffect(() => {
    if (!dock) return;
    setBounce({ id: dock, n: Date.now() });
    useStore.getState().set({ dock: null });
  }, [dock]);
  return (
    <div className="dock">
      {APPS.map((a) => (
        <motion.div
          key={bounce?.id === a.id ? a.id + bounce.n : a.id}
          className="app"
          title={a.n}
          animate={bounce?.id === a.id ? { y: [0, -22, 0, -12, 0] } : {}}
          transition={{ duration: 0.9 }}
          whileHover={{ scale: 1.35, y: -8 }}
        >
          {a.e}
          {(a.id === "term" || (a.id === "browser" && browser)) && <i className="running" />}
        </motion.div>
      ))}
    </div>
  );
}

/* ---------- notifications ---------- */
export function Toasts() {
  const toasts = useStore((s) => s.toasts);
  return (
    <div className="toasts">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            className="toast"
            initial={{ x: 380, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 380, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 26 }}
          >
            <span className="ti">{t.icon}</span>
            <div>
              <div className="tt">{t.title} <span className="c-d">· ora</span></div>
              <div>{t.body}</div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ---------- level up ---------- */
export function LevelUp() {
  const lvl = useStore((s) => s.levelUp);
  return (
    <AnimatePresence>
      {lvl != null && (
        <motion.div className="levelup" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div
            className="lu-card"
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 12 }}
          >
            <motion.div className="trophy" animate={{ rotateY: 360 }} transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }}>🏆</motion.div>
            <div className="lu-t">Livello {lvl + 1}!</div>
            <div className="lu-s">Sei diventata <b>{LEVELS[lvl]}</b></div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- flying key caps and click ripples ---------- */
type Fx = { id: number; kind: "key" | "ripple"; x: number; y: number; label: string; hue: number };
let fxId = 0;
const keyLabel = (k: string) =>
  ({ " ": "␣", Enter: "↵", Backspace: "⌫", Tab: "⇥", Shift: "⇧", Control: "⌃", Alt: "⌥", Meta: "⌘", Escape: "esc", ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→", CapsLock: "⇪" } as Record<string, string>)[k] ??
  (k.length <= 3 ? k : k.slice(0, 3));

export function Effects() {
  const [fx, setFx] = useState<Fx[]>([]);
  useEffect(
    () =>
      onPoke((e) => {
        const id = ++fxId;
        const item: Fx = e.key != null
          ? { id, kind: "key", x: innerWidth * (0.08 + Math.random() * 0.5), y: innerHeight - 140, label: keyLabel(e.key), hue: Math.random() * 360 }
          : { id, kind: "ripple", x: e.x ?? 0, y: e.y ?? 0, label: "", hue: Math.random() * 360 };
        setFx((f) => [...f.slice(-24), item]);
        setTimeout(() => setFx((f) => f.filter((x) => x.id !== id)), 1100);
      }),
    [],
  );
  return (
    <div className="fx">
      {fx.map((f) =>
        f.kind === "key" ? (
          <motion.div
            key={f.id}
            className="keycap"
            style={{ left: f.x, top: f.y, background: `hsl(${f.hue} 90% 70%)` }}
            initial={{ y: 0, scale: 0.5, opacity: 1, rotate: 0 }}
            animate={{ y: -220 - Math.random() * 120, scale: 1.3, opacity: 0, rotate: Math.random() * 60 - 30 }}
            transition={{ duration: 1.05, ease: "easeOut" }}
          >
            {f.label}
          </motion.div>
        ) : (
          <motion.div
            key={f.id}
            className="ripple"
            style={{ left: f.x, top: f.y, borderColor: `hsl(${f.hue} 90% 70%)` }}
            initial={{ scale: 0, opacity: 1 }}
            animate={{ scale: 3, opacity: 0 }}
            transition={{ duration: 0.7 }}
          />
        ),
      )}
    </div>
  );
}
