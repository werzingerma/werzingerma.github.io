# Max Werzinger

[Portfolio](https://werzingerma.github.io/) · [Wissen](https://werzingerma.github.io/#wissen) · [Labor](https://werzingerma.github.io/#labor)

Die Startseite ist eine statische Angular-Anwendung in `_engineering`. Jekyll schließt die alten Archive aus. Die Einträge in `redirects/` führen alte Links ins Wiki. Dazu kommen weder ein Backend noch ein API-Key auf GitHub Pages.

## Lokal

Mit Node 22.15, Python ab 3.10 und Chrome im Ordner `_engineering` ausführen.

```sh
npm ci
npm start
```

Die lokale Angular-App läuft unter http://localhost:4200. Bei Änderungen am Markdown den Startbefehl neu ausführen. Für einen Test der vollständigen Website einschließlich der Weiterleitungen im Repository-Stamm mit installiertem Ruby und Bundler `bundle install` und `bundle exec jekyll serve --destination _engineering/dist/site` verwenden. Der alte Ordner `_site` ist noch versioniert, deshalb ein eigenes Ziel wählen.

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

`npm run pages` baut Angular, prüft die Notizen und Rechenbeispiele, startet die Browsertests und exportiert das geprüfte Bundle nach `assets/engineering/` und `_layouts/engineering.html`. Die Datei `_engineering/preview.html` ist die lokale Vorschau. Die erzeugten öffentlichen Dateien zusammen mit dem Quellcode committen. GitHub Pages veröffentlicht den Stand von main mit Jekyll. Der zusätzliche Workflow prüft Pull Requests und Pushes unabhängig vom Pages-Build. Nur synthetische oder ausdrücklich freigegebene Beispiele verwenden.
