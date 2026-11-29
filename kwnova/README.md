# KWNova

Una navicella tenera contro ondate di nemici in formazione, asteroidi caramella e corridoi a scorrimento verticale. Livelli e paesaggi sono generati a ogni partita, e ogni dieci livelli arriva un boss. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwnova/

Per ora si gioca solo da soli, per il record (salvato nel browser).

## Comandi

- **Tastiera:** frecce o WASD per muoversi, Spazio per sparare, P o Esc per la pausa, M per la musica. Negli asteroidi ←/→ ruotano la navicella e ↑ spinge.
- **Telefono:** stick a sinistra e bottone Spara a destra, oppure il fuoco automatico (attivo di default sui telefoni).
- **Controller:** levetta o croce per muoversi, A o grilletto destro per sparare, Start per la pausa.

## Livelli

- **Ondate.** I nemici entrano in formazione e ogni tanto si tuffano verso di te sparando.
- **Asteroidi.** Asteroidi caramella che si spezzano in pezzi più piccoli; i bordi si attraversano. Dal livello 3 passa anche una nuvoletta che spara.
- **Corridoio.** Scorrimento verticale tra due pareti, con torrette e isolotti: toccare le pareti costa una vita. Al massimo due corridoi ogni dieci livelli.
- **Boss**, ogni dieci livelli: Re Budino, Granchio Lunare, Nuvolone, Polpo Cosmico e Regina Cometa. Dopo il quinto ricominciano, con un altro colore e più punti ferita.

Il tipo di livello e lo sfondo (spazio, pianeta, città, deserto, ghiacci, foresta, vulcani, oceano) si estraggono da un seme nuovo a ogni partita. Tra un livello e l'altro il campo si inclina in 2.5D e la navicella vola verso il livello successivo.

## Punti, vite e potenziamenti

- Si parte con 3 vite. Se ne guadagna una ogni 10.000 punti, e a volte una cade dai nemici; i boss ne lasciano sempre una. Massimo 9.
- Più si va avanti, meno vale ogni nemico: il moltiplicatore è 1 / (1 + 0,1 × (livello − 1)), arrotondato a 0,05, con minimo 0,2 (livello 1 ×1, livello 11 ×0,5).
- Potenziamenti nelle bolle: colpo doppio, triplo e a ventaglio; cadenza (3 livelli); motori (2); amici che sparano con te (2); colpi perforanti; scudo (assorbe un colpo); pioggia di stelle (cancella i colpi nemici e danneggia tutti). Preso un potenziamento già al massimo, valgono 500 punti.
- Se ti colpiscono perdi l'ultimo potenziamento preso. A fine partita si azzerano tutti.
