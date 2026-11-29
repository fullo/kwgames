# KWTubes

Provette di vetro su una rastrelliera, piene di strati di gelatina colorata. Si versa da una provetta all'altra finché ogni colore è tutto insieme nella sua. I livelli non finiscono mai e diventano più difficili un passo alla volta. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwtubes/

## Regole

- Ogni colore ha **4 strati** di gelatina. Ogni strato ha anche un piccolo simbolo (cuore, stella, triangolo…), così i colori si distinguono anche quando si somigliano.
- Si prende una provetta e si versa in un'altra. Passano tutti gli strati in cima dello stesso colore, finché c'è posto.
- Si può versare solo in una provetta **vuota** o sopra una gelatina dello **stesso colore**.
- Il livello è chiuso quando ogni provetta è vuota oppure contiene i 4 strati di un solo colore. Le provette finite ricevono un tappo e sorridono.

## Modi

- **Da solo.** Livelli senza fine, dal primo (3 colori) in su. I punti si sommano e il record resta salvato nel browser.
- **Gara in due sullo stesso PC.** Lo schermo è diviso in due e tutti e due avete gli stessi livelli nello stesso ordine. Vince chi chiude per primo 5 livelli. Se dopo 6 minuti nessuno ci è arrivato, vince chi ne ha chiusi di più; a parità di livelli contano i punti.
- **Gara in rete.** Fino a 4 persone nella stessa arena, con il link `#arena-<codice>`, con le stesse regole della gara in due. Le provette degli altri si vedono in piccolo accanto alle tue. I posti liberi vanno ai bot, se chi ha creato l'arena li vuole.

## Comandi

- **Mouse o dito:** tocca la provetta da cui versare (si alza), poi quella dove versare. Se tocchi di nuovo la stessa, la rimetti giù.
- **Tastiera:** le frecce (o A e D) spostano il cursore sulle provette; ↑ e ↓ cambiano fila. Spazio o Invio prende e versa. Z annulla, R ricomincia il livello da capo, H chiede un aiuto, T aggiunge la provetta in più.
- **Due sullo stesso PC:** a sinistra WASD, Spazio, Q annulla, E aiuto, R da capo, F provetta. A destra frecce, Invio, ⌫ annulla, Shift destro aiuto. Con il mouse si usano i pulsanti sotto ciascuna metà.
- **Telefono:** si tocca il campo; sotto ci sono i pulsanti annulla, da capo, aiuto e provetta.

## Aiuti e punti

- **Annulla** e **Da capo** sono gratis, quante volte vuoi.
- **Aiuto** illumina la prossima mossa ("da qui", "a qui") e costa 5 punti. Se la situazione non ha più uscita, te lo dice: allora conviene annullare qualche mossa.
- **Provetta in più:** aggiunge una provetta vuota, una volta per livello, e costa 20 punti. In gara costa anche 5 secondi di attesa, e l'aiuto 2.
- **Punti per livello:** 10 per colore, più 5 per colore se chiudi entro il **par**, cioè le mosse della soluzione trovata dal risolutore. Ogni livello vale almeno 5 punti.

## Come funziona

- **I livelli** nascono da un seme: lo stesso seme e lo stesso numero di livello danno sempre le stesse provette. In gara chi ha creato l'arena sceglie il seme, quindi tutti giocano gli stessi livelli.
- **Difficoltà.** I colori crescono da 3 a 12: uno in più a ogni livello fino al quinto, poi uno ogni due livelli; dal livello 15 sono 12. Le provette vuote all'inizio sono due. Dal livello 7 i livelli si alternano a gruppi di tre: uno con gli strati nascosti, uno con le altezze diverse e uno normale, che dal livello 9 ha una provetta vuota piena e una corta da 2 strati:
  - **strati nascosti:** si vede solo la gelatina in cima a ogni provetta, le altre sono «?» e si scoprono quando restano in cima;
  - **altezze diverse:** alcune provette tengono 5 strati, altre solo 3.
- **Ogni livello è risolvibile.** Le gelatine si mescolano a caso, poi un risolutore cerca una soluzione. Se non la trova, quel miscuglio si scarta e se ne prova un altro. Il risolutore è un A* che conta i "pezzi" di colore: ogni mossa ne può unire al massimo due, quindi la stima non supera mai le mosse che mancano. Fino a 6 colori cerca la soluzione più corta; con più colori usa una ricerca pesata, molto più veloce, che trova soluzioni di solito 2 o 3 mosse più lunghe della migliore. Ha un limite di stati: un miscuglio che lo supera si scarta. La lunghezza trovata diventa il par.
- **Prove:** il generatore è stato provato su 200 semi per ognuno dei primi 18 livelli (dal 18 in poi la difficoltà non cambia più). Ogni livello generato è stato rigiocato mossa per mossa con le regole del gioco e risulta risolto.
- **Bot:** seguono la soluzione del risolutore con un ritmo umano, circa una mossa ogni uno o due secondi. Ogni tanto sbagliano una mossa e poi ricalcolano.

## Rete

C'è solo la presence: si usano le stanze Claude come artifact, e lo user state di Trystero su GitHub Pages.

- **Ogni giocatore gioca le sue provette** e pubblica `s: [{i, r, lv, x, t, c, mv, p, ft, s}]`, cioè:
  - livelli chiusi e livello attuale;
  - le provette (gli strati ancora nascosti in maiuscolo) e le loro altezze;
  - mosse, punti, tempo d'arrivo e la provetta presa.
- **Il regista**, chi è entrato per primo nell'arena, pubblica `m` con il seme, i livelli da chiudere, la durata e la fase. Muove anche i bot e decide chi vince.

Il file importa `../trystero.js`, che sta nella radice del repository.
