---
title: Werkzeuge nach der Aufgabe benennen
section: Best Practices
topic: Anthropic · 11.09.2025
summary: Wie eine Suchfunktion weniger unnötige Werkzeugaufrufe verursacht.
---
Um ein Handbuch zu finden, könnte ein Agent zuerst alle Dokumente auflisten, jede ID einzeln laden und die Texte selbst durchsuchen. Das funktioniert bei acht Seiten und wird bei achttausend schnell unhandlich.

Anthropic beschreibt, wie die Auswahl der Funktionen und die Form ihrer Rückgaben den Umgang eines Agenten mit Werkzeugen beeinflussen. Eine einzelne Suche, die bereits sinnvolle Treffer zurückgibt, spart Umwege.

## Was meine Funktion liefern soll

`search_manuals(query)` bekommt ein paar Suchwörter. Sie liefert Titel, kurze Fundstelle und Quellen-ID. Braucht der Agent den ganzen Abschnitt, kann er ihn über die ID nachladen. Der erlaubte Dokumentbestand ergibt sich aus der Sitzung.

Für den Vergleich zähle ich pro gelöster Frage die Aufrufe und die zurückgegebenen Textmengen. Schafft der Agent dieselbe Aufgabe zuverlässiger, ist das aussagekräftiger als ein besonders kurzer Funktionsname.

[Zur Einbindung von Werkzeugen](#n71)

## Originalartikel

[Writing effective tools for AI agents ↗](https://www.anthropic.com/engineering/writing-tools-for-agents)
