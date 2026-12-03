import confetti from "canvas-confetti";
import {
  BUTTONS, COLLEAGUES, COLORS, FONTS, LEVELS, VERBS,
  makeProduct, newProject, type Layout, type Project,
} from "./content";
import { KINDS, kindCode, makeItem, newProject3D, type Project3D } from "./content3d";
import { sleep, waitKey } from "./input";
import { sound } from "./sound";
import { levelOf, store, type DiffRow, type TodoState } from "./store";
import { chance, hex, pick, rand } from "./util";

/*
 * The scripted "work". Text supports a tiny markup rendered by <Rich>:
 *   **bold**  `code`  [g]green[/g]  [r]red[/r]  [b]blue[/b]  [d]dim[/d]  [o]orange[/o]
 */

const params = new URLSearchParams(location.search);
export const KID = (params.get("nome") || "").trim();
const USER = KID ? KID.toLowerCase().replace(/[^a-z0-9]+/g, "-") : "piccola-dev";

let P: Project; // current project when it's a web site
let Q: Project3D; // current project when it's a 3D scene
let cur: Project | Project3D;

const isLive = () => (cur.kind === "web" ? P.site.live : Q.world.live);
const palette = () => (cur.kind === "web" ? [P.site.p, P.site.a] : [Q.world.p, Q.world.items[0]?.color ?? "#4dabf7"]);

/* =========================================================
   Terminal primitives
   ========================================================= */

async function say(text: string) {
  const s = store();
  const id = s.push({ kind: "text", text: "", done: false });
  const words = text.split(/(\s+)/);
  let acc = "";
  for (const w of words) {
    acc += w;
    store().update(id, { text: acc });
    if (w.trim()) await sleep(rand(18, 45));
  }
  store().update(id, { text, done: true });
}

async function tool(name: string, arg: string, out: string[], ms = 700, ok = true) {
  const id = store().push({ kind: "tool", name, arg, status: "run", out: [] });
  await sleep(ms);
  store().update(id, { status: ok ? "ok" : "err" });
  if (!ok) sound.error();
  for (const line of out) {
    store().update(id, (l) => ({ out: [...(l as { out: string[] }).out, line] }));
    await sleep(rand(50, 140));
  }
  return id;
}

const bash = (cmd: string, lines: string[], ms = 1200, ok = true) => tool("Bash", cmd, lines, ms, ok);

type Row = [" " | "+" | "-", string];

async function diffEdit(file: string, start: number, rows: Row[]) {
  const adds = rows.filter((r) => r[0] === "+").length;
  const dels = rows.filter((r) => r[0] === "-").length;
  const parts: string[] = [];
  if (adds) parts.push(`**${adds}** addition${adds > 1 ? "s" : ""}`);
  if (dels) parts.push(`**${dels}** removal${dels > 1 ? "s" : ""}`);
  await tool("Update", file, [`Updated **${file}** with ${parts.join(" and ")}`], 500);
  const id = store().push({ kind: "diff", rows: [] });
  let ln = start;
  for (const [t, text] of rows) {
    const row: DiffRow = { t, no: ln, text };
    if (t !== "-") ln++;
    store().update(id, (l) => ({ rows: [...(l as { rows: DiffRow[] }).rows, row] }));
    await sleep(70);
  }
}

async function writeFile(file: string, lines: string[]) {
  const total = lines.length + rand(8, 40);
  await tool("Write", file, [`Wrote **${total}** lines to **${file}**`], 600);
  const shown = lines.slice(0, 8);
  store().push({
    kind: "diff",
    rows: shown.map((text, i) => ({ t: " ", no: i + 1, text })),
    more: `… +${total - shown.length} lines (ctrl+r to expand)`,
  });
  await sleep(300);
}

function todos(items: string[]) {
  store().push({ kind: "tool", name: "Update Todos", arg: "", status: "ok", out: [] });
  const state: TodoState[] = items.map(() => "todo");
  const id = store().push({ kind: "todos", items: items.map((text) => ({ text, state: "todo" })) });
  let cur = -1;
  const sync = () => store().update(id, { items: items.map((text, i) => ({ text, state: state[i] })) });
  return {
    next() {
      if (cur >= 0 && cur < state.length) state[cur] = "done";
      cur++;
      if (cur < state.length) state[cur] = "now";
      sync();
    },
    finish() {
      state.fill("done");
      sync();
    },
  };
}

async function permission(file: string) {
  const id = store().push({ kind: "perm", file, sel: 0 });
  store().set({ hint: "premi un tasto per dire di sì ✅" });
  await waitKey();
  store().set({ hint: null });
  if (chance(0.3)) {
    store().update(id, { sel: 1 });
    store().set({ mode: "⏵⏵ accept edits on" });
  }
  await sleep(250);
  store().remove(id);
}

async function think(ms: number) {
  const verb = pick(VERBS);
  let tokens = rand(100, 900);
  const t0 = performance.now();
  store().set({ spinner: { verb, tokens, secs: 1 } });
  const iv = setInterval(() => {
    tokens += rand(5, 60);
    store().set({ spinner: { verb, tokens, secs: Math.floor((performance.now() - t0) / 1000) + 1 } });
  }, 220);
  await sleep(ms);
  clearInterval(iv);
  store().set({ spinner: null });
}

async function progress(label: string, steps: string[]) {
  const id = store().push({ kind: "progress", label, pct: 0 });
  for (let i = 0; i < steps.length; i++) {
    store().update(id, { label: steps[i], pct: Math.round(((i + 1) / steps.length) * 100) });
    await sleep(rand(350, 800));
  }
}

async function typePrompt(text: string) {
  store().set({ input: "", placeholder: `Try "${text.length > 46 ? text.slice(0, 44) + "…" : text}"` });
  let i = 0;
  while (i < text.length) {
    await waitKey();
    i = Math.min(text.length, i + rand(1, 4));
    store().set({ input: text.slice(0, i), placeholder: "" });
  }
  store().set({ hint: "premi un tasto per inviare ↵" });
  await waitKey();
  store().set({ hint: null, input: "" });
  store().push({ kind: "user", text });
}

/* =========================================================
   Desktop effects
   ========================================================= */

