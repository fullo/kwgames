# KWSoko

Un piccolo mochi spinge gelatine colorate sui cuori di un magazzino dalle pareti pastello. Spinge una gelatina alla volta e non può tirarla: una gelatina finita in un angolo resta lì. I livelli non finiscono mai e sono sempre risolvibili. Fa parte di [kwGames](https://fullo.github.io/kwgames/).

**Gioca:** https://fullo.github.io/kwgames/kwsoko/

## Modi

- **Da solo.** Livelli senza fine, sempre più difficili. Il record (livelli finiti e mosse usate) resta salvato nel browser.
- **Due sullo stesso PC.** Lo schermo è diviso in due e tutti e due giocano gli stessi livelli. Vince chi finisce per primo 5 livelli; dopo 6 minuti vince chi ne ha finiti di più (a parità, chi ha chiuso l'ultimo prima).
- **Gara in rete.** Fino a 4 persone nella stessa arena, con il link `#arena-<codice>`, con le stesse regole. Vedi il tuo magazzino in grande e quelli degli altri in piccolo. I posti liberi vanno ai bot, se chi ha creato l'arena li vuole.

## Comandi

- **Tastiera:** frecce o WASD per muoverti, Z, U o Backspace per annullare una mossa, R per ricominciare il livello. Anche il «ricomincia» si può annullare.
- **Due sullo stesso PC:** a sinistra WASD, Q annulla, E ricomincia; a destra le frecce, Invio annulla, Shift destro ricomincia.
- **Telefono:** le frecce in basso (tenendo premuto il mochi continua a camminare), ↶ annulla e ↻ ricomincia. Puoi anche scorrere sul campo: ogni casella di trascinamento è un passo. Se tocchi una casella libera il mochi ci va da solo, senza spingere niente.

## Come funziona

- **Difficoltà.** Il numero del livello decide quante gelatine ci sono: 1 nei primi due livelli, poi 2, 3, 4 e da 15 in su 5. Insieme crescono la stanza e le spinte minime richieste.
- **La stanza** si ricava da una griglia: un rettangolo grande, qualche rettangolo in più che lo tocca e alcuni pilastri, sempre tenendo il pavimento tutto collegato. Si disegnano solo i muri che toccano il pavimento, così ogni magazzino ha una sagoma sua.
- **Le gelatine** partono già sui cuori. Poi il mochi gioca al contrario: le *tira* via con mosse a ritroso, preferendo allontanarle dai cuori. Ogni posizione raggiunta così si può risolvere spingendo all'indietro.
- **Il controllo.** Un risolutore A\* cerca la soluzione con meno spinte (e, a parità, con meno passi). Scarta le caselle morte (da cui una gelatina non arriva più a nessun cuore) e i blocchi 2×2 bloccati. Usa come stima il miglior abbinamento tra gelatine e cuori. Lavora entro un limite di nodi; i livelli con troppe poche spinte vengono scartati e se ne prova un altro.
- **Il par** è il numero di passi della soluzione trovata. È quella con meno spinte, non sempre quella con meno passi: a volte si fa meglio.
- **Prove:** 1440 livelli (120 semi per 12 livelli diversi, da 1 a 5 gelatine): il risolutore li ha risolti tutti e ogni soluzione, rigiocata mossa per mossa, porta tutte le gelatine sui cuori.

## Rete

C'è solo la presence: si usano le stanze Claude come artifact, e lo user state di Trystero su GitHub Pages.

- **Chi crea l'arena** sceglie il seme e pubblica `m` con il seme, la fase, i posti, il traguardo (5 livelli) e la durata (6 minuti). Decide lui quando la gara finisce e muove i bot.
- **Ogni giocatore** risolve i livelli nel proprio browser e pubblica a che livello è, quanti ne ha finiti, le mosse, il tempo d'arrivo e dove sono gelatine e mochi. Il livello degli altri non viaggia in rete: ognuno lo ricostruisce dal seme.
- **Se chi regge l'arena mette la scheda in secondo piano**, il ruolo passa al primo giocatore con la scheda visibile. Il nuovo regista riprende i bot dal punto che aveva visto per ultimo (livello, gelatine, mochi, contatori) e ricalcola la soluzione da lì. Il timer e la fine della gara continuano dal suo `M`.
- **I bot** aspettano qualche secondo (di più con più gelatine) e poi giocano la soluzione del risolutore, un passo ogni mezzo secondo circa: ci mettono un tempo legato al par.

Il file importa `../trystero.js`, che sta nella radice del repository.
