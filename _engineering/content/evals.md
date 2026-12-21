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

## Der Zeitpunkt des Abbruchs

Ob der Verbindungsfehler vor oder nach dem Speichern passiert, ändert die ganze Aufgabe. Bricht die Verbindung vorher ab, muss der zweite Versuch die Änderung noch durchführen. Bricht sie danach ab, ist die Änderung möglicherweise schon fertig. Aus Sicht des Aufrufers enden beide Versuche mit derselben Fehlermeldung.

Damit der Unterschied im Test sichtbar wird, bekommen die beiden Fassungen einen anderen Inhalt. In Version drei ist der Support bis 16 Uhr erreichbar, in Version vier bis 18 Uhr. Jetzt kann ich eine Frage stellen, deren Antwort vom Import abhängt. Eine bloße Suche nach „Öffnungszeiten“ hätte in beiden Fällen einen Treffer.

## Drei Stellen, an denen ich nachsehe

Das folgende Beispiel ist Pseudocode. Die Testumgebung darf direkt in den Speicher schauen und die Suche so aufrufen, wie es später die Anwendung tut.

```python
job = Import(id="import-42", document="zeiten", version=4)
store.fail_once_after_commit()

deliver_and_retry(job)

assert store.current("zeiten").version == 4
assert store.count(document="zeiten", version=4) == 1
assert search("Bis wann erreicht man euch?").source == "zeiten-v4"
```

Der erste Vergleich schlägt fehl, wenn die alte Fassung aktiv bleibt. Der zweite findet einen doppelten Import. Dabei zähle ich bewusst nur Version vier. Wer eine Historie speichert, darf die alte Fassung behalten.

Die letzte Prüfung ist die interessanteste. Ein korrekt gespeichertes Dokument kann noch im Suchindex fehlen. Dann sieht der Nutzer trotz erfolgreichem Import die alten Uhrzeiten. Zusätzlich würde ich den zurückgegebenen Ausschnitt auf „18 Uhr“ prüfen. Eine neue Versionsnummer über einem alten Text würde sonst durchrutschen.

## Wie lange darf die Suche hinterherhinken?

Wenn der Index im Hintergrund aktualisiert wird, kann die letzte Zeile zu früh kommen. Eine feste Pause von zwei Sekunden macht den Test auf meinem Rechner vielleicht grün. Auf einem ausgelasteten Testsystem ist derselbe Fehler wieder da.

Ich brauche dafür eine Vereinbarung mit der Anwendung. Bedeutet „fertig“ bereits „über die Suche verfügbar“? Dann muss die Suche beim Abschluss aktuell sein. Bedeutet es nur „Auftrag angenommen“, prüfe ich zunächst die Auftragsnummer und warte anschließend bis zu einer vorher vereinbarten Frist auf die neue Fassung. Ich behalte die verstrichene Zeit im Testergebnis.

## Was ich bei mehreren Läufen zählen würde

Angenommen, ein Agent schafft den Import in vier von fünf frischen Umgebungen. Für einen interaktiven Versuch kann es interessant sein, ob er überhaupt einmal ans Ziel kommt. Bei einem nächtlichen Import interessiert mich vor allem der fünfte Lauf. Hat er nur länger gebraucht oder zwei Benachrichtigungen an dieselbe Person geschickt?

Für die Auswertung trenne ich deshalb fehlende Aktualisierung, doppelte Nebenwirkung und Zeitüberschreitung. Bei einem doppelten Versand schaue ich in das Protokoll des simulierten Maildienstes. In der Dokumententabelle kann schon wieder alles richtig aussehen.

Erst danach lese ich, was der Agent geschrieben hat. Wenn der Import korrekt ist und der Agent trotzdem einen Fehler meldet, habe ich noch ein Problem mit der Rückmeldung. Für den nächsten Versuch ist es wichtig zu wissen, an welcher Stelle ich etwas ändern muss.

[Zum Importversuch](#n75)

## Originalartikel

[Demystifying evals for AI agents ↗](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)
