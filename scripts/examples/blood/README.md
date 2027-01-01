# Blood für Coding-Agenten · Wann läuft ein Cache-Eintrag ab?

Zum [Artikel im Engineering Atlas](https://werzingerma.github.io/#/ai-engineering/4/10). Getestet mit [Blood 0.0.30](https://github.com/anomalyco/blood/releases/tag/v0.0.30) unter Windows x86-64. Das Beispiel ist eine kleine Bibliothek. Der Einstieg sind die Tests.

## Auftrag für einen Coding-Agenten

> Ein Cache-Eintrag gilt nur bis unmittelbar vor seiner Ablaufzeit. Die aufrufende Anwendung arbeitet mit einer monotonen Uhr. Trenne den Zeitvergleich vom Zugriff auf die Uhr. Schreibe je einen Test vor, genau auf und nach der Grenze. Die Tests sollen weder eine Systemuhr auslesen noch warten.

In diesem Verzeichnis mit dem passenden Compiler im Suchpfad ausführen.

```sh
blood check
blood test --engine vm
blood lint
```

Der Compiler prüft auch den Adapter `fresh_now`. Die drei VM-Tests rufen nur die reine Funktion `fresh` auf. Die kleinen Zahlen stehen für Nanosekunden relativ zum selben Bezugspunkt wie `std.sys.Clock.now()`. Solche Zeitwerte eignen sich für den Vergleich innerhalb derselben laufenden Anwendung.

## Zwei Änderungen zum Nachvollziehen

In [main.blood](main.blood) jeweils nur eine Änderung ausprobieren und danach wieder zurücknehmen.

| Änderung | Erwartetes Ergebnis |
| --- | --- |
| In `fresh_now` die Klausel `needs { std.sys.Clock }` entfernen. Die öffnende Klammer des Funktionsrumpfs behalten. | `blood check` meldet `service_wiring`. |
| In `fresh` den Vergleich von `<` auf `<=` ändern. | `blood check` gelingt. Bei `blood test --engine vm` scheitert nur `at expiry`. |

Mit `blood show --docs std.sys.Clock.now` lässt sich die Signatur samt Zeiteinheit im installierten Compiler nachlesen. Ein Test über `std.sys.Clock.Test` benötigt in dieser Version die native Ausführung. Die VM genügt für alle hier enthaltenen Tests.
