# workid

Una finta postazione di lavoro per bambini: un terminale con Claude Code simulato,
un browser che mostra il sito "in lavorazione" e una scrivania 3D che reagisce ai tasti.

- **Ogni tasto o click** scrive il prompt; quando è finito, un altro tasto lo invia.
- Claude "pensa", fa la todo list, legge e modifica i file (con i diff), lancia comandi e test,
  chiede i permessi (qualsiasi tasto dice "sì").
- Il **browser** si apre con il sito generato e si aggiorna in diretta (hot reload): colori,
  prodotti, animazioni, stelline, modalità notte, cambio layout (landing, negozio, blog, dashboard).
- Ogni sessione è diversa: tema (unicorni, dinosauri, pirati, gattini spaziali…), framework,
  colori, font e layout sono casuali. Ogni progetto finisce con il **deploy** e i coriandoli,
  poi `/clear` e si parte con un nuovo progetto.
- Sfondo **three.js**: forme low-poly e le emoji del progetto fluttuano; ogni tasto le fa saltare.
- **Livelli / XP** nella barra in alto, notifiche dai "colleghi" (Papà, Nonna, Micio…), dock animato,
  tasti che volano via quando li premi.
- Premere tanti tasti mentre Claude lavora lo fa andare più veloce.

Per personalizzarla con il nome: `?nome=Sofia`.

Al primo tasto va a schermo intero (su Chrome blocca anche Esc: tienilo premuto per uscire)
e chiede conferma prima di chiudere la scheda. 🔊 in alto a destra attiva/disattiva i suoni.

## Sviluppo

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # output in dist/
```

Stack: Vite, React, TypeScript, Motion, zustand, three.js, canvas-confetti.

Il codice è in `src/`:
- `engine.ts` — lo "script" della simulazione (task, prompt, diff, deploy, XP)
- `content.ts` — temi, palette, framework finti, generatore del progetto
- `components/` — terminale, browser + sito generato, sfondo 3D, dock, notifiche, effetti

## Deploy

Il workflow `.github/workflows/deploy.yml` pubblica su **GitHub Pages** a ogni push su `main`.
Una tantum: *Settings → Pages → Build and deployment → Source: GitHub Actions*.
