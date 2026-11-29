# KWRace

Auto di gelatina su un circuito di caramelle, nuovo a ogni gara. La colonna sonora elettronica nasce insieme alla pista. Si fanno tre giri e vince chi arriva primo. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwrace/

## Viste

- **Da dietro.** Camera bassa alle spalle dell'auto, con il tramonto all'orizzonte. Le auto sono piccoli modelli 3D (carrozzeria, abitacolo di vetro, ruote anteriori che sterzano, alettone, fari e stop) nelle stesse misure della pista.
- **Dall'alto.** La mappa gira con la tua auto: avanti è sempre in alto, sinistra è sempre a sinistra. L'auto sta nel terzo basso dello schermo per vedere cosa arriva, e la camera si allontana un po' in velocità.

Puoi cambiare vista in qualsiasi momento: con il tasto V o con il pulsante in alto.

## Livelli

Si sceglie nel menu. In rete vale quello di chi ha creato l'arena, che può cambiarlo dalla stanza d'attesa.

| | Facile | Normale | Avanzato |
|---|---|---|---|
| Con lo sterzo dritto l'auto si allinea alla strada | pieno | a metà | no |
| Se finisci lontano dalla pista vieni riportato verso la strada | presto | solo se ti perdi | quasi mai |
| Velocità sull'erba | 45% | 38% | 32% |
| Bravura dei bot | 85–92% | 95–100% | 105–109%, più veloci in curva |
| Bot davanti a te | rallentano parecchio | rallentano poco | non ti aspettano |

## Modi

- **Contro i bot.** Corri tu con tre bot. Quando sei in testa i bot accelerano un po', se restano indietro rallentano.
- **Due sullo stesso PC.** Lo schermo è diviso in due. A sinistra si guida con WASD, a destra con le frecce.
- **Sfida in rete.** Fino a 4 persone nella stessa arena, con il link `#arena-<codice>`. I posti liberi vanno ai bot, se chi ha creato l'arena li vuole.

## Pista e musica

- **Il tracciato** si genera da un seme. È un anello a forma di stella, così non si incrocia mai, smussato con curve di Catmull-Rom e poi arrotondato finché nessuna curva ha un raggio sotto 135 (1,25 volte la larghezza della strada). Se due tratti lontani dell'anello passano a meno di 148 l'uno dall'altro, si usa il seme successivo.
- **La strada** ha tre corsie da 36. Un'auto è lunga 32 e larga 19. In partenza tre auto sono affiancate, una per corsia, e la quarta parte dietro, in mezzo.
- **Lungo la pista** ci sono alberi, lecca-lecca, cubetti e coni. Sui rettilinei compaiono le frecce gialle, che danno una spinta.
- **Fuori pista**, sull'erba, l'auto va a meno della metà della velocità.
- **La musica** è un piccolo sequencer in WebAudio, con lo stesso seme della pista: scala, giro di accordi, arpeggio, basso e tempo (118–133 bpm). Ha cassa, rullante, charleston, basso a dente di sega, arpeggio squadrato e un pad. Si accende e si spegne con M.

## Fisica

- **Motore:** spinge forte da fermo e sempre meno vicino alla velocità massima: 0–100 km/h in 0,8 s, 200 km/h in circa 3 s. Sull'erba si va al massimo a 90 km/h.
- **Sterzo:** con i tasti il volante arriva a fine corsa in circa 0,2 s e torna al centro quando li lasci. Quando non sterzi, un piccolo aiuto allinea l'auto alla strada (solo per chi guida con i tasti, non per i bot).
- **Urti:** ogni auto è fatta di due cerchi, uno per asse, quindi è lunga e larga quanto sembra. Le masse sono uguali, con un piccolo rimbalzo: chi tamponi accelera, tu rallenti, e la velocità di lato si perde. Chi ha finito la gara diventa un fantasma e fa un giro di rientro con il pilota automatico, così non blocca il traguardo.
- **Bot:** tengono una corsia e la cambiano per sorpassare chi va più piano davanti a loro.
- **Prove:** fisica e gare tra bot sono state provate fuori dal gioco, su 30 piste:
  - tutti arrivano;
  - nessuno resta bloccato;
  - sono fuori pista meno dell'1% del tempo;
  - non ci sono auto compenetrate;
  - i tempi sul giro sono uguali a 30, 60 e 144 fotogrammi al secondo.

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
