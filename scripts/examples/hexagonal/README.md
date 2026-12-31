# Eine Stornierung über zwei Eingänge

Das Beispiel braucht Node.js ab 22.15 und keine zusätzlichen Pakete. Einige Versionen zeigen eine Warnung zum eingebauten Modul `node:sqlite`. In diesem Verzeichnis starten.

```sh
node --test shop.test.mjs
node shop.mjs serve
```

Der Server lauscht nur auf `127.0.0.1:4102`. In einem zweiten Terminal aus demselben Verzeichnis aufrufen. Unter Windows bei Bedarf `curl.exe` verwenden.

```sh
curl -i -X POST http://127.0.0.1:4102/orders/A-42/cancel
node shop.mjs cancel A-42

curl -i -X POST http://127.0.0.1:4102/orders/A-43/cancel
node shop.mjs cancel A-43
```

Beide Prozesse verwenden die Datei `shop-demo.sqlite` im Arbeitsverzeichnis. Beim ersten Start ist A-42 offen und A-43 verschickt. Beim erneuten Start bleiben die Änderungen erhalten. Für einen frischen Durchlauf kann man die Skripte über ihren absoluten Pfad aus einem neuen leeren Arbeitsverzeichnis starten. Den Server mit Strg+C beenden.

| Ergebnis | Bedeutung | HTTP | CLI-Exitcode |
| --- | --- | ---: | ---: |
| `cancelled` | Erfolgreich storniert | 200 | 0 |
| `already_cancelled` | Schon storniert | 200 | 0 |
| `too_late` | Bereits verschickt | 409 | 2 |
| `not_found` | Unbekannte Nummer | 404 | 1 |
| `conflict` | Zustand hat sich beim Stornieren geändert | 409 | 3 |

## Code lesen

- [Anwendungskern](cancel-order.mjs) stellt `cancelOrder(id)` bereit und definiert, was er vom Speicher braucht.
- [HTTP](http.mjs) und [CLI](cli.mjs) übersetzen Anfragen und Ergebnisse.
- [SQLite](sqlite.mjs) und [Map](memory.mjs) implementieren denselben Speichervertrag. Der Statusvergleich und das Schreiben müssen in einem Schritt erfolgen.
- [Startpunkt](shop.mjs) verbindet den gewählten Eingang mit dem Kern und dem SQLite-Adapter.
- [Tests](shop.test.mjs) prüfen beide Adapter mit denselben Fällen. Ein zusätzlicher Test schiebt über eine zweite SQLite-Verbindung den Versand zwischen Lesen und Schreiben.

## Den Fehler nachstellen

In einer lokalen Kopie in `sqlite.mjs` beim UPDATE den Zusatz `AND status = ?` und bei `update.run(next, id, expected)` das Argument `expected` entfernen. Anschließend `node --test shop.test.mjs` ausführen. Der SQLite-Vertragstest und der Test mit zwei Verbindungen schlagen fehl. Der einfache Stornotest besteht weiterhin.

Das Beispiel betrachtet nur den Status einer Bestellung. Es enthält keine Zahlungsabwicklung, Benutzerverwaltung oder Nachrichtenübermittlung. Die Statusprüfung setzt voraus, dass eine verschickte oder stornierte Bestellung nicht wieder geöffnet wird.
