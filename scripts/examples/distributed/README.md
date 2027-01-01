# Verteilte Systeme · Storniert und trotzdem offen?

Zum [Artikel im Engineering Atlas](https://werzingerma.github.io/#/software-architecture/3/5). Der [Shop](demo.mjs) und das [Lager](warehouse.mjs) laufen als zwei Node-Prozesse auf demselben Rechner. Der Shop sendet echte HTTP-Anfragen an einen freien Port der Loopback-Adresse. Nur das Lager greift auf SQLite zu.

## Ausführen

Mit Node.js ab 22.15 im Verzeichnis dieses Beispiels, ohne zusätzliche Pakete.

```sh
node demo.mjs
node --test distributed.test.mjs
```

Der Shop sendet `PUT /jobs/A-42-1` mit `{"units":6}`. Die ID gehört dauerhaft zu genau dieser Freigabe. Der Client bricht das Warten ab. Er prüft den Stand per GET und der Kunde entscheidet sich für die Stornierung per DELETE. Erst dann darf der angehaltene Handler im Lager weiterlaufen.

| Pause im Lager | Umgang mit der Stornierung | GET nach Timeout | DELETE | Endzustand |
| --- | --- | --- | --- | --- |
| Vor dem Speichern | Zeile löschen | missing | 200 | open |
| Nach dem Speichern | Zeile löschen | open | 200 | missing |
| Vor dem Speichern | Storno vermerken | missing | 200 | cancelled |
| Nach dem Speichern | Storno vermerken | open | 200 | cancelled |

## Warum der Ablauf reproduzierbar ist

Die Teststeuerung pausiert den ersten PUT vor dem SQL-Statement oder nach dessen Commit und vor der Antwort. Erst am Haltepunkt startet die Wartefrist von 100 ms. Ein separater IPC-Kanal koordiniert die Pause. Der Shop erhält über HTTP in beiden Fällen denselben Timeout und entscheidet unabhängig vom Haltepunkt. Der Versuch misst keine Netzwerklatenz und benötigt keinen Paketverlust.

## Was die Korrektur garantiert

- In der Variante `forget` löscht DELETE einen offenen Auftrag. Fehlt er, gibt es nichts zu löschen. Ein verspäteter PUT kann ihn anschließend anlegen.
- In der Variante `remember` schreibt DELETE auch bei fehlendem Auftrag einen Stornovermerk. Ein späterer PUT darf ihn nicht überschreiben. Ein neuer Versuch mit anderer Stückzahl wird ebenfalls abgewiesen.
- POST auf denselben Pfad markiert den offenen Auftrag im Test als verschickt. Danach meldet die Stornierung HTTP 409. Die Zustandsübergänge erfolgen jeweils mit einem bedingten SQL-Statement.
- Die vier Durchläufe verwenden getrennte Datenbanken im Arbeitsspeicher. Ein eigener Test startet das Lager mit derselben SQLite-Datei neu und prüft, dass der Stornovermerk erhalten bleibt.

Die Demo behält Stornierungen dauerhaft. Sie modelliert weder Replikation noch die Übergabe an einen externen Paketdienst. Der Schutz setzt voraus, dass alle Änderungen für die gleiche Freigabe über dieselbe autoritative Datenbank laufen und die ID nicht für einen neuen Auftrag vergeben wird.
