import { pick, rand, shuffle, slugify, uid } from "./util";

export interface Theme {
  name: string;
  per: string; // "la pasticceria degli unicorni"
  hero: string;
  items: [string, string][];
}

export const THEMES: Theme[] = [
  { name: "Pasticceria Unicorno", per: "la pasticceria degli unicorni", hero: "🦄", items: [["🧁", "Cupcake arcobaleno"], ["🍰", "Torta di nuvole"], ["🍪", "Biscotti stellati"], ["🍩", "Ciambella magica"], ["🥐", "Cornetto glitter"], ["🍭", "Lecca-lecca lunare"], ["🎂", "Torta a 7 piani"]] },
  { name: "Museo dei Dinosauri", per: "il museo dei dinosauri", hero: "🦖", items: [["🦕", "Brontosauro"], ["🦖", "T-Rex"], ["🦴", "Osso gigante"], ["🥚", "Uovo di dino"], ["🌋", "Vulcano"], ["🌿", "Felce preistorica"], ["🪨", "Fossile misterioso"]] },
  { name: "Agenzia Spaziale Gattini", per: "l'agenzia spaziale dei gattini", hero: "🐱", items: [["🚀", "Razzo miao"], ["🪐", "Saturno"], ["🌙", "Luna di formaggio"], ["👩‍🚀", "Casco spaziale"], ["🛸", "Disco volante"], ["⭐", "Stella cadente"], ["☄️", "Cometa"]] },
  { name: "Gelateria Arcobaleno", per: "la gelateria arcobaleno", hero: "🍦", items: [["🍦", "Cono fragola"], ["🍨", "Coppa cioccolato"], ["🍧", "Granita blu"], ["🍓", "Gusto fragolina"], ["🍫", "Gusto nocciola"], ["🍋", "Sorbetto limone"], ["🥥", "Gusto cocco"]] },
  { name: "Zoo dei Pinguini", per: "lo zoo dei pinguini", hero: "🐧", items: [["🐧", "Pinguino Pino"], ["🐻‍❄️", "Orso polare"], ["🦭", "Foca Fiocco"], ["🐋", "Balena Bea"], ["❄️", "Pista di ghiaccio"], ["🐟", "Pesce del giorno"], ["🧊", "Igloo"]] },
  { name: "Negozio di Giocattoli", per: "il negozio di giocattoli", hero: "🧸", items: [["🧸", "Orsetto morbido"], ["🪀", "Yo-yo"], ["🎈", "Palloncino"], ["🪁", "Aquilone"], ["🚂", "Trenino"], ["🎨", "Colori magici"], ["🧩", "Puzzle"]] },
  { name: "Fattoria Felice", per: "la fattoria felice", hero: "🐮", items: [["🐮", "Mucca Carolina"], ["🐷", "Maialino Rosa"], ["🐔", "Gallina Gina"], ["🐴", "Cavallo Lampo"], ["🌻", "Girasole"], ["🥕", "Carote fresche"], ["🐑", "Pecorella"]] },
  { name: "Scuola delle Fate", per: "la scuola delle fate", hero: "🧚", items: [["🪄", "Bacchetta"], ["✨", "Polvere magica"], ["🌈", "Arcobaleno"], ["🦋", "Ali di farfalla"], ["🍄", "Casetta fungo"], ["🌸", "Fiore parlante"], ["👑", "Coroncina"]] },
  { name: "Nave dei Pirati", per: "la nave dei pirati", hero: "🏴‍☠️", items: [["🦜", "Pappagallo"], ["⚓", "Ancora"], ["💰", "Tesoro"], ["🗺️", "Mappa segreta"], ["🧭", "Bussola"], ["🏝️", "Isola"], ["⛵", "Veliero"]] },
  { name: "Acquario Magico", per: "l'acquario magico", hero: "🐠", items: [["🐠", "Pesce pagliaccio"], ["🐙", "Polpo Otto"], ["🦈", "Squalo gentile"], ["🐢", "Tartaruga"], ["🐬", "Delfino"], ["🦀", "Granchio"], ["🐚", "Conchiglia"]] },
  { name: "Castello dei Draghi", per: "il castello dei draghi", hero: "🐉", items: [["🐉", "Drago verde"], ["🔥", "Fuocherello"], ["🏰", "Torre alta"], ["👑", "Corona d'oro"], ["🛡️", "Scudo"], ["💎", "Gemma"], ["🗝️", "Chiave magica"]] },
  { name: "Pizzeria Spaziale", per: "la pizzeria spaziale", hero: "🍕", items: [["🍕", "Margherita"], ["🧀", "Quattro formaggi"], ["🍅", "Marinara"], ["🌶️", "Diavola"], ["🍄", "Funghetti"], ["🫒", "Olive"], ["🥤", "Bibita"]] },
  { name: "Club dei Cagnolini", per: "il club dei cagnolini", hero: "🐶", items: [["🐶", "Cucciolo"], ["🦴", "Ossetto"], ["🎾", "Pallina"], ["🐕", "Passeggiata"], ["🛁", "Bagnetto"], ["🏠", "Cuccia"], ["🧣", "Cappottino"]] },
  { name: "Circo delle Meraviglie", per: "il circo delle meraviglie", hero: "🎪", items: [["🤹", "Giocoliere"], ["🦁", "Leone buono"], ["🤡", "Pagliaccio"], ["🎠", "Giostra"], ["🍿", "Popcorn"], ["🐘", "Elefantino"], ["🎟️", "Biglietto"]] },
];

