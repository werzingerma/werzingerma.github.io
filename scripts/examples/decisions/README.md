# Wie kommt die Versandfreigabe ins Lager?

Im [Beispiel zu Domain-Driven Design](../ddd/) gibt der Verkauf sechs von zehn Kabeln frei. Der Support darf danach noch vier stornieren. Was muss gespeichert sein, bevor die API diese Freigabe bestätigen darf?

1. [ADR 0001 · Gemeinsame Transaktion](0001-local.md) hält fest, was bei einer gemeinsamen Datenbank möglich war.
2. [ADR 0002 · Outbox für das externe Lager](0002-outbox.md) zeigt, welche neue Anforderung die erste Entscheidung abgelöst hat.
3. [Vorlage für eine eigene Entscheidung](template.md) zum Kopieren. Im eigenen Projekt beispielsweise als `docs/adr/0003-<entscheidung>.md` anlegen.

## Reicht die Kapazität nach einem Ausfall?

Mit Node.js ab Version 22 aus diesem Verzeichnis ausführen.

```sh
node capacity.mjs
node --test capacity.test.mjs
```

[Das Rechenmodell](capacity.mjs) nimmt einen anfangs leeren Rückstand an. Während des Ausfalls kommen gleichmäßig 20 Freigaben pro Minute an. Anschließend kommen weiter 20 dazu. Das Lager verarbeitet dann pro Minute 50, 35 oder 20 **verschiedene** Freigaben erfolgreich. Der Test prüft auch den Grenzfall für das Ziel aus ADR 0002.

| Erfolgreiche Freigaben/min | Abbau pro Minute | Zeit für 300 wartende Freigaben |
| ---: | ---: | ---: |
| 50 | 30 | 10 min |
| 35 | 15 | 20 min |
| 20 | 0 | Kein Abbau |

Das ist eine Modellrechnung mit angenommenen Raten. Sie misst weder die Verarbeitung im Lager noch die Latenz einzelner Aufträge. Die Ausfall- und Wiederanlauftests in ADR 0002 sind Abnahmekriterien für eine spätere Implementierung.
