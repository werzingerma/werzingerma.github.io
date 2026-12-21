---
title: Was macht eine gute RAG-Suche aus?
topic: AI Engineering
section: Wissen
summary: Mit drei Messwerten trenne ich Fehler in der Suche von Fehlern bei der Antwort.
---
Bei Retrieval-Augmented Generation sucht die Anwendung zuerst passende Textstellen. Das Sprachmodell bekommt anschließend die Frage und diese Auszüge. Wenn die richtige Passage fehlt, hilft ein flüssig formulierter Text kaum weiter.

## Drei getrennte Prüfungen

1. **Trefferquote unter den ersten drei Ergebnissen.** Betrachte nur Fragen mit einer bekannten Quelle. Steht die erwartete ID in der Trefferliste? Bei 12 Treffern für 16 lösbare Fragen ergibt das 75 Prozent.
2. **Fehlalarme.** Bei wie vielen unbeantwortbaren Fragen liefert das System trotzdem eine konkrete Antwort? Schreibe bei vier Fragen lieber „1 von 4“ als eine scheinbar präzise Prozentzahl.
3. **Belegbarkeit.** Lies die zitierte Passage. Unterstützt sie jede Aussage der Antwort? Eine gültige Quellen-ID allein reicht dafür nicht.

## Versuch mit Fehlercodes

Im Labor steht E17 für einen Fehlercode mit je einer eigenen Anleitung pro Firma. Als nächsten Schritt würde ich „E17“ mit exaktem Textabgleich und einmal mit Vektoren suchen. Probiere danach „Ich komme nach einer Pause nicht mehr rein“. Halte die Kundenauswahl konstant. Dokumentiere, welche Treffer sich ändern. So findest du heraus, wann beide Methoden einander ergänzen.

## Was der erste Treffer verdeckt

Angenommen, die Quelle für eine Frage liegt in Variante A auf Platz eins und in Variante B auf Platz drei. Bei der Trefferquote unter den ersten drei sieht das wie ein Gleichstand aus. Wenn meine Anwendung nur einen Abschnitt weitergibt, bekommt das Modell bei B die richtige Stelle nie zu sehen.

Darum würde ich im Protokoll die vollständige Reihenfolge der ersten drei IDs aufheben. Dann kann ich später die Grenze ändern und dieselbe Messung noch einmal auswerten. Ein gespeichertes Häkchen für „gefunden“ reicht dafür nicht.

| Frage | Beobachtung | Nächster Schritt |
| --- | --- | --- |
| E17 bei Nord | Nord-1 fehlt bereits in der Suche. | Kundenauswahl und Suchbegriffe prüfen. |
| E17 bei Nord | Nord-1 steht auf Platz drei, nur Platz eins geht ans Modell. | Sortierung oder Anzahl der Ausschnitte untersuchen. |
| E17 bei Nord | Nord-1 kommt an, die Antwort empfiehlt trotzdem eine Exportfreigabe. | Die tatsächlich übergebene Frage und die Antwort prüfen. |

## Wenn eine richtige Quelle nicht reicht

„Wo liegen meine Rechnungen und bis wann erreiche ich jemanden?“ Für die Firma Nord brauche ich Nord-4 und Nord-3. Das bisherige Datenformat im Labor sieht pro Frage genau eine erwartete ID vor. Ich kann diese neue Frage also nicht einfach als weitere Zeile mit Nord-4 aufnehmen. Eine Suche, die den zweiten Teil immer verpasst, würde dafür einen vollen Punkt bekommen.

Für den nächsten Versuch würde ich je Teilfrage die zulässigen Quellen aufschreiben und festhalten, welche Teilfragen abgedeckt sind. Enthalten zwei Anleitungen dieselben Öffnungszeiten, genügt eine von beiden. Enthalten sie verschiedene Uhrzeiten, muss ich vor der Bewertung klären, welche Fassung gilt. An dieser Stelle wird die Pflege der Testdaten schnell mehr Arbeit als der eigentliche Aufruf.

[Zur Suche im Labor](#rag-lab) · [Spring AI Referenz](https://docs.spring.io/spring-ai/reference/rag/index.html)
