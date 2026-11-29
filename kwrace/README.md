# KWRace

Auto di gelatina su un circuito di caramelle, nuovo a ogni gara. La colonna sonora elettronica nasce insieme alla pista. Si fanno tre giri e vince chi arriva primo. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwrace/

## Viste

- **Da dietro.** Camera alle spalle dell'auto, in 2.5D come la vista 2.5D di KWFlag, con il tramonto all'orizzonte.
- **Dall'alto.** La pista si vede dall'alto e la camera segue l'auto.

Puoi cambiare vista in qualsiasi momento: con il tasto V o con il pulsante in alto.

## Modi

- **Contro i bot.** Corri tu con tre bot. Quando sei in testa i bot accelerano un po', se restano indietro rallentano.
- **Due sullo stesso PC.** Lo schermo è diviso in due. A sinistra si guida con WASD, a destra con le frecce.
- **Sfida in rete.** Fino a 4 persone nella stessa arena, con il link `#arena-<codice>`. I posti liberi vanno ai bot, se chi ha creato l'arena li vuole.

## Pista e musica

- **Il tracciato** si genera da un seme. È un anello a forma di stella, così non si incrocia mai, e viene smussato con curve di Catmull-Rom.
- **Lungo la pista** ci sono alberi, lecca-lecca, cubetti e coni. Sui rettilinei compaiono le frecce gialle, che danno una spinta.
- **Fuori pista**, sull'erba, l'auto va a meno della metà della velocità.
- **La musica** è un piccolo sequencer in WebAudio, con lo stesso seme della pista: scala, giro di accordi, arpeggio, basso e tempo (118–133 bpm). Ha cassa, rullante, charleston, basso a dente di sega, arpeggio squadrato e un pad. Si accende e si spegne con M.

## Comandi

- **Tastiera:** ↑ per il gas, ↓ o Spazio per frenare, ← → per sterzare. V cambia vista, M accende o spegne la musica, P mette in pausa.
- **Telefono:** il gas è automatico. A sinistra ◀ ▶ per sterzare, a destra il freno e il gas.

## Rete

C'è solo la presence: si usano le stanze Claude come artifact, e lo user state di Trystero su GitHub Pages.

- **Ogni giocatore guida la propria auto** e pubblica `s: [{i, r, x, y, h, v, s, p, f, b}]`, cioè:
  - posizione, direzione, velocità e sterzo;
  - avanzamento in campioni di pista;
  - tempo d'arrivo;
  - spinta attiva.

  Tra un aggiornamento e l'altro le auto degli altri proseguono per la loro strada.
- **Il regista**, chi è entrato per primo nell'arena, pubblica `m` con:
  - il seme della pista;
  - la fase;
  - i posti in gara;
  - la classifica finale.

  Muove anche i bot.
- **Fine della gara.** La gara si chiude quando sono arrivati tutti i giocatori umani, oppure 25 secondi dopo il primo arrivo.

Il file importa `../trystero.js`, che sta nella radice del repository.