function openPreview(path = "/") {
  const url = isLive() ? `https://${cur.slug}.github.io${path}` : `http://localhost:${cur.stack.port}${path}`;
  const prev = store().browser;
  const view = cur.kind === "web"
    ? { kind: "web" as const, site: structuredClone(P.site) }
    : { kind: "3d" as const, world: structuredClone(Q.world), key: cur.slug };
  const title = cur.kind === "web" ? P.site.title : Q.world.title;
  const hero = cur.kind === "web" ? P.site.hero : Q.world.hero;
  store().set({
    browser: { url, title, hero, view, rev: (prev?.rev ?? 0) + 1 },
    focus: "browser",
    dock: "browser",
  });
  sound.pop();
}

function celebrate(big = false) {
  const colors = [...palette(), "#ffd43b", "#ffffff"];
  confetti({ particleCount: big ? 220 : 110, spread: big ? 120 : 80, origin: { y: 0.65 }, colors, zIndex: 900 });
  if (big) {
    setTimeout(() => confetti({ particleCount: 90, angle: 60, spread: 70, origin: { x: 0, y: 0.7 }, colors, zIndex: 900 }), 250);
    setTimeout(() => confetti({ particleCount: 90, angle: 120, spread: 70, origin: { x: 1, y: 0.7 }, colors, zIndex: 900 }), 400);
  }
}

function award(xp: number) {
  const before = levelOf(store().xp);
  const after = levelOf(store().xp + xp);
  store().set({ xp: store().xp + xp });
  if (after > before) {
    store().set({ levelUp: Math.min(after, LEVELS.length - 1) });
    sound.fanfare();
    celebrate(true);
    setTimeout(() => store().set({ levelUp: null }), 3800);
  }
}

function colleagueMessage(extra?: string) {
  const c = pick(COLLEAGUES);
  const item = cur.kind === "web" ? pick(P.site.products).n : KINDS[pick(Q.world.items).kind].label;
  const msgs = [
    "Bravissima! 👏", "Il sito è bellissimo!", `Posso avere ${item.toLowerCase()}? 😋`, "Ottimo lavoro, collega!",
    "Riunione alle 5? 😄", "Hai fatto il commit? 😉", "Wow, che colori!", "Sei la migliore programmatrice!",
    "Merenda tra 10 minuti 🍪", "Il cliente è felicissimo!", c.n === "Micio" ? "Miao miao 🐟" : "Continua così! 💪",
  ];
  store().toast({ icon: c.e, title: c.n, body: extra ?? pick(msgs) });
  store().set({ dock: "chat" });
  sound.notify();
}

/* =========================================================
   Code snippets
   ========================================================= */

