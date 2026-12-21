---
title: Wann braucht meine Suche einen MCP-Adapter?
section: Wissen
topic: Beobachten · Dezember 2026
summary: Ein zweiter Client wäre für mich der Anlass, MCP auszuprobieren.
---
Für den Aufruf aus Angular komme ich mit einem HTTP-Endpunkt aus. Interessant wird MCP, wenn ich dieselben Handbücher aus einem Coding-Assistenten durchsuchen will.

Ich würde beide Zugänge auf denselben Spring-Service legen. Sonst muss ich die Kundentrennung zweimal nachziehen, sobald sich die Rechte ändern.

## Der Test dazu

Im [Suchversuch](#rag-lab) haben zwei Firmen verschiedene Anleitungen zum selben Fehlercode E17. Ich würde beide Fälle über die zwei Zugänge testen. Danach die Berechtigung entziehen und noch einmal fragen. Gerade beim zweiten Durchlauf könnte der Cache die alte Antwort liefern.

[Zur Supportsuche](#rag-lab)
