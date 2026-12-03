import { motion, useDragControls } from "motion/react";
import type { CSSProperties, ReactNode } from "react";

interface Props {
  className?: string;
  style?: CSSProperties;
  z: number;
  onFocus?: () => void;
  onClose?: () => void;
  titlebar: ReactNode;
  children: ReactNode;
}

/** A macOS-style window, draggable by its title bar. */
export function Window({ className = "", style, z, onFocus, onClose, titlebar, children }: Props) {
  const controls = useDragControls();
  return (
    <motion.div
      className={`win ${className}`}
      style={{ ...style, zIndex: z }}
      drag
      dragListener={false}
      dragControls={controls}
      dragMomentum={false}
      initial={{ scale: 0.6, opacity: 0, y: 40 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      exit={{ scale: 0.6, opacity: 0, y: 40, transition: { duration: 0.2 } }}
      transition={{ type: "spring", stiffness: 320, damping: 24 }}
      onPointerDown={onFocus}
    >
      <div className="titlebar" onPointerDown={(e) => controls.start(e)}>
        <div className="lights">
          <i data-noclick onPointerDown={(e) => { e.stopPropagation(); onClose?.(); }} />
          <i />
          <i />
        </div>
        {titlebar}
      </div>
      {children}
    </motion.div>
  );
}
