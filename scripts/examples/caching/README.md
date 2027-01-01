# Caching · Wie kommt der alte Preis zurück?

Zum [Artikel im Engineering Atlas](https://werzingerma.github.io/#/software-architecture/3/3). Das Beispiel läuft mit Node.js ab 22.15 ohne zusätzliche Pakete. Im Verzeichnis dieses Beispiels ausführen.

```sh
node demo.mjs
node --test caching.test.mjs
```

## Eine verspätete Antwort

[Die Demo](demo.mjs) modelliert zwei API-Instanzen mit getrennten Maps im selben Node-Prozess. Die Preise stammen aus einer gemeinsamen SQLite-Datenbank im Arbeitsspeicher. Zwei Promises legen die Reihenfolge fest. Die Uhr bleibt stehen, damit keine TTL die Beobachtung verfälscht.

1. A liest 1299 Cent. Die Abfrage ist abgeschlossen, aber die Demo hält die Antwort zurück.
2. B speichert 999 Cent. Nach dem Commit werden beide Cache-Einträge ungültig. B liest den neuen Preis.
3. Die Demo liefert A das alte Ergebnis. Anschließend fragt ein weiterer Kunde A nach dem Preis.

| [Implementierung](cache.mjs) | Erste Antwort von A | B nach Änderung | Nächste Antwort von A | Datenbank |
| --- | ---: | ---: | ---: | ---: |
| `cacheValues` | 1299 | 999 | 1299 | 999 |
| `cachePromises` | 1299 | 999 | 999 | 999 |

Die erste Variante speichert erst das Ergebnis. Die zweite trägt sofort das laufende Promise ein. Beim Invalidieren verliert die Map den Verweis darauf. Die erste Anfrage bekommt weiterhin ihre Antwort. Ihre Fertigstellung kann keinen neuen Eintrag mehr erzeugen.

## Viele gleichzeitige Anfragen

`burst` startet 20 Abrufe desselben Schlüssels mit leerem Cache. Die Ladefunktion ist ein gezählter asynchroner Testersatz. Bei `cacheValues` läuft sie 20-mal, bei `cachePromises` einmal. Das Ergebnis gilt je Cache-Instanz. Die Demo misst weder Datenbanklatenz noch Durchsatz.

## Wo das Beispiel endet

- Die Demo ruft beide Invalidierungen direkt auf. Mit `priceChange(cachePromises, false)` bleibt A ohne Benachrichtigung beim alten Preis. Der [Test](caching.test.mjs) dokumentiert diese Grenze.
- Die TTL startet beim Abschluss eines Abrufs. Abgelaufene Einträge werden erst bei erneutem Zugriff ersetzt. Für den Dauerbetrieb fehlen eine Speichergrenze, eine Verdrängungsstrategie und ein Zeitlimit für hängende Abrufe.
- Bei Fehlern darf eine frühere Anfrage keinen neueren Eintrag löschen. Die Tests prüfen das für verspätete Erfolge und Fehler.
- Der Schlüssel gilt für einen öffentlichen Preis pro Artikel, Markt und Währung. Personalisierte Rabatte und die verbindliche Preisprüfung an der Kasse gehören nicht in diesen gemeinsamen Eintrag.
