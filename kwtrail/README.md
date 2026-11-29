# KWTrail

Quattro dolcetti corrono su un vassoio alla menta e lasciano un nastro dietro di sé. Chi tocca un nastro o il bordo esce dal round, e l'ultimo rimasto in pista lo vince. Vince la partita chi arriva per primo a 5 round. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwtrail/

## Modi

- **Contro i bot.** Tu più tre bot. Se esci dal round e restano solo i bot, «Riparti» ricomincia la partita.
- **Due sullo stesso PC.** A sinistra WASD, con Q o Spazio per lo scatto. A destra le frecce, con Invio per lo scatto. I due posti rimasti vanno ai bot.
- **Sfida in rete.** Fino a 4 persone nella stessa arena, con il link `#arena-<codice>`. La partita parte quando tutti sono pronti, oppure 8 secondi dopo che almeno due lo sono. I posti liberi vanno ai bot, se chi ha creato l'arena li vuole.

## Comandi

- **Tastiera:** frecce o WASD per la direzione, Spazio per lo scatto, P per la pausa, M per la musica.
- **Telefono:** scorri sul campo per scegliere la direzione, oppure usa ◀ ▶ per girare e ⚡ per lo scatto.

## Rete

C'è solo la presence: ogni scheda pubblica il proprio stato e non esistono messaggi. Si usa la presence delle stanze Claude quando il gioco gira come artifact, e lo user state di Trystero (relay Nostr + WebRTC) su GitHub Pages.

- **Ogni giocatore muove il proprio dolcetto e decide la propria uscita.** Nella presence pubblica `s: [{i, r, x, y, d, p, a}]`, cioè:
  - `i`: id;
  - `r`: round;
  - `x`, `y`, `d`: testa e direzione;
  - `p`: punti di svolta;
  - `a`: vivo o no.

  Gli altri ricostruiscono il nastro dai punti di svolta.
- **Chi è entrato per primo nell'arena fa da regista.** Pubblica `m`, con:
  - `mt`: numero della partita;
  - `rd`: numero del round;
  - `ph`: fase (lobby, conto alla rovescia, corsa, fine round, fine partita);
  - `sl`: i posti in gara;
  - `sc`: i punteggi;
  - `nm`: i nomi.

  Muove anche i bot. Se il regista esce, il ruolo passa al successivo e i suoi bot escono dal round.
- **"Pronto"** è `rdy = mt + 1`, cioè pronto per la partita successiva. Così un "pronto" rimasto da prima non fa ripartire niente.

Il file importa `../trystero.js`, che sta nella radice del repository.
