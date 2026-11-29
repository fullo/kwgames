# KWSky

Un mochi con lo zaino a razzo, visto da dietro, vola su una pianura a scacchi di caramelle che corre verso l'orizzonte. Scoppia con le bolle meduse di gelatina, dischi di biscotto e caramelle, schiva stelline e lecca-lecca. Le tappe non finiscono mai: ogni tappa ha i suoi colori e i suoi nemici, e ogni quattro tappe arriva il Serpentone di macaron. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwsky/

## Modi

- **Vola da solo.** Si va avanti finché restano cuori. Il record (punti e tappa) resta salvato nel browser.
- **In due sullo stesso PC.** Due mochi sullo stesso schermo, in squadra. A sinistra WASD e spazio, a destra frecce e Invio.
- **Squadra in rete.** Fino a 4 persone nella stessa arena, con il link `#arena-<codice>`. Si gioca insieme contro le tappe: nel tabellone, accanto ai cuori, c'è quanti nemici ha scoppiato ognuno.

## Comandi

- **Tastiera:** frecce o WASD per volare, spazio o X per le bolle (tenendo premuto spara da solo). P mette in pausa, M accende o spegne la musica.
- **Mouse o dito:** il mochi segue il puntatore e spara finché tieni premuto. Col dito il mochi sta un po' sopra il polpastrello, così lo vedi.
- **Telefono:** a sinistra ◀ ▲ ▼ ▶, a destra il pulsante delle bolle.

## Come funziona

- **Il mondo** ha tre assi: destra e sinistra, altezza e distanza. Il mochi vola su un piano davanti alla camera, largo da -1 a 1 e alto da 0,06 a 1,45. Le bolle partono dritte in avanti a 30 unità al secondo. La scia di puntini davanti al mochi mostra la loro strada verso l'orizzonte.
- **La camera** sta 3 unità dietro il mochi e lo segue un po', di lato e in altezza. L'orizzonte si inclina quando sali o scendi. Il pavimento a scacchi, i lecca-lecca e le nuvole scorrono alla velocità della tappa.
- **Le tappe** nascono da un seme. Ognuna sceglie una tavolozza (fragola, menta, limone, cielo, lilla, notte) e un miscuglio di nemici, poi mette in fila da 7 a 13 ondate. La velocità parte da 9 e cresce di 0,55 a ogni tappa, fino a 16. Una tappa finisce quando tutte le ondate sono passate e non resta nessun nemico. Dà 300 punti per il suo numero.
- **I nemici:**
  - le meduse si fermano a mezz'aria e lanciano stelline;
  - i dischi di biscotto arrivano in formazione (a V, in fila, in colonna, ad anello) e ti passano accanto;
  - le caramelle girano a spirale e ti vengono addosso.

  Le stelline sono lente e puntano dove eri quando sono partite.
- **Gli ostacoli** sono di tre tipi: lecca-lecca, colonne di gelatina basse, e muri di colonne alte con un solo varco. Le nuvole si attraversano.
- **Il Serpentone** arriva nelle tappe 4, 8, 12 e così via. È una testa e da 9 a 14 macaron che seguono la sua strada. Finché c'è la coda, la testa è protetta: le bolle rimbalzano. Batterlo ridà un cuore a chi è in volo.
- **I cuori:** ognuno ne ha 3. Dopo un colpo hai 1,4 secondi in cui non ti succede niente. Chi resta senza cuori dorme su una nuvola e alla tappa dopo torna con un cuore. La partita finisce quando sono a terra tutti insieme.
- **Prove:** un pilota automatico (schiva quello che sta per arrivare e mira al nemico più vicino) ha volato su 20 semi in solo e 5 in coppia, per 4–5 minuti ciascuno, senza errori. Arriva di solito alla tappa 9–11.

## Rete

C'è solo la presence: si usano le stanze Claude come artifact, e lo user state di Trystero su GitHub Pages.

- **Ogni giocatore muove il proprio mochi** e pubblica `s: [{k, i, r, x, y, f, h, q}]`, cioè:
  - la posizione e se sta sparando;
  - quante volte è stato colpito (`h`): il controllo lo fa lo schermo di chi pilota, così si schiva quello che si vede;
  - le ultime bolle sparate (`q`: numero, x, y).
- **L'host**, chi è entrato per primo nell'arena, fa girare il mondo:
  - crea le bolle degli altri;
  - decide cosa scoppia e chi fa punti;
  - toglie i cuori;
  - fa le tappe, i nemici, le stelline e gli ostacoli.

  Pubblica tutto in `m.sk` in forma compatta (circa 1,5 KB).
- **Tra un aggiornamento e l'altro** gli altri fanno avanzare nemici, stelline e ostacoli con la loro velocità, misurata sull'orologio dell'host. Le tue bolle le vedi subito. Spariscono quando l'host le ha usate.

Il file importa `../trystero.js`, che sta nella radice del repository.
