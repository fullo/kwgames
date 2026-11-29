# KWBlocks

Un vassoio di caramelle 10×10 da riempire con i mochi. Arrivano tre pezzi alla volta, si mettono così come sono, e ogni riga o colonna piena sparisce. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwblocks/

## Modi

- **Da solo.** Si gioca senza fine, per il record, che resta salvato nel browser.
- **Due sullo stesso PC.** Due vassoi affiancati, gli stessi pezzi nello stesso ordine per tutti e due. Le linee multiple mandano sassolini all'altro. Vince il round chi resta in gioco più a lungo; la partita va a chi fa 2 round.
- **Sfida in rete.** Fino a 4 persone nella stessa arena, con il link `#arena-<codice>`. Tutti ricevono gli stessi pezzi. I posti liberi vanno ai bot, se chi ha creato l'arena li vuole. Il tuo vassoio è grande, quelli degli altri sono piccoli, a lato o in alto.

## Comandi

- **Mouse:** trascina un pezzo dal fondo (o dal lato) dentro il vassoio. Puoi anche cliccare un pezzo e poi cliccare nel vassoio: l'ombra mostra dove va.
- **Telefono:** trascina il pezzo con il dito. Il pezzo sta un po' sopra il dito, così vedi dove lo metti, e si aggancia al posto libero più vicino.
- **Tastiera:** 1 2 3 o Q E (anche Tab) per scegliere il pezzo, frecce o WASD per spostare l'ombra, Spazio o Invio per posarlo. P mette in pausa, M accende o spegne la musica.
- **Due sullo stesso PC:** a sinistra WASD, Spazio, Q E (o 1 2 3); a destra frecce, Invio, virgola e punto (o Shift destro, o 1 2 3 del tastierino).

## Come funziona

- **I pezzi** sono 53 forme da 1 a 5 caselle, divise in quattro gruppi: piccoli (fino a 3), da quattro, grandi da cinque e strani (croce, U, W, S lunghe). Non si girano mai.
- **Le serie** di tre pezzi nascono dal seme della partita e dal numero della serie, non dal vassoio: in sfida tutti hanno la stessa sequenza.
- **Il livello** sale ogni 6 serie da solo, ogni 4 in sfida. Più sale, più arrivano pezzi grandi e strani. Dal livello 3, ogni poche serie compaiono sassolini in posti fissi per quel seme (mai in un posto che completerebbe una linea).
- **Mai una serie impossibile.** Ogni serie contiene almeno un pezzo piccolo. Se all'inizio di una serie nessuno dei tre pezzi entra, il più grande viene sostituito con un pezzo piccolo che entra. Si perde solo a metà serie, quando i pezzi rimasti non entrano più.
- **Punti:** una casella vale 1 punto. Le linee valgono 10, 30, 60, 100… se ne fai 1, 2, 3, 4 insieme, e la combo (linee a ogni mossa di fila) moltiplica fino a ×4. Vassoio vuoto: 300 punti.
- **Sassolini in sfida:** 2 linee insieme mandano 1 sassolino a ciascuno degli altri, 3 linee ne mandano 2, e così via; una combo da 3 in su ne aggiunge 1, il vassoio vuoto 2. Prima però i sassolini che hai in arrivo si annullano. Quelli che restano cadono dopo una tua mossa che non fa linee, al massimo 5 alla volta. Se resti fermo 15 secondi te ne arriva uno.
- **I sassolini** sono caselle piene: spariscono quando la loro riga o colonna è completa.
- **Bot:** provano ogni pezzo in ogni posto e scelgono quello che lascia il vassoio più ordinato (pochi buchi isolati, bordi lisci, spazio per un 3×3 e per i pezzi da cinque), con un forte malus se gli altri pezzi della serie non entrano più. Un po' di caso li rende meno perfetti.
- **Prove:** 100 partite giocate dal bot, da solo e in sfida, senza errori: nessuna linea piena rimasta, nessuna serie partita senza un pezzo che entra; 12.000 serie controllate su 200 semi.

## Rete

C'è solo la presence: si usano le stanze Claude come artifact, e lo user state di Trystero su GitHub Pages.

- **Ogni giocatore** gioca il proprio vassoio e pubblica `s: [{i, r, g, p, k, sc, a, sn, pd, st}]`: le 100 caselle come stringa, i tre pezzi, il numero di serie, i punti, se è ancora in gioco, i sassolini mandati in tutto e quelli in arrivo. Ogni browser conta i sassolini ricevuti dai totali degli altri, così non se ne perde nessuno.
- **Il regista**, chi è entrato per primo nell'arena, pubblica `m` con il seme, la velocità dei livelli, la fase e i posti in gara, e muove i bot.
- **Fine del round** quando resta in gioco una sola persona. Se restano solo bot, il round va al bot con più punti.

Il file importa `../trystero.js`, che sta nella radice del repository.
