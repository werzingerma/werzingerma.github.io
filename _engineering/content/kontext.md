---
title: Was nach einem langen Chat erhalten bleiben sollte
section: Best Practices
topic: Anthropic · 29.09.2025
summary: Eine kurze Übergabe für den nächsten Arbeitsschritt.
---
Nach einem langen Debugging-Lauf stehen im Verlauf oft dieselben Logs in fünf Fassungen. Die eine wichtige Beobachtung ist dazwischen leicht zu übersehen. Anthropic beschreibt unter anderem das Verdichten des Verlaufs und das getrennte Festhalten wichtiger Zwischenergebnisse.

## So würde ich eine Fehlersuche unterbrechen

> Der Fehler tritt beim zweiten Kontowechsel auf. Mit leerem Cache ist er weg. Die Abfrage selbst filtert korrekt. Als Nächstes den Schlüssel im Cache prüfen. Zum Nachstellen den Test aus der Notiz zur Kundentrennung verwenden.

Damit ist der nächste Schritt klar. Aus der Beobachtung ist aber noch keine bewiesene Ursache geworden. Die vollständige Ausgabe bleibt bei den Testartefakten. Bei Bedarf kann ich sie wieder öffnen.

[Zum Test der Kundentrennung](#mandanten)

## Originalartikel

[Effective context engineering for AI agents ↗](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
