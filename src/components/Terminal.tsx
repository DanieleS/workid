import { motion } from "motion/react";
import { memo, useEffect, useState, type ReactNode } from "react";
import { useStore, type Line } from "../store";
import { Window } from "./Window";

/* ---------- tiny markup: **bold** `code` [g]..[/g] [r] [b] [d] [o] ---------- */
const RE = /\*\*(.+?)\*\*|`(.+?)`|\[(g|r|b|d|o)\](.+?)\[\/\3\]/g;
export function Rich({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let last = 0;
  let k = 0;
  for (const m of text.matchAll(RE)) {
    if (m.index! > last) out.push(text.slice(last, m.index));
    if (m[1] != null) out.push(<b key={k++}>{m[1]}</b>);
    else if (m[2] != null) out.push(<code key={k++} className="ic">{m[2]}</code>);
    else out.push(<span key={k++} className={`c-${m[3]}`}>{m[4]}</span>);
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}
const plain = (t: string) => t.replace(/\*\*|`/g, "");

/* ---------- line renderers ---------- */
function Res({ first, children }: { first: boolean; children: ReactNode }) {
  return (
    <div className="res">
      <span className="elbow">{first ? "⎿" : ""}</span>
      <span className="body">{children}</span>
    </div>
  );
}

const LineView = memo(function LineView({ l }: { l: Line }) {
  switch (l.kind) {
    case "welcome":
      return (
        <div>
          <div className="welcome">
            <div><span className="c-o">✻</span> <Rich text={l.greet} /></div>
            <br />
            <div className="c-d">  /help for help, /status for your current setup</div>
            <br />
            <div className="c-d">  cwd: {l.cwd}</div>
          </div>
          <div className="c-d"> Tips for getting started:</div>
          <div className="c-d">  1. Ask Claude to create a new app or clone a repository</div>
          <div className="c-d">  2. Use Claude to help with file analysis, editing, bash commands and git</div>
        </div>
      );
    case "user":
      return <div className="user-msg">&gt; {l.text}</div>;
    case "text":
      return (
        <div className="bullet">
          <span className="dot">⏺</span>
          <span className="body">{l.done ? <Rich text={l.text} /> : plain(l.text)}</span>
        </div>
      );
    case "tool":
      return (
        <div>
          <div className="bullet">
            <span className={`dot ${l.status}`}>⏺</span>
            <span className="body">
              <b>{l.name}</b>
              {l.arg && `(${l.arg})`}
            </span>
          </div>
          {l.out.map((o, i) => (
            <Res key={i} first={i === 0}><Rich text={o} /></Res>
          ))}
        </div>
      );
    case "diff":
      return (
        <div className="diff">
          {l.rows.map((r, i) => (
            <motion.div
              key={i}
              className={`row ${r.t === "+" ? "add" : r.t === "-" ? "del" : ""}`}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <span className="no">{r.no}</span>
              <span className="sg">{r.t}</span>
              <span>{r.text}</span>
            </motion.div>
          ))}
          {l.more && <div className="row c-d"><span className="no" /><span className="sg" /><span>{l.more}</span></div>}
        </div>
      );
    case "todos":
      return (
        <div>
          {l.items.map((it, i) => (
            <Res key={i} first={i === 0}>
              <motion.span className={`todo ${it.state}`} animate={it.state === "now" ? { x: [0, 3, 0] } : {}} transition={{ duration: 0.4 }}>
                {it.state === "done" ? "☒" : "☐"} {it.text}
              </motion.span>
            </Res>
          ))}
        </div>
      );
    case "perm":
      return (
        <motion.div className="perm" initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <div><b>Edit file</b></div>
          <div className="c-d">{l.file}</div>
          <br />
          <div>Do you want to make this edit to <b>{l.file.split("/").pop()}</b>?</div>
          {["Yes", "Yes, allow all edits during this session (shift+tab)", "No, and tell Claude what to do differently (esc)"].map((o, i) => (
            <div key={i} className={`opt ${l.sel === i ? "sel" : ""}`}>{l.sel === i ? "❯ " : "  "}{i + 1}. {o}</div>
          ))}
        </motion.div>
      );
    case "progress": {
      const n = 24;
      const full = Math.round((l.pct / 100) * n);
      return (
        <Res first>
          <span className="c-o">{"█".repeat(full)}</span>
          <span className="c-d">{"░".repeat(n - full)}</span> {l.pct}%  {l.label}
        </Res>
      );
    }
  }
});

/* ---------- spinner ---------- */
const FRAMES = ["·", "✢", "✳", "✶", "✻", "✽", "✻", "✶", "✳", "✢"];
function Spinner() {
  const sp = useStore((s) => s.spinner);
  const [f, setF] = useState(0);
  useEffect(() => {
    if (!sp) return;
    const iv = setInterval(() => setF((x) => (x + 1) % FRAMES.length), 110);
    return () => clearInterval(iv);
  }, [!!sp]);
  if (!sp) return <div className="spinner" />;
  const tk = sp.tokens > 1000 ? (sp.tokens / 1000).toFixed(1) + "k" : sp.tokens;
  return (
    <div className="spinner">
      <span className="sym">{FRAMES[f]}</span>
      {sp.verb}… <span className="c-d">({sp.secs}s · ↑ {tk} tokens · esc to interrupt)</span>
    </div>
  );
}

function InputBox() {
  const input = useStore((s) => s.input);
  const placeholder = useStore((s) => s.placeholder);
  const hint = useStore((s) => s.hint);
  const mode = useStore((s) => s.mode);
  return (
    <>
      <div className={`inputbox ${hint ? "ready" : ""}`}>
        <span className="pr">&gt;</span>
        <span>
          {input}
          <span className="cursor" />
          {!input && <span className="ph">{placeholder}</span>}
        </span>
      </div>
      <div className="statusline">
        <span>? for shortcuts</span>
        {hint && <motion.span className="hint" animate={{ opacity: [1, 0.35, 1] }} transition={{ repeat: Infinity, duration: 1 }}>{hint}</motion.span>}
        <span className="c-p">{mode}</span>
      </div>
    </>
  );
}

export function Terminal({ z, onFocus }: { z: number; onFocus: () => void }) {
  const lines = useStore((s) => s.lines);
  const title = useStore((s) => s.title);
  return (
    <Window className="term" z={z} onFocus={onFocus} titlebar={<div className="t">{title}</div>}>
      <div className="screen">
        <div className="log">
          {lines.map((l) => (
            <motion.div key={l.id} className="line" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
              <LineView l={l} />
            </motion.div>
          ))}
        </div>
        <Spinner />
        <InputBox />
      </div>
    </Window>
  );
}
