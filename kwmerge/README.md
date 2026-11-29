# KWMerge

Un barattolo di menta in cui cadono i mochi. Due mochi uguali che si toccano diventano un mochi più grande, fino al Re Mochi. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwmerge/

## Modi

- **Da solo.** Si gioca per il record, che resta salvato nel browser.
- **Due sullo stesso PC.** Due barattoli affiancati: a sinistra A e D per spostare, S per lasciare; a destra le frecce.
- **Sfida in rete.** Due barattoli, con il link `#arena-<codice>`. Le fusioni grandi mandano sassolini nel barattolo dell'altro; un sassolino si sbriciola quando fai una fusione vicino.

## Comandi

← → per spostare il mochi, spazio o ↓ per lasciarlo. Sul telefono trascini sul barattolo e alzi il dito per lasciare.

## Come funziona

- Ci sono 11 grandezze di mochi. Una fusione vale (L+1)(L+2)/2 punti, dove L è la grandezza.
- Se un mochi resta sopra la linea rossa per due secondi, il barattolo è pieno e la partita finisce.
- La fisica usa 4 sotto-passi per fotogramma e 3 giri di correzione dei contatti, così i mochi non si compenetrano.
