# KWPop

Puzzle kawaii che mescola [Puyo Puyo](https://it.wikipedia.org/wiki/Puyo_Puyo) e
[Columns](https://it.wikipedia.org/wiki/Columns): mochi con la faccina che cadono in un vassoio color menta e scoppiano
quando trovano amici. Fa parte di [kwGames](https://fullo.github.io/kwgames/), con lo stesso stile di [KWFlag](../kwflag/). Gira interamente nel browser, senza
server di gioco.

**Gioca:** https://fullo.github.io/kwgames/kwpop/. Per sfidare qualcuno mandagli il link della tua arena
(es. `https://fullo.github.io/kwgames/kwpop/#arena-ktyfog`).

## Come si gioca
- **Gruppi da 4+** mochi uguali che si toccano scoppiano, come in Puyo.
- **File da 3+** in orizzontale, verticale o diagonale scoppiano, come in Columns. I gruppi valgono più delle file.
- Arrivano **coppie** (ruotano, con calcio dal muro e giro rapido nei pozzi stretti) e **trii** verticali (↑ fa girare i colori).
- Dal livello 2 ogni tanto arriva la **stellina**: cancella tutti i mochi del colore su cui atterra.
- Gli scoppi a cascata fanno **catene**: ogni anello raddoppia i punti.
- Da soli, dal livello 3 arrivano le **nuvole** grigie: ogni scoppio ne respinge qualcuna, e spariscono se scoppi
  qualcosa accanto a loro. Perde chi riempie la colonna segnata con la ✕.

Comandi: ← → muovi, ↑ o X ruota, Z ruota indietro, ↓ giù, Spazio fa cadere, P pausa, M accende o spegne la musica.
Sul telefono ci sono i tasti a schermo, oppure si tocca il campo per ruotare e si trascina per muovere.

## Modalità
- **Da solo**: punteggio e record salvati nel browser.
- **Due sullo stesso PC**: stessa sequenza di pezzi per entrambi. Sinistra: WASD, Q ruota indietro, Spazio fa cadere.
  Destra: frecce, punto ruota indietro, Invio fa cadere.
- **Sfida in rete**: un'arena con codice di 6 caratteri, due giocatori, chi arriva dopo guarda. Ogni scoppio manda nuvole
  all'avversario (gruppi grandi e catene lunghe ne mandano di più), ma prima annulla quelle in arrivo per te.

## Come funziona la rete
La stessa pagina (`index.html`) funziona in due ambienti, come KWFlag:
- **dentro Claude** (artifact): usa la "room" della piattaforma; giocano le persone con accesso e invito;
- **sul web** (GitHub Pages): usa [Trystero](https://github.com/dmotz/trystero) (MIT), incluso in [`../trystero.js`](../trystero.js), condiviso con gli altri giochi.
  I browser si trovano tramite relay pubblici Nostr e poi si parlano direttamente (WebRTC).

Non c'è un server autorevole: ognuno simula il proprio campo e pubblica il proprio stato completo. Dettagli del
protocollo in [`SPEC.md`](SPEC.md).

Limiti noti: barare è facile (va bene tra amici); su alcune reti aziendali o mobili la connessione diretta tra browser
può non riuscire perché non c'è un server TURN; il record resta nel singolo browser.

## Contribuire
Il gioco è un solo file HTML senza build. Avvia un server statico locale dalla radice del repo
(es. `python3 -m http.server`, poi apri `/kwpop/`: la rete web carica `../trystero.js`) e proponi le modifiche con una pull request. Prima di cambiare il protocollo di rete
leggi `SPEC.md`: i campi della presence sono condivisi con la versione dentro Claude.

## Licenza
KWPop è software libero, distribuito con la **GNU Affero General Public License versione 3** (`AGPL-3.0-only`):
puoi usarlo, studiarlo, modificarlo e ridistribuirlo, anche modificato, purché con la stessa licenza e con i sorgenti.
Se metti in rete una versione modificata, chi ci gioca deve poterne avere il codice.
Testo completo in [`LICENSE`](../LICENSE).

[`../trystero.js`](../trystero.js) è un pacchetto di [Trystero](https://github.com/dmotz/trystero) 0.27.0, © Dan Motzenbecker,
distribuito con licenza MIT (compatibile con la AGPL); l'avviso di licenza è in testa al file.
