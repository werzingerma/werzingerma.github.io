---
title: Alte und neue API mit denselben Anfragen prüfen
section: Best Practices
topic: Anthropic · 25.11.2026
summary: Was ein grüner Testlauf bei einer Migration noch offenlässt.
---
Beim Umstieg der Messages API von Python auf Rust hatte Anthropic ein Problem. Viele Tests waren an die alte Implementierung gekoppelt. Selbst sehr viele bestandene Tests sagten wenig darüber aus, ob beide Dienste im Betrieb dasselbe taten. Das Team nutzte deshalb das laufende System selbst als Vergleich.

## Was ich für einen Umbau übernehmen würde

Für eine neue Ticketsuche speichere ich einen Satz künstlicher Anfragen und schicke ihn an beide Versionen. Neben dem HTTP-Status vergleiche ich die Reihenfolge der Quellen, leere Trefferlisten und die Daten, die beim nächsten Dienst ankommen. Bei zwei gleich guten Treffern kann schon eine andere Sortierung die erste Antwort ändern.

Ein Unterschied ist erst einmal eine offene Frage. Wenn der alte Dienst unberechtigte Treffer ausgibt, soll die neue Version genau davon abweichen. Für schreibende Anfragen würde ich ausschließlich isolierte Testdaten und simulierte Folgedienste verwenden.

## Eine Abweichung, die im Browser kaum auffällt

Ich nehme die beiden Handbücher aus dem [Suchversuch](#rag-lab). Die Firma Nord hat zwei Einträge, die für eine Frage nach einem Export und einer Rechnung interessant sind. Nord-2 beschreibt den CSV-Export, Nord-4 den Ablageort der Rechnung. Angenommen, beide Dienste finden dieselben beiden Texte. Die Protokolle könnten dann so aussehen.

```text
Anfrage   „Kann ich meine Rechnung als CSV exportieren?“
Alt       200   [Nord-2, Nord-4]
Neu       200   [Nord-4, Nord-2]
```

Wer die Trefferlisten zum Vergleichen erst alphabetisch sortiert, bekommt zweimal dasselbe Ergebnis. Die Seite könnte sogar gleich aussehen, wenn sie alle Treffer mit Titel anzeigt. Mein nachgelagerter Dienst benutzt aber nur den ersten Ausschnitt. Damit ändert sich der Text, den das Modell zu sehen bekommt.

Und noch etwas fällt auf. Keiner der beiden Einträge sagt, dass man eine Rechnung als CSV exportieren kann. Eine solche Antwort wäre mit beiden Reihenfolgen falsch. Der Vergleich mit dem alten Dienst und der fachliche Test beantworten zwei verschiedene Fragen.

## Welche Unterschiede dürfen verschwinden?

Für den ersten Durchlauf lege ich mir eine kleine Liste an. Die muss vor dem Vergleich fertig sein. Hinterher kann man erstaunlich viele Unterschiede für unwichtig erklären, wenn nur noch ein paar rote Zeilen übrig sind.

| Feld | Meine Regel für diese Suche |
| --- | --- |
| Anfrage-ID | Darf sich ändern. Beide IDs bleiben im Testprotokoll. |
| Quellen | Reihenfolge behalten und auf fremde Quellen prüfen. |
| Erstellungszeit | Nur das Format prüfen, wenn der Wert beim Aufruf entsteht. |
| Freigabezeit | Exakt vergleichen. Sie entscheidet, welche Fassung schon sichtbar ist. |

Gerade die beiden Zeitangaben hätte ich beim ersten Entwurf wahrscheinlich zusammen entfernt. Dabei genügt eine um eine Stunde verschobene Freigabe, um die Anleitung zu früh anzuzeigen. Für diesen Test gebe ich beiden Diensten dieselbe Uhrzeit vor und lege eine Veröffentlichung knapp nach diesem Zeitpunkt an.

## Was passiert bei einem Schreibzugriff?

Eine Suche liest normalerweise nur. Schon ein Klick auf „Treffer hilfreich“ verändert aber die Statistik. Schicke ich den Klick beim Vergleich an beide Systeme und beide schreiben in dieselbe Datenbank, habe ich den Zähler selbst verfälscht.

Ich würde für einen solchen Test zwei Kopien desselben kleinen Ausgangsbestands anlegen. Ein Testdienst nimmt die Ereignisse entgegen und speichert sie getrennt nach Variante. Dann kann ich prüfen, welche Nachricht ausgelöst worden wäre. Einen echten Empfänger braucht der Versuch dafür nicht.

## Aus einem Unterschied wird ein Test

Bei der vertauschten Trefferliste muss ich mich entscheiden. Gibt es eine fachliche Regel für Gleichstände? Falls ja, halte ich sie zusammen mit der Anfrage fest. Falls mehrere Reihenfolgen erlaubt sind, muss ich den Verbraucher ändern, der nur den ersten Eintrag benutzt. Den Unterschied einfach aus der Vergleichsfunktion zu entfernen, würde den Fehler verstecken.

Für die Frage nach dem CSV-Export der Rechnung bleibt ein eigener Test übrig. Er soll auch nach dem Abschalten des alten Dienstes noch laufen und prüfen, dass die Antwort auf den fehlenden Beleg hinweist. Damit habe ich am Ende einen Test, der den nächsten Umbau überlebt.

[Mehr zu Regressionstests](#n76)

## Originalartikel

[Migrating our Messages API to Rust ↗](https://www.anthropic.com/research/migrating-api-to-rust)
