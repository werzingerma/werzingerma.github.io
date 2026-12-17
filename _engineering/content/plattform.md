---
title: Wie dieses Portfolio funktioniert
section: Projekt
topic: Angular · Markdown · GitHub Pages
summary: Vom Markdown-Dokument zur durchsuchbaren Seite ohne laufenden Anwendungsserver.
---
## Eine Website mit zwei Aufgaben

Das Portfolio soll Projekte zeigen. Gleichzeitig möchte ich technische Entscheidungen später wiederfinden. Suche einmal über **Strg + K** nach „Timeout“. Die Suche läuft direkt im Browser und berücksichtigt auch den Text der Notizen.

## Was beim Build passiert

Ein Node-Skript liest den YAML-Kopf und die Markdown-Inhalte, prüft die Pflichtfelder und erzeugt ein TypeScript-Modul. Angular bündelt die Daten mit der Anwendung. Beim Start erstellt MiniSearch daraus einen Suchindex. Das hat einen Preis. Jede weitere Notiz vergrößert den ersten Download. Wenn der Bestand wächst, kann die Suche einen separaten Index nachladen.

## Warum zwei Systeme?

GitHub Pages liefert weiterhin die älteren Projektberichte und Notizen unter ihren bisherigen Adressen aus. Die Angular-Oberfläche nutzt Hash-Links. Dadurch lässt sich ein [Projektplan](#rag-lab) direkt aufrufen, ohne eine serverseitige Weiterleitung einzurichten.

## Welche Daten bleiben lokal?

Die Häkchen im Projektplan liegen im Browser. Ein anderes Gerät sieht sie nicht. Die Release-Abfrage im [Tech Radar](#radar) kontaktiert GitHub erst nach einem Klick. Private Dokumente gehören nicht in die öffentliche Wissensbasis.
