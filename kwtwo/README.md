# KWTwo

Una tavola di mochi che scivolano tutti insieme. Due mochi uguali che si scontrano diventano un mochi più grande, e ogni livello chiede un mochi obiettivo. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwtwo/

## Modi

- **Da solo.** Livelli senza fine, sempre più difficili. La partita finisce quando non puoi più muovere. Il gioco ricorda il record di punti e il livello più alto.
- **Due sullo stesso PC.** Due tavole affiancate (una sopra l'altra sul telefono in verticale), con gli stessi livelli e gli stessi mochi in arrivo. A sinistra si gioca con WASD, a destra con le frecce.
- **Sfida in rete.** Fino a 4 persone nella stessa arena, con il link `#arena-<codice>`. I posti liberi vanno ai bot, se chi ha creato l'arena li vuole.

## I mochi

Sono 12, dal più piccolo al più grande. Ognuno ha il suo colore, il suo numero e un dettaglio suo (un germoglio, un fiocco, una stella, le orecchie da gatto, il cappello da cuoco, gli occhiali, la corona):

1 Briciola · 2 Chicco · 3 Goccia · 4 Bottone · 5 Biglia · 6 Pesca · 7 Nuvola · 8 Cuscino · 9 Pagnotta · 10 Cometa · 11 Fragola · 12 Sole

Due mochi uguali fanno il mochi con il numero dopo. Ogni fusione vale 2 elevato al numero del nuovo mochi: una Biglia vale 32 punti, un Cuscino 256.

## Livelli

| Livello | Tavola | Obiettivo | Sassi |
|---|---|---|---|
| 1 | 4×4 | Biglia (5) | 0 |
| 2 | 4×4 | Pesca (6) | 0 |
| 3 | 4×4 | Pesca (6) | 1 |
| 4 | 4×4 | Nuvola (7) | 1 |
| 5 | 4×4 | Nuvola (7) | 2 |
| 6 | 5×5 | Cuscino (8) | 3 |
| 7 | 5×5 | Cuscino (8) | 4 |
| 8–10 | 5×5 | Pagnotta (9) | 4–5 |
| dall'11 | 5×5 | Cometa (10), poi Fragola (11) | 5–6 |

Quando crei il mochi obiettivo il livello è superato: i punti restano e arriva una tavola nuova.

- **I sassi** non si muovono e fermano le scivolate, come un muro in mezzo alla tavola. Si rompono quando fai una fusione in una casella accanto (sopra, sotto, a destra o a sinistra).
- **Dopo ogni mossa** compare un mochi nuovo in una casella vuota: Briciola 9 volte su 10, Chicco 1 volta su 10.
- **Annulla.** Da solo puoi annullare una mossa per livello con Z (o ↶ sul telefono). Se resti senza mosse e hai ancora l'annulla, il gioco te lo propone; Invio (o un tocco sulla tavola) chiude la partita.

## Sfida

- Tutti hanno lo stesso seme: stessi livelli, stesse posizioni dei sassi, stessa sequenza di mochi in arrivo. Chi gioca meglio va avanti più in fretta.
- **Sassi agli avversari.** Ogni fusione che crea una Biglia (5) o più manda un sasso al prossimo giocatore ancora in gioco; da Cuscino (8) in su ne manda due. I sassi in arrivo si vedono in alto a destra sopra la tavola e cadono uno alla volta, dopo le tue mosse, in una casella vuota. Non cadono se restano meno di 3 caselle libere o se sulla tavola ci sono già 3 sassi (5 sulla tavola grande): aspettano lì.
- **Chi resta senza mosse è fuori.** Vince l'ultimo che può ancora muovere.
- **Dopo 3 minuti** vince chi è al livello più alto; a parità di livello, chi ha più punti.

## Comandi

- **Tastiera:** frecce o WASD per scorrere, Z per annullare, P per la pausa, M per la musica.
- **Telefono:** scorri col dito sulla tavola, oppure usa ◀ ▲ ▼ ▶ in basso; ↶ annulla.
- **Due sullo stesso PC:** WASD per la tavola di sinistra, frecce per quella di destra. Sul telefono ogni dito muove la tavola che tocca.

## Come funziona

- **Livelli sempre risolvibili.** Ogni livello nasce dal seme della partita e dal suo numero: posizione dei sassi e primi due mochi. Prima di usarlo, il gioco lo fa giocare al bot con la stessa sequenza di mochi in arrivo che avrai tu. Se il bot non arriva all'obiettivo, si prova la variante successiva (prima con meno sassi, poi con un obiettivo più basso). Quindi esiste sempre una serie di mosse che porta all'obiettivo.
- **Il bot** guarda una mossa avanti e tutte le caselle dove può comparire il mochi nuovo. Preferisce caselle vuote, coppie pronte a fondersi e file ordinate dal più grande al più piccolo. Nelle partite in rete sbaglia apposta una mossa ogni tanto e ci pensa mezzo secondo, così è battibile.
- **Prove:** 840 livelli (60 semi, livelli 1–14) risolti di nuovo da zero; 100 partite da solo del bot con il 5% di mosse a caso; 100 partite con un bot più semplice; sfide tra bot per controllare che ogni sasso inviato arrivi una volta sola.

## Rete

C'è solo la presence: si usano le stanze Claude come artifact, e lo user state di Trystero su GitHub Pages.

- **Ogni giocatore muove la propria tavola** e pubblica `s: [{i, r, n, c, lv, t, sc, a, cl, sn, p, mv}]`: le caselle, il livello e l'obiettivo, i punti, se è ancora in gioco, se sta festeggiando un livello, i sassi mandati a ogni posto e quelli in attesa.
- **I sassi** si contano in modo assoluto: chi li manda tiene un totale per ogni avversario, chi li riceve confronta quel totale con quanti ne ha già presi. Così un aggiornamento perso o ripetuto non cambia niente.
- **Il regista**, chi è entrato per primo nell'arena, pubblica `m` con il seme, la fase e i posti in gara, muove i bot e decide la fine: ultimo in gioco, oppure livello e punti allo scadere dei 3 minuti.

Il file importa `../trystero.js`, che sta nella radice del repository.
