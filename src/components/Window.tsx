import { motion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";

interface Props {
  className?: string;
  style?: CSSProperties;
  z: number;
  titlebar: ReactNode;
  children: ReactNode;
}

/**
 * A macOS-style window. Deliberately NOT interactive: no dragging, no close
 * button, no focus on click. A toddler's random clicks must never move or close
 * anything — every click is just "work".
 */
export function Window({ className = "", style, z, titlebar, children }: Props) {
  return (
    <motion.div
      className={`win ${className}`}
      style={{ ...style, zIndex: z }}
      initial={{ scale: 0.6, opacity: 0, y: 40 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      exit={{ scale: 0.6, opacity: 0, y: 40, transition: { duration: 0.2 } }}
      transition={{ type: "spring", stiffness: 320, damping: 24 }}
    >
      <div className="titlebar">
        <div className="lights"><i /><i /><i /></div>
        {titlebar}
      </div>
      {children}
    </motion.div>
  );
}
