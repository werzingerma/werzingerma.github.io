# Wie viele Kabel sind noch offen?

Die Demo stellt zwei Fachfragen an dieselbe Bestellung. Der Verkauf darf nur Stücke stornieren, die er noch nicht an das Lager freigegeben hat. Das Lager darf nur freigegebene Stücke versenden. Die verbindliche Freigabe ist eine Annahme für diesen Beispielshop.

Mit Node.js ab 22 in diesem Verzeichnis starten. Es sind keine zusätzlichen Pakete nötig.

```sh
node demo.mjs
node --test shop.test.mjs
```

[Die Demo](demo.mjs) legt die Position A-42/1 über zehn USB-C-Kabel an. Sechs gehen an das Lager. Vier davon verlassen es im ersten Paket.

| Zeitpunkt | Im Verkauf stornierbar | Im Lager zu versenden |
| --- | ---: | ---: |
| Nach der Freigabe von sechs | 4 | 6 |
| Nach dem Versand von vier | 4 | 2 |
| Nach der Stornierung von vier | 0 | 2 |

## Zwei Modelle

- Im [Verkauf](sales.mjs) schützt `OrderLine` die Regel `released + cancelled <= ordered`. Der Wert `released` zählt alle jemals freigegebenen Stücke dieser Position. Versand reduziert ihn nicht. Eine Freigabe erzeugt ein Ereignis mit eigener ID.
- Im [Lager](warehouse.mjs) übersetzt `Warehouse.accept` das Ereignis in einen Versandauftrag. Zwei Freigaben zur selben Position sind eigene Aufträge. Eine erneute Zustellung derselben Freigabe liefert den bestehenden Auftrag zurück.

## Zum Ausprobieren

Ändere in einer Kopie der Demo `job.ship(4)` in `job.ship(1)`. Nun sind fünf Stück zu versenden und weiterhin vier stornierbar. Probiere danach `line.cancel(5)`. Der Verkauf lehnt das ab, auch wenn erst ein Kabel verschickt wurde.

[Die Tests](shop.test.mjs) prüfen unter anderem alle 121 Mengenpaare aus Freigabe und Storno von null bis zehn in beiden Reihenfolgen. Null bedeutet dabei, dass der Schritt entfällt. Ein ausdrücklicher Auftrag über null Stück ist ungültig.

## Grenzen

Das Beispiel arbeitet sequenziell im Speicher. Freigabe-IDs sind nur innerhalb der Lebensdauer einer eindeutig benannten Position stabil. In einer persistenten Anwendung müssten der Positionsstand, die Freigabe-ID und die ausstehende Nachricht zusammen gesichert werden. Ebenso müsste das Lager seine verarbeiteten Freigaben dauerhaft erkennen. Die Demo behandelt keine konkurrierenden Schreibzugriffe, Rücknahmen von Freigaben, Retouren oder Erstattungen.
