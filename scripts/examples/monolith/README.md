# Checkout und Preisberechnung

Im Verzeichnis mit der `pom.xml` mit JDK 17 oder neuer und Maven 3.9 ausführen.

```sh
mvn clean test
```

[Checkout](src/main/java/shop/checkout/Checkout.java) fragt [Pricing](src/main/java/shop/pricing/Pricing.java) nach dem Gesamtpreis einer Position. [PriceTable](src/main/java/shop/pricing/internal/PriceTable.java) enthält einen einzigen Artikel zu 1.000 Cent. Ab zehn Stück werden zehn Prozent vom Positionspreis abgezogen. Das Beispiel rechnet in Cent und rundet den Rabatt auf ganze Cent ab.

[ShopTest](src/test/java/shop/ShopTest.java) prüft den Preis bei 9, 10 und 11 Stück, ungültige Eingaben und die Modulgrenzen. Spring Modulith kommt nur im Test zum Einsatz.

## Den Unterschied zwischen Verhalten und Struktur nachvollziehen

In einer lokalen Kopie in `Checkout.java` den Import `import shop.pricing.internal.PriceTable;` ergänzen. Den Konstruktor und das Feld für `Pricing` für diesen Vergleich unverändert lassen.

1. Den Inhalt von `lineTotal` durch den folgenden Direktzugriff ersetzen und die Tests erneut starten.

   ```java
   return (long) PriceTable.unitCents(sku) * quantity;
   ```

   Bei zehn Stück liefert der Checkout 10.000 statt 9.000 Cent. Er akzeptiert auch die Menge 0. Der Architekturtest meldet den Zugriff auf einen internen Typ.

2. Die Logik aus `Pricing` in `lineTotal` kopieren.

   ```java
   if (quantity < 1) throw new IllegalArgumentException("Invalid quantity");
   long subtotal = (long) PriceTable.unitCents(sku) * quantity;
   return quantity >= 10 ? subtotal - subtotal / 10 : subtotal;
   ```

   Jetzt bleibt nur der Fehler in `moduleBoundaries`. Bei der nächsten Rabattänderung müssten beide Kopien angepasst werden.

3. Den zusätzlichen Import entfernen und wieder `return pricing.totalCents(sku, quantity);` verwenden. Alle drei Tests bestehen.
