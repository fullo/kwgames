# KWPairs

Tessere di caramella impilate a strati su un tavolo color uva. Togli due tessere libere con lo stesso disegno, una coppia alla volta, finché il tavolo è vuoto. Ogni livello si può sempre finire. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwpairs/

## Modi

- **Da solo.** Livelli senza fine: si parte da 24 tessere su due strati e si arriva a 144 tessere su cinque strati, con sempre più disegni diversi. Contano i punti; il record (punti e livello più alto) resta salvato nel browser.
- **Gara in due sullo stesso PC.** Lo schermo si divide in due (affiancati sul computer, uno sopra l'altro sul telefono in verticale). Tutti e due avete le stesse tessere negli stessi posti: vince chi finisce per primo i 3 livelli.
- **Gara in rete.** Fino a 4 persone nella stessa arena, con il link `#arena-<codice>`. Stesso seme, stessi livelli per tutti. I posti liberi vanno ai bot, se chi ha creato l'arena li vuole.

## Regole

- Una tessera è **libera** se non ha niente sopra e ha libero almeno il lato sinistro o il lato destro. Le tessere bloccate sono più scure.
- Tocca due tessere libere con lo stesso disegno: spariscono. Se tocchi una tessera bloccata, trema e basta.
- **Annulla** rimette a posto l'ultima coppia. Da solo costa 5 punti oltre ai punti della coppia.
- **Aiuto** illumina una coppia che porta a finire il livello. Da solo costa 20 punti; in gara ti ferma per 3 secondi.
- **Mescola** si accende solo quando non resta nessuna coppia libera: rimescola i disegni rimasti in modo che il livello si possa ancora finire. Da solo costa 50 punti e ne hai 3 (una in più ogni due livelli, al massimo 5). Quando sono finite puoi annullare qualche mossa oppure chiudere la partita con **Fine**. In gara le mescolate sono libere ma ti fermano per 5 secondi.

## Punti (da solo)

- 10 punti a coppia, più 5 per ogni coppia presa entro 3 secondi dalla precedente (fino a +20).
- A fine livello: 50 punti, più 10 per il numero del livello, più 2 punti per ogni secondo risparmiato rispetto a 3 secondi a tessera.

## Comandi

- **Mouse o tocco:** tocca le tessere. I pulsanti Aiuto, Annulla e Mescola sono sotto il tavolo (a destra sugli schermi larghi e bassi).
- **Tastiera, da solo e in rete:** frecce o WASD spostano il cursore sulle tessere libere, Spazio o Invio scelgono. H aiuto, Z o ⌫ annulla, X mescola (anche Spazio, quando non ci sono coppie). P pausa, M musica.
- **Due sullo stesso PC:** a sinistra WASD per il cursore, Spazio per scegliere, E aiuto, Q annulla. A destra frecce, Invio, Shift destro aiuto, ⌫ annulla. Mescola si fa con il tasto per scegliere quando non ci sono coppie.

## Come funziona

- **Forma.** Ogni livello nasce da un seme. Il piano di base è largo al massimo 9 tessere e alto 7, simmetrico, a volte con un buco in mezzo. Gli strati sopra possono essere spostati di mezza tessera e poggiano sempre per intero su quelli sotto. Poi si tolgono o si aggiungono tessere finché il numero è giusto.
- **Disegni.** 33 disegni: fragola, stella, cuore, mochi di vari colori, ciambella, luna, ciliegie, nuvola, lecca-lecca, fiore, limone, gelato, caramella, cupcake, uva, anguria, goccia, quadrifoglio, fungo, macaron, biscotto, arancia. Nei primi livelli si usano i 12 più diversi tra loro.
- **Sempre risolvibile.** I disegni si mettono giocando al contrario: si parte dal tavolo vuoto e si posa una coppia alla volta su due posti che, in quel momento, sarebbero entrambi liberi. Una fila si riempie sempre come un unico tratto che cresce ai lati, e una tessera si posa solo quando tutto quello che ha sotto è già posato. L'ordine al contrario è una soluzione.
- **Prove.** Più di 100 semi per ogni misura (da 24 a 144 tessere): ogni livello è stato rigiocato con la sua soluzione e controllato con un risolutore separato. Anche la mescolata è stata provata su oltre 200 tavoli bloccati.
- **Bot.** I bot non vedono il tavolo: tolgono una coppia ogni 2–3 secondi circa, con un ritmo costante, e finiscono la gara in circa tre minuti.

## Rete

C'è solo la presence: si usano le stanze Claude come artifact, e lo user state di Trystero su GitHub Pages.

- **Ogni giocatore** gioca il proprio tavolo e pubblica `s: [{i, r, x, l, n, s, d, f}]`: livello, tessere rimaste e totali, punti, se ha finito e in che tempo.
- **Il regista**, chi è entrato per primo nell'arena, pubblica `m` con il seme e la fase, e muove i bot.
- **Fine della gara.** Vince il primo che finisce i 3 livelli. Dopo 7 minuti vince chi è più avanti.

Il file importa `../trystero.js`, che sta nella radice del repository.
