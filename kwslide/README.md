# KWSlide

Un parcheggio di caramelle 6×6. I dolcetti lunghi scorrono solo nel loro verso, avanti e indietro: spostali per liberare la macchinina rosa e portarla fuori dall'uscita a destra. I livelli non finiscono mai e diventano sempre più difficili. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwslide/

## Modi

- **Da solo.** Livelli senza fine, dal primo (4-5 mosse) fino a puzzle da 30 mosse e oltre. I progressi restano salvati nel browser: quando torni riparti dal livello a cui eri arrivato. Il record è il numero di livelli risolti.
- **Gara in due sullo stesso PC.** Schermo diviso, stessi livelli per tutti e due. Su un tablet ognuno trascina i dolcetti sul suo parcheggio.
- **Gara in rete.** Fino a 4 persone nella stessa arena, con il link `#arena-<codice>`. I posti liberi vanno ai bot, se chi ha creato l'arena li vuole.

In gara tutti hanno gli stessi 5 livelli, dal più facile al più difficile (par da circa 5 a circa 18). Vince chi li finisce per primo. Dopo 5 minuti vince chi ne ha risolti di più; a parità di livelli vince chi ha fatto meno mosse.

## Comandi

- **Mouse o dito:** trascina un dolcetto lungo il suo verso. Un tocco lo seleziona.
- **Tastiera:** Tab, Q ed E scelgono il dolcetto. Le frecce (o WASD) lo spostano di una casella se vanno nel suo verso; se vanno di traverso scelgono il dolcetto più vicino da quella parte. Z annulla, R ricomincia il livello, H mostra un aiuto. P mette in pausa, M accende o spegne la musica.
- **Due sullo stesso PC:** a sinistra WASD, Q ed E, Z, R e F per l'aiuto; a destra frecce, Invio per scegliere, ⌫ annulla, Canc ricomincia, il tasto - dà l'aiuto.
- **Telefono:** si trascina sul parcheggio. Sotto ci sono tre pulsanti: ricomincia, aiuto e annulla.

## Mosse, par e stelle

- **Una mossa** è un dolcetto spostato di quante caselle vuoi. Con la tastiera, più pressioni di fila sullo stesso dolcetto contano come una mossa sola.
- **Il par** è il minimo di mosse possibile per quel livello, calcolato esattamente.
- **Stelle:** tre se arrivi in par, due se stai entro il par più un terzo (almeno due mosse in più), una altrimenti.
- **Aiuto:** evidenzia la prossima mossa giusta con una sagoma e una freccia. Da solo ogni aiuto toglie una stella (ne resta sempre almeno una). In gara non toglie stelle, ma si può usare solo ogni 12 secondi.

## Come nascono i livelli

- **Il seme.** Ogni livello viene da un seme e da un numero di difficoltà, quindi chi ha lo stesso seme ha esattamente gli stessi livelli.
- **Il parcheggio.** Il generatore mette la macchinina sulla riga dell'uscita e poi dolcetti lunghi 2 o 3 caselle dove c'è posto. Dal livello 12 in poi possono comparire uno o due paletti fissi da una casella.
- **Tutte le posizioni.** Da lì visita tutte le posizioni raggiungibili, fino a 16.000. Poi una ricerca in ampiezza che parte dalle posizioni risolte dà a ognuna il numero minimo di mosse che mancano. Ogni livello scelto ha quindi una soluzione, e il par è esatto.
- **La difficoltà** è il par cercato: 4-5 mosse al primo livello, poi circa una mossa in più a livello fino a 27-31 al livello 22. Dopo resta tra 26 e 35. Se il parcheggio trovato è troppo facile, il generatore lo modifica (toglie, aggiunge o sposta un dolcetto) e riprova. Lo fa con un numero fisso di tentativi, mai a tempo, così ogni browser ottiene lo stesso livello.
- **Senza bloccare il gioco.** Il livello successivo si prepara mentre giochi quello attuale, in piccoli pezzi a ogni fotogramma. In solitario il livello attuale e il successivo restano salvati: quando torni basta ricostruirli, senza ricerca.
- **I bot** guardano il parcheggio per qualche secondo, poi seguono la soluzione migliore con una mossa ogni 1-2 secondi. Ogni tanto sbagliano una mossa, come farebbe una persona.

## Prove

- **Generatore:** 500 livelli tra Node e browser, con difficoltà da 1 a 30. Il par di 490 livelli è nella fascia cercata. Tutti i livelli fino al 22 ci rientrano tranne due. Dal 23 al 30 ci rientrano 32 su 40, con par fino a 34. Gli altri usano il parcheggio più difficile trovato, con par tra 21 e 30. Per tutti e 500, una ricerca in ampiezza indipendente conferma che il livello ha una soluzione e che il par è giusto.
- **Tempi:** fino al livello 10 il generatore impiega di solito meno di mezzo secondo. I livelli più difficili richiedono qualche secondo, e per questo si preparano mentre giochi quello prima.
- **Gara:** la fine è stata provata sullo stesso PC (5 livelli, tempo scaduto, pareggio) e in rete con due schede simulate, anche quando chi ospita mette la scheda in secondo piano e il suo ruolo passa a un altro.

## Rete

C'è solo la presence.

- **Ogni giocatore** pubblica `s: [{i, r, l, p, m, t, s, f}]`, cioè:
  - livelli risolti;
  - posizioni dei dolcetti;
  - mosse del livello e mosse totali;
  - stelle;
  - tempo d'arrivo.

  Chi riceve controlla che le posizioni stiano nel parcheggio e che i dolcetti non si sovrappongano.
- **Il regista**, chi è entrato per primo nell'arena, pubblica `m` con:
  - il seme;
  - il numero di livelli;
  - il tempo massimo.

  Decide anche chi vince e muove i bot.
- **Se la sua scheda va in secondo piano**, il nuovo regista prende i bot dal punto in cui erano e continua.

Il file importa `../trystero.js`, che sta nella radice del repository.
