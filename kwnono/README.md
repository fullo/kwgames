# KWNono

Disegni nascosti da scoprire con la logica. I numeri accanto a ogni riga e sopra ogni colonna dicono quante caselle piene ci sono di fila; riempi quelle giuste e appare un piccolo disegno a pixel, che si colora quando è finito. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwnono/

## Modi

- **Da solo.** Livelli senza fine: 5×5 per i primi tre, poi 8×8, 10×10, 12×12 e da livello 19 in poi 15×15. Il gioco ricorda il livello a cui sei arrivato e riparte da lì; dal menu puoi ricominciare dal livello 1. Il record è il livello più alto raggiunto.
- **Due sullo stesso PC.** Lo schermo è diviso in due e tutti e due avete gli stessi quadri. Vince chi ne finisce 5 per primo.
- **Sfida in rete.** Fino a 4 persone nella stessa arena, con il link `#arena-<codice>`. Stessi quadri per tutti, nello stesso ordine: 5×5, 5×5, 8×8, 8×8, 10×10. Vince chi li finisce per primo; dopo 8 minuti vince chi è più avanti. I posti liberi vanno ai bot, se chi ha creato l'arena li vuole.

## Regole

- Ogni numero è una fila di caselle piene, nell'ordine in cui appaiono. Tra due file c'è almeno una casella vuota. Lo 0 vuol dire riga o colonna vuota.
- Una casella riempita per sbaglio costa un cuore e diventa una ✕. Hai 3 cuori per quadro: se li perdi tutti, il quadro ricomincia da capo (vale per tutti i modi).
- Quando una riga o una colonna è completa, i suoi numeri si spengono e le caselle rimaste prendono la ✕ da sole.
- Le ✕ sono solo un promemoria: non costano niente e si tolgono con un altro clic.

## Comandi

- **Mouse:** clic per riempire, tasto destro per la ✕. Tieni premuto e trascina per fare una fila intera, in orizzontale o in verticale. Il pulsante «Riempi / Segna» in alto cambia cosa fa il clic sinistro.
- **Tastiera:** frecce o WASD per muovere il cursore, Spazio o Invio per riempire, X, Maiusc o Q per la ✕. Tenendo premuto Spazio mentre muovi il cursore riempi più caselle di fila.
- **Due sullo stesso PC:** a sinistra WASD, Spazio riempie, Q (o E, o Maiusc sinistro) segna; a destra frecce, Invio riempie, Maiusc destro (o il tasto -) segna. Col mouse si gioca sulla griglia che si tocca.
- **Telefono:** tocca e trascina sulla griglia; i pulsanti «Riempi» e «Segna» in basso scelgono cosa fa il tocco.
- P mette in pausa, M accende o spegne la musica.

## Come funziona

- **I disegni** nascono da un seme. Ci sono mochi (anche con orecchie, germoglio o fiocco), cuori, stelle, caramelle e lecca-lecca, fiori, funghi, nuvole, gelati, ciliegie, casette, pesciolini, lune, fiocchi e gelatine simmetriche. Ogni disegno è fatto con forme semplici (ellissi, poligoni, segmenti) con misure e colori un po' diversi ogni volta. Occhi e bocca sono caselle vuote dentro la forma. Ciliegie, lune e nuvole compaiono solo da 8×8 in su.
- **Si risolve sempre con la logica.** Ogni disegno passa da un risolutore che lavora una riga o una colonna alla volta: per ogni casella controlla se può essere piena e se può essere vuota con i numeri dati. Ripete finché non cambia più niente. Si usa il disegno solo se il risolutore arriva fino in fondo; così la soluzione è unica e non serve mai tirare a indovinare. Se si blocca, il gioco cambia una casella incerta sul bordo della forma e riprova (al massimo metà del lato), poi passa a un altro disegno.
- **Prove:** 150 semi per ogni misura (5, 8, 10, 12 e 15), tutti risolti fino in fondo dal risolutore partendo solo dai numeri. Il risolutore di riga è stato confrontato con la ricerca di tutte le combinazioni su 5000 righe casuali, senza differenze. Meno del 15% dei disegni ha avuto bisogno di qualche ritocco.
- **Stessi disegni per tutti.** Le forme usano solo somme, prodotti e radici quadrate, con tabelle fisse al posto di seno e coseno. Così ogni browser disegna lo stesso quadro dallo stesso seme.
- **Schermi piccoli.** Da solo la griglia non scende sotto i 25 pixel per casella sul telefono (20 col mouse): se lo schermo è piccolo, il livello usa la misura più grande che ci sta. Sul telefono in verticale si arriva a 10×10. In sfida si arriva a 10×10, che ci sta su tutti gli schermi.
- **Bot:** seguono l'ordine in cui il risolutore trova le caselle, con un ritmo che dipende dalla misura (circa 30 secondi per un 5×5, 2 minuti per un 10×10). Ogni tanto sbagliano anche loro e perdono un cuore.

## Rete

C'è solo la presence: si usano le stanze Claude come artifact, e lo user state di Trystero su GitHub Pages.

- **Ogni giocatore risolve i suoi quadri** e pubblica `s: [{i, r, d, p, h, ft}]`, cioè quadri finiti, avanzamento del quadro attuale, cuori e tempo d'arrivo.
- **Il regista**, chi è entrato per primo nell'arena, pubblica `m` con il seme, il numero di quadri da finire, il tempo massimo, la fase e i posti in gara. Muove anche i bot.
- **Fine della gara.** Vince chi arriva per primo a 5 quadri. Allo scadere degli 8 minuti vince chi ha più quadri, e a pari quadri chi è più avanti in quello che sta facendo; se sono pari anche lì, è pareggio.

Il file importa `../trystero.js`, che sta nella radice del repository.
