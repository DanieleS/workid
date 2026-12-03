# workid

Una finta postazione di lavoro per bambini: un terminale con Claude Code simulato
e un browser che mostra il progetto "in lavorazione": un sito web oppure una scena 3D.

- **Ogni tasto o click** scrive il prompt; quando è finito, un altro tasto lo invia.
- Claude "pensa", fa la todo list, legge e modifica i file (con i diff), lancia comandi e test,
  chiede i permessi (qualsiasi tasto dice "sì").
- Il **browser** si apre con il sito generato e si aggiorna in diretta (hot reload): colori,
  prodotti, animazioni, stelline, modalità notte, cambio layout (landing, negozio, blog, dashboard).
- Ogni sessione è diversa: tema (unicorni, dinosauri, pirati, gattini spaziali…), framework,
  colori, font e layout sono casuali. Ogni progetto finisce con il **deploy** e i coriandoli,
  poi `/clear` e si parte con un nuovo progetto.
- Circa un progetto su tre è in **3D con three.js** (isola con personaggio, sistema solare,
  acquario, pista delle macchinine): si aggiungono oggetti, arriva la notte, la neve o le bolle,
  la telecamera gira, il personaggio salta… e ogni tanto "è tutto nero!" perché manca la luce 💡.
- **Livelli / XP** nella barra in alto, notifiche dai "colleghi" (Papà, Nonna, Micio…), dock animato,
  tasti che volano via quando li premi.
- Premere tanti tasti mentre Claude lavora lo fa andare più veloce.

Parametri URL:
- `?nome=Sofia` — personalizza il saluto
- `?tipo=3d` / `?tipo=web` — solo progetti 3D o solo siti
- `?mondo=island|space|ocean|track` — un mondo 3D specifico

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
- `content.ts` — temi, palette, framework finti, generatore dei progetti web
- `content3d.ts` — mondi e oggetti 3D, codice three.js mostrato nei diff
- `components/` — terminale, browser, sito generato (`Site`), scena 3D (`Scene3D`), dock, notifiche, effetti

## Deploy

Il workflow `.github/workflows/deploy.yml` pubblica su **GitHub Pages** a ogni push su `main`.
Una tantum: *Settings → Pages → Build and deployment → Source: GitHub Actions*.