const cls = () => (P.stack.jsx ? "className" : "class");
const firstFont = (f: string) => f.split(",")[0].replace(/'/g, "");
const productLine = (x: { e: string; n: string; price: string }) => `  { emoji: '${x.e}', nome: '${x.n}', prezzo: ${x.price} },`;
const compName: Record<Layout, string> = { shop: "Negozio", blog: "Blog", dashboard: "Dashboard", landing: "Benvenuto" };

function heroCode(title: string) {
  const c = cls();
  return [
    P.stack.jsx ? "export default function Hero() {" : "<template>",
    ...(P.stack.jsx ? ["  return ("] : []),
    `    <section ${c}="hero">`,
    `      <span ${c}="hero-emoji">${P.theme.hero}</span>`,
    `      <h1 ${c}="titolo">${title}</h1>`,
    `      <p ${c}="tag">${P.site.tagline}</p>`,
    `      <button ${c}="btn">${P.site.btn}</button>`,
    `    </section>`,
  ];
}
function cssCode() {
  const s = P.site;
  return [":root {", `  --primary: ${s.p};`, `  --accent: ${s.a};`, `  --radius: ${s.r};`, `  --font: ${firstFont(s.font)};`, "}", "", ".btn {", "  background: var(--primary);", "  border-radius: var(--radius);", "}"];
}

/* =========================================================
   Tasks
   ========================================================= */

interface Step { run: () => Promise<unknown>; todo: boolean }
interface Task {
  before?: () => Promise<void>; // runs before the prompt is typed
  prompt: string;
  intro: string;
  todos?: string[];
  steps: Step[];
  apply?: () => void;
  preview?: boolean; // true = always, false = never, undefined = usually
  path?: string;
  summary: string;
  xp?: number;
  party?: boolean;
}

const step = (run: () => Promise<unknown>, todo = true): Step => ({ run, todo });
const readStep = (file: string) => step(() => tool("Read", file, [`Read **${rand(18, 190)}** lines`], 500), false);
const maybePerm = async (file: string) => { if (chance(0.35)) await permission(file); };

async function runTask(t: Task) {
  await t.before?.();
  await typePrompt(t.prompt);
  await think(rand(1200, 3200));
  await say(t.intro);
  const td = t.todos ? todos(t.todos) : null;
  for (const s of t.steps) {
    if (td && s.todo) td.next();
    await s.run();
    await sleep(rand(150, 500));
    if (chance(0.2)) await think(rand(600, 1500));
  }
  td?.finish();
  t.apply?.();
  if (t.preview === true || (t.preview === undefined && chance(0.85))) {
    if (!isLive()) await bash(`open http://localhost:${cur.stack.port}${t.path ?? "/"}`, ["[d](no output)[/d]"], 400);
    openPreview(t.path);
    await sleep(900);
  }
  await say(t.summary);
  sound.ding();
  if (t.party) celebrate(true);
  award(t.xp ?? rand(18, 35));
  if (chance(0.45)) setTimeout(() => colleagueMessage(), rand(600, 2500));
}

function taskCreate(): Task {
  const s = P.site;
  const f = P.stack.files;
  return {
    prompt: pick([
      `crea un sito per ${P.theme.per}`,
      `ciao claude! facciamo un sito per ${P.theme.per} ${P.theme.hero}`,
      `voglio un sito bellissimo per ${P.theme.per}`,
      `mi serve un sito web per ${P.theme.per}, con tanti colori`,
    ]),
    intro: `Che bella idea! Creo il sito di **${s.title}** usando ${P.stack.name}. Ecco il piano:`,
    todos: ["Creare il progetto", "Installare le dipendenze", "Scrivere la pagina principale", "Aggiungere colori e stili", "Inserire i prodotti", "Avviare il server"],
    steps: [
      step(() => bash(P.stack.create(P.slug), [`Scaffolding project in ./${P.slug}...`, "Done. Now run:", `  cd ${P.slug}`, "  npm install"], 1500)),
      step(() => progress("npm install", ["⠋ resolving dependencies", "⠙ fetching packages", "⠹ linking", "⠸ building", "✓ done"])),
      step(() => bash("npm install", [`added ${rand(120, 420)} packages in ${rand(2, 9)}s`, "[g]found 0 vulnerabilities[/g]"], 300), false),
      step(() => writeFile(f.hero, heroCode(s.title))),
      step(() => writeFile(f.css, cssCode())),
      step(() => writeFile(f.data, ["export const prodotti = [", ...s.products.map(productLine), "];"])),
      step(() => bash("npm run dev", [P.stack.ready, "", `➜  Local:   [b]http://localhost:${P.stack.port}/[/b]`, "➜  Network: use --host to expose"], 1300)),
    ],
    preview: true,
    summary: `Fatto! 🎉 Il sito di **${s.title}** è pronto su \`localhost:${P.stack.port}\`. Ha una pagina principale, i colori e ${s.products.length} prodotti. Cosa aggiungiamo adesso?`,
    xp: 40,
  };
}

const TASKS: Record<string, () => Task> = {
  commit: () => SHARED.commit(),
  deploy: () => SHARED.deploy(),
  color() {
    const s = P.site;
    const [name, hexc] = pick(COLORS.filter((c) => c[1] !== s.p));
    const target = pick(["il bottone", "il sito", "la pagina", "tutto"]);
    return {
      prompt: pick([`fai ${target} ${name}`, `voglio ${target} ${name}!!`, `cambia il colore in ${name} per favore`]),
      intro: `Certo! Cambio il colore principale in ${name}.`,
      steps: [
        readStep(P.stack.files.css),
        step(async () => {
          await maybePerm(P.stack.files.css);
          await diffEdit(P.stack.files.css, 1, [[" ", ":root {"], ["-", `  --primary: ${s.p};`], ["+", `  --primary: ${hexc};`], [" ", `  --accent: ${s.a};`], [" ", "}"]]);
        }),
      ],
      apply: () => (s.p = hexc),
      summary: `Ecco fatto! Ora il colore principale è **${name}** (\`${hexc}\`). Tutti i bottoni e il titolo usano il nuovo colore.`,
    };
  },
  title() {
    const s = P.site;
    const nt = pick([`${P.theme.name} Super`, `Evviva! ${P.theme.name}`, `${P.theme.name} Magica`, `Il mondo di ${P.theme.name}`, `${P.theme.name} ${P.theme.hero}`]);
    return {
      prompt: `cambia il titolo in "${nt.replace(/[^\p{L}\p{N} !]/gu, "").trim()}"`,
      intro: "Ok, aggiorno il titolo nella pagina principale.",
      steps: [
        step(() => tool("Search", `pattern: "titolo"`, [`Found **${rand(2, 4)}** files`], 500), false),
        readStep(P.stack.files.hero),
        step(async () => {
          await maybePerm(P.stack.files.hero);
          const c = cls();
          await diffEdit(P.stack.files.hero, rand(6, 14), [[" ", `      <span ${c}="hero-emoji">${P.theme.hero}</span>`], ["-", `      <h1 ${c}="titolo">${s.title}</h1>`], ["+", `      <h1 ${c}="titolo">${nt}</h1>`], [" ", `      <p ${c}="tag">${s.tagline}</p>`]]);
        }),
      ],
      apply: () => (s.title = nt),
      preview: true,
      summary: `Titolo aggiornato! Adesso la pagina dice **${nt}**.`,
    };
  },
  product() {
    const s = P.site;
    const next = P.spare.shift();
    if (!next) return TASKS.bounce();
    const x = makeProduct(next);
    const last = s.products[s.products.length - 1];
    return {
      prompt: pick([`aggiungi ${x.n.toLowerCase()} ${x.e}`, `metti anche ${x.n.toLowerCase()}`, `manca ${x.n.toLowerCase()}! aggiungilo`]),
      intro: `Aggiungo **${x.n}** alla lista dei prodotti.`,
      todos: ["Trovare la lista dei prodotti", `Aggiungere ${x.n}`, "Controllare che funzioni"],
      steps: [
        step(() => tool("Read", P.stack.files.data, [`Read **${s.products.length + 2}** lines`], 500)),
        step(async () => {
          await maybePerm(P.stack.files.data);
          await diffEdit(P.stack.files.data, s.products.length, [[" ", productLine(last)], ["+", productLine(x)], [" ", "];"]]);
        }),
        step(() => bash("npm run build", [`[g]✓[/g] ${rand(30, 90)} modules transformed.`, `[g]✓ built in ${(Math.random() * 2 + 0.4).toFixed(2)}s[/g]`], 1400)),
      ],
      apply: () => s.products.push(x),
      preview: true,
      summary: `Aggiunto ${x.e} **${x.n}** a € ${x.price}! Ora ci sono ${s.products.length + 1} prodotti.`,
    };
  },
  bounce() {
    const s = P.site;
    if (s.bounce) return TASKS.sparkles();
    return {
      prompt: pick([`fai saltellare ${P.theme.hero}`, "voglio che le figure ballino", "metti un'animazione che salta"]),
      intro: "Divertente! Aggiungo un'animazione che fa saltellare le figure.",
      steps: [
        readStep(P.stack.files.css),
        step(() => diffEdit(P.stack.files.css, rand(18, 30), [[" ", ".hero-emoji {"], ["+", "  animation: salta 1s ease-in-out infinite;"], [" ", "}"], ["+", ""], ["+", "@keyframes salta {"], ["+", "  50% { transform: translateY(-16px) rotate(-6deg); }"], ["+", "}"]])),
      ],
      apply: () => (s.bounce = true),
      preview: true,
      summary: "Ora le figure saltellano! 🦘 L'animazione dura 1 secondo e si ripete all'infinito.",
    };
  },
  sparkles() {
    const s = P.site;
    if (s.sparkles) return TASKS.color();
    const comp = P.stack.files.hero.replace(/Hero/, "Stelline");
    return {
      prompt: pick(["aggiungi le stelline ✨", "metti i brillantini", "voglio tante stelle che brillano"]),
      intro: "Che bello! Aggiungo delle stelline che brillano ✨",
      todos: ["Creare il componente Stelline", "Aggiungere l'animazione", "Metterlo nella pagina"],
      steps: [
        step(() => writeFile(comp, P.stack.jsx
          ? ["export function Stelline({ quante = 14 }) {", "  return Array.from({ length: quante }, (_, i) => (", `    <span key={i} className="stellina">✨</span>`, "  ));", "}"]
          : ["<script setup>", "const stelle = Array.from({ length: 14 });", "</script>", "", `<span v-for="s in stelle" class="stellina">✨</span>`])),
        step(() => diffEdit(P.stack.files.css, rand(30, 44), [["+", ".stellina {"], ["+", "  position: absolute;"], ["+", "  animation: brilla 1.6s infinite;"], ["+", "}"]])),
        step(() => diffEdit(P.stack.files.hero, rand(3, 6), [[" ", `    <section ${cls()}="hero">`], ["+", "      <Stelline />"], [" ", `      <span ${cls()}="hero-emoji">${P.theme.hero}</span>`]])),
      ],
      apply: () => (s.sparkles = true),
      preview: true,
      summary: "Fatto! Ci sono **14 stelline** che brillano nella pagina ✨",
    };
  },
  dark() {
    const s = P.site;
    const on = !s.dark;
    const light: Row[] = [["-", "  --bg: #16161f;"], ["-", "  --text: #ececf3;"], ["+", "  --bg: #fffaf6;"], ["+", "  --text: #2a2438;"]];
    const darkRows: Row[] = [["-", "  --bg: #fffaf6;"], ["-", "  --text: #2a2438;"], ["+", "  --bg: #16161f;"], ["+", "  --text: #ececf3;"]];
    return {
      prompt: on ? pick(["metti la modalità notte 🌙", "fai il sito scuro", "attiva il dark mode"]) : pick(["torna chiaro per favore", "togli la modalità notte ☀️"]),
      intro: on ? "Buona idea, attivo la modalità notte 🌙" : "Ok, torno alla modalità giorno ☀️",
      steps: [
        readStep(P.stack.files.css),
        step(() => diffEdit(P.stack.files.css, rand(8, 12), [[" ", ":root {"], ...(on ? darkRows : light), [" ", "}"]])),
      ],
      apply: () => (s.dark = on),
      preview: true,
      summary: on ? "Modalità notte attiva! Ora il sito è scuro e riposa gli occhi 😴" : "Tornato chiaro come il sole ☀️",
    };
  },
  layout() {
    const s = P.site;
    const opts: Record<Layout, string> = { shop: "un negozio", blog: "un blog", dashboard: "una dashboard", landing: "una pagina di benvenuto" };
    const to = pick((Object.keys(opts) as Layout[]).filter((k) => k !== s.layout));
    const comp = compName[to];
    const dir = P.stack.files.hero.replace(/[^/]+$/, "");
    const ext = P.stack.files.hero.split(".").pop();
    const n = rand(4, 9);
    return {
      prompt: pick([`trasformalo in ${opts[to]}`, `adesso facciamo ${opts[to]}`, `voglio ${opts[to]}!`]),
      intro: `Ottima idea! Trasformo il sito in ${opts[to]}. È un cambiamento grande, quindi faccio un piano:`,
      todos: [`Creare il componente ${comp}`, "Collegarlo alla pagina principale", "Sistemare gli stili", "Controllare con i test"],
      steps: [
        readStep(P.stack.files.app),
        step(() => writeFile(`${dir}${comp}.${ext}`, P.stack.jsx
          ? ["import { prodotti } from '../data/prodotti';", "", `export default function ${comp}() {`, "  return (", `    <main className="${to}">`, "      {prodotti.map((p) => <Card key={p.nome} {...p} />)}", "    </main>", "  );"]
          : ["<script setup>", "import { prodotti } from '../data/prodotti';", "</script>", "", "<template>", `  <main class="${to}">`, `    <Card v-for="p in prodotti" :key="p.nome" v-bind="p" />`, "  </main>"])),
        step(() => diffEdit(P.stack.files.app, rand(4, 9), [[" ", P.stack.jsx ? "  return (" : "<template>"], ["-", `    <${compName[s.layout]} />`], ["+", `    <${comp} />`], [" ", P.stack.jsx ? "  );" : "</template>"]])),
        step(() => diffEdit(P.stack.files.css, rand(40, 60), [["+", `.${to} {`], ["+", "  display: grid;"], ["+", "  gap: 12px;"], ["+", "}"]])),
        step(() => bash("npm test", [`[g]✓[/g] ${P.stack.files.test} (${n} tests) ${rand(20, 90)}ms`, "", " Test Files  [g]1 passed[/g] (1)", `      Tests  [g]${n} passed[/g]`], 1600)),
      ],
      apply: () => (s.layout = to),
      preview: true,
      summary: `Ecco ${opts[to]}! 🎉 Ho creato il componente **${comp}** e l'ho collegato alla pagina. Tutti i test passano.`,
      xp: 40,
    };
  },
  bugfix() {
    const bad = P.stack.jsx ? "onClik" : "@clik";
    const good = P.stack.jsx ? "onClick" : "@click";
    const c = cls();
    return {
      prompt: pick(["il bottone non funziona 😭", "c'è un errore! aiuto", "quando clicco non succede niente"]),
      intro: "Oh no! Vediamo cosa succede. Controllo il codice del bottone.",
      todos: ["Trovare il problema", "Sistemare il bottone", "Verificare con i test"],
      steps: [
        step(() => tool("Search", `pattern: "${bad}"`, ["Found **1** file"], 600)),
        readStep(P.stack.files.hero),
        step(() => say(`Trovato! 🔍 C'è un errore di battitura: c'è scritto \`${bad}\` invece di \`${good}\`. Lo correggo.`), false),
        step(() => diffEdit(P.stack.files.hero, rand(8, 14), [[" ", `      <p ${c}="tag">${P.site.tagline}</p>`], ["-", `      <button ${c}="btn" ${bad}={vai}>${P.site.btn}</button>`], ["+", `      <button ${c}="btn" ${good}={vai}>${P.site.btn}</button>`], [" ", "    </section>"]])),
        step(() => bash("npm test", ["[g]✓[/g] il bottone funziona quando lo clicchi", "[g]✓[/g] il titolo si vede", "", `      Tests  [g]${rand(3, 8)} passed[/g]`], 1500)),
      ],
      summary: "Sistemato! 🐛➡️✅ Era solo una lettera sbagliata. Adesso il bottone funziona.",
      xp: 35,
    };
  },
  tests() {
    const s = P.site;
    const names = [`mostra il titolo "${s.title}"`, "il bottone si può cliccare", ...s.products.slice(0, 3).map((x) => `mostra ${x.n}`), "i prezzi sono giusti"];
    const p0 = s.products[0];
    return {
      prompt: pick(["scrivi i test", "controlla che funzioni tutto", "aggiungi dei test per favore"]),
      intro: "Ottima abitudine! Scrivo dei test per controllare che tutto funzioni.",
      todos: ["Scrivere i test", "Eseguire i test", "Sistemare eventuali errori"],
      steps: [
        step(() => writeFile(P.stack.files.test, [`import { render, screen } from '@testing-library/${P.stack.jsx ? "react" : "vue"}';`, "", ...names.slice(0, 4).map((n) => `test('${n}', () => { /* ... */ });`)])),
        step(() => bash("npm test", [...names.map((n, i) => (i === names.length - 1 ? `[r]✗ ${n}[/r]` : `[g]✓[/g] ${n}`)), "", `      Tests  [r]1 failed[/r] | [g]${names.length - 1} passed[/g]`], 1600, false)),
        step(() => say("Un test non passa: un prezzo era scritto come testo invece che come numero. Lo sistemo!"), false),
        step(() => diffEdit(P.stack.files.data, 2, [["-", `  { emoji: '${p0.e}', nome: '${p0.n}', prezzo: '${p0.price}' },`], ["+", productLine(p0)]])),
        step(() => bash("npm test", [...names.map((n) => `[g]✓[/g] ${n}`), "", `      Tests  [g]${names.length} passed[/g] (${names.length})`], 1400)),
      ],
      preview: false,
      summary: `Tutti i **${names.length} test** passano! ✅`,
      party: true,
      xp: 35,
    };
  },
  font() {
    const s = P.site;
    const [ff, fname] = pick(FONTS.filter((f) => f[0] !== s.font));
    return {
      prompt: pick(["cambia la scrittura", "metti un font più divertente", "le lettere sono brutte, cambiale"]),
      intro: `Provo con il font **${fname}**.`,
      steps: [
        readStep(P.stack.files.css),
        step(() => diffEdit(P.stack.files.css, 5, [[" ", `  --radius: ${s.r};`], ["-", `  --font: ${firstFont(s.font)};`], ["+", `  --font: ${firstFont(ff)};`], [" ", "}"]])),
      ],
      apply: () => { s.font = ff; s.fontName = fname; },
      preview: true,
      summary: `Ora tutto il sito usa **${fname}**. Ti piace?`,
    };
  },
  button() {
    const s = P.site;
    const nb = pick(BUTTONS.filter((b) => b !== s.btn).concat(["Clicca qui!", "Giochiamo!", "Vieni a trovarci"]));
    return {
      prompt: `scrivi "${nb.replace(/[^\p{L}\p{N} !]/gu, "").trim()}" sul bottone`,
      intro: "Subito!",
      steps: [step(() => diffEdit(P.stack.files.hero, rand(8, 14), [["-", `      <button ${cls()}="btn">${s.btn}</button>`], ["+", `      <button ${cls()}="btn">${nb}</button>`]]))],
      apply: () => (s.btn = nb),
      preview: true,
      summary: `Il bottone ora dice **${nb}**.`,
    };
  },
  round() {
    const s = P.site;
    const nr = pick(["4px", "14px", "24px", "999px"].filter((r) => r !== s.r));
    return {
      prompt: pick(["fai i bottoni più rotondi", "arrotonda gli angoli", "voglio tutto più morbido"]),
      intro: "Arrotondo un po' gli angoli di bottoni e card.",
      steps: [step(() => diffEdit(P.stack.files.css, 4, [[" ", `  --accent: ${s.a};`], ["-", `  --radius: ${s.r};`], ["+", `  --radius: ${nr};`], [" ", `  --font: ${firstFont(s.font)};`]]))],
      apply: () => (s.r = nr),
      preview: true,
      summary: `Fatto: ora il raggio degli angoli è \`${nr}\`. Tutto più morbido! 🧸`,
    };
  },
};

const SHARED: Record<string, () => Task> = {
  commit() {
    const msg = pick(["✨ nuove cose bellissime", "aggiunti colori e prodotti", "sistemati i bottoni", "sito più magico"]);
    return {
      prompt: pick(["fai il commit", "salva tutto su git", "committa per favore"]),
      intro: "Salvo il lavoro con un commit.",
      steps: [
        step(() => bash("git status", ["On branch main", "Changes not staged for commit:", `  [r]modified:   ${cur.stack.files.hero}[/r]`, `  [r]modified:   ${cur.stack.files.data}[/r]`], 600)),
        step(() => bash(`git add -A && git commit -m "${msg}"`, [`[main ${hex()}] ${msg}`, ` ${rand(2, 6)} files changed, ${rand(10, 90)} insertions(+), ${rand(1, 20)} deletions(-)`], 1000)),
        step(() => bash("git push", [`To github.com:${USER}/${cur.slug}.git`, `   ${hex()}..${hex()}  main -> main`], 1300)),
      ],
      preview: false,
      summary: "Commit fatto e pushato su `main`! 💾",
    };
  },
  deploy() {
    if (isLive()) return SHARED.commit();
    return {
      prompt: pick(["metti il sito online!", "pubblica il sito così lo vede la nonna", "facciamo il deploy 🚀"]),
      intro: "Wow, si va online! 🚀 Faccio la build e pubblico il sito.",
      todos: ["Build di produzione", "Caricare i file", "Controllare che sia online"],
      steps: [
        step(() => bash("npm run build", [`[g]✓[/g] ${rand(40, 120)} modules transformed.`, `dist/index.html        ${(Math.random() + 0.3).toFixed(2)} kB`, `dist/assets/index.js   ${rand(60, 190)}.${rand(10, 99)} kB`, `[g]✓ built in ${(Math.random() * 3 + 0.8).toFixed(2)}s[/g]`], 1600)),
        step(() => progress("deploy", ["📦 Impacchetto i file…", "☁️ Carico sul server…", "🌍 Distribuisco nel mondo…", "🔒 Attivo HTTPS…", "✅ Online!"])),
        step(() => bash(`curl -I https://${cur.slug}.github.io`, ["HTTP/2 [g]200[/g]", "content-type: text/html; charset=utf-8"], 900)),
      ],
      apply: () => { if (cur.kind === "web") P.site.live = true; else Q.world.live = true; },
      preview: true,
      summary: `${cur.kind === "web" ? "Il sito" : "Il gioco"} è **online**! 🌍 Tutti possono vederlo su \`https://${cur.slug}.github.io\``,
      party: true,
      xp: 50,
    };
  },
};

/* =========================================================
   3D project tasks (three.js)
   ========================================================= */

const SCENE = () => Q.stack.files.hero; // src/scena.ts
const MAIN = () => Q.stack.files.app; // src/main.ts
const posLine = (name: string, x: number, z: number) => `${name}.position.set(${x.toFixed(1)}, 0, ${z.toFixed(1)});`;

function sceneCode(): string[] {
  const sky = { island: "#a5d8ff", space: "#06041a", ocean: "#1c7ed6", track: "#bfe8ff" }[Q.world.world];
  return [
    "import * as THREE from 'three';",
    "",
    "export const scena = new THREE.Scene();",
    `scena.background = new THREE.Color('${sky}');`,
    "",
    "export const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);",
    "camera.position.set(0, 6.5, 12);",
    "",
    "const luce = new THREE.DirectionalLight('#ffffff', 2);",
    "luce.position.set(5, 10, 6);",
    "scena.add(luce, new THREE.HemisphereLight('#ffffff', '#445566', 1.5));",
  ];
}

function task3dCreate(): Task {
  const d = Q.def;
  const kinds = [...new Set(Q.world.items.map((i) => i.kind))];
  return {
    prompt: pick([`crea ${d.per}`, `ciao claude! facciamo ${d.per} ${d.hero}`, `voglio fare ${d.per}!`]),
    intro: `Che figata! Creo **${d.name}** con Three.js, una libreria per fare grafica 3D nel browser. Ecco il piano:`,
    todos: ["Creare il progetto", "Installare Three.js", "Preparare scena, luci e telecamera", ...kinds.map((k) => `Costruire ${KINDS[k].label}`), "Avviare il server"],
    steps: [
      step(() => bash(Q.stack.create(Q.slug), [`Scaffolding project in ./${Q.slug}...`, "Done."], 1400)),
      step(() => bash("npm install three", [`added ${rand(2, 4)} packages in ${rand(1, 4)}s`, "[g]found 0 vulnerabilities[/g]"], 1500)),
      step(() => writeFile(SCENE(), sceneCode())),
      ...kinds.map((k) => step(() => writeFile(`src/oggetti/${k}.ts`, kindCode(KINDS[k], Q.world.items.find((i) => i.kind === k)!.color)))),
      step(() => bash("npm run dev", [Q.stack.ready, "", `➜  Local:   [b]http://localhost:${Q.stack.port}/[/b]`], 1300)),
    ],
    preview: true,
    summary: `Fatto! 🎉 **${d.name}** è pronto: ci sono ${Q.world.items.length} oggetti in 3D${d.hasHero ? " e un personaggio che salterella" : ""}. Cosa aggiungiamo?`,
    xp: 40,
  };
}

const PLURAL: Record<string, string> = { albero: "alberi", casetta: "casette", stella: "stelle", fiore: "fiori", pianeta: "pianeti", luna: "lune", razzo: "razzi", pesce: "pesci", medusa: "meduse", alga: "alghe", macchinina: "macchinine", birillo: "birilli" };
const FEMININE = new Set(["casetta", "stella", "luna", "medusa", "alga", "macchinina"]);
const ALL: Record<string, string> = Object.fromEntries(
  Object.entries(PLURAL).map(([k, p]) => [k, FEMININE.has(k) ? `tutte le ${p}` : /^[aeiou]/.test(p) ? `tutti gli ${p}` : `tutti i ${p}`]),
);

const TASKS3D: Record<string, () => Task> = {
  commit: () => SHARED.commit(),
  deploy: () => SHARED.deploy(),
  add() {
    const w = Q.world;
    const kind = pick(Q.def.kinds);
    const k = KINDS[kind];
    const [cname, color] = pick(k.colors);
    const many = chance(0.3);
    const fresh = Array.from({ length: many ? 3 : 1 }, (_, i) => makeItem(w.world, kind, w.items.length + i, color));
    const needsFile = !Q.made.has(kind);
    return {
      prompt: many ? pick([`aggiungi tanti ${PLURAL[kind]}!`, `voglio altri ${PLURAL[kind]} ${k.emoji}`]) : pick([`aggiungi ${k.label} ${cname}`, `metti ${k.label} ${cname} ${k.emoji}`]),
      intro: needsFile
        ? `Bella idea! Prima creo ${k.label} con le forme 3D, poi lo metto nella scena.`
        : `Ok! Ho già il codice per ${k.label}, quindi ${many ? "ne aggiungo tre" : "ne aggiungo uno"} alla scena.`,
      steps: [
        ...(needsFile ? [step(() => writeFile(`src/oggetti/${kind}.ts`, kindCode(k, color)))] : [readStep(SCENE())]),
        step(async () => {
          await maybePerm(SCENE());
          const rows: Row[] = [[" ", `import { ${k.fn} } from './oggetti/${kind}';`], [" ", ""]];
          fresh.forEach((it, i) => {
            const v = `${kind}${w.items.length + i + 1}`;
            rows.push(["+", `const ${v} = ${k.fn}('${color}');`], ["+", posLine(v, Math.cos(it.angle) * it.r, Math.sin(it.angle) * it.r)], ["+", `scena.add(${v});`]);
          });
          await diffEdit(SCENE(), rand(14, 30), rows);
        }),
      ],
      apply: () => { w.items.push(...fresh); Q.made.add(kind); },
      preview: true,
      summary: many ? `Ecco **3 ${PLURAL[kind]}** nuovi! ${k.emoji}${k.emoji}${k.emoji}` : `Ecco ${k.label} **${cname}**! ${k.emoji} Ora ci sono ${w.items.length + 1} oggetti nella scena.`,
    };
  },
  color() {
    const w = Q.world;
    if (Q.def.hasHero || w.world === "space") {
      const [cname, hexc] = w.world === "space"
        ? pick([["giallo", "#ffd43b"], ["arancione", "#ff922b"], ["rosa", "#ff8fab"], ["azzurro", "#74c0fc"]] as const)
        : pick(COLORS.filter((c) => c[1] !== w.p));
      const who = w.world === "space" ? "il sole" : "il personaggio";
      return {
        prompt: pick([`fai ${who} ${cname}`, `voglio ${who} ${cname}!`]),
        intro: `Cambio il colore del materiale di ${who}.`,
        steps: [readStep(SCENE()), step(() => diffEdit(SCENE(), rand(20, 30), [["-", `const materiale = new THREE.MeshStandardMaterial({ color: '${w.p}' });`], ["+", `const materiale = new THREE.MeshStandardMaterial({ color: '${hexc}' });`]]))],
        apply: () => (w.p = hexc),
        preview: true,
        summary: `Fatto! Adesso ${who} è **${cname}**.`,
      };
    }
    const kind = pick([...new Set(w.items.map((i) => i.kind))]);
    const k = KINDS[kind];
    const [cname, hexc] = pick(COLORS);
    return {
      prompt: pick([`colora di ${cname} ${ALL[kind]}`, `fai ${ALL[kind]} color ${cname}`]),
      intro: `Cambio il colore a tutti gli oggetti di tipo ${kind}.`,
      steps: [step(() => tool("Search", `pattern: "${k.fn}"`, [`Found **${w.items.filter((i) => i.kind === kind).length}** matches`], 500), false), step(() => diffEdit(SCENE(), rand(14, 30), w.items.filter((i) => i.kind === kind).slice(0, 3).flatMap((it, i): Row[] => [["-", `const ${kind}${i + 1} = ${k.fn}('${it.color}');`], ["+", `const ${kind}${i + 1} = ${k.fn}('${hexc}');`]])))],
      apply: () => w.items.filter((i) => i.kind === kind).forEach((i) => (i.color = hexc)),
      preview: true,
      summary: `Tutto **${cname}**! 🎨`,
    };
  },
  night() {
    const w = Q.world;
    if (w.world === "space") return TASKS3D.particles();
    const on = !w.night;
    return {
      prompt: on ? pick(["fai venire la notte 🌙", "metti le stelle in cielo", "spegni il sole"]) : pick(["fai tornare il giorno ☀️", "accendi il sole"]),
      intro: on ? "Faccio diventare notte: cielo scuro, luci basse e tante stelle ✨" : "Buongiorno! Riaccendo il sole ☀️",
      steps: [
        readStep(SCENE()),
        step(() => diffEdit(SCENE(), 4, on
          ? [["-", `scena.background = new THREE.Color('#a5d8ff');`], ["+", `scena.background = new THREE.Color('#0b1030');`], [" ", ""], ["-", "const luce = new THREE.DirectionalLight('#ffffff', 2);"], ["+", "const luce = new THREE.DirectionalLight('#ffffff', 0.25);"], ["+", "scena.add(creaStelle(900));"]]
          : [["-", `scena.background = new THREE.Color('#0b1030');`], ["+", `scena.background = new THREE.Color('#a5d8ff');`], ["-", "const luce = new THREE.DirectionalLight('#ffffff', 0.25);"], ["+", "const luce = new THREE.DirectionalLight('#ffffff', 2);"]])),
      ],
      apply: () => (w.night = on),
      preview: true,
      summary: on ? "È notte! 🌙 Guarda quante stelle." : "È tornato il giorno ☀️",
    };
  },
  particles() {
    const w = Q.world;
    if (w.particles) return TASKS3D.speed();
    const pt = Q.def.particles;
    return {
      prompt: pick([`aggiungi ${pt.name} ${pt.emoji}`, `voglio ${pt.name}!`]),
      intro: `Uso un sistema di particelle: ${rand(4, 6)}00 puntini che si muovono tutti insieme.`,
      todos: ["Creare le particelle", "Animarle a ogni frame", "Aggiungerle alla scena"],
      steps: [
        step(() => writeFile("src/effetti/particelle.ts", [
          "import * as THREE from 'three';",
          "",
          "const N = 500;",
          "const posizioni = new Float32Array(N * 3);",
          "for (let i = 0; i < N * 3; i++) posizioni[i] = (Math.random() - 0.5) * 24;",
          "const geometria = new THREE.BufferGeometry();",
          "geometria.setAttribute('position', new THREE.BufferAttribute(posizioni, 3));",
          "export const particelle = new THREE.Points(geometria, new THREE.PointsMaterial({ size: 0.16 }));",
        ])),
        step(() => diffEdit(MAIN(), rand(10, 20), [[" ", "function anima(delta: number) {"], ["+", "  aggiornaParticelle(delta);"], [" ", "  renderer.render(scena, camera);"], [" ", "}"]])),
        step(() => diffEdit(SCENE(), rand(20, 40), [["+", "scena.add(particelle);"]])),
      ],
      apply: () => (w.particles = true),
      preview: true,
      summary: `Ecco ${pt.name}! ${pt.emoji}${pt.emoji}`,
    };
  },
  orbit() {
    const w = Q.world;
    if (w.orbit) return TASKS3D.speed();
    return {
      prompt: pick(["fai girare la telecamera", "voglio vedere tutto da tutte le parti", "gira intorno!"]),
      intro: "Faccio girare la telecamera intorno alla scena, come un drone 🛸",
      steps: [
        readStep(MAIN()),
        step(() => diffEdit(MAIN(), rand(12, 22), [[" ", "function anima(delta: number) {"], ["+", "  angolo += delta * 0.35;"], ["+", "  camera.position.set(Math.cos(angolo) * 12, 6.5, Math.sin(angolo) * 12);"], ["+", "  camera.lookAt(0, 0, 0);"], [" ", "  renderer.render(scena, camera);"]])),
      ],
      apply: () => (w.orbit = true),
      preview: true,
      summary: "Ora la telecamera gira intorno a tutto! 🎥",
    };
  },
  speed() {
    const w = Q.world;
    const faster = w.speed < 2.5;
    const nv = faster ? +(w.speed * 1.8).toFixed(1) : 1;
    return {
      prompt: faster ? pick(["più veloce!!", "vai più veloce 🏎️", "fai andare tutto più veloce"]) : pick(["troppo veloce! più piano", "rallenta un po'"]),
      intro: faster ? "Aumento la velocità delle animazioni! 💨" : "Ok, rallento un po' 🐢",
      steps: [step(() => diffEdit(MAIN(), rand(3, 8), [["-", `const velocita = ${w.speed};`], ["+", `const velocita = ${nv};`]]))],
      apply: () => (w.speed = nv),
      preview: true,
      summary: faster ? `Velocità **x${nv}**! 💨` : "Velocità normale 🐢",
    };
  },
  jump() {
    const w = Q.world;
    if (!Q.def.hasHero || w.jump) return TASKS3D.add();
    return {
      prompt: pick(["fai saltare il personaggio più in alto", "salta! salta!", "voglio che salti tantissimo"]),
      intro: "Aumento l'altezza del salto e aggiungo una piroetta 🤸",
      steps: [readStep("src/personaggio.ts"), step(() => diffEdit("src/personaggio.ts", rand(8, 16), [["-", "const salto = 0.35;"], ["+", "const salto = 1.6;"], [" ", "personaggio.position.y = Math.abs(Math.sin(t * 4)) * salto;"], ["+", "personaggio.rotation.z = Math.sin(t * 4) * 0.3;"]]))],
      apply: () => (w.jump = true),
      preview: true,
      summary: "Boing boing! 🦘 Adesso salta altissimo, e saltano anche le stelle!",
    };
  },
  black() {
    const w = Q.world;
    return {
      before: async () => {
        w.lights = false;
        openPreview();
        await sleep(600);
      },
      prompt: pick(["è tutto nero! 😱", "aiuto non si vede niente", "dove è finito tutto??"]),
      intro: "Oh no! Se è tutto nero di solito il problema sono le luci. Controllo.",
      todos: ["Controllare le luci", "Sistemare la scena", "Verificare"],
      steps: [
        step(() => tool("Read", SCENE(), [`Read **${rand(30, 60)}** lines`], 500)),
        step(() => tool("Search", `pattern: "scena.add\\(luce"`, ["Found **0** matches"], 600), false),
        step(() => say("Trovato! 💡 La luce viene creata ma non è aggiunta alla scena, quindi è come avere la lampadina spenta."), false),
        step(() => diffEdit(SCENE(), 9, [[" ", "const luce = new THREE.DirectionalLight('#ffffff', 2);"], [" ", "luce.position.set(5, 10, 6);"], ["+", "scena.add(luce, new THREE.HemisphereLight('#ffffff', '#445566', 1.5));"]])),
      ],
      apply: () => (w.lights = true),
      preview: true,
      summary: "Luce accesa! 💡 Ora si vede di nuovo tutto.",
      xp: 35,
    };
  },
  tests() {
    const names = ["la scena ha almeno una luce", `ci sono ${Q.world.items.length} oggetti`, "la telecamera guarda il centro", "l'animazione gira a 60 fps", "nessun oggetto cade fuori dalla scena"];
    return {
      prompt: pick(["controlla che funzioni tutto", "scrivi i test"]),
      intro: "Scrivo qualche test per la scena 3D.",
      steps: [
        step(() => writeFile(Q.stack.files.test, ["import { scena, camera } from './scena';", "", ...names.slice(0, 3).map((n) => `test('${n}', () => { /* ... */ });`)])),
        step(() => bash("npm test", [...names.map((n) => `[g]✓[/g] ${n}`), "", `      Tests  [g]${names.length} passed[/g] (${names.length})`], 1500)),
      ],
      preview: false,
      summary: `Tutti i **${names.length} test** passano! ✅`,
      party: true,
      xp: 30,
    };
  },
};

const WEIGHTS: Record<string, number> = { color: 3, title: 2, product: 3, bounce: 2, sparkles: 2, dark: 1, layout: 2, bugfix: 2, tests: 1, font: 1, button: 1, round: 1, commit: 1, deploy: 1 };
const WEIGHTS3D: Record<string, number> = { add: 5, color: 2, night: 2, particles: 2, orbit: 1, speed: 1, jump: 2, black: 1, tests: 1, commit: 1, deploy: 1 };

function nextTask(): Task {
  // The last task of a project is always the deploy: a nice finale.
  if (cur.tasksDone === cur.tasksMax - 1 && !isLive()) return SHARED.deploy();
  const [tasks, weights] = cur.kind === "web" ? [TASKS, WEIGHTS] : [TASKS3D, WEIGHTS3D];
  const bag = Object.keys(tasks).filter((k) => k !== cur.last).flatMap((k) => Array<string>(weights[k] ?? 1).fill(k));
  const k = pick(bag);
  cur.last = k;
  return tasks[k]();
}

/* =========================================================
   Main loop
   ========================================================= */

let lastKind: "web" | "3d" = "3d";

function startProject() {
  // About one project in three is a 3D one (never two 3D projects in a row).
  const forced = params.get("mondo") ? "3d" : params.get("tipo"); // ?tipo=3d|web, ?mondo=island|space|ocean|track
  const want3d = forced ? forced === "3d" : lastKind === "web" && chance(0.4);
  if (want3d) cur = Q = newProject3D(params.get("mondo"));
  else cur = P = newProject();
  lastKind = cur.kind;
  const greet = KID ? `Welcome back **${KID}**!` : "Welcome to **Claude Code**!";
  store().set({ title: `~/progetti/${cur.slug} — claude`, mode: null });
  store().push({ kind: "welcome", greet, cwd: `/Users/${USER}/progetti/${cur.slug}` });
}

export async function run() {
  startProject();
  for (;;) {
    await runTask(cur.kind === "web" ? taskCreate() : task3dCreate());
    while (cur.tasksDone < cur.tasksMax) {
      await runTask(nextTask());
      cur.tasksDone++;
    }
    colleagueMessage(`Progetto ${cur.kind === "web" ? P.site.title : Q.world.title} completato! 🏆`);
    await typePrompt("/clear");
    store().set({ browser: null });
    store().clear();
    startProject();
  }
}
