import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Browser } from "./components/Browser";
import { Dock, Effects, LevelUp, MenuBar, Toasts } from "./components/Chrome";
import { Terminal } from "./components/Terminal";
import { KID, run } from "./engine";
import { goFullscreen, isWaiting, lastInput, poke } from "./input";
import { sound } from "./sound";
import { useStore } from "./store";

export function App() {
  const started = useStore((s) => s.started);
  const browser = useStore((s) => s.browser);
  const [idle, setIdle] = useState(false);

  // Global input: every key, click or tap is work. The page is built for a
  // toddler mashing randomly, so nothing needs precision and as many browser
  // gestures/shortcuts as possible are swallowed.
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

    let repeats = 0;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "F11" || e.key === "F12") return;
      e.preventDefault();
      e.stopPropagation();
      // A key held down fires dozens of events per second: count one in four.
      if (e.repeat && ++repeats % 4 !== 0) return;
      go({ key: e.key });
    };
    const onPointer = (e: PointerEvent) => {
      e.preventDefault();
      go({ x: e.clientX, y: e.clientY });
    };
    const block = (e: Event) => e.preventDefault();

    // Trackpad "swipe back" / Backspace navigation: stay on this page.
    history.pushState(null, "", location.href);
    const onPop = () => history.pushState(null, "", location.href);

    const opts = { passive: false, capture: true } as const;
    addEventListener("keydown", onKey, opts);
    addEventListener("pointerdown", onPointer, opts);
    addEventListener("popstate", onPop);
    const blocked = ["contextmenu", "wheel", "touchmove", "auxclick", "dragstart", "selectstart", "gesturestart", "dblclick"];
    blocked.forEach((ev) => addEventListener(ev, block, opts));
    const onMouseDown = (e: MouseEvent) => { if (e.button !== 0) e.preventDefault(); }; // middle-click autoscroll
    addEventListener("mousedown", onMouseDown, opts);

    const iv = setInterval(() => setIdle(performance.now() - lastInput > 15000 && isWaiting()), 1000);
    return () => {
      removeEventListener("keydown", onKey, opts);
      removeEventListener("pointerdown", onPointer, opts);
      removeEventListener("popstate", onPop);
      blocked.forEach((ev) => removeEventListener(ev, block, opts));
      removeEventListener("mousedown", onMouseDown, opts);
      clearInterval(iv);
    };
  }, []);

  return (
    <div className={`desktop ${idle ? "idle" : ""}`}>
      <MenuBar />
      {started && (
        <>
          <Terminal />
          <AnimatePresence>
            {browser && (
              <Browser key="browser" b={browser} />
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
