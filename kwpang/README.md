# KWPang

Bolle di gelatina con la faccia rimbalzano su un paesaggio pastello che cambia a ogni livello. Le colpisci con il nastro-arpione: ogni bolla si divide in due più piccole, e le più piccole scoppiano. È ispirato a Pang! e fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwpang/

## Personaggi

Nel menu scegli chi far giocare. Cambia solo l'aspetto, le regole sono le stesse per tutti:

- **Mochi**, l'orsetto giallo;
- **Fragola**, il coniglietto rosa;
- **Matcha**, la ranocchia verde;
- **Mirtillo**, il pinguino blu.

In due sullo stesso PC, chi sta a destra prende il personaggio successivo a quello scelto. In rete ognuno gioca con il proprio.

## Modi

- **Da solo**, per il record, che resta salvato nel browser.
- **In due sullo stesso PC**, insieme. Chi sta a sinistra usa A e D per muoversi e W o Spazio per sparare. Chi sta a destra usa le frecce per muoversi e ↑ o Invio per sparare.
- **In due in rete**, insieme, nella stessa arena: il link è `#arena-<codice>`. Chi arriva per terzo guarda la partita.

## Regole

- **Bolle.** Ci sono quattro misure; più è grande, più la bolla rimbalza alto. Puoi avere un solo arpione alla volta.
- **Tempo.** Ogni livello dura 100 secondi. Se il tempo finisce, perdi un cuore e il livello riparte con altri 50 secondi. Se pulisci lo schermo prima, il tempo che avanza diventa bonus.
- **Cuori.** Ne hai 3. Dopo un colpo resti invulnerabile per qualche istante.
- **Regali**, che a volte cadono dalle bolle:
  - ×2: due arpioni per 20 secondi; se lo riprendi mentre è attivo, diventano quattro;
  - 📌: l'arpione resta appeso al soffitto;
  - 🛡️: uno scudo;
  - ⏱️: bolle ferme per 4 secondi;
  - 💥: tutte le bolle si spezzano in pezzetti.

## Musica

Un piccolo motivo elettronico accompagna la partita. Si accende e si spegne con M o con il pulsante «Musica» in alto, e la scelta resta salvata nel browser.

## Rete

C'è solo la presence: si usano le stanze Claude quando il gioco gira come artifact, e lo user state di Trystero su GitHub Pages.

**Cosa pubblica ciascuno.** Ognuno pubblica la propria figura in `me`:
- posizione;
- cuori;
- scudo;
- regali attivi;
- arpioni;
- regali presi.

Ognuno decide da sé se una bolla l'ha toccato.

**Chi è entrato per primo** simula il mondo e lo pubblica in `w`:
- bolle;
- regali a terra;
- tempo;
- punti;
- livello.

È lui che risolve anche i colpi degli arpioni dell'altro. Gli arpioni che hanno colpito finiscono in `hk`, così chi li ha lanciati li toglie.

Il file importa `../trystero.js`, che sta nella radice del repository.
