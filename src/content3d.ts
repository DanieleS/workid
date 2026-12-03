import { pick, rand, shuffle, slugify, uid } from "./util";

/* =========================================================
   3D projects: a three.js scene the kid "builds" task by task.
   ========================================================= */

export type WorldId = "island" | "space" | "ocean" | "track";

export interface Kind3D {
  id: string; // also the Italian name, e.g. "albero"
  label: string; // "un albero"
  fn: string; // creaAlbero
  emoji: string;
  colors: [string, string][]; // [name, hex]
}

export const KINDS: Record<string, Kind3D> = {
  albero: { id: "albero", label: "un albero", fn: "creaAlbero", emoji: "🌳", colors: [["verde", "#2ec27e"], ["verde scuro", "#2b8a3e"], ["rosa", "#f783ac"], ["arancione", "#ff922b"]] },
  casetta: { id: "casetta", label: "una casetta", fn: "creaCasetta", emoji: "🏠", colors: [["gialla", "#ffd43b"], ["azzurra", "#74c0fc"], ["rosa", "#faa2c1"], ["bianca", "#f1f3f5"]] },
  stella: { id: "stella", label: "una stella", fn: "creaStella", emoji: "⭐", colors: [["dorata", "#fcc419"], ["argento", "#dee2e6"]] },
  fiore: { id: "fiore", label: "un fiore", fn: "creaFiore", emoji: "🌸", colors: [["rosa", "#f06595"], ["viola", "#9775fa"], ["rosso", "#fa5252"], ["giallo", "#ffd43b"]] },
  pianeta: { id: "pianeta", label: "un pianeta", fn: "creaPianeta", emoji: "🪐", colors: [["blu", "#4dabf7"], ["rosso", "#ff6b6b"], ["viola", "#9775fa"], ["verde", "#51cf66"], ["arancione", "#ffa94d"]] },
  luna: { id: "luna", label: "una luna", fn: "creaLuna", emoji: "🌙", colors: [["grigia", "#ced4da"], ["gialla", "#ffe066"]] },
  razzo: { id: "razzo", label: "un razzo", fn: "creaRazzo", emoji: "🚀", colors: [["rosso", "#fa5252"], ["bianco", "#f8f9fa"], ["blu", "#339af0"]] },
  pesce: { id: "pesce", label: "un pesce", fn: "creaPesce", emoji: "🐟", colors: [["arancione", "#ff922b"], ["giallo", "#fcc419"], ["blu", "#4dabf7"], ["rosa", "#f783ac"]] },
  medusa: { id: "medusa", label: "una medusa", fn: "creaMedusa", emoji: "🪼", colors: [["rosa", "#f783ac"], ["viola", "#b197fc"], ["azzurra", "#99e9f2"]] },
  alga: { id: "alga", label: "un'alga", fn: "creaAlga", emoji: "🌿", colors: [["verde", "#40c057"], ["verde acqua", "#20c997"]] },
  macchinina: { id: "macchinina", label: "una macchinina", fn: "creaMacchinina", emoji: "🚗", colors: [["rossa", "#fa5252"], ["blu", "#339af0"], ["gialla", "#fcc419"], ["verde", "#40c057"], ["rosa", "#f06595"]] },
  birillo: { id: "birillo", label: "un birillo", fn: "creaBirillo", emoji: "🚧", colors: [["arancione", "#ff922b"]] },
};

export interface WorldDef {
  id: WorldId;
  name: string;
  per: string; // used in "crea <per>"
  hero: string;
  kinds: string[];
  particles: { name: string; emoji: string };
  hasHero: boolean; // the island has a little character that hops around
}

