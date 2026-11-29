# KWBeat

Frecce che cadono su quattro corsie, a tempo con una canzone generata a ogni round. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwbeat/

## Modi

- **Contro un bot.** Stessa canzone, punteggi a confronto.
- **Due sullo stesso PC.** Due piste affiancate: a sinistra D F J K, a destra le frecce.
- **Sfida in rete.** Fino a 4, con il link `#arena-<codice>`.

Ogni round è una canzone nuova; vince il round chi fa più punti, la partita chi vince 2 canzoni.

## Comandi

Le frecce (oppure D F J K) quando la nota passa sulla linea. Sul telefono tocchi le corsie.

## Come funziona

- La canzone ha 32 battute, con parti più fitte e più vuote, e una melodia che decide le corsie.
- **Perfetto** entro 50 ms, **Ottimo** entro 100 ms, **Bene** entro 150 ms. Le note di fila fanno combo e valgono di più.
- La batteria suona sempre, perché è il tempo su cui giochi. Il pulsante «Musica» aggiunge basso e accordi.
- Il tempo del tasto viene dall'evento della tastiera, non dal fotogramma, quindi la precisione non dipende dalla fluidità del gioco.
