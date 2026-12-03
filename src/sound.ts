import { rand } from "./util";

let ac: AudioContext | null = null;
// Sound can only be turned off from the URL (?suoni=no): no button a toddler could hit.
export const muted = new URLSearchParams(location.search).get("suoni") === "no";

function blip(freq: number, dur: number, type: OscillatorType, vol: number, when = 0) {
  if (muted) return;
  try {
    ac ||= new AudioContext();
    const t = ac.currentTime + when;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch {
    /* audio not available */
  }
}

export const sound = {
  click: () => blip(rand(1400, 2600), 0.035, "square", 0.022),
  ding: () => {
    blip(880, 0.25, "sine", 0.12);
    blip(1320, 0.4, "sine", 0.1, 0.12);
  },
  pop: () => {
    blip(500, 0.12, "triangle", 0.12);
    blip(900, 0.15, "triangle", 0.08, 0.06);
  },
  notify: () => {
    blip(1046, 0.12, "sine", 0.1);
    blip(1568, 0.2, "sine", 0.08, 0.09);
  },
  fanfare: () => [523, 659, 784, 1046].forEach((f, i) => blip(f, i === 3 ? 0.6 : 0.18, "triangle", 0.12, i * 0.13)),
  error: () => blip(180, 0.3, "sawtooth", 0.05),
};
