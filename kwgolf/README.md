# KWGolf

Minigolf con le palline mochi su un prato color menta con le sponde di caramella. Nove buche sempre nuove, e tutti tirano nello stesso momento. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwgolf/

## Modi

- **Contro un bot.** Tu e un bot sulle stesse buche. Il bot sbaglia un po' per volta, a seconda della sua bravura.
- **Due sullo stesso PC.** Due palline, ognuna con i suoi tasti.
- **In rete.** Da 2 a 4 giocatori, con il link `#arena-<codice>`. Chi ha creato l'arena può aggiungere dei bot per riempire i posti liberi.

Le palline degli altri sono fantasmi: si vedono ma non ti urtano, quindi nessuno aspetta il proprio turno. Quando tutti hanno finito, si passa alla buca dopo. Dopo 8 colpi la buca finisce comunque. Vince chi ha meno colpi in tutto.

## Comandi

- **Mouse o dito:** trascini indietro e lasci, come con una fionda. Più lungo è il trascinamento, più forte è il tiro.
- **Tastiera:** ← → per mirare (Shift per mirare piano), ↑ ↓ per la forza, spazio per tirare.
- **Due sullo stesso PC:** WASD, spazio e Shift sinistro; frecce, Invio e Shift destro.

## Le buche

- Ogni buca nasce dal seme della partita. Un percorso largo due caselle si snoda su una griglia di 8×5 celle, e non si tocca mai di fianco. La partenza è in fondo da una parte, la buca in fondo dall'altra.
- Le prime buche sono corte e dritte, poi si allungano e cominciano a curvare.
- Gli ostacoli arrivano poco per volta:
  - i **respingenti** con la faccia, che rimbalzano forte;
  - la **sabbia**, che frena;
  - le **frecce**, che spingono di lato o all'indietro;
  - un **bastoncino di zucchero** che gira;
  - un **cancello di cioccolato** che scorre avanti e indietro.
- Gli ostacoli che si muovono seguono l'orologio della buca, che è lo stesso per tutti.
- Il **par** viene dalla lunghezza del percorso e dal numero di ostacoli.

## Come funziona

- **Fisica.** La pallina avanza con un passo fisso di 1/240 di secondo. Ha attrito e resistenza, che diventano più forti sulla sabbia, e rimbalza su sponde, respingenti, bastoncino e cancello. Entra in buca se ci passa sopra abbastanza piano; se è troppo veloce, scivola oltre il bordo.
- **Bot.** Il bot prova 48 direzioni con 11 forze diverse sulla stessa fisica, poi raffina il tiro migliore. Sceglie il punto più vicino alla buca lungo il percorso, non in linea d'aria.
- **Prove.** Su 360 buche (40 semi per 9 buche) un bot senza errori le ha chiuse tutte, con una media di 2,1 colpi. Un bot medio fa più o meno il par.
- **In rete.** Ognuno muove la propria pallina. L'host tiene l'orologio, i colpi di ogni buca e i bot. Se l'host mette la scheda in secondo piano, un altro giocatore prende il suo posto e la partita continua.
