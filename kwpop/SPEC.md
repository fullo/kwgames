# KWPop — specifica

## v1 — Gioco base
- Campo 6×13; la colonna 3 della riga in alto è segnata con la ✕: se è occupata quando nasce un pezzo, la partita finisce.
- Pezzi: coppia (`duo`, ruota attorno al perno; calcio dal muro; giro di 180° se non c'è spazio) e trio verticale
  (`trio`, la rotazione fa girare i colori). 50% e 50%. Dal livello 2, 4% di stelline (`star`, tre stelle).
- 4 colori, 5 dal livello 5. Livello = 1 + mochi scoppiati / 32. Caduta da 0,8 s a 0,09 s per riga.
- Dopo l'appoggio ogni mochi cade da solo (come in Puyo). Poi si cercano, in contemporanea:
  gruppi ortogonali di 4+ dello stesso colore (Puyo) e file di 3+ in orizzontale, verticale o diagonale (Columns).
  Le nuvole accanto a un mochi che scoppia scoppiano anche loro.
- Stellina: al contatto cancella tutti i mochi del colore che ha sotto (se è una nuvola, tutte le nuvole).
- Punti per passo di catena: (10 × mochi + 5 × nuvole + bonus gruppi) × moltiplicatore catena × bonus colori.
  Bonus gruppo: 30 + 20 per ogni mochi oltre il quarto. Catena: 1, 2, 4, 8, 16, 32, 64, poi +64 per anello.
  Bonus colori: +50% per ogni colore oltre il primo nello stesso passo. Stellina +100. Discesa veloce +1 a riga, caduta +2.
- Da soli, dal livello 3: ogni 8 pezzi arrivano min(6, livello − 1) nuvole. Ogni passo di catena ne annulla 1
  (2 × catena dalla seconda in poi). Cadono quando un pezzo si appoggia senza scoppiare nulla, al massimo 6 per volta.
- Record nel browser (`localStorage`, chiave `kwpop-best`).
- Artifact installabile come app (capability `desktop`): icona disegnata dalla pagina, pulsante «Installa app».

## v2 — Sfide
- **Stesso PC**: due campi con lo stesso seme (stessa sequenza di pezzi finché i livelli coincidono).
- **Attacco**: in sfida ogni passo di catena accumula punti/60 nuvole (la parte decimale resta per il passo dopo).
  Prima si annullano le nuvole in arrivo per sé, il resto va all'avversario. In sfida cadono fino a 18 nuvole per volta
  (3 righe); le auto-nuvole del gioco da soli sono spente.
- **Rete** (presence soltanto, come KWFlag):
  - arena = stanza `kp-<codice>` (`room.join` in Claude, stanza Trystero sul web, `appId: github.com/fullo/kwpop`);
    codice di 6 caratteri senza ambigui, nell'hash `#arena-<codice>`.
  - presence nell'arena: `{g:'kwpop', v:1, n:nome, pl:1, j:ingresso, st, rd, sd, gr, pc, nx, sc, pn, sn, lv, ch}`.
    `st` ∈ `lobby | ready | play | over | won`; `rd` round; `sd` seme; `gr` campo in 78 caratteri
    (`.` vuoto, `0`–`4` colori, `s` stella, `g` nuvola); `pc` pezzo `{k,x,y,r,c}`; `nx` prossimi; `sc` punti;
    `pn` nuvole in arrivo; `sn` nuvole mandate in tutto nel round; `lv` livello; `ch` catena in corso.
  - Giocano i primi due per `j` (poi per `peer`); gli altri guardano.
  - Inizio: quando entrambi sono `ready`, il giocatore con `peer` minore (host) apre `rd + 1` con un seme nuovo;
    l'altro lo segue quando vede l'host in `play` con un round più alto.
  - Nuvole: ognuno legge `sn` dell'avversario nello stesso round e aggiunge la differenza alle proprie in arrivo
    (stato assoluto, quindi nessun messaggio perso).
  - Fine: chi riempie la ✕ pubblica `over`; l'altro, vedendolo, passa a `won`. Se l'avversario esce a partita in corso,
    vince chi resta.
  - In Claude, nella stanza comune: `{g:'kwpop', a:codice, w:1}` per elencare le arene in attesa di un avversario.
- Valori ricevuti: sempre validati (lunghezze, intervalli, colori); il nome passa solo come testo.
