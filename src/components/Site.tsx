import { AnimatePresence, motion, type Variants } from "motion/react";
import { useMemo, type CSSProperties } from "react";
import type { Product, Site as SiteT } from "../content";

/* The procedurally generated web site shown in the browser window. */

const stagger: Variants = { show: { transition: { staggerChildren: 0.14 } } };
const rise: Variants = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 260, damping: 22 } } };
const Sec = motion.div;

function Sparkles({ on }: { on: boolean }) {
  const stars = useMemo(
    () => Array.from({ length: 16 }, () => ({
      left: Math.random() * 95, top: Math.random() * 90, size: 12 + Math.random() * 16,
      delay: Math.random() * 1.5, e: ["✨", "⭐", "💫"][Math.floor(Math.random() * 3)],
    })),
    [],
  );
  if (!on) return null;
  return (
    <>
      {stars.map((s, i) => (
        <motion.span
          key={i}
          className="spark"
          style={{ left: `${s.left}%`, top: `${s.top}%`, fontSize: s.size }}
          initial={{ scale: 0 }}
          animate={{ scale: [0, 1.2, 0.5, 1], rotate: [0, 40, 0], opacity: [0, 1, 0.3, 1] }}
          transition={{ duration: 1.6, delay: s.delay, repeat: Infinity, repeatType: "mirror" }}
        >
          {s.e}
        </motion.span>
      ))}
    </>
  );
}

function Hop({ on, children, className = "", style }: { on: boolean; children: React.ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <motion.span
      className={className}
      style={{ display: "inline-block", ...style }}
      animate={on ? { y: [0, -16, 0], rotate: [0, -6, 0] } : { y: 0, rotate: 0 }}
      transition={on ? { duration: 1, repeat: Infinity, ease: "easeInOut" } : {}}
    >
      {children}
    </motion.span>
  );
}

function Cards({ s, render }: { s: SiteT; render: (x: Product) => React.ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {s.products.map((x) => (
        <motion.div
          key={x.id}
          layout
          className="card"
          initial={{ scale: 0, rotate: -12, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 14 }}
          whileHover={{ y: -4, scale: 1.04 }}
        >
          {render(x)}
        </motion.div>
      ))}
    </AnimatePresence>
  );
}

export function Site({ s }: { s: SiteT }) {
  const vars = {
    "--p": s.p, "--a": s.a, "--r": s.r, "--font": s.font,
    "--bg": s.dark ? "#16161f" : "#fffaf6",
    "--fg": s.dark ? "#ececf3" : "#2a2438",
    "--card": s.dark ? "#24243a" : "#ffffff",
  } as CSSProperties;

  const nav = (
    <Sec variants={rise} className="nav">
      <span>{s.hero} {s.title}</span>
      <span className="links"><span>Home</span><span>Chi siamo</span><span>Contatti</span></span>
    </Sec>
  );
  const footer = <Sec variants={rise} className="footer">© 2026 {s.title} · fatto con 💖 e Claude</Sec>;
  const product = (x: Product) => (
    <>
      <Hop on={s.bounce} className="e">{x.e}</Hop>
      <div className="n">{x.n}</div>
      <div className="price">€ {x.price}</div>
    </>
  );

  let body: React.ReactNode;
  if (s.layout === "landing") {
    body = (
      <>
        {nav}
        <Sec variants={rise} className="hero">
          <Sparkles on={s.sparkles} />
          <Hop on={s.bounce} className="big">{s.hero}</Hop>
          <h1>{s.title}</h1>
          <div className="tag">{s.tagline}</div>
          <motion.span className="btn" whileHover={{ scale: 1.08 }} animate={{ scale: [1, 1.05, 1] }} transition={{ repeat: Infinity, duration: 2 }}>{s.btn}</motion.span>
        </Sec>
        <Sec variants={rise} className="pad">
          <h2>Perché ci piace</h2>
          <div className="feat">
            {s.feats.map((f) => (
              <div className="card" key={f.n}>
                <div className="e">{f.e}</div>
                <div className="n">{f.n}</div>
                <div className="small">{f.d}</div>
              </div>
            ))}
          </div>
        </Sec>
        <Sec variants={rise} className="pad">
          <h2>I preferiti</h2>
          <div className="grid"><Cards s={s} render={product} /></div>
        </Sec>
        {footer}
      </>
    );
  } else if (s.layout === "shop") {
    body = (
      <>
        {nav}
        <Sec variants={rise} className="banner">
          <Sparkles on={s.sparkles} />
          <Hop on={s.bounce} className="big">{s.hero}</Hop>
          <div><h1>{s.title}</h1><div>{s.tagline}</div></div>
        </Sec>
        <Sec variants={rise} className="pad">
          <h2>🛒 Negozio</h2>
          <div className="grid">
            <Cards s={s} render={(x) => (<>{product(x)}<div style={{ marginTop: 8 }}><span className="btn sm">{s.btn}</span></div></>)} />
          </div>
        </Sec>
        {footer}
      </>
    );
  } else if (s.layout === "blog") {
    body = (
      <>
        {nav}
        <Sec variants={rise} className="hero slim">
          <Sparkles on={s.sparkles} />
          <Hop on={s.bounce} className="big">{s.hero}</Hop>
          <h1>Il blog di {s.title}</h1>
          <div className="tag">{s.tagline}</div>
        </Sec>
        <Sec variants={rise} className="pad">
          <AnimatePresence initial={false}>
            {s.products.map((x) => (
              <motion.div key={x.id} layout className="post" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }}>
                <Hop on={s.bounce} className="thumb">{x.e}</Hop>
                <div><div className="n">{x.post}</div><div className="small">{x.date} di lettura</div></div>
              </motion.div>
            ))}
          </AnimatePresence>
        </Sec>
        {footer}
      </>
    );
  } else {
    body = (
      <div className="dash">
        <Sec variants={rise} className="side">
          <div className="brand">{s.hero} {s.themeName.split(" ")[0]}</div>
          <div className="on">📊 Panoramica</div><div>🛍️ Prodotti</div><div>👥 Clienti</div><div>⚙️ Impostazioni</div>
        </Sec>
        <div className="pad rel">
          <Sparkles on={s.sparkles} />
          <Sec variants={rise}><h2>Ciao! Ecco come va oggi <Hop on={s.bounce}>{s.hero}</Hop></h2></Sec>
          <Sec variants={rise} className="stats">
            {["Visitatori", "Ordini", "Sorrisi 😊"].map((l, i) => (
              <div className="card stat" key={l}><div className="v">{s.stats[i] + s.products.length * 7}</div><div className="small">{l}</div></div>
            ))}
          </Sec>
          <Sec variants={rise} className="card chart">
            {s.bars.map((h, i) => (
              <motion.i key={i} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.4 + i * 0.06, type: "spring" }} style={{ height: `${h}%` }} />
            ))}
          </Sec>
          <Sec variants={rise} className="card">
            <table>
              <tbody>
                {s.products.map((x) => (
                  <tr key={x.id}><td>{x.e} {x.n}</td><td className="price">€ {x.price}</td><td>{x.sold} venduti</td></tr>
                ))}
              </tbody>
            </table>
          </Sec>
        </div>
      </div>
    );
  }

  return (
    <div className="site" style={vars}>
      {/* key on layout: switching layout re-plays the "page builds itself" animation */}
      <motion.div key={s.layout} className="site-inner" variants={stagger} initial="hidden" animate="show">
        {body}
      </motion.div>
    </div>
  );
}
