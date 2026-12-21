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

## Was die drei Balken bedeuten

Für die Auswertung denke ich mir eine Anfrage mit diesen Zeiten aus. Alle Angaben sind Millisekunden ab dem Eingang am Server.

| Schritt | Start bis Ende |
| --- | --- |
| Fragevektor berechnen | 10 bis 90 |
| Textstellen suchen | 90 bis 140 |
| Auf das Modell warten | 140 bis 2.140 |
| Antwort ausliefern | 2.140 bis 2.160 |

Die Anwendung hat hier das Zeitlimit von zwei Sekunden eingehalten und trotzdem länger als zwei Sekunden gebraucht. Der Timer startet erst beim Modellaufruf. Möchte ich die gesamte Anfrage begrenzen, muss ich die verstrichene Zeit von der verfügbaren Wartezeit abziehen. Auch das Ausliefern der Fehlermeldung braucht noch ein bisschen Zeit.

Beim Lesen von Traces addiere ich die Balken nur dann, wenn die Schritte wirklich nacheinander laufen. Zwei parallele Aufrufe von jeweils 100 Millisekunden können nach etwa 100 Millisekunden fertig sein. Der übergeordnete HTTP-Aufruf enthält beide bereits.

## Die zweite Anfrage gleich hinterherschicken

Nach einem Timeout kann der Browser schon wieder bereit sein, während der simulierte Modelldienst noch am ersten Auftrag arbeitet. Um das sichtbar zu machen, gebe ich dem Stub genau einen freien Platz und schicke direkt nach der Fehlermeldung eine zweite Anfrage.

Wenn die zweite Anfrage warten muss, schaue ich auf den Zeitpunkt, an dem der Stub den ersten Auftrag beendet hat. Hat der Client nur aufgehört zu warten? Hat der Server vom Abbruch erfahren? Erst die Kombination aus beiden Protokollen erklärt, warum sich die Anwendung nach einigen langsamen Aufrufen immer weiter aufstaut.

Ich würde denselben Versuch noch einmal mit ausgeschalteten Wiederholungen starten. Taucht der zweite Aufruf dann plötzlich sofort auf, hat die Anwendung möglicherweise selbst noch einen Versuch dazwischengeschoben.

[Zum Versuchsplan](#rag-lab)
