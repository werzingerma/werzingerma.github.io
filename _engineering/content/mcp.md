---
title: Wann braucht meine Suche einen MCP-Adapter?
section: Wissen
topic: Schnittstellen und Agenten
summary: Ein zweiter Client wäre für mich der Anlass, MCP auszuprobieren.
---
Für den Aufruf aus Angular komme ich mit einem HTTP-Endpunkt aus. Interessant wird MCP, wenn ich dieselben Handbücher aus einem Coding-Assistenten durchsuchen will.

Ich würde beide Zugänge auf denselben Spring-Service legen. Sonst muss ich die Kundentrennung zweimal nachziehen, sobald sich die Rechte ändern.

## Der Test dazu

Im [Suchversuch](#rag-lab) haben zwei Firmen verschiedene Anleitungen zum selben Fehlercode E17. Ich würde beide Fälle über die zwei Zugänge testen. Danach die Berechtigung entziehen und noch einmal fragen. Gerade beim zweiten Durchlauf könnte der Cache die alte Antwort liefern.

## Was der Adapter eigentlich übersetzt

MCP steht für Model Context Protocol. In diesem Beispiel stellt ein Server eine Suchfunktion als Werkzeug bereit. Ein Client kann erfahren, wie die Funktion heißt und welche Eingabe sie erwartet. Die Frage kommt anschließend als Argument des Werkzeugaufrufs beim Server an.

Für meine Suche sähe die Aufteilung ungefähr so aus. Die Namen stehen für Teile der Beispielanwendung.

```text
Angular          → HTTP-Controller ─┐
                                    ├→ Handbuchsuche → erlaubte Texte
Coding-Assistent → MCP-Adapter ─────┘
```

Die Handbuchsuche erwartet eine bereits geprüfte Identität und die Frage. Der Controller und der Adapter sind dafür verantwortlich, aus ihrem jeweiligen Zugang einen gültigen Aufruf zu machen. Beide geben dieselben Quellen-IDs zurück. Das Frontend kann daraus einen Link bauen, der Assistent bekommt zusätzlich den passenden Ausschnitt.

## Warum ich die Antworten getrennt prüfe

Wenn die Suche keinen Treffer hat, zeigt das Frontend eine leere Liste mit einem Hinweis an. Der Assistent braucht ebenfalls eine eindeutige Rückmeldung. Bei einem Verbindungsfehler wäre dieselbe leere Liste irreführend. In dem Fall ist immer noch offen, ob das Handbuch eine Antwort enthält.

Ich würde drei Fälle in einem gemeinsamen Testdatensatz festhalten. E17 liefert eine Quelle, die Preisfrage liefert keine und ein abgeschalteter Suchdienst liefert einen Fehler. Die Darstellung darf je nach Client anders aussehen. Die Entscheidung, welcher der drei Fälle vorliegt, muss übereinstimmen.

Ein vierter Test kommt dazu, sobald der Assistent mehrere Dinge hintereinander tun darf. Eine gefundene Anleitung kann zum Beispiel empfehlen, eine Exportfreigabe anzufordern. Die Suche hat ihre Aufgabe mit dem Textfund erledigt. Eine Anfrage an ein anderes Team wäre eine eigene Aktion mit eigenen Rechten.

Solange es nur das Formular im Browser gibt, könnte ich den gesamten Ablauf mit einem Controller testen. Erst mit dem zweiten Zugang kann ich prüfen, ob der zusätzliche Adapter mir wirklich Arbeit spart. Welche Daten ich für das Werkzeug auswählen würde, habe ich im [Vergleich der Rückgaben](#tools) ausprobiert.

[Zur Supportsuche](#rag-lab)
