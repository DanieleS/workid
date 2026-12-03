import { create } from "zustand";
import type { Site } from "./content";
import { uid } from "./util";

/* ---------- terminal lines ---------- */
export type TodoState = "todo" | "now" | "done";
export type DiffRow = { t: " " | "+" | "-"; no: number; text: string };

export type Line =
  | { id: number; kind: "welcome"; greet: string; cwd: string }
  | { id: number; kind: "user"; text: string }
  | { id: number; kind: "text"; text: string; done: boolean }
  | { id: number; kind: "tool"; name: string; arg: string; status: "run" | "ok" | "err"; out: string[] }
  | { id: number; kind: "diff"; rows: DiffRow[]; more?: string }
  | { id: number; kind: "todos"; items: { text: string; state: TodoState }[] }
  | { id: number; kind: "perm"; file: string; sel: number }
  | { id: number; kind: "progress"; label: string; pct: number };

type NewLine = Line extends infer L ? (L extends Line ? Omit<L, "id"> : never) : never;

export interface Toast {
  id: number;
  icon: string;
  title: string;
  body: string;
}

export interface Browser {
  url: string;
  site: Site;
  rev: number;
}

interface State {
  started: boolean;
  lines: Line[];
  title: string;
  input: string;
  placeholder: string;
  hint: string | null;
  spinner: { verb: string; tokens: number; secs: number } | null;
  mode: string | null;
  browser: Browser | null;
  toasts: Toast[];
  xp: number;
  levelUp: number | null; // level index to celebrate
  focus: "term" | "browser";
  muted: boolean;
  dock: string | null; // app icon currently bouncing
  scene: { emojis: string[]; colors: string[] }; // drives the 3D wallpaper

  push: (l: NewLine) => number;
  update: (id: number, patch: Partial<Line> | ((l: Line) => Partial<Line>)) => void;
  remove: (id: number) => void;
  clear: () => void;
  set: (patch: Partial<State>) => void;
  toast: (t: Omit<Toast, "id">) => void;
  dropToast: (id: number) => void;
}

const MAX_LINES = 160;

export const useStore = create<State>((set) => ({
  started: false,
  lines: [],
  title: "claude",
  input: "",
  placeholder: "",
  hint: null,
  spinner: null,
  mode: null,
  browser: null,
  toasts: [],
  xp: 0,
  levelUp: null,
  focus: "term",
  muted: false,
  dock: null,
  scene: { emojis: ["⭐", "💻", "✨"], colors: ["#ff6fb5", "#9b5de5", "#4dabf7"] },

  push: (l) => {
    const id = uid();
    set((s) => ({ lines: [...s.lines, { ...l, id } as Line].slice(-MAX_LINES) }));
    return id;
  },
  update: (id, patch) =>
    set((s) => ({
      lines: s.lines.map((l) => (l.id === id ? ({ ...l, ...(typeof patch === "function" ? patch(l) : patch) } as Line) : l)),
    })),
  remove: (id) => set((s) => ({ lines: s.lines.filter((l) => l.id !== id) })),
  clear: () => set({ lines: [] }),
  set: (patch) => set(patch),
  toast: (t) => {
    const id = uid();
    set((s) => ({ toasts: [...s.toasts, { ...t, id }].slice(-3) }));
    setTimeout(() => useStore.getState().dropToast(id), 5200);
  },
  dropToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export const store = () => useStore.getState();

// Each level needs a bit more XP than the previous one: 80, 160, 240, ...
const xpFor = (level: number) => (40 * level * (level + 1)); // total XP to reach `level`
export const levelOf = (xp: number) => {
  let l = 0;
  while (xp >= xpFor(l + 1)) l++;
  return l;
};
export const levelProgress = (xp: number) => {
  const l = levelOf(xp);
  return (xp - xpFor(l)) / (xpFor(l + 1) - xpFor(l));
};
