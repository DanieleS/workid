import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Browser } from "./components/Browser";
import { Dock, Effects, LevelUp, MenuBar, Toasts } from "./components/Chrome";
import { Terminal } from "./components/Terminal";
import { Wallpaper3D } from "./components/Wallpaper3D";
import { KID, run } from "./engine";
import { goFullscreen, isWaiting, lastInput, poke } from "./input";
import { sound } from "./sound";
import { useStore } from "./store";

export function App() {
  const started = useStore((s) => s.started);
  const browser = useStore((s) => s.browser);
  const focus = useStore((s) => s.focus);
  const set = useStore((s) => s.set);
  const [idle, setIdle] = useState(false);

  // Global input: every key and every click is work.
  useEffect(() => {
    const go = (e: { key?: string; x?: number; y?: number }) => {
      sound.click();
      goFullscreen();
      if (!useStore.getState().started) {
        useStore.getState().set({ started: true });
        addEventListener("beforeunload", (ev) => ev.preventDefault());
        run();
        return;
      }
      poke(e);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "F11" || e.key === "F12") return;
      e.preventDefault();
      go({ key: e.key });
    };
    const onPointer = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("[data-noclick]")) return;
      go({ x: e.clientX, y: e.clientY });
    };
    const noMenu = (e: Event) => e.preventDefault();
    addEventListener("keydown", onKey);
    addEventListener("pointerdown", onPointer);
    addEventListener("contextmenu", noMenu);
    addEventListener("wheel", noMenu, { passive: false });
    const iv = setInterval(() => setIdle(performance.now() - lastInput > 15000 && isWaiting()), 1000);
    return () => {
      removeEventListener("keydown", onKey);
      removeEventListener("pointerdown", onPointer);
      removeEventListener("contextmenu", noMenu);
      removeEventListener("wheel", noMenu);
      clearInterval(iv);
    };
  }, []);

  return (
    <div className={`desktop ${idle ? "idle" : ""}`}>
      <Wallpaper3D />
      <MenuBar />
      {started && (
        <>
          <Terminal z={focus === "term" ? 30 : 20} onFocus={() => set({ focus: "term" })} />
          <AnimatePresence>
            {browser && (
              <Browser
                key="browser"
                b={browser}
                z={focus === "browser" ? 30 : 20}
                onFocus={() => set({ focus: "browser" })}
                onClose={() => set({ browser: null, focus: "term" })}
              />
            )}
          </AnimatePresence>
        </>
      )}
      <Dock />
      <Toasts />
      <LevelUp />
      <Effects />
      <AnimatePresence>
        {!started && (
          <motion.div className="start" exit={{ opacity: 0, scale: 1.2 }} transition={{ duration: 0.4 }}>
            <div>
              <motion.div className="big" animate={{ y: [0, -18, 0] }} transition={{ repeat: Infinity, duration: 1.4 }}>👩‍💻</motion.div>
              <h1>{KID ? `Pronta a lavorare, ${KID}?` : "Pronta a lavorare?"}</h1>
              <p>Premi un tasto qualsiasi <kbd>⌨</kbd> o clicca 🖱️</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
