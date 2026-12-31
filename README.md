# Max Werzinger

[Portfolio](https://werzingerma.github.io/) · [Projekte](https://werzingerma.github.io/#projekte) · [Engineering Atlas](https://werzingerma.github.io/#baum)

GitHub Pages veröffentlicht die statischen Dateien im Branch `main` mit Jekyll. Für die aktuelle Seite ist kein Angular-Build erforderlich. Die lokale Vorschau funktioniert direkt über `index.html`.

- `index.html` enthält das Portfolio und die Navigation.
- `site/catalog.js` enthält die acht Bereiche, Kapitel, Themen und Quellen. Die Reihenfolge der Themen bestimmt ihre Links. Neue Themen hinten anfügen, damit bestehende Links gültig bleiben.
- `site/articles.js` enthält die Artikel. Einen neuen Beitrag als Funktion ergänzen und unter seinem Link in `articles` eintragen. Das Thema erscheint anschließend automatisch als verfügbar. `site/atlas.js` verwaltet die Navigation und die Bibliotheken.
- In `site/sketches/` liegen die Architektur- und Ablaufdiagramme als SVGs mit eingebetteter Excalidraw-Szene. Zum Bearbeiten die SVG in [Excalidraw](https://excalidraw.com/) öffnen. Beim SVG-Export die Szene wieder einbetten, den Hintergrund `#101923` beibehalten und den Alternativtext im Artikel prüfen.
- `site/illustrations.js` zeichnet die Portfolio-Grafiken, `site/tree.js` den Skill Tree und die Kapitelbilder.
- `site/portfolio.css` und `site/atlas.css` gestalten die jeweilige Ansicht.

## Portfolio und Atlas testen

Im Projektstamm mit Node.js 26 ausführen.

```sh
npm ci --ignore-scripts
npx playwright install --only-shell chromium
npm test
```

`npm run test:examples` prüft die JavaScript-Beispiele unter `scripts/examples/`. `npm run test:site` öffnet die lokale `index.html` in Chromium und prüft das Portfolio, den Skill Tree, Suche, Bibliotheken, Artikel und Versuchsberichte bei 375, 1280 und 2560 Pixeln Breite. Wer bereits Chrome installiert hat, kann statt des Chromium-Downloads die Umgebungsvariable `CHROME_PATH` auf die Programmdatei setzen.

Das [Beispiel zum modularen Monolithen](scripts/examples/monolith) benötigt zusätzlich Java ab Version 17 und Maven 3.9. Der Workflow führt die Java-Tests separat aus.

```sh
mvn -f scripts/examples/monolith/pom.xml test
```

Für einen Test der veröffentlichten Seite genügt nach der Installation folgender Aufruf.

```sh
npm run test:site -- https://werzingerma.github.io/
```

[Portfolio tests](.github/workflows/portfolio.yml) läuft bei Pushes und Pull Requests sowie auf manuellen Aufruf. Der Workflow baut die Seite mit der Jekyll-Action von GitHub Pages im separaten Ordner `_ci_site`. Er vergleicht die statischen Dateien mit den Quellen, prüft die Ausschlüsse aus `_config.yml` und führt den Browsertest auf dem Build aus. GitHub Pages veröffentlicht `main` weiterhin unabhängig von diesem Testlauf.

[Angular archive](.github/workflows/angular-archive.yml) prüft die frühere Version nur bei Änderungen unter `_engineering/`, `assets/engineering/` oder an `_layouts/engineering.html` sowie auf manuellen Aufruf. Die archivierte App ist vom aktuellen Pages-Build ausgeschlossen.

---

## Archiv der früheren Angular-Seite

Die folgenden Hinweise gelten ausschließlich für die archivierte Version.

Die Startseite ist eine statische Angular-Anwendung in `_engineering`. Jekyll schließt die alten Archive aus. Die Einträge in `redirects/` führen alte Links ins Wiki. Dazu kommen weder ein Backend noch ein API-Key auf GitHub Pages.

## Lokal

Mit Node 22.15, Python ab 3.10 und Chrome im Ordner `_engineering` ausführen.

```sh
npm ci
npm start
```

Die lokale Angular-App läuft unter http://localhost:4200. Bei Änderungen am Markdown den Startbefehl neu ausführen. Für einen Test der vollständigen Website einschließlich der Weiterleitungen im Repository-Stamm mit installiertem Ruby und Bundler `bundle install` und `bundle exec jekyll serve --destination _engineering/dist/site` verwenden. Der alte Ordner `_site` ist noch versioniert, deshalb ein eigenes Ziel wählen.

## Suche

Bei „Lernarte“ hilft mir schon die Tippfehlerkorrektur. Schwieriger ist „Warum ist mein Modell nur auf den Trainingsdaten gut?“. Der erste Worttreffer enthält „Modell“ und „gut“. Für die eigentliche Frage fehlt mir aber der Begriff Overfitting.

Auf der Startseite, in den Kapitelfiltern und in der [Suche](https://werzingerma.github.io/#suche) kann ich dafür die **Semantische Suche** einschalten. Das erste Laden kostet rund 330 MB für EmbeddingGemma von Hugging Face und weitere 14 MB für den Suchindex und die Laufzeit von GitHub Pages. Die Suchtexte verarbeitet ein Web Worker auf meinem Gerät. Der Browser speichert nach Möglichkeit die drei Modelldateien. Ausschalten beendet den Worker. Über „Modelldaten löschen“ kann ich auch den Speicher wieder freigeben.

Wenn die Wortsuche schon alle Begriffe im ersten Treffer findet, darf ich mir die Modellrechnung sparen. Sonst warte ich nach dem letzten Tastendruck 350 ms und vergleiche die Frage mit den gespeicherten Abschnitten. Ab einer Kosinusähnlichkeit von 0,422 rückt ein Modelltreffer nach vorne. Bei „E17“ bleibe ich bei der Wortsuche. [Wie ich die Regeln ausgewählt habe](https://github.com/werzingerma/wiki-search#phase-04).

Im [Suchlabor](https://werzingerma.github.io/#suchlabor) kann ich die vier Verfahren nebeneinander ausprobieren. Für die 100 Entwicklungsfragen sind die Modellwerte schon berechnet. Wenn ich eine eigene Frage eingebe, kann ich EmbeddingGemma dazuschalten. Der Regler im Labor ändert nur den Vergleich, die normale Wiki-Suche behält ihre Schwelle.

Im [Projektbericht](https://werzingerma.github.io/#wiki-search) stehen die Ergebnisse des Abschlusstests. Alle 50 Fragen lassen sich einzeln ansehen. Die Ranglisten bleiben fest, auch wenn ich im Suchlabor eine andere Schwelle einstelle.

## Notizen und Labs

Die Kapitel liegen unter `_engineering/content/wissen`. Die erste Zeile ist die Kapitelüberschrift. Jede Notiz beginnt mit einer Überschrift der Form `## 41 I Learning Rate, Warm-up und Schedules`. Die Nummer ist Teil der URL und bleibt beim Umsortieren gleich. D steht für Notiz, I für interaktives Beispiel, E für Versuchsidee und L für einen Laborversuch und P für Projekt. Projekt-IDs und Titel sind in `scripts/content.mjs` hinterlegt. Längere Artikel mit YAML-Kopf und die Best Practices mit ihren Originalquellen liegen direkt in `content/`.

Die Regler und Rechenfunktionen liegen in `src/math.ts`, die Ansicht in `src/playground.ts`. Die Oberfläche zeigt die Aufgaben jeweils an den passenden Notizen. Bei neuen Einträgen die erwartete Anzahl in beiden Tests aktualisieren.

## Messungen

```sh
cd _engineering
python experiments/retrieval.py
python -m unittest discover -s experiments
npm run pages
```

Der erste Befehl nach dem Verzeichniswechsel schreibt `experiments/report.json` aus den 20 Entwicklungsfragen. Die fünf Abschlussfragen gehören nicht in die Modellwahl. Das optionale Skript `experiments/llm_bench.py` spricht ausschließlich den lokalen Ollama-Dienst an. Für den Vergleich zwei vorhandene Modellnamen aus `ollama list` einsetzen.

```sh
python experiments/llm_bench.py modell-q4 modell-q8 --repeat 3 --out messung.json
```

In der Projektansicht „Lokale LLMs vergleichen“ die JSON-Datei auswählen. Der Browser wertet sie lokal aus. Das Python-Testmodul prüft den Aufruf mit einem simulierten Dienst.

## Veröffentlichen

`npm run pages` baut Angular, prüft die Notizen und Rechenbeispiele, startet die Browsertests und exportiert das geprüfte Bundle nach `assets/engineering/` und `_layouts/engineering.html`. Die Datei `_engineering/preview.html` ist die lokale Vorschau. Bei Änderungen am Archiv die erzeugten Dateien zusammen mit dem Quellcode committen. Nur synthetische oder ausdrücklich freigegebene Beispiele verwenden.
