# Angular-Portfolio

Die Startseite läuft als Angular-Anwendung im bestehenden Jekyll-Portfolio. Die bisherigen Links unter /notes/ und /projects/ bleiben erhalten.

## Aktualisieren

Im Ordner _engineering mit Node 22.15 oder neuer innerhalb der 22er-Reihe ausführen.

```sh
npm ci
npm run build
npm test
node scripts/jekyll.mjs
```

Der letzte Befehl erzeugt das Layout und die statischen Dateien unter assets/engineering. Diese zusammen mit den Quellen committen. GitHub Pages veröffentlicht anschließend über den bestehenden Jekyll-Build. Die Datei preview.html dient als lokale Offline-Vorschau.

Artikel liegen unter content, der Projektplan in content/plan.yaml. Die Auswahl der Projekte und Notizen steht in src/app.html und src/main.ts. Keine vertraulichen Dokumente, Kundendaten oder Schlüssel einchecken.
