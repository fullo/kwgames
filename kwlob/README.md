# KWLob

Squadre di mochi su un'isola di zucchero. A turno si lanciano razzi e granate, e ogni esplosione scava un buco nell'isola. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwlob/

## Modi

- **Contro un bot.** Il bot prova angoli e forze, tiene conto del vento e cerca di non colpire i suoi.
- **Due sullo stesso PC.** Si gioca a turno con gli stessi comandi.
- **Sfida in rete.** Da 2 a 4 squadre, con il link `#arena-<codice>`. In due ogni squadra ha 3 mochi, in tre o quattro ne ha 2.

Vince l'ultima squadra con almeno un mochi in piedi.

## Comandi

- **Tastiera:** ← → per camminare, ↑ ↓ per mirare, spazio tenuto premuto per la forza (lasci e tiri), Q per cambiare arma, Invio per saltare.
- **Mouse o dito:** tieni premuto dove vuoi mirare e lascia per tirare.

## Armi

- **Razzo:** esplode quando tocca qualcosa, e il vento lo sposta.
- **Granata:** rimbalza e scoppia dopo 3 secondi; il vento non la sposta.

## Come funziona

- Ogni turno dura 30 secondi e muove un mochi della squadra, a rotazione. Il vento cambia a ogni turno.
- Chi cade in mare è fuori. Un volo troppo alto fa male.
- L'isola nasce da un seme. Ogni esplosione aggiunge un cratere alla lista della partita, così ogni browser ricostruisce lo stesso terreno da seme e crateri.
- In rete chi tira calcola il colpo con un passo fisso, l'host rende ufficiale il risultato e gli altri rivedono l'animazione. Se per qualche motivo i crateri non coincidono, il terreno viene ricostruito.
