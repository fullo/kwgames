# kwGames

Giochini kawaii per il browser, uno per cartella, ognuno in un solo file HTML.

Ogni gioco si può giocare in tre modi:

- da soli, contro i bot o per il record (KWPop, KWNova e KWPang non hanno bot: si gioca per il punteggio);
- in due sullo stesso schermo;
- in rete con un codice arena.

Per giocare in rete non servono account né un server: i browser si trovano tramite relay Nostr pubblici e poi parlano tra loro in WebRTC, con [Trystero](https://github.com/dmotz/trystero). `trystero.js` sta nella radice ed è condiviso da tutti i giochi.

**Home:** https://fullo.github.io/kwgames/

| Gioco | Cartella | Cosa è |
|---|---|---|
| KWFlag | [`kwflag/`](kwflag/) | Carri armati in stile BZFlag: cattura la bandiera, rampe, bandierine magiche, vista 2D e 2.5D, editor delle arene |
| KWPop | [`kwpop/`](kwpop/) | Puzzle con i mochi, a metà tra Puyo Puyo e Columns |
| KWTrail | [`kwtrail/`](kwtrail/) | Nastri alla Tron, fino a 4 giocatori |
| KWNova | [`kwnova/`](kwnova/) | Sparatutto spaziale con ondate, asteroidi, corridoi verticali e un boss ogni dieci livelli, anche in squadra |
| KWHockey | [`kwhockey/`](kwhockey/) | Air hockey, anche in due sullo stesso telefono |
| KWBomb | [`kwbomb/`](kwbomb/) | Bombette in un labirinto, alla Bomberman, da 2 a 4 giocatori |
| KWPang | [`kwpang/`](kwpang/) | Bolle che si dividono e un nastro-arpione, alla Pang!, da soli o in due insieme |
| KWRace | [`kwrace/`](kwrace/) | Corse su circuiti generati, vista da dietro o dall'alto, musica elettronica generata, fino a 4 |

## Link a una partita

Per invitare qualcuno nella stessa arena:

```
https://fullo.github.io/kwgames/<gioco>/#arena-<codice>
```

## Licenza

AGPL-3.0-only (GNU Affero General Public License versione 3), vedi [LICENSE](LICENSE). Trystero è distribuito con licenza MIT.
