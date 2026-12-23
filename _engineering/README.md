# Angular-Portfolio

Die Startseite läuft als Angular-Anwendung im bestehenden Jekyll-Portfolio. Die bisherigen Links unter /notes/ und /projects/ verweisen ins Wiki.

## Aktualisieren

Im Ordner _engineering mit Node 22.15 oder neuer innerhalb der 22er-Reihe ausführen.

```sh
npm ci
npm run build
npm test
node scripts/jekyll.mjs
```

Der letzte Befehl erzeugt das Layout und die statischen Dateien unter assets/engineering. Diese zusammen mit den Quellen committen. GitHub Pages veröffentlicht anschließend über den bestehenden Jekyll-Build. Die Datei preview.html dient als lokale Offline-Vorschau.

Für die semantische Suche brauche ich HTTPS oder localhost. Bei der Dateivorschau bleibt die Wortsuche verfügbar. Mit `npm start` kann ich beides ausprobieren.

## Wenn ich einen Artikel ändere

Die Wortsuche liest die aktuellen Texte aus `src/generated.ts`. Die Dokumentvektoren passen dagegen nur zu genau einer Version der Texte. Deshalb vergleicht `scripts/search.mjs` beim Build den SHA-256-Wert des Wiki-Exports mit dem im Index. Bei einer Abweichung verschwindet die Option für die semantische Suche, bis die Vektoren wieder passen.

Für einen neuen Stand exportiere ich im [Suchprojekt](https://github.com/werzingerma/wiki-search) den aktualisierten Korpus, prüfe die Relevanzurteile und berechne Vektoren, Benchmarks und Schwellen neu. Anschließend aktualisiere ich hier die auf einen Commit festgelegte Abhängigkeit `wiki-search` samt Lockdatei. Der Build übernimmt daraus den Suchcode, die Modellversion und die Dokumentvektoren. Die Modellgewichte und die Vektoren der Testfragen gehören nicht ins öffentliche Bundle.

## Suchlabor

Der [Projektbericht](https://werzingerma.github.io/#wiki-search) übernimmt den Text aus `report.md` und die festen Ranglisten aus `results/holdout.json` der installierten Version von `wiki-search`. Er bleibt außerhalb des Korpus, damit die Suche ihre eigenen Testfragen und Antworten nicht im Bericht findet. Die 50 Fragen lassen sich im Artikel einzeln ansehen. Sie sind vom Regler und den 100 Entwicklungsfragen getrennt.

Im [Folgeversuch](https://werzingerma.github.io/#reranking) kann ich die ersten drei oder fünf Treffer neu sortieren. Die Texte kommen aus `reranking.md`. Nur beim Öffnen des Artikels lädt die Website `rerank.json` mit den 180 Fragen, den ursprünglichen Ranglisten, den Bewertungen und den gespeicherten Modellwerten. Die Reihenfolge berechnet dieselbe Funktion wie beim lokalen Test. Der Cross-Encoder bleibt im Suchprojekt. Die normale Suche und der Korpus bleiben unverändert.

Beim Build erstellt `scripts/search.mjs` die Datei `benchmark.json` aus den Entwicklungsfragen und den besten fünf Dokumenttreffern von E5, MiniLM und EmbeddingGemma. Die Website lädt die Datei erst unter `#suchlabor`. Für die lokale Vorschau bette ich dieselben Daten in `preview.html` ein. Beim Export für Jekyll entferne ich die eingebettete Kopie wieder.

`src/benchmark.ts` berechnet die Listen und Kennzahlen für die gewählte Schwelle. In `npm test` vergleiche ich die Ergebnisse beider voreingestellten Schwellen mit den Referenzlisten im Suchprojekt. Bei eigenen Fragen verwende ich den vorhandenen Worker aus der Wiki-Suche. Für diese Fragen gibt es keine Bewertung.

## Im Browser prüfen

Nach `npm run build` vergleicht `npm run test:search` die ersten Treffer und die angezeigten Schreibweisen für alle 298 Eingaben in beiden Ansichten. Der Test blockiert den Modellabruf und prüft, dass die Wortsuche weiterläuft. Er ist auch Teil von `npm run pages`.

Mit `npm run test:search -- --model` lade ich das echte Modell in ein frisches Chrome-Profil. Dabei prüfe ich alle 298 Eingaben in der Vollsuche mit aktiviertem Fallback, einen schnellen Wechsel zu einem Fehlercode, eine zu lange Anfrage und das erneute Starten aus dem Cache. Mit zusätzlichem `--live` läuft der Test gegen die veröffentlichte Website.

Der [Abschlussbericht](https://werzingerma.github.io/#suchprojekt) lädt die gespeicherten Listen erst beim Öffnen. Die produktive Suche verwendet `completeEmpty` aus dem Suchprojekt. Nur bei leerer Liste versucht sie eine zweite Schreibweise der gesamten Eingabe und zeigt sie an. Im Suchlabor bleiben die früheren Varianten zum Vergleich erhalten.

Artikel liegen unter content, der Projektplan in content/plan.yaml. Die Auswahl der Projekte und Notizen steht in src/app.html und src/main.ts. Keine vertraulichen Dokumente, Kundendaten oder Schlüssel einchecken.

Der [Retrieval-Versuch](https://werzingerma.github.io/#kandidaten) lädt beim Öffnen `candidates.json`. Die Datei entspricht `results/retrieval.json` im Suchprojekt. Ich kann die beiden Ausgangslisten und den Rang vor der Filterung prüfen. Die beiden zusätzlichen Vektorindizes bleiben im Suchprojekt. Wie bei den vorherigen Versuchen ist der Text aus `retrieval.md` vom Suchkorpus getrennt.
