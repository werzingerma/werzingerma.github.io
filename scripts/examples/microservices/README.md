# Microservices im Checkout

Zwei lokale HTTP-Dienste mit Node.js 22.15 oder neuer. Keine zusätzlichen Pakete. Beide binden nur an `127.0.0.1`. Das Beispiel zeigt die Preisvorschau für eine Position in Euro. Es legt keine Bestellung an.

## Zwei Prozesse starten

In diesem Verzeichnis je ein Terminal für die Preisberechnung und für die Vorschau öffnen.

```sh
node pricing.mjs
```

```sh
node checkout.mjs
```

Die beiden URLs im Browser öffnen oder in einem dritten Terminal abrufen. Unter Windows bei Bedarf `curl.exe` verwenden.

```sh
curl -i "http://127.0.0.1:4101/v1/price?sku=USB-C&quantity=10"
curl -i "http://127.0.0.1:4100/preview?sku=USB-C&quantity=10"
```

[Pricing](pricing.mjs) kennt den Stückpreis von 1.000 Cent und zieht ab zehn Stück zehn Prozent ab. [Checkout](checkout.mjs) gibt für die Vorschau nur den Gesamtbetrag und die Währung zurück. Beide Dienste akzeptieren Mengen von 1 bis 999. Die 500 ms Wartezeit sind ein Beispielwert für lokale Aufrufe.

## Änderungen ohne Neustart des Checkouts

1. Nur Pricing mit Strg+C stoppen. Die Vorschau meldet bei der nächsten Anfrage `503` und liefert keinen Ersatzpreis.
2. In einer lokalen Kopie in der Antwort von Pricing die Zeile `discountCents,` entfernen. Pricing erneut starten. Die Vorschau liefert weiterhin 9.000 Cent.
3. Das Antwortfeld `totalCents` in `amountCents` umbenennen. Nur Pricing neu starten. Die Vorschau meldet jetzt `502`. Die Antwort ist gültiges JSON, verletzt aber den vereinbarten Vertrag.
4. Die beiden Änderungen zurücknehmen und die Dienste mit Strg+C beenden.

## Tests

```sh
node --test shop.test.mjs
```

[Die Tests](shop.test.mjs) starten lokale HTTP-Server auf freien Ports im Testprozess. Sie benutzen den echten Preisservice und gezielt fehlerhafte Gegenstellen. Eine davon schickt den Status 200 und nur den Beginn des JSON-Dokuments. Der Checkout bricht das Warten ab und antwortet mit `504`. Die Tests prüfen die Reaktion, sie messen keine Produktionslatenzen.
