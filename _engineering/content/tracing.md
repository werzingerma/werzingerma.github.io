---
title: Wo bleibt die Antwortzeit?
section: Wissen
topic: DevOps
summary: Ein Timeout-Experiment mit Spring, OpenTelemetry und einer absichtlich langsamen Modellantwort.
---
## Eine Anfrage, drei Zeitspannen

Ein Trace verbindet die Arbeitsschritte einer Anfrage. Lege unter dem HTTP-Aufruf drei Spans für die Berechnung des Fragevektors, die Datenbanksuche und den Modellaufruf an. Für den Versuch genügen Dauer, Status und Modellversion.

## Ausfall simulieren

Ersetze das Modell in der Testumgebung durch einen Stub. Antworte zuerst nach 100 Millisekunden und dann nach fünf Sekunden. Setze das Zeitlimit der Anwendung für die Generierung auf zwei Sekunden. Die Suche läuft in beiden Versuchen unverändert.

- Bleibt die Datenbankdauer annähernd gleich?
- Wird die laufende Generierung beim Timeout abgebrochen?
- Zeigt Angular noch die gefundenen Quellen und eine verständliche Meldung?

Vergleiche die Laufzeiten im Trace. Wenn die Anfrage trotz Timeout erst nach fünf Sekunden endet, suche nach Wiederholungsversuchen oder blockierenden Aufrufen. Verzichte in den Spans auf Kundentexte und vollständige Prompts.

[Zum Versuchsplan](#rag-lab)
