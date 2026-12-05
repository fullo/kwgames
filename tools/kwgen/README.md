# kwgen

L'impianto comune dei giochi kwGames più recenti. Un gioco è fatto di due file in `games/`:

- `<gioco>.js`: l'oggetto `GAME`, cioè regole, disegno, bot e comandi;
- `<gioco>.json`: nome, prefisso della stanza, tasti, aiuto, pulsanti per il telefono, CSS in più e musica.

`template.html` mette tutto il resto: intestazione, overlay, i tre modi (da solo, due sullo stesso PC, in rete), lobby e link dell'arena, rete (stanza di Claude negli artefatti, Trystero sul web), passaggio dell'host, musica, effetti e layout per il telefono.

## Generare i giochi

```
python3 tools/kwgen/gen.py kwpool kwlob   # alcuni giochi
python3 tools/kwgen/gen.py --all          # tutti
```

Il risultato va in `<gioco>/index.html`, nella radice del repo. Alla fine `gen.py` lancia anche `tools/pwa.py`, che aggiunge il gioco all'elenco dei file che l'app installabile conserva sul telefono e cambia la versione (vedi il README principale). Se c'è `node`, lo script viene anche controllato per errori di sintassi. Gli `index.html` di questi giochi non si modificano a mano: si cambia il `.js` o il `.json` e si rigenera.

I giochi più vecchi (KWFlag, KWPop, KWTrail, KWNova, KWHockey, KWBomb, KWPang, KWRace) hanno ancora un file a sé e non passano da qui.

## Come è fatto un gioco

- **Chi comanda.** Lo stato della partita `M` lo tiene il *regista*: in locale è il browser, in rete è l'host. `GAME.mine()` pubblica le cose di questo browser (il proprio giocatore, i bot se è host); `GAME.apply()` riceve quelle degli altri; `GAME.adopt()` controlla lo stato che arriva dall'host.
- **Passaggio dell'host.** Quando l'host mette la scheda in secondo piano, il primo giocatore con la scheda visibile diventa host. Chi torna si mette in coda e non si riprende il ruolo. `GAME.hostChange(true|false)` serve a riprendere, o a lasciare, quello che girava solo sull'host: bot, nemici, timer.
- **Cosa arriva dalla rete.** Tutto passa da `num()` e `str()` prima di essere usato.
- **Senza rete.** Il pulsante del gioco in rete ha l'attributo `data-net`: senza connessione sparisce e compare la nota `kw-offnote`. Un link con `#arena-…` aperto senza rete porta al menu invece che nell'arena, e se la rete cade mentre si è nella lobby si torna al menu. Se un gioco aggiunge altri comandi che servono solo in rete, basta dargli `data-net`.
- **Aspetti comuni.** Tutto il testo è in italiano, la musica parte spenta, e c'è un oggetto `GAME.dbg` per le prove.

## Prove

Le prove usano Playwright con Chrome. Il server deve servire la cartella che **contiene** il repo, così i giochi si aprono su `http://localhost:8766/kwgames/<gioco>/`:

```
cd .. && python3 -m http.server 8766 &
python3 kwgames/tools/kwgen/test/gtest.py kwpool ArrowLeft,ArrowRight,Space 10
python3 kwgames/tools/kwgen/test/migtest.py kwpool kwlob
```

- `gtest.py` prova da solo, due sullo stesso PC e in rete con due schede, e salva le schermate in `/tmp`.
- `migtest.py` nasconde l'host a partita in corso e controlla che l'altra scheda prenda il suo posto e che le due schede restino d'accordo.
- `mock.js` simula la stanza di rete tra le schede con un `BroadcastChannel`.
