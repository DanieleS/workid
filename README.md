# workid

Una finta postazione di lavoro per bambini: un terminale con Claude Code simulato
e un browser che si apre ogni tanto con il sito "in lavorazione".

- **Ogni tasto o click** scrive il prompt; quando è finito, un altro tasto lo invia.
- Claude "pensa", legge file, modifica il codice (con i diff), lancia comandi e test.
- Ogni tanto si apre il **browser** con il sito aggiornato (colori, prodotti, animazioni, modalità notte…).
- Ogni sessione è diversa: progetto (pasticceria degli unicorni, museo dei dinosauri, pirati…),
  framework, colori, font e layout sono casuali. Dopo qualche richiesta fa `/clear` e passa a un nuovo progetto.
- Premere tanti tasti mentre Claude lavora lo fa andare più veloce.

## Come usarla

Apri `index.html` nel browser (nessuna dipendenza, funziona anche offline).

Per personalizzarla con il nome: `index.html?nome=Sofia`.

Al primo tasto va a schermo intero (su Chrome blocca anche Esc: tienilo premuto per uscire)
e chiede conferma prima di chiudere la scheda. 🔊 in alto a destra attiva/disattiva i suoni.
