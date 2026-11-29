# KWFlow

Coppie di mochi dello stesso colore su una griglia: le unisci con nastri di caramella. I nastri non si incrociano e il livello è risolto quando tutte le coppie sono unite e ogni casella è piena. I livelli non finiscono mai e crescono da 5×5 a 10×10. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwflow/

## Modi

- **Da solo.** Livelli senza fine. Il record (livelli risolti in una partita, punti, tempo migliore per ogni misura di griglia) resta nel browser.
- **Sfida a due sullo stesso PC.** Lo schermo è diviso in due e tutti e due avete la stessa sequenza di livelli. Vince chi risolve per primo 5 livelli.
- **Gara in rete.** Fino a 4 persone nella stessa arena, con il link `#arena-<codice>`. Chi ha creato l'arena sceglie il seme, quindi i livelli sono uguali per tutti. Vince chi risolve per primo 5 livelli. I posti liberi vanno ai bot, se chi ha creato l'arena li vuole.

## Comandi

- **Mouse o dito:** trascina da un mochi per tirare il nastro. Se parti da un nastro già tracciato, riprendi da quel punto. Se passi sopra un altro nastro lo tagli; se torni indietro nello stesso tratto, il nastro tagliato si rimette a posto.
- **Tastiera:** frecce o WASD muovono il riquadro. Spazio o Invio prende il colore sotto il riquadro, poi le frecce allungano il nastro; un altro Spazio lo lascia. ⌫ o X cancella il nastro scelto, H dà un aiuto, R ricomincia il livello. P mette in pausa, M accende o spegne la musica.
- **Due sullo stesso PC:** a sinistra WASD, Spazio, X per cancellare ed E per l'aiuto; a destra frecce, Invio, ⌫ per cancellare e Shift destro per l'aiuto. Col mouse si gioca su tutte e due le griglie.
- **Telefono:** si gioca toccando la griglia. In basso ci sono ✂ (cancella il nastro scelto), ↺ (ricomincia) e ? (aiuto).

## Punti e aiuto

- Un livello vale tante caselle quante ne ha la griglia (25 per un 5×5, 100 per un 10×10).
- Se lo risolvi con una mossa per colore, è **Perfetto!** e vale 10 punti in più. Una mossa è un tratto di nastro; due tratti di fila con lo stesso colore contano una volta.
- **Aiuto** mette al suo posto il nastro giusto più lungo che non hai ancora tracciato. Costa 25 punti (un livello vale comunque almeno 5) e poi bisogna aspettare 6 secondi per il successivo.

## Come funziona

- **Livelli.** Ogni livello nasce dal seme della partita e dal suo numero, quindi è uguale su tutti i browser. Le misure vanno così: livelli 1–2 5×5, 3–4 6×6, 5–7 7×7, 8–10 8×8, 11–14 9×9, poi sempre 10×10. Le coppie crescono con la griglia: da 4–5 su un 5×5 a 9–14 su un 10×10.
- **Prima la soluzione.** Il generatore divide la griglia in percorsi semplici, ognuno lungo almeno 3 caselle e che non tocca se stesso di lato. I percorsi crescono come passeggiate a caso che preferiscono le caselle con pochi vicini liberi; quelli troppo corti si attaccano a un vicino. Poi si tengono solo i due capi di ogni percorso.
- **Soluzione unica.** Un piccolo risolutore conta le soluzioni: allunga i nastri da tutte e due le parti, sceglie sempre il capo con meno mosse, e scarta le strade senza uscita (una casella vuota con meno di due vicini liberi, i due capi di un colore in zone separate, una zona che nessun colore può riempire). Se trova una seconda soluzione, il generatore taglia in due uno dei suoi percorsi proprio dove l'altra soluzione passa diversamente, e riprova. Il lavoro ha un limite fisso, uguale su ogni macchina; se il limite finisce prima della prova, si usa comunque la soluzione costruita, che è sempre valida. Il gioco accetta qualsiasi riempimento corretto, non solo quello del generatore.
- **Prove:** 150 semi per ogni misura da 5×5 a 10×10. Tutte le soluzioni costruite sono valide (900 livelli in tutto). Le soluzioni sono uniche sempre fino al 9×9 e in circa 19 casi su 20 sul 10×10. In Node e in Chrome escono gli stessi livelli.
- **Bot.** Un bot risolve un livello in un tempo che dipende dalle caselle (da circa 10 a 25 secondi per un 5×5, da 40 a 100 per un 10×10) e scopre la soluzione un nastro alla volta.

## Rete

C'è solo la presence: si usano le stanze Claude come artifact, e lo user state di Trystero su GitHub Pages.

- **Ogni giocatore** pubblica `s: [{i, r, lv, sc, pr, g, h, w}]`, cioè livelli risolti, punti, percentuale di caselle riempite, la griglia in una stringa (`.` vuota, `a`–`n` i colori), aiuti usati e se sta festeggiando un livello. Tutto è controllato prima di usarlo: numeri entro i limiti, griglia lunga quanto il livello e con soli colori validi.
- **Il regista**, chi è entrato per primo nell'arena, pubblica `m` con il seme, la fase e i posti in gara, e muove i bot.
- **Fine della gara.** Finisce quando qualcuno arriva a 5 livelli, oppure quando non resta in arena nessun giocatore umano.

Il file importa `../trystero.js`, che sta nella radice del repository.
