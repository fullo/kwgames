# kwGames

Giochini kawaii per il browser, uno per cartella, ognuno in un solo file HTML.

Ogni gioco si può giocare in tre modi:

- da soli, contro i bot o per il record (KWPop, KWNova, KWPang, KWMerge e KWBrick non hanno bot: si gioca per il punteggio);
- in due sullo stesso schermo;
- in rete con un codice arena.

Per giocare in rete non servono account né un server: i browser si trovano tramite relay Nostr pubblici e poi parlano tra loro in WebRTC, con [Trystero](https://github.com/dmotz/trystero). `trystero.js` sta nella radice ed è condiviso da tutti i giochi.

**Home:** https://fullo.github.io/kwgames/

**Manuale:** come scaricare un gioco o farne un artefatto nel proprio account Claude, in [`manuale.html`](manuale.html) (https://fullo.github.io/kwgames/manuale.html).

**Da telefono, anche senza rete:** il sito è un'app installabile (PWA). Su Android con Chrome si sceglie «Installa app» dal menu ⋮ (o si tocca «Installa» nell'invito della home); su iPhone con Safari si tocca Condividi e poi «Aggiungi alla schermata Home». Alla prima apertura l'app conserva sul telefono la home e tutti i giochi, poi funziona senza connessione: senza rete i giochi nascondono il gioco in rete e lo riattivano quando il telefono si ricollega. Quando il telefono è in rete l'app controlla se c'è una versione nuova e, se c'è, chiede se aggiornare. Dettagli nel [manuale](manuale.html#installa).

| Gioco | Cartella | Cosa è |
|---|---|---|
| KWFlag | [`kwflag/`](kwflag/) | Carri armati in stile BZFlag: cattura la bandiera, rampe, bandierine magiche, vista 2D e 2.5D, editor delle arene |
| KWPop | [`kwpop/`](kwpop/) | Puzzle con i mochi, a metà tra Puyo Puyo e Columns |
| KWTrail | [`kwtrail/`](kwtrail/) | Nastri alla Tron, fino a 4 giocatori |
| KWNova | [`kwnova/`](kwnova/) | Sparatutto spaziale con ondate, asteroidi, corridoi verticali e un boss ogni dieci livelli, anche in squadra |
| KWHockey | [`kwhockey/`](kwhockey/) | Air hockey, anche in due sullo stesso telefono |
| KWBomb | [`kwbomb/`](kwbomb/) | Bombette in un labirinto, alla Bomberman, da 2 a 4 giocatori |
| KWPang | [`kwpang/`](kwpang/) | Bolle che si dividono e un nastro-arpione, alla Pang!, da soli o in due insieme |
| KWBrick | [`kwbrick/`](kwbrick/) | Rompimattoni di dolcetti con capsule e livelli generati senza fine, fino a 4 nella stessa squadra |
| KWRace | [`kwrace/`](kwrace/) | Corse su circuiti generati, vista da dietro o dall'alto, musica elettronica generata, fino a 4 |
| KWMerge | [`kwmerge/`](kwmerge/) | Mochi che cadono in un barattolo e si fondono, con sfida a sassolini |
| KWJump | [`kwjump/`](kwjump/) | Gara di salti su una torre di caramelle, fino a 4 |
| KWBeat | [`kwbeat/`](kwbeat/) | Gioco di ritmo su quattro corsie, con canzoni generate |
| KWPool | [`kwpool/`](kwpool/) | Biliardo all'8 con le bilie mochi |
| KWLob | [`kwlob/`](kwlob/) | Artiglieria a turni su un'isola che si sbriciola, da 2 a 4 squadre |
| KWCook | [`kwcook/`](kwcook/) | Cucina cooperativa: taglia, cuoci, impiatta e servi |
| KWBlocks | [`kwblocks/`](kwblocks/) | Pezzi da incastrare su un vassoio 10×10, livelli senza fine e sfida a sassolini fino a 4 |
| KWGem | [`kwgem/`](kwgem/) | Colonne di tre gemme che cadono: tre dello stesso colore in fila spariscono, catene, stelle e sfida a sassolini fino a 4 |
| KWTwo | [`kwtwo/`](kwtwo/) | Mochi da far scorrere e fondere su una tavola 4×4 e 5×5, livelli senza fine e sfida a sassi |
| KWNono | [`kwnono/`](kwnono/) | Nonogram con disegni kawaii generati, sempre risolvibili con la sola logica, gara fino a 4 |
| KWFlow | [`kwflow/`](kwflow/) | Coppie di mochi da unire con nastri senza incroci, livelli generati senza fine, gara fino a 4 |
| KWSky | [`kwsky/`](kwsky/) | Volo in finto 3D su una scacchiera di caramelle, tappe senza fine e un boss ogni 4, anche in squadra |
| KWBlaster | [`kwblaster/`](kwblaster/) | Tiro a segno su binari attraverso scene di caramelle, robot di gomma e boss, anche in squadra |
| KWPairs | [`kwpairs/`](kwpairs/) | Tessere di caramella a strati da togliere a coppie, sempre risolvibili, gara fino a 4 |
| KWSoko | [`kwsoko/`](kwsoko/) | Un mochi spinge gelatine sui cuori, livelli generati e verificati da un risolutore, gara fino a 4 |
| KWRun | [`kwrun/`](kwrun/) | Corsa e spari a scorrimento in un mondo di dolci, livelli generati e un boss alla fine, anche in squadra |
| KWTubes | [`kwtubes/`](kwtubes/) | Provette di gelatine da riordinare per colore, livelli verificati da un risolutore, gara fino a 4 |
| KWSlide | [`kwslide/`](kwslide/) | Parcheggio di dolcetti da far scorrere per liberare la macchinina, par calcolato, gara fino a 4 |
| KWGolf | [`kwgolf/`](kwgolf/) | Minigolf con buche generate, ostacoli che si muovono e tutti che tirano insieme, fino a 4 |
| KWHop | [`kwhop/`](kwhop/) | Un mochi salta tra strade di macchinine e un fiume di biscotti, alla Frogger: primo a tre traversate, fino a 4 |
| KWMaze | [`kwmaze/`](kwmaze/) | Labirinto di caramelle da ripulire dalle codette, inseguiti da gelatine brontolone, alla Pac-Man: vince chi mangia di più, fino a 4 |
| KWStack | [`kwstack/`](kwstack/) | Torta a strati da costruire lasciando cadere ogni fetta al momento giusto: quello che sporge cade giù, primo a 30 strati, fino a 4 |
| KWFish | [`kwfish/`](kwfish/) | Gara di pesca in barchetta: cala l'amo, prendi fino a tre pesci e tirali su senza toccare le meduse, vince chi fa più punti, fino a 4 |

## Impianto comune

I giochi da KWMerge in poi nascono da un impianto comune in [`tools/kwgen/`](tools/kwgen/): un modello HTML con lobby, rete e musica, più due file per gioco. Gli `index.html` di questi giochi si rigenerano con `python3 tools/kwgen/gen.py --all`.

In rete, se chi ha creato l'arena mette la scheda in secondo piano, un altro giocatore prende il suo posto e la partita continua.

## App installabile e gioco senza rete

- `manifest.webmanifest` e le icone in `assets/icon-*.png` rendono il sito installabile (le icone si ridisegnano con `python3 tools/icons.py assets`).
- `sw.js` è lo script di servizio (service worker): conserva sul dispositivo i file elencati e la versione. Elenco e versione li scrive `python3 tools/pwa.py`, che mette anche nell'`<head>` di ogni pagina il blocco `<!-- kwpwa -->` (manifest, icona, controllo della rete, `pwa.js`).
- `tools/kwgen/gen.py` lancia `tools/pwa.py` alla fine, e la GitHub Action `pwa` lo rilancia dopo ogni push su `main`: un gioco nuovo in una cartella con `index.html` entra da solo nell'elenco.
- `pwa.js` registra lo script di servizio, controlla gli aggiornamenti quando il dispositivo è in rete e chiede se aggiornare; nella home propone di installare l'app.
- Senza rete la pagina riceve la classe `kw-off`: ogni elemento con l'attributo `data-net` (il pulsante del gioco in rete) sparisce e ogni elemento con la classe `kw-offnote` compare.

## Link a una partita

Per invitare qualcuno nella stessa arena:

```
https://fullo.github.io/kwgames/<gioco>/#arena-<codice>
```

## Licenza

AGPL-3.0-only (GNU Affero General Public License versione 3), vedi [LICENSE](LICENSE). Trystero è distribuito con licenza MIT.
