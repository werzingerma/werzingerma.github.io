# Zwei API-Instanzen, ein Warenkorb

Zum [Artikel im Engineering Atlas](https://werzingerma.github.io/#/software-architecture/3/1). Im Beispiel verkauft der Shop nur USB-C-Kabel. Ein POST erhöht die Stückzahl um eins, ein GET liest sie.

Mit Node.js ab 22.15 im Verzeichnis dieses Beispiels ausführen. Weitere Pakete oder Datenbankdienste sind nicht erforderlich.

```sh
node demo.mjs
node --test scaling.test.mjs
```

[Die Demo](demo.mjs) startet pro Durchlauf zwei unabhängige Node-Prozesse auf freien Ports der Loopback-Adresse. Der Client wählt den Prozess für jeden Request explizit aus. Beide führen [denselben HTTP-Handler](api.mjs) aus. Nur das Ziel für die SQLite-Verbindung ändert sich.

| Anfrage an `/carts/a-42/cable` | Eigene Datenbank je Prozess | Eine gemeinsame Datei |
| --- | ---: | ---: |
| POST an A | 1 | 1 |
| GET an B | 0 | 1 |
| POST an B | 1 | 2 |
| GET an A | 1 | 2 |

Mit `:memory:` hat jeder Prozess seinen eigenen Warenkorb. Im zweiten Durchlauf öffnen beide Prozesse dieselbe temporäre Datei auf demselben Rechner. Der Test räumt sie anschließend wieder auf.

## Was prüfen die Tests?

1. Mit getrennten Datenbanken ist der Fehler beim Wechsel von A zu B reproduzierbar.
2. Mit derselben Datenbank sehen beide Instanzen die Änderungen der jeweils anderen.
3. Der Client schickt 20 POSTs parallel abwechselnd an A und B. Die Antworten müssen die Zahlen 1 bis 20 jeweils einmal enthalten. Nach dem Beenden beider Prozesse liest ein neuer Prozess 20 für denselben Warenkorb und 0 für einen anderen.

SQLite führt das Einfügen oder Erhöhen in einem einzigen [UPSERT](https://www.sqlite.org/lang_upsert.html) aus. Zwei getrennte Lese- und Schreibanfragen könnten sich gegenseitig überschreiben. Ein erneut gesendeter POST zählt hier als weiterer Klick. Für automatische Wiederholungen müsste die API einzelne Aktionen unterscheiden können.

Das Beispiel überprüft die Korrektheit beim Instanzwechsel. Es misst keinen Geschwindigkeitsgewinn. Für mehrere Hosts oder viele gleichzeitige Schreibzugriffe beschreibt die [SQLite-Dokumentation](https://www.sqlite.org/whentouse.html) die Grenzen der gemeinsamen Datei.
