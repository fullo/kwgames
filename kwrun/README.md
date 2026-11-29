# KWRun

Mochi con la bandana corrono verso destra in un mondo di dolci, saltano i fossi e sparano bolle in 8 direzioni. I nemici scoppiano in coriandoli. In fondo a ogni livello c'è la macchina dei dolci, con tre cuori luminosi da colpire. I livelli non finiscono mai e diventano via via più difficili. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwrun/

## Modi

- **Da solo.** Hai 3 vite e 2 crediti per continuare. La camera ti segue. Con il tasto B aggiungi o togli un bot compagno: ti segue, spara a quello che ha vicino e non perde vite. Il record (punti e livello) resta salvato nel browser.
- **In due sullo stesso PC.** Stesso schermo, la camera segue chi è più avanti e chi resta indietro viene trascinato. I crediti sono in comune.
- **Squadra in rete.** Fino a 4 persone nella stessa arena, con il link `#arena-<codice>`. Ognuno ha la sua camera. Chi finisce le vite guarda gli altri e torna al livello dopo con 2 vite. La partita finisce quando sono fuori tutti.

## Comandi

- **Tastiera:** frecce o WASD per correre e mirare, X o J per sparare (tieni premuto per sparare di continuo), Z, K o spazio per saltare. ↓ e salto per scendere da una cialda. P mette in pausa, M accende o spegne la musica.
- **Mira:** avanti, in diagonale, in alto (↑ da fermo) e in basso (↓ in aria). ↓ da fermo ti abbassi e i colpi alti ti passano sopra.
- **In due:** a sinistra WASD, X spara, Z salta; a destra frecce, virgola spara, punto salta (oppure 0 e il punto del tastierino, o Invio per saltare).
- **Telefono:** a sinistra ◀ ▲ ▼ ▶, a destra salto e sparo. In orizzontale i tasti stanno sopra il campo, ai lati.

## Nemici e armi

- **Orsetti gommosi** che marciano verso di te e girano sul bordo dei fossi; quelli arancioni si fermano e sparano dritto.
- **Cannoncini** incastrati nei muri di torta: girano piano verso di te e sparano lungo una delle 8 direzioni.
- **Droni di meringa** che arrivano da destra a onde e lasciano cadere un colpo mirato.
- **La macchina dei dolci:** il cuore in alto lancia caramelle a parabola, quello in mezzo spara tre colpi a ventaglio, quello in basso apre lo sportello e fa uscire orsetti. Ogni cuore distrutto spegne il suo attacco.
- Tutti i colpi nemici sono lenti e ben visibili: palline rosa con il bordo bianco.
- **Cristalli di zucchero:** colpiscili due volte e lasciano cadere un'arma. Ventaglio (cinque bolle aperte), Raggio (attraversa i nemici e fa più danno), Raffica (bolle piccole e velocissime). A volte esce un cuore, che vale una vita. Un colpo subito costa una vita e l'arma.

## Come funziona

- **Il mondo** è una griglia di quadretti da 32, alta 15 righe; il prato è alla riga 12.
- **Il livello** nasce da un seme: una partenza piatta, poi 5–12 pezzi disegnati a mano (prato, fosso, gradini, cialde sopra un fosso, muro con cannone, ponte, terrazza, pilastri, torre, scalini sospesi, bunker e altri) e infine l'arena della macchina. Tutti i pezzi iniziano e finiscono all'altezza del prato, così si incastrano sempre.
- **La difficoltà sale con il livello:** pezzi più difficili, più pezzi, orsetti che sparano, colpi nemici un po' più veloci, cannoni e cuori della macchina più resistenti.
- **Il salto** arriva a 3,5 quadretti di altezza e circa 4 di lunghezza; nessun pezzo chiede di più. Il salto è più basso se lasci il tasto presto, e vale ancora per un attimo dopo il bordo.
- **Le prove:** un giocatore automatico usa la stessa fisica del gioco. Prima di ogni salto prova in anticipo le possibili combinazioni (quanto tenere premuto il salto, quanto correre in aria) e sceglie quella che atterra più avanti. Se davanti c'è un muro troppo alto, torna indietro e sale su una sporgenza. È stato provato così:
  - 40 semi per i livelli 1, 3, 5 e 8 senza nemici: tutti attraversati, nessuna caduta;
  - 30 semi per i livelli 1, 3 e 6 con nemici e macchina: tutti finiti, macchina compresa.

## Rete

C'è solo la presence: si usano le stanze Claude come artifact, e lo user state di Trystero su GitHub Pages.

- **Ogni giocatore muove il suo mochi.** Decide da solo quando viene colpito e pubblica `s: [{k:'h', i, r, x, y, vx, vy, f, a, c, g, w, l, o, d, v, s, p}]`, cioè:
  - posizione, velocità, direzione, mira, se è abbassato o a terra;
  - arma, vite, se è fuori o sta rinascendo;
  - gli ultimi colpi sparati, ognuno con numero, punto di partenza, direzione, arma ed età;
  - i premi che ha appena raccolto.
- **Il regista**, chi è entrato per primo nell'arena, pubblica `m` con:
  - seme e livello;
  - nemici, colpi nemici e premi in forma compatta;
  - il bordo sinistro che avanza;
  - punti di squadra e di ognuno.

  Il regista rifà i colpi degli altri nella sua simulazione e decide lui i nemici colpiti. Gli altri muovono i nemici verso l'ultima posizione ricevuta e fanno proseguire i colpi nemici per la loro strada.
- **Fine del livello.** Quando la macchina scoppia, dopo pochi secondi si passa al livello dopo, con lo stesso seme per tutti.

Il file importa `../trystero.js`, che sta nella radice del repository.