export const PALETTES = [
  { p: "#ff6fb5", a: "#9b5de5" }, { p: "#4dabf7", a: "#20c997" }, { p: "#ff922b", a: "#fa5252" },
  { p: "#7950f2", a: "#4dabf7" }, { p: "#2ec27e", a: "#94d82d" }, { p: "#f06595", a: "#ffa94d" },
  { p: "#15aabf", a: "#5c7cfa" }, { p: "#e64980", a: "#be4bdb" },
];
export const COLORS: [string, string][] = [
  ["rosa", "#ff6fb5"], ["azzurro", "#4dabf7"], ["viola", "#9b5de5"], ["verde", "#2ec27e"],
  ["arancione", "#ff922b"], ["giallo", "#f5b800"], ["rosso", "#fa5252"], ["turchese", "#12b886"],
];
export const FONTS: [string, string][] = [
  ["'Comic Sans MS', 'Comic Neue', cursive", "Comic Sans"], ["Georgia, serif", "Georgia"],
  ["'Trebuchet MS', sans-serif", "Trebuchet"], ["system-ui, sans-serif", "Inter"],
  ["Verdana, sans-serif", "Verdana"], ["'Courier New', monospace", "Courier"],
];
export const TAGLINES = [
  "Il posto più magico del mondo ✨", "Fatto con tanto amore 💖", "Aperto tutti i giorni, anche a Natale!",
  "Qui ci si diverte un sacco!", "Il preferito di mamma e papà", "Vietato annoiarsi!", "Tutto quello che ti serve, e di più",
];
export const BUTTONS = ["Entra!", "Scopri di più", "Andiamo! 🚀", "Voglio provare", "Iniziamo", "Prenota ora"];

export interface Stack {
  name: string;
  jsx: boolean;
  files: { app: string; hero: string; css: string; data: string; test: string };
  create: (slug: string) => string;
  port: number;
  ready: string;
}
export const STACKS: Stack[] = [
  { name: "React", jsx: true, files: { app: "src/App.tsx", hero: "src/components/Hero.tsx", css: "src/index.css", data: "src/data/prodotti.ts", test: "src/App.test.tsx" }, create: (s) => `npm create vite@latest ${s} -- --template react-ts`, port: 5173, ready: "VITE v8.4.1  ready in 312 ms" },
  { name: "Vue", jsx: false, files: { app: "src/App.vue", hero: "src/components/Hero.vue", css: "src/assets/main.css", data: "src/data/prodotti.ts", test: "tests/App.spec.ts" }, create: (s) => `npm create vue@latest ${s}`, port: 5173, ready: "VITE v8.4.1  ready in 287 ms" },
  { name: "Svelte", jsx: false, files: { app: "src/routes/+page.svelte", hero: "src/lib/Hero.svelte", css: "src/app.css", data: "src/lib/prodotti.ts", test: "src/lib/hero.test.ts" }, create: (s) => `npx sv create ${s}`, port: 5173, ready: "VITE v8.4.1  ready in 401 ms" },
  { name: "Next.js", jsx: true, files: { app: "app/page.tsx", hero: "components/Hero.tsx", css: "app/globals.css", data: "lib/prodotti.ts", test: "__tests__/page.test.tsx" }, create: (s) => `npx create-next-app@latest ${s} --ts --app`, port: 3000, ready: "▲ Next.js 16.1.0 — Ready in 1.2s" },
  { name: "Astro", jsx: false, files: { app: "src/pages/index.astro", hero: "src/components/Hero.astro", css: "src/styles/global.css", data: "src/data/prodotti.ts", test: "tests/index.test.ts" }, create: (s) => `npm create astro@latest ${s}`, port: 4321, ready: "astro  v5.9.0 ready in 198 ms" },
];

