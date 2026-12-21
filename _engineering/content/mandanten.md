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

## Erst filtern oder erst sortieren?

Bei E17 bekommen die beiden passenden Handbucheinträge in einer einfachen Wortsuche denselben Wert. Angenommen, Nord-1 steht bei Gleichstand zuerst. Ein Mitarbeiter von Süd stellt die Frage und die Anwendung fordert nur den besten Treffer an.

| Reihenfolge | Ergebnis für Süd |
| --- | --- |
| Alle durchsuchen, einen Treffer nehmen, dann filtern | Nord-1 wird entfernt. Die Liste ist leer. |
| Erst auf Süd einschränken, dann den besten Treffer nehmen | Süd-1 bleibt übrig. |

Im ersten Fall könnte ein Test auf verbotene Quellen sogar grün sein. Es ist ja kein fremder Eintrag mehr in der Liste. Genau deshalb prüft das Beispiel oben beides. Die eigene Anleitung muss vorhanden sein und jede gelieferte ID muss zum erlaubten Bestand gehören.

Für die Testdaten funktioniert der Namensanfang der ID als einfache Kontrolle. In einer echten Anwendung würde ich die Zuordnung unabhängig nachschlagen. Eine Zeichenfolge im Dokumentnamen ist kein Nachweis für eine Berechtigung.

## Der alte Tab ist noch offen

Beim Kontowechsel gibt es einen zweiten Fehler, den der reine Servicetest übersieht. Ich starte die Anfrage als Nord und halte die Antwort im Test zurück. Dann wechsle ich im Browser zu Süd und lasse die alte Antwort ankommen. Die Suche konnte beim Start korrekt berechtigt sein. Trotzdem darf der bereits gewechselte Bildschirm den alten Text nicht übernehmen.

Ich würde den Versuch einmal mit einem leeren und einmal mit einem gefüllten Cache wiederholen. Erscheint die falsche Anleitung nur im zweiten Lauf, prüfe ich zuerst, welcher Schlüssel für die zwischengespeicherte Antwort verwendet wurde. Kommt sie in beiden Läufen an, sehe ich mir die Zuordnung der Antwort zur aktiven Sitzung an.

Wie ich diese Beobachtung für den nächsten Tag festhalten würde, steht in der [Notiz zur Übergabe](#kontext).

[Testdaten im Labor öffnen](#rag-lab)
