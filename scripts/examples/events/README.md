# Eine Bestellung, zwei Zustellungen

Mit Node.js ab 22.15 im Verzeichnis dieser Datei ausführen. Das Beispiel verwendet das eingebaute Modul `node:sqlite`. Je nach Node-Version erscheint eine Warnung zum experimentellen Status des Moduls.

```sh
node demo.mjs
node --test events.test.mjs
```

[Die Demo](demo.mjs) verarbeitet eine Bestellung über 90 Euro. Im ersten Versuch speichert der Bericht den Wert und bricht vor der Bestätigung ab. Beim zweiten Versuch erhält er dieselbe Nachricht. Ein einfacher Zähler addiert den Betrag zweimal. Die Datenbank enthält weiterhin nur einen Eintrag über 90 Euro.

| Zeitpunkt | Addition | Eine Zeile pro Bestellung |
| --- | ---: | ---: |
| Vor der Verarbeitung | 0 € | 0 € |
| Nach dem Speichern | 90 € | 90 € |
| Nach der erneuten Zustellung | 180 € | 90 € |

## Wo kann etwas schiefgehen?

1. [Bestellung und Outbox](orders.mjs) liegen in derselben SQLite-Datenbank. Scheitert ein Schreibvorgang, werden beide zurückgenommen. Erst nach erfolgreicher Veröffentlichung entfernt der Relay-Prozess den Eintrag aus der Outbox.
2. [Die lokalen Warteschlangen](queues.mjs) bilden einen Broker nach. Eine Veröffentlichung legt je eine Kopie für Verlauf und Bericht ab. Geht die Bestätigung an den Relay verloren, kann er das Ereignis erneut veröffentlichen.
3. [Der Bericht](report.mjs) erfasst pro Bestellnummer genau einen ursprünglichen Bestellwert. Der Primärschlüssel verhindert doppelte Einträge. Ein abweichender Betrag für dieselbe Bestellung löst einen Fehler aus. Erst wenn die Verarbeitung erfolgreich zurückkehrt, wird die Nachricht aus der jeweiligen Warteschlange entfernt.

## Zum Ausprobieren

In `demo.mjs` die Zeile `throw failure;` auskommentieren und die Demo erneut starten. Jetzt gibt es nur eine Zustellung an den Bericht. In [den Tests](events.test.mjs) lassen sich außerdem ein nicht erreichbarer Broker, ein Abbruch vor der Bestätigung und zwei verschiedene Bestellungen mit gleichem Betrag vergleichen.

## Grenzen

Die Demo läuft synchron in einem Prozess mit drei unabhängigen SQLite-Datenbanken im Speicher. Ein Test öffnet die Dateien für Warteschlangen und Bericht nach einem simulierten Abbruch erneut. Pro Warteschlange gibt es einen Worker. Die Historie zeigt nur eine Konsolenausgabe. Ein echtes Broker-Protokoll, parallele Worker sowie Rückstellungen dauerhaft fehlerhafter Nachrichten sind außerhalb des Beispiels. Ein Fehler lässt hier die Nachricht am Anfang der Warteschlange stehen.

Die Summe beschreibt eingegangene Bestellungen in Euro. Zahlungen, Stornos und nachträgliche Änderungen sind eigene fachliche Vorgänge. Ein eindeutiger Datenbankeintrag verhindert auch keinen doppelten Aufruf eines fremden Dienstes.