export const WORLDS: WorldDef[] = [
  { id: "island", name: "Isola del Tesoro 3D", per: "un gioco 3D su un'isola", hero: "🏝️", kinds: ["albero", "casetta", "stella", "fiore"], particles: { name: "la neve", emoji: "❄️" }, hasHero: true },
  { id: "space", name: "Viaggio nello Spazio", per: "un sistema solare in 3D", hero: "🪐", kinds: ["pianeta", "luna", "razzo"], particles: { name: "le stelle cadenti", emoji: "☄️" }, hasHero: false },
  { id: "ocean", name: "Acquario 3D", per: "un acquario in 3D con i pesci", hero: "🐠", kinds: ["pesce", "medusa", "alga"], particles: { name: "le bolle", emoji: "🫧" }, hasHero: false },
  { id: "track", name: "Pista delle Macchinine", per: "una pista 3D per le macchinine", hero: "🏎️", kinds: ["macchinina", "albero", "birillo"], particles: { name: "i coriandoli", emoji: "🎉" }, hasHero: false },
];

export interface Item3D {
  id: number;
  kind: string;
  color: string;
  r: number; // distance from the center
  angle: number; // radians
  h: number; // height (fish, jellyfish)
  size: number;
}

export interface World3D {
  world: WorldId;
  title: string;
  hero: string;
  p: string; // hero color (character / sun / track)
  items: Item3D[];
  night: boolean;
  particles: boolean;
  orbit: boolean;
  speed: number;
  jump: boolean;
  lights: boolean;
  live: boolean;
}

/** Where a new item of a given kind goes in a given world. */
export function placeItem(world: WorldId, kind: string, n: number): Omit<Item3D, "id" | "color"> {
  const angle = Math.random() * Math.PI * 2;
  switch (world) {
    case "island":
      return { kind, r: 1.6 + Math.random() * 2.6, angle, h: 0, size: 0.8 + Math.random() * 0.5 };
    case "space":
      if (kind === "razzo") return { kind, r: 9 + Math.random() * 2, angle, h: rand(-1, 2), size: 1 };
      return { kind, r: 3 + n * 1.4 + Math.random(), angle, h: 0, size: kind === "luna" ? 0.35 : 0.5 + Math.random() * 0.5 };
    case "ocean":
      if (kind === "alga") return { kind, r: 1.5 + Math.random() * 4, angle, h: 0, size: 0.8 + Math.random() * 0.6 };
      return { kind, r: 1.5 + Math.random() * 3.5, angle, h: 1 + Math.random() * 3, size: 0.7 + Math.random() * 0.5 };
    case "track":
      if (kind === "macchinina") return { kind, r: 5, angle, h: 0, size: 1 };
      return { kind, r: pick([2 + Math.random() * 1.2, 7 + Math.random() * 2]), angle, h: 0, size: 0.8 + Math.random() * 0.5 };
  }
}

export function makeItem(world: WorldId, kind: string, n: number, color?: string): Item3D {
  return { id: uid(), color: color ?? pick(KINDS[kind].colors)[1], ...placeItem(world, kind, n) };
}

export const STACK_3D = {
  name: "Three.js",
  jsx: false,
  files: { app: "src/main.ts", hero: "src/scena.ts", css: "src/style.css", data: "src/oggetti/index.ts", test: "src/scena.test.ts" },
  create: (s: string) => `npm create vite@latest ${s} -- --template vanilla-ts`,
  port: 5173,
  ready: "VITE v8.4.1  ready in 244 ms",
};

export interface Project3D {
  kind: "3d";
  def: WorldDef;
  stack: typeof STACK_3D;
  slug: string;
  world: World3D;
  made: Set<string>; // object kinds that already have their own file
  tasksDone: number;
  tasksMax: number;
  last: string | null;
}

const HERO_COLORS = ["#ff6fb5", "#4dabf7", "#9b5de5", "#ff922b", "#2ec27e", "#fa5252"];

