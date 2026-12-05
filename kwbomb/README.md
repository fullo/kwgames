# KWBomb

Bombette alla fragola in un labirinto di biscotti, alla Bomberman. Si aprono strade tra i biscotti, si raccolgono le bolle con i bonus e vince chi resta in piedi per ultimo. Vince la partita chi arriva per primo a 3 round. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwbomb/

## Modi

- **Contro i bot.** Tu più tre bot. Se esci dal round e restano solo i bot, «Riparti» ricomincia la partita.
- **Due sullo stesso PC.** A sinistra WASD, con Spazio o Q per la bomba. A destra le frecce, con Invio per la bomba.
- **Sfida in rete.** Fino a 4 persone nella stessa arena, con il link `#arena-<codice>`. Chi ha creato l'arena la avvia con «Avvia la partita» appena c'è almeno un'altra persona, e giocano tutti quelli presenti. Altrimenti parte da sola quando tutti sono pronti, oppure 8 secondi dopo che almeno due lo sono. I posti liberi vanno ai bot, se chi ha creato l'arena li vuole.

## Regole

- **Labirinto.** È di 15×13 caselle, con pilastri fissi e biscotti che si sbriciolano. Il labirinto è nuovo a ogni round.
- **Bombe.** Scoppiano dopo 2,4 secondi in una croce lunga quanto la tua fiammata. Una fiammata ferma la sua corsa sul primo biscotto che incontra e fa scoppiare le bombe che tocca.
- **Bolle**, nascoste sotto alcuni biscotti:
  - 💣 una bomba in più;
  - 🔥 fiammata più lunga;
  - 👟 più velocità.
- **Tempo.** Dopo 2 minuti il round finisce pari.

## Comandi

- **Tastiera:** frecce o WASD per muoversi, Spazio per la bomba, P per la pausa, M per la musica.
- **Telefono:** croce a sinistra e bottone 💣 a destra.

## Rete

C'è solo la presence: si usano le stanze Claude quando il gioco gira come artifact, e lo user state di Trystero su GitHub Pages.

**Cosa pubblica ogni giocatore.** Pubblica `s: [{i, r, x, y, d, m, a, b, g}]`, cioè:
- `i`: id;
- `r`: round;
- `x`, `y`, `d`: posizione e direzione;
- `m`: movimento;
- `a`: vivo o no;
- `b`: le sue bombe, come `[id, casella, potenza, età in ms]`;
- `g`: le bolle che ha preso.

Ognuno decide se è stato colpito.

**Scoppi.** Ogni scheda li calcola da sé, a partire dalle bombe che vede. Una bomba altrui parte con l'età che dichiara il proprietario, più circa 60 ms di ritardo. Se una bomba sparisce dalla lista del proprietario, vuol dire che è già scoppiata lì, e scoppia subito anche in locale.

**Il regista** è chi è entrato per primo nell'arena. Pubblica `m` con:
- partita, round e fase;
- il seme del labirinto;
- i posti in gara;
- i punteggi;
- `dz`: i biscotti sbriciolati;
- `tk`: le bolle prese.

Muove anche i bot.

Il file importa `../trystero.js`, che sta nella radice del repository.
