# KWPool

Biliardo con le bilie mochi: Fragole contro Mirtilli, e per ultima la Liquirizia. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwpool/

## Modi

- **Contro un bot.** Il bot prova i tiri possibili verso ogni buca e sceglie il migliore, con un po' di errore.
- **Due sullo stesso PC.** Si gioca a turno con gli stessi comandi.
- **Sfida in rete.** In due, con il link `#arena-<codice>`.

## Comandi

- **Tastiera:** ← → per mirare (Shift per mirare piano), ↑ ↓ per la forza, spazio per tirare.
- **Mouse o dito:** punti per mirare, poi trascini indietro e lasci, come una fionda.
- **Bilia in mano:** trascini la bianca dove vuoi, oppure H e le frecce.

## Regole

- Chi manda in buca per primo una bilia sceglie il gruppo: Fragole (rosa) o Mirtilli (azzurri).
- Finché mandi in buca una bilia tua, tiri ancora.
- **Fallo** se la bianca va in buca, se non tocchi niente o se tocchi per prima una bilia che non è tua: l'altro ha la bilia in mano.
- Quando hai finito le tue, manda in buca la Liquirizia e vinci. Se la mandi in buca prima, o con un fallo, perdi. Se va in buca all'apertura, torna al suo posto.

## Come funziona

Il tiro si calcola con un passo fisso di 1/240 di secondo: attrito, urti tra bilie e sponde, buche con le loro imboccature. In rete chi tira calcola il tiro e il risultato, l'host lo rende ufficiale e gli altri rivedono la stessa animazione, poi si allineano alle posizioni finali.
