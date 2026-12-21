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

## Welche Information geht beim Kürzen verloren?

Ich nehme dafür zwei Testkonten. Nord und Süd sind erfundene Firmen mit je einem eigenen Handbuch. In beiden steht etwas zum Fehler E17. Bei Nord ist die Sitzung abgelaufen, bei Süd fehlt die Freigabe für den Export. Eine kurze Zusammenfassung wie „E17 liefert die falsche Anleitung“ lässt genau die Information weg, mit der ich den Fehler reproduzieren könnte.

Hier ist ein möglicher Verlauf. Die Zeilen sind ein Beispiel für einen Test, keine Aufzeichnung aus einem Kundensystem.

| Aufruf in derselben Sitzung | Erwartet | Im Fehlerfall |
| --- | --- | --- |
| Nord fragt nach E17 | Nord-1 | Nord-1 |
| Wechsel zu Süd, Frage nach einer Rechnung | Süd-4 | Süd-4 |
| Zurück zu Nord, dieselbe Rechnungsfrage | Nord-4 | Süd-4 |

Die erste und die dritte Anfrage kommen vom selben Konto. Trotzdem ist die zweite Anfrage für die Fehlersuche entscheidend. Lasse ich sie weg, hat der Test keine Gelegenheit, eine Antwort von Süd zwischenzuspeichern.

## Die Vermutung widerlegen

Beim erneuten Lesen fällt mir an meiner Übergabe oben etwas auf. „Die Abfrage selbst filtert korrekt“ klingt sehr endgültig. Vielleicht habe ich nur eine einzelne SQL-Abfrage geprüft. Die Anwendung könnte beim zweiten Aufruf eine andere Abfrage verwenden oder die Datenbank überhaupt nicht erreichen.

Deshalb ergänze ich einen Vergleich. Ich wiederhole den Ablauf mit vertauschten Konten und protokolliere für jeden Schritt, ob die Suche ausgeführt wurde. Wenn beim letzten Schritt die Suche ausbleibt und jeweils die Antwort des vorigen Kontos erscheint, lohnt sich der Blick auf den Cache. Wird dagegen die richtige Quelle vom Server zurückgegeben, sehe ich mir zuerst den Zustand im Browser an.

In eine Übergabe schreibe ich jetzt lieber die überprüfbare Beobachtung.

```text
Reihenfolge beibehalten, zwischen den Schritten nicht neu laden.
Nord E17 → Süd Rechnung → Nord Rechnung.
Schritt 3 zeigt Süd-4. Nach Leeren des Caches erscheint Nord-4.
Offen ist, ob der Server in Schritt 3 überhaupt gesucht hat.
Nächster Versuch mit vertauschten Konten und Zähler am Suchdienst.
```

## Wo ich die Details aufhebe

Die Abfolge gehört langfristig in einen Integrationstest. Ist der Fehler behoben, will ich sie bei einer Änderung am Cache wieder ausführen können. Ausführliche Testausgaben brauche ich nur, solange ich die Ursache suche. In der Übergabe reicht mir ein Verweis auf den zugehörigen Lauf samt Stand des Codes.

Zum Schluss probiere ich aus, ob der Text ohne den ursprünglichen Chat funktioniert. Könnte ich morgen die drei Anfragen in der richtigen Reihenfolge stellen? Wüsste ich, welches Ergebnis meine Vermutung widerlegt? Sobald ich dafür den Verlauf durchsuchen muss, fehlt noch etwas.

Interessant ist für mich auch, was ich löschen kann. Nach dem ersten erfolgreichen Nachstellen brauche ich die fünf gescheiterten Varianten meist nicht mehr. Die eine Variante, bei der der Fehler nach dem Leeren des Caches verschwindet, behalte ich. Sie ändert meine nächste Entscheidung.

[Zum Test der Kundentrennung](#mandanten)

## Originalartikel

[Effective context engineering for AI agents ↗](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
