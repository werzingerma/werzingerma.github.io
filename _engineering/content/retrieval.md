---
title: Was macht eine gute RAG-Suche aus?
topic: AI Engineering
section: Wissen
summary: Mit drei Messwerten trennen wir Fehler in der Suche von Fehlern bei der Antwort.
---
Bei Retrieval-Augmented Generation sucht die Anwendung zuerst passende Textstellen. Das Sprachmodell bekommt anschließend die Frage und diese Auszüge. Wenn die richtige Passage fehlt, hilft ein flüssig formulierter Text kaum weiter.

## Drei getrennte Prüfungen

1. **Trefferquote unter den ersten drei Ergebnissen.** Betrachte nur Fragen mit einer bekannten Quelle. Steht die erwartete ID in der Trefferliste? Bei 12 Treffern für 16 lösbare Fragen ergibt das 75 Prozent.
2. **Fehlalarme.** Bei wie vielen unbeantwortbaren Fragen liefert das System trotzdem eine konkrete Antwort? Schreibe bei vier Fragen lieber „1 von 4“ als eine scheinbar präzise Prozentzahl.
3. **Belegbarkeit.** Lies die zitierte Passage. Unterstützt sie jede Aussage der Antwort? Eine gültige Quellen-ID allein reicht dafür nicht.

## Versuch mit Fehlercodes

Im Labor steht E17 für einen Fehlercode mit je einer eigenen Anleitung pro Firma. Als nächsten Schritt würde ich „E17“ mit exaktem Textabgleich und einmal mit Vektoren suchen. Probiere danach „Ich komme nach einer Pause nicht mehr rein“. Halte die Kundenauswahl konstant. Dokumentiere, welche Treffer sich ändern. So findest du heraus, wann beide Methoden einander ergänzen.

[Zur Suche im Labor](#rag-lab) · [Spring AI Referenz](https://docs.spring.io/spring-ai/reference/rag/index.html)
