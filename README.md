# ἑρμήνευε

App web in italiano per imparare a tradurre dal greco antico, pensata per studenti di liceo classico e studiosi.

**Prova l'app:** https://paolover.github.io/hermeneue/

**Versione TV:** https://paolover.github.io/hermeneue/tv/

**App per Android TV, Google TV e Fire TV:** https://paolover.github.io/hermeneue/apk/ (funziona anche senza internet; se c'è già una versione precedente, va prima disinstallata)

## Che cosa fa

- **Testi a fronte**: 13 brani greco/italiano. Cliccando una frase si evidenziano la corrispondente e i verbi, con l'analisi.
- **Traduzione al passaggio del mouse** sulle parole greche.
- **Dizionario** di base greco-italiano: si cerca in greco, in lettere latine o in italiano, anche per forme declinate e coniugate.
- **Metodo**: esempi svolti, tabelle e trucchi; guida passo passo su ogni frase.
- **Testi propri**: si incolla un brano e lo si traduce frase per frase.
- **Versione TV** a caratteri grandi, con le frecce e OK del telecomando.
- **Quaderno** con parole salvate e traduzioni.

La ricerca online dei testi e l'analisi automatica funzionano solo nella [versione su Claude](https://claude.ai/artifact/7xtqePfJYxeXs7F8TD6oYa), con un account. Nella versione su GitHub i dati restano nel browser; dal Quaderno si possono trasferire a mano su un altro dispositivo.

## Avvertenza

I testi greci sono in pubblico dominio. Traduzioni, analisi e dizionario sono stati scritti con Claude (IA) e non sono stati rivisti da un grecista: vanno confrontati con il vocabolario e con l'insegnante.

## File

- `index.html`, `app.js`: l'app, senza dipendenze da installare
- `tv/`: versione per televisore, in JavaScript essenziale per i browser meno recenti
- `android/tv/`: app per Android TV, costruita e provata da GitHub Actions
- `esempi.json`: esempi svolti del Metodo
- `testi.json`, `dizionario.json`: dati generati, da non modificare a mano
- `src/`: sorgenti dei dati. Dopo una modifica: `python3 src/build.py`

Per provarla sul computer: `python3 -m http.server`, poi apri http://localhost:8000
