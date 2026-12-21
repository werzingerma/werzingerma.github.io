---
title: Ein Fehlercode, zwei Kunden
section: Wissen
topic: Architektur
summary: Wie ein Integrationstest zeigt, ob die Suche Kundendaten sauber trennt.
---
## Das Problem

Im [Suchversuch](#rag-lab) stehen Nord und Süd für zwei erfundene Firmen. Beide haben eine eigene Anleitung zum Fehlercode E17. Nord-1 ist die Dokumentnummer des ersten Eintrags von Nord. Wenn eine globale Suche zuerst einen Treffer wählt und die Anwendung danach nach Kunde filtert, verschwindet womöglich die richtige Anleitung. Ein fremder Text könnte bereits im Modellkontext gelandet sein.

## Der Test

Verwende zwei Testidentitäten. Der Server bestimmt den erlaubten Datenbestand aus dem authentifizierten Kontext. Eine Kundenkennung aus dem Fragefeld darf diesen Bereich nicht erweitern.

```java
// Beispiel mit einer Testidentität und AssertJ
var hits = search.as(nordUser).find("Was bedeutet E17?");
assertThat(hits).extracting(Hit::source)
    .contains("Nord-1")
    .allMatch(id -> id.startsWith("Nord-"));
```

Wiederhole den Test für Süd und ohne Berechtigung. Prüfe mit einem simulierten Modell zusätzlich, welche Textstellen die Anwendung tatsächlich übermittelt. Auch ein Cache muss den Berechtigungskontext berücksichtigen. Teste deshalb unmittelbar nacheinander dieselbe Frage mit beiden Identitäten.

[Testdaten im Labor öffnen](#rag-lab)
