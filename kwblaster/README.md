# KWBlaster

Un carrello di caramelle corre sui binari tra una giungla di glassa, una fabbrica di biscotti, un porto di gelatina e una valle di marshmallow. I robot di gomma, sempre imbronciati, sbucano da dietro alberi, casse e barili e lanciano palline di zucchero lente. Tu prendi la mira e li fai scoppiare in coriandoli con il blaster a codette. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwblaster/

## Modi

- **Da solo.** Livelli senza fine. Il record (punti e livello) resta salvato nel browser.
- **Due sullo stesso PC.** Un solo schermo con due mirini, il livello e i cuori sono in comune, i punti sono separati.
- **Squadra in rete.** Fino a 4 persone nella stessa arena, con il link `#arena-<codice>`. Si gioca in squadra: alla fine conta il livello raggiunto, e la classifica mostra punti e robot scoppiati di ognuno.

## Comandi

- **Mouse:** muovi il mirino, clic sinistro spara, clic destro ricarica. Se porti il mirino fuori dallo schermo, ricarichi.
- **Tastiera:** frecce o WASD muovono il mirino, Spazio (o Invio) spara, R ricarica, B usa la bomba. P mette in pausa, M accende la musica.
- **Telefono:** tocca dove vuoi sparare. ⟳ ricarica (o tocca la barra dei colpi in basso), ✸ usa la bomba.
- **Due sullo stesso PC:** a sinistra mouse o WASD, Spazio, R e B; a destra frecce, Invio, Shift destro per ricaricare, Ctrl destro per la bomba. Il mirino portato fino al bordo ricarica anche da tastiera.

## Come funziona

- **Il blaster** ha 8 colpi. Quando è vuoto fa solo clic: bisogna ricaricare (0,8 s).
- **I robot** sono di quattro tipi: Gommo si sporge da dietro le cose, Saltino salta fuori, Volo arriva in elicottero, Corazzato ha un casco e va colpito due volte. Ogni robot resta fuori qualche secondo, lancia una o più palline e poi torna a nascondersi.
- **Le palline di zucchero** volano piano verso lo schermo e diventano sempre più grandi. Si possono colpire (20 punti). Se ne arriva una, la squadra perde un cuore.
- **I mochi** a volte si affacciano o attraversano i binari. Se li colpisci, la squadra perde un cuore e tu perdi 150 punti.
- **I palloncini** portano un cuore in più, lo sciroppo (7 secondi di raffica: tieni premuto per sparare senza consumare colpi) o una bomba di coriandoli. La bomba fa scoppiare tutti i robot e tutte le palline che vedi, e toglie 8 punti vita al capo. Se ne tengono al massimo 3.
- **I punti** dipendono dal robot e dal livello. Una serie di colpi a segno senza errori li fa salire fino al doppio.
- **I livelli** si generano da un seme: scenografia, posizione dei robot e momento in cui sbucano. A ogni livello il carrello va più veloce, i robot sono di più, sparano più spesso e le palline arrivano prima. Ogni 3 livelli, alla fine del percorso, il carrello si ferma e arriva il **Gran Gommoso**: lancia ventagli di palline, chiama due Volo e scoppia dopo un certo numero di colpi. Batterlo vale un cuore in più.
- **Cuori:** 5 da solo, uno in più per ogni altro giocatore, al massimo 9.

## Vista

La scena è finta 3D disegnata sul canvas: cielo con stelle, sfondo lontano che scorre quando i binari curvano, binari con traversine, e oggetti di scena disegnati dal più lontano al più vicino, così un robot dietro una cassa resta nascosto finché non si sporge. Ogni schermo sceglie la propria scala, ma il riquadro di gioco è sempre tutto visibile, in orizzontale e in verticale. I robot che escono da quel riquadro si nascondono e non sparano.

## Rete

C'è solo la presence: si usano le stanze Claude come artifact, e lo user state di Trystero su GitHub Pages.

- **Il regista**, chi è entrato per primo nell'arena, muove il carrello, fa uscire i robot, lancia le palline e tiene cuori e punti. Pubblica tutto in `m.bs`.
- **Ogni giocatore** pubblica il proprio mirino e gli ultimi colpi: `s: [{i, u, v, n, sh, b}]`. Le coordinate del mirino sono angoli visti dal carrello, quindi valgono uguali su schermi di forma diversa. Il regista controlla ogni colpo nuovo e decide cosa ha colpito. Il campo `b` conta le bombe usate.
- **Tra un aggiornamento e l'altro** gli altri vedono il carrello che continua ad avanzare e i robot che si spostano dolcemente verso l'ultima posizione ricevuta.

## Prove

Con un bot che mira da solo (tempo di reazione e velocità del mirino regolabili):

- 30 partite simulate da 1 a 4 giocatori: nessun valore non valido, al massimo 12 robot e 12 palline insieme. La durata media è di circa 7 minuti. Il bot più bravo arriva fra il livello 10 e il 18, quello più lento fra il 6 e il 9.
- 60 semi per 15 livelli per 1, 2 e 4 giocatori: ogni livello ha i suoi robot.
- In rete, con due schede: stesso livello, stessi cuori e stessi punti. I colpi e le bombe del giocatore ospite vengono contati dal regista.

Il file importa `../trystero.js`, che sta nella radice del repository.