export const VERBS = ["Pondering", "Noodling", "Clauding", "Brewing", "Conjuring", "Tinkering", "Percolating", "Moseying",
  "Sparkling", "Whisking", "Doodling", "Crafting", "Cogitating", "Simmering", "Frolicking", "Spelunking", "Baking", "Musing"];

export const COLLEAGUES = [
  { n: "Papà", e: "👨‍💻" }, { n: "Mamma", e: "👩" }, { n: "Nonna", e: "👵" }, { n: "Nonno", e: "👴" },
  { n: "Micio", e: "🐱" }, { n: "Capo Leone", e: "🦁" }, { n: "Robottino", e: "🤖" }, { n: "Orsetto", e: "🧸" },
];

export const LEVELS = [
  "Apprendista", "Programmatrice Junior", "Sviluppatrice", "Senior Developer",
  "Tech Lead", "Maga del Codice", "Regina dei Bug", "CTO 👑",
];

/* ---------- the web site being built ---------- */

export type Layout = "landing" | "shop" | "blog" | "dashboard";

export interface Product {
  id: number;
  e: string;
  n: string;
  price: string;
  post: string;
  date: string;
  sold: number;
}

export interface Site {
  themeName: string;
  hero: string;
  title: string;
  tagline: string;
  btn: string;
  p: string;
  a: string;
  font: string;
  fontName: string;
  r: string;
  layout: Layout;
  products: Product[];
  feats: { e: string; n: string; d: string }[];
  stats: number[];
  bars: number[];
  dark: boolean;
  bounce: boolean;
  sparkles: boolean;
  live: boolean;
}

export const price = () => (rand(2, 19) + pick([0, 0.5, 0.9])).toFixed(2);

export function makeProduct([e, n]: [string, string]): Product {
  return {
    id: uid(), e, n, price: price(), sold: rand(1, 40),
    post: pick([`I segreti di: ${n}`, `${n}: la guida completa`, `5 cose che non sai su ${n}`, `Oggi parliamo di ${n}`, `Perché tutti amano ${n}`]),
    date: `${rand(1, 28)} dicembre · ${rand(2, 9)} min`,
  };
}

export interface Project {
  kind: "web";
  theme: Theme;
  stack: Stack;
  slug: string;
  site: Site;
  spare: [string, string][];
  tasksDone: number;
  tasksMax: number;
  last: string | null;
}

export function newProject(): Project {
  const theme = pick(THEMES);
  const pal = pick(PALETTES);
  const [font, fontName] = pick(FONTS);
  const items = shuffle(theme.items);
  return {
    kind: "web",
    theme,
    stack: pick(STACKS),
    slug: slugify(theme.name),
    spare: items.slice(4),
    tasksDone: 0,
    tasksMax: rand(6, 9),
    last: null,
    site: {
      themeName: theme.name, hero: theme.hero, title: theme.name, tagline: pick(TAGLINES), btn: pick(BUTTONS),
      p: pal.p, a: pal.a, font, fontName, r: pick([6, 12, 18, 26]) + "px",
      layout: pick(["landing", "landing", "shop", "blog", "dashboard"] as const),
      products: items.slice(0, rand(3, 4)).map(makeProduct),
      feats: shuffle(theme.items).slice(0, 3).map(([e, n]) => ({ e, n, d: pick(["Bellissimo!", "Super divertente", "Il più amato", "Novità!", "Da provare"]) })),
      stats: [rand(120, 980), rand(12, 99), rand(300, 999)],
      bars: Array.from({ length: 8 }, () => rand(25, 100)),
      dark: false, bounce: false, sparkles: false, live: false,
    },
  };
}