export function newProject3D(world?: string | null): Project3D {
  const def = WORLDS.find((w) => w.id === world) ?? pick(WORLDS);
  const kinds = shuffle(def.kinds);
  const items: Item3D[] = [];
  const n0 = def.id === "space" ? 3 : rand(3, 5);
  for (let i = 0; i < n0; i++) items.push(makeItem(def.id, kinds[i % kinds.length], i));
  return {
    kind: "3d",
    def,
    stack: STACK_3D,
    slug: slugify(def.name),
    made: new Set(items.map((i) => i.kind)),
    tasksDone: 0,
    tasksMax: rand(6, 9),
    last: null,
    world: {
      world: def.id, title: def.name, hero: def.hero, p: def.id === "space" ? "#ffb627" : pick(HERO_COLORS),
      items, night: false, particles: false, orbit: false, speed: 1, jump: false, lights: true, live: false,
    },
  };
}

/* ---------- three.js code shown in the diffs ---------- */
export function kindCode(k: Kind3D, color: string): string[] {
  const head = ["import * as THREE from 'three';", "", `export function ${k.fn}(colore = '${color}') {`, "  const gruppo = new THREE.Group();"];
  const mat = "new THREE.MeshStandardMaterial({ color: colore })";
  const body: Record<string, string[]> = {
    albero: ["  const tronco = new THREE.Mesh(", "    new THREE.CylinderGeometry(0.15, 0.2, 0.8),", "    new THREE.MeshStandardMaterial({ color: '#8b5a2b' }),", "  );", `  const chioma = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 8), ${mat});`, "  chioma.position.y = 1.1;", "  gruppo.add(tronco, chioma);"],
    casetta: [`  const muri = new THREE.Mesh(new THREE.BoxGeometry(1, 0.8, 1), ${mat});`, "  const tetto = new THREE.Mesh(", "    new THREE.ConeGeometry(0.85, 0.6, 4),", "    new THREE.MeshStandardMaterial({ color: '#e03131' }),", "  );", "  tetto.position.y = 0.7;", "  gruppo.add(muri, tetto);"],
    stella: [`  const stella = new THREE.Mesh(new THREE.OctahedronGeometry(0.4), ${mat});`, "  stella.material.emissive = new THREE.Color(colore);", "  gruppo.add(stella);"],
    fiore: ["  const gambo = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6));", "  for (let i = 0; i < 5; i++) {", `    const petalo = new THREE.Mesh(new THREE.SphereGeometry(0.12), ${mat});`, "    petalo.position.set(Math.cos(i) * 0.15, 0.6, Math.sin(i) * 0.15);", "    gruppo.add(petalo);", "  }"],
    pianeta: [`  const pianeta = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), ${mat});`, "  const anello = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.08, 8, 48));", "  anello.rotation.x = Math.PI / 2.4;", "  gruppo.add(pianeta, anello);"],
    luna: [`  const luna = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), ${mat});`, "  gruppo.add(luna);"],
    razzo: [`  const corpo = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.2), ${mat});`, "  const punta = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.5));", "  punta.position.y = 0.85;", "  gruppo.add(corpo, punta);"],
    pesce: [`  const corpo = new THREE.Mesh(new THREE.SphereGeometry(0.5), ${mat});`, "  corpo.scale.set(1.4, 0.8, 0.6);", `  const coda = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.5, 4), ${mat});`, "  coda.position.x = -0.8;", "  gruppo.add(corpo, coda);"],
    medusa: ["  const testa = new THREE.Mesh(", "    new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),", `    ${mat},`, "  );", "  gruppo.add(testa);"],
    alga: ["  for (let i = 0; i < 6; i++) {", `    const pezzo = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.4, 0.05), ${mat});`, "    pezzo.position.y = i * 0.38;", "    gruppo.add(pezzo);", "  }"],
    macchinina: [`  const scocca = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.35, 0.6), ${mat});`, "  const ruote = [-0.4, 0.4].flatMap((x) => [-0.32, 0.32].map((z) => {", "    const ruota = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1));", "    ruota.position.set(x, -0.15, z);", "    return ruota;", "  }));", "  gruppo.add(scocca, ...ruote);"],
    birillo: [`  const birillo = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.7, 12), ${mat});`, "  gruppo.add(birillo);"],
  };
  return [...head, ...(body[k.id] ?? []), "  return gruppo;", "}"];
}
