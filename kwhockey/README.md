# KWHockey

Air hockey su un tavolo alla menta, con due palette daifuku e un dischetto al limone che sorride. Vince chi segna per primo 7 gol. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwhockey/

## Modi

- **Contro il bot**, a tre livelli: Tenero, Furbo e Tosto. Se sei in vantaggio, il bot accelera un po'.
- **Due sullo stesso telefono.** Il telefono sta sul tavolo e ognuno gioca nella propria metà con un dito. Il multitocco è supportato. Da tastiera, WASD muove la paletta di sotto e le frecce quella di sopra.
- **Sfida in rete.** Due giocatori per arena, con il link `#arena-<codice>`. Ognuno vede la propria porta in basso. Chi arriva per terzo guarda la partita.

## Musica

Un piccolo motivo elettronico accompagna la partita. Si accende e si spegne con M o con il pulsante «Musica» in alto, e la scelta resta salvata nel browser.

## Rete

C'è solo la presence: si usano le stanze Claude come artifact, oppure lo user state di Trystero su GitHub Pages. Ogni giocatore pubblica circa 20 volte al secondo:

- `pd`: posizione e velocità della propria paletta;
- `pk`: lo stato del dischetto, `[x, y, vx, vy, q, o]`, dove `q` è un numero di sequenza e `o` è il proprietario;
- `ga`: i gol subiti.

**Proprietà del dischetto.** Il dischetto lo simula chi ha la metà campo in cui si trova. Le palette non passano la linea di metà campo, quindi può colpirlo solo il proprietario, e il colpo si sente subito, senza ritardo.

**Passaggio di mano.** Quando il dischetto passa nell'altra metà, il proprietario cede: aumenta `q` e imposta `o` sull'avversario. L'avversario prende lo stato più recente, lo porta avanti di circa 60 ms e da lì lo simula lui. Se l'avversario non risponde per circa mezzo secondo, il dischetto se lo riprende chi lo ha nella propria metà.

**Gol.** Il gol lo dichiara chi lo subisce, cioè il proprietario in quel momento. Aumenta `ga` e rimette il dischetto nella propria metà. Il punteggio di ciascuno è il `ga` dell'altro.

Il file importa `../trystero.js`, che sta nella radice del repository.
