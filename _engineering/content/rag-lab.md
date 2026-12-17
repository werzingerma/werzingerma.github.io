---
title: Supportsuche mit RAG
section: Projekt
topic: Spring AI · Angular · PostgreSQL
summary: Ein Praxisprojekt in acht Etappen. Wie findet ein Assistent bei identischen Fehlercodes die richtige Anleitung?
---
## Der erste Test dauert etwa eine Stunde

Zwei Kunden melden denselben Fehler E17. Bei Nord ist die Sitzung abgelaufen. Bei Süd ist der Export gesperrt. Die Frage allein reicht also nicht aus. Importiere die acht fiktiven Anleitungen aus der JSON-Datei in einen Spring-Test und prüfe beide Kunden getrennt.

**Nur documents wird indexiert.** Die 20 Einträge in dev enthalten Fragen und Sollwerte für die Entwicklung. Die fünf Fälle in holdout bleiben bis zur Abschlussprüfung unberührt. Ein leerer Sollwert (null) bedeutet, dass es keine belastbare Quelle gibt.

Beginne mit einer einfachen Textsuche. Die [Notiz zur Kundentrennung](#mandanten) beschreibt den ersten Test. Später vergleichst du die Ergebnisse mit einer [semantischen Suche](#retrieval).
