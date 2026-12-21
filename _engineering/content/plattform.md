---
title: Wie dieses Portfolio funktioniert
section: Wissen
topic: Angular und GitHub Pages
summary: Wo die Texte herkommen und welche Rechnungen im Browser laufen.
---
Für eine Notiz will ich nur eine Markdown-Datei öffnen müssen. Beim Build liest ein kleines Node-Skript die Kapitel ein und prüft, ob die Verweise noch stimmen. Angular zeigt den Text an. Mit Strg + K suche ich über MiniSearch direkt im Browser.

## Zwei Arten von Versuchen

Wenn ich die [Lernrate](#n41) verschiebe, rechnet der Browser die zwölf Schritte neu aus. Für die [Supportsuche](#rag-lab) läuft dagegen vorher ein Python-Skript. Es speichert pro Frage nur die gefundene Quellen-ID. So kann ich im Browser bis zum einzelnen Fehler zurückgehen.

## Warum das Doppelkreuz in der Adresse steht

GitHub Pages liefert die Startseite aus. Den Teil hinter dem # liest die Angular-Anwendung. Das funktioniert auch beim Neuladen einer einzelnen Notiz. Alte Lesezeichen führen über kleine Weiterleitungsseiten ins Wiki.

Die Häkchen im Projektplan liegen im Browser. Auch die Auswertung einer eigenen Messdatei läuft lokal.

## Wie aus einzelnen Notizen ein Kapitel wird

Die Reihenfolge im Kapitel steht in `content/guides.yaml`. Die Nummer einer Notiz ist dabei ihre feste Adresse. So kann ich [Random Forest](#n28) später hinter einen anderen Abschnitt verschieben und die alten Links funktionieren weiterhin. Wer von der Suche kommt, landet beim Absatz. Über das Inhaltsverzeichnis geht es zum Anfang der Erklärung.

Der Test dazu vergleicht die Liste der Nummern aus den Markdown-Dateien mit denen aus dem Kapitel. Eine Nummer, die in zwei Abschnitten auftaucht, fällt genauso auf wie eine vergessene. Die eigenständigen Projekte und Labore bleiben über ihre Namen erreichbar.

Für den [Vergleich der Werkzeugaufrufe](#tools) liegen die Messergebnisse als JSON neben dem Python-Skript. Ein Test berechnet die Werte noch einmal. Wenn ich später einen Satz im Testhandbuch ändere, kann der Treffer derselbe bleiben und trotzdem die Größe der Rückgabe nicht mehr stimmen.

[Quellcode auf GitHub](https://github.com/werzingerma/werzingerma.github.io/tree/main/_engineering)
