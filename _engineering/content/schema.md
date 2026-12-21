---
title: Strukturierte Antworten im Backend prüfen
section: Best Practices
topic: OpenAI · 06.08.2024
summary: Eine gültige JSON-Struktur kann immer noch die falsche Quelle enthalten.
---
Eine Suchfunktion erwartet genau eine Quellen-ID. Die Antwort „Das steht in Dokument 17“ ist für mich verständlich. Im Backend müsste ich erst erraten, welcher Teil davon die ID ist.

OpenAI hat mit Structured Outputs eine Möglichkeit beschrieben, Antworten an ein JSON-Schema zu binden. Bei einer vollständig erzeugten regulären Antwort kann die Anwendung dadurch mit festen Feldern arbeiten. Ablehnungen und abgebrochene Ausgaben brauchen eigene Behandlung.

## Was nach der Strukturprüfung bleibt

Ich erlaube als Wert eine ID oder null, falls die vorhandenen Dokumente nicht ausreichen. Dann prüfe ich die ID gegen die Treffer dieser Anfrage. Zuletzt schaue ich, ob der zitierte Abschnitt die Aussage tatsächlich stützt. Drei verschiedene Fehler mit drei unterschiedlichen Reaktionen.

[Zum Test mit ungültigen IDs](#n66)

## Originalartikel

[Introducing Structured Outputs in the API ↗](https://openai.com/index/introducing-structured-outputs-in-the-api/)
