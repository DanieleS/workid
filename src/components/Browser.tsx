import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import type { Browser as B } from "../store";
import { Scene3D } from "./Scene3D";
import { Site } from "./Site";
import { Window } from "./Window";

export function Browser({ b, z, onFocus, onClose }: { b: B; z: number; onFocus: () => void; onClose: () => void }) {
  // Random size/position each time the window opens.
  const pos = useMemo(() => {
    const w = Math.min(640, Math.max(420, innerWidth * 0.42));
    const h = Math.min(innerHeight - 140, Math.max(420, innerHeight * 0.72));
    const minL = innerWidth * 0.4;
    return {
      width: w, height: h,
      left: minL + Math.random() * Math.max(0, innerWidth - w - 20 - minL),
      top: 40 + Math.random() * Math.max(0, innerHeight - h - 120),
    };
  }, []);

  // "Hot reload" flash on every update.
  const [flash, setFlash] = useState(0);
  useEffect(() => {
    setFlash(b.rev);
    const t = setTimeout(() => setFlash(0), 1400);
    return () => clearTimeout(t);
  }, [b.rev]);

  const https = b.url.startsWith("https");
  return (
    <Window
      className="browser"
      style={pos}
      z={z}
      onFocus={onFocus}
      onClose={onClose}
      titlebar={
        <>
          <div className="tab">{b.hero} {b.title}</div>
          <span className="close" data-noclick onPointerDown={(e) => { e.stopPropagation(); onClose(); }}>✕</span>
        </>
      }
    >
      <div className="urlbar">
        <span>‹ › ⟳</span>
        <span className="url">
          {https ? <span className="lock">🔒 </span> : null}
          {b.url}
        </span>
        <span>☆</span>
      </div>
      <div className="viewport">
        {b.view.kind === "web" ? <Site s={b.view.site} /> : <Scene3D key={b.view.key} w={b.view.world} />}
        <AnimatePresence>
          {flash > 0 && (
            <motion.div key={flash} className="hmr" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              ⚡ {https ? "online!" : "hot reload"}
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {flash > 0 && <motion.div key={"f" + flash} className="flash" initial={{ opacity: 0.7 }} animate={{ opacity: 0 }} transition={{ duration: 0.6 }} />}
        </AnimatePresence>
      </div>
    </Window>
  );
}
