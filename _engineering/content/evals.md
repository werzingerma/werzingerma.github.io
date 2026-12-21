---
title: Den Zustand nach dem Agentenlauf prüfen
section: Best Practices
topic: Anthropic · 09.01.2026
summary: Woran ich erkenne, ob ein angeblich erledigter Import wirklich fertig ist.
---
Ein Agent soll eine neue Fassung einer Anleitung einspielen. Sein letzter Satz ist „Dokument aktualisiert“. Mir fehlt noch der Nachweis, welche Version ein Nutzer bei der nächsten Suche findet.

Anthropic unterscheidet beim Testen zwischen der Aufgabe, einzelnen Durchläufen und den Prüfungen für das Ergebnis. Bei einem Import kann ich das meiste davon direkt im Code prüfen.

## Mein Testfall

1. Die Datenbank enthält Version drei. Der Auftrag lautet, Version vier einzuspielen.
2. Direkt nach dem Speichern simuliere ich eine unterbrochene Verbindung. Der Auftrag wird noch einmal zugestellt.
3. Über eine unabhängige Abfrage prüfe ich Version, Anzahl der Dokumente und Suchergebnis.

Für den nächsten Durchlauf setze ich die Ausgangsdaten zurück. Sonst kann der zweite Agent einfach den fertigen Stand vom ersten vorfinden.

[Zum Importversuch](#n75)

## Originalartikel

[Demystifying evals for AI agents ↗](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)
