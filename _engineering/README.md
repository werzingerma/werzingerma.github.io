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

## Im Browser prüfen

Nach `npm run build` vergleicht `npm run test:search` die ersten Treffer für alle 100 Entwicklungsfragen in beiden Ansichten. Der Test blockiert den Modellabruf und prüft, dass die Wortsuche weiterläuft. Er ist auch Teil von `npm run pages`.

Mit `npm run test:search -- --model` lade ich das echte Modell in ein frisches Chrome-Profil. Dabei prüfe ich die Ranglisten der 39 Fallback-Fragen, einen schnellen Wechsel zu einem Fehlercode, eine zu lange Anfrage und das erneute Starten aus dem Cache. Mit zusätzlichem `--live` läuft der Test gegen die veröffentlichte Website.

Artikel liegen unter content, der Projektplan in content/plan.yaml. Die Auswahl der Projekte und Notizen steht in src/app.html und src/main.ts. Keine vertraulichen Dokumente, Kundendaten oder Schlüssel einchecken.
