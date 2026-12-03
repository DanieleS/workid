// Every key press or click is "work". The engine waits on waitKey() while the
// child types; while Claude is working, mashing keys makes everything faster.

type Waiter = () => void;
type Listener = (e: { key?: string; x?: number; y?: number }) => void;

let waiters: Waiter[] = [];
let boost = 0;
const listeners: Listener[] = [];
export let lastInput = performance.now();

export function onPoke(fn: Listener) {
  listeners.push(fn);
  return () => {
    const i = listeners.indexOf(fn);
    if (i >= 0) listeners.splice(i, 1);
  };
}

export function poke(e: { key?: string; x?: number; y?: number }) {
  lastInput = performance.now();
  listeners.forEach((l) => l(e));
  if (waiters.length) {
    const w = waiters;
    waiters = [];
    w.forEach((f) => f());
  } else {
    boost = Math.min(boost + 2.5, 14);
  }
}

export const waitKey = () => new Promise<void>((r) => waiters.push(r));
export const isWaiting = () => waiters.length > 0;

/** Sleep that runs faster while keys are being mashed. */
export function sleep(ms: number) {
  return new Promise<void>((resolve) => {
    let done = 0;
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      done += (now - last) * (1 + boost);
      last = now;
      if (done >= ms) resolve();
      else setTimeout(tick, 16);
    };
    tick();
  });
}

setInterval(() => {
  boost *= 0.85;
  if (boost < 0.05) boost = 0;
}, 100);

export function goFullscreen() {
  const el = document.documentElement;
  if (document.fullscreenElement || !el.requestFullscreen) return;
  el.requestFullscreen()
    .then(() => {
      const kb = (navigator as Navigator & { keyboard?: { lock?: () => Promise<void> } }).keyboard;
      kb?.lock?.().catch(() => {});
    })
    .catch(() => {});
}
