function monolith() {
  return `
    <p class="lede">Im Warenkorb kosten zehn USB-C-Kabel 90 Euro. Nach dem Klick auf „Zur Kasse“ stehen da plötzlich 100 Euro. Beide Ansichten laufen in derselben Java-Anwendung und lesen dieselben Preise. Wo sind die zehn Euro Rabatt geblieben?</p>

    <h2>Ein Deployment, zwei Wege zum Preis</h2>
    <p>Der Shop ist ein ${cite("monolithic", "Monolith")}. Wir bauen Warenkorb, Checkout und Preisberechnung zusammen und liefern sie als eine Anwendung aus. Bei mehr Last können wir mehrere Instanzen von <code>shop.jar</code> starten. Jede enthält wieder alle drei Teile.</p>
    <p>Für den Fehler lohnt sich ein Blick auf die Aufrufe innerhalb einer Instanz. Ein Kabel kostet 1.000 Cent. Ab zehn Stück gibt es zehn Prozent Rabatt auf die gesamte Position.</p>
    <div class="codebox">
      <div>Java · Zwei Aufrufe für dieselbe Position</div>
      <pre><code><b>int</b> quantity = 10;
<b>String</b> sku = <u>"USB-C"</u>;

<b>long</b> cart =
    pricing.totalCents(sku, quantity);
<b>long</b> checkout =
    (<b>long</b>) PriceTable.unitCents(sku)
    * quantity;</code></pre>
    </div>
    <p>Der Warenkorb fragt nach dem Gesamtpreis. Der Checkout holt sich den Stückpreis und multipliziert selbst. Solange es nur Festpreise gab, lieferten beide Wege denselben Betrag. Mit dem ersten Mengenrabatt wird sichtbar, dass der Checkout eine eigene Preisregel enthält.</p>

    <figure>
      <div class="sketch-pair">
        <img src="site/sketches/shop-direct.svg" width="412" height="535" alt="Der Checkout greift an Pricing vorbei auf die interne Preistabelle zu. Zehn Kabel kosten 100 Euro.">
        <img src="site/sketches/shop-api.svg" width="412" height="535" alt="Der Checkout fragt Pricing nach dem Preis für zehn Kabel. Pricing liest die Tabelle und berechnet 90 Euro.">
      </div>
      <figcaption>Beide Varianten passen in dieselbe JAR-Datei. Der Pfeil zeigt, welche Klasse der Checkout kennen muss.</figcaption>
    </figure>

    <h2>Wie wird daraus ein modularer Monolith?</h2>
    <p>Ein <strong>modularer Monolith</strong> bleibt eine gemeinsam ausgelieferte Anwendung. Im Inneren trennen wir sie nach fachlichen Aufgaben. Jedes Modul legt fest, was andere von ihm aufrufen dürfen und welche Details es selbst verwaltet.</p>
    <p>Für den Shop ziehe ich die Grenze bei der Frage, <strong>wer den Preis einer Position bestimmt</strong>. Der Checkout braucht dafür genau eine Operation. Die hier verwendete API ist ein gewöhnlicher Java-Methodenaufruf im selben Prozess.</p>
    <div class="codebox">
      <div>Java · shop.checkout.Checkout</div>
      <pre><code><b>import</b> shop.pricing.Pricing;

<b>public record</b> Checkout(
    Pricing pricing
) {
    <b>public long</b> lineTotal(
        String sku, <b>int</b> quantity
    ) {
        <b>return</b> pricing.totalCents(
            sku, quantity
        );
    }
}</code></pre>
    </div>
    <p>In <code>pricing</code> liegen der Zugriff auf die Preistabelle, die Prüfung der Menge und die Rabattregel zusammen. Der Rabatt wird in ganzen Cent abgezogen.</p>
    <div class="codebox">
      <div>Java · shop.pricing.Pricing</div>
      <pre><code><b>public long</b> totalCents(
    String sku, <b>int</b> quantity
) {
    <b>if</b> (quantity &lt; 1) {
        <b>throw new</b> IllegalArgumentException(
            <u>"Invalid quantity"</u>
        );
    }
    <b>long</b> subtotal =
        (<b>long</b>) PriceTable.unitCents(sku)
        * quantity;
    <b>return</b> quantity >= 10
        ? subtotal - subtotal / 10
        : subtotal;
}</code></pre>
    </div>
    <p>Gilt der Rabatt morgen ab zwölf Stück, ändere ich die Schwelle in <code>Pricing</code> und passe die Tests an. Die Aufrufer bleiben gleich. Soll der Preis vom Kundenvertrag abhängen, braucht das Modul zusätzlich die Vertragskennung. Dann ändert sich auch die Schnittstelle. An dieser Stelle endet der Schutz der Modulgrenze.</p>

    <h2>Wer verhindert den nächsten Direktzugriff?</h2>
    <p>In Java kann eine Klasse <code>public</code> sein, obwohl sie nur innerhalb eines fachlichen Moduls verwendet werden soll. Genau das passiert hier. <code>Pricing</code> muss die Tabelle in einem anderen Package aufrufen können. Der Compiler erlaubt denselben Zugriff auch dem Checkout.</p>
    <div class="codebox">
      <div>Packages · Das Beispiel im Repository</div>
      <pre><code>shop
├── checkout
│   └── Checkout.java
└── pricing
    ├── Pricing.java
    └── internal
        └── PriceTable.java</code></pre>
    </div>
    <p>${cite("modulith-packages", "Spring Modulith")} behandelt hier die direkten Unterpakete von <code>shop</code> als Module. Öffentliche Typen direkt in <code>pricing</code> bilden dessen API. Typen in tieferen Paketen bleiben standardmäßig intern. Der Name <code>internal</code> macht die Absicht für uns lesbar. Die Regel ergibt sich aus der Paketstruktur.</p>
    <div class="codebox">
      <div>JUnit · Architekturtest mit Spring Modulith</div>
      <pre><code>@Test
<b>void</b> moduleBoundaries() {
    ApplicationModules.of(<u>"shop"</u>).verify();
}</code></pre>
    </div>
    <p>Der ${cite("modulith-verify", "Architekturtest")} prüft unter anderem Zugriffe auf interne Typen und Zyklen zwischen Modulen. Ich habe ihn zusammen mit den Tests für die Preise bei 9, 10 und 11 Stück sowie für ungültige Eingaben ausgeführt.</p>
    <table class="guide-table">
      <caption>Drei Varianten des Checkouts im Test</caption>
      <thead><tr><th scope="col">Preisberechnung</th><th scope="col">10 Stück</th><th scope="col">Modulgrenze</th></tr></thead>
      <tbody>
        <tr><th scope="row">Stückpreis × Menge</th><td>100 €</td><td>verletzt</td></tr>
        <tr><th scope="row">Rabattregel kopiert</th><td>90 €</td><td>verletzt</td></tr>
        <tr><th scope="row">Aufruf von Pricing</th><td>90 €</td><td>eingehalten</td></tr>
      </tbody>
    </table>
    <p>Die zweite Zeile ist die interessante. Kopiere ich die Berechnung samt Eingabeprüfung in den Checkout, bestehen alle fachlichen Tests. Trotzdem meldet Spring Modulith den Zugriff auf <code>shop.pricing.internal.PriceTable</code>. Bei der nächsten Rabattänderung könnte die Kopie wieder veralten.</p>
    <p><a href="https://github.com/werzingerma/werzingerma.github.io/tree/44ecb0c9a3d6792d565ab2c589799182bcbb351e/scripts/examples/monolith" target="_blank" rel="noopener">Java-Beispiel mit Tests und Anleitung auf GitHub ↗</a></p>

    <h2>Und wenn beide dieselbe Datenbank nutzen?</h2>
    <p>Im Beispiel ist die Preistabelle eine kleine Map. In einer Anwendung mit SQL könnte der Checkout die Java-API ebenso leicht umgehen.</p>
    <div class="codebox">
      <div>SQL · Ein Umweg, den der Architekturtest übersieht</div>
      <pre><code><b>SELECT</b> unit_cents
<b>FROM</b> pricing.prices
<b>WHERE</b> sku = ?</code></pre>
    </div>
    <p>Dieser SQL-Text verweist auf keine Java-Klasse aus <code>pricing</code>. Der gezeigte Test erkennt ihn deshalb nicht. Eine gemeinsame Datenbank braucht ebenfalls klare Zuständigkeiten. Das Preismodul verwaltet seine Tabellen und Migrationen. Der Checkout speichert beim Kauf den vereinbarten Betrag in der Bestellposition. So bleibt eine Bestellung über 90 Euro auch dann nachvollziehbar, wenn der Listenpreis morgen steigt.</p>

    <h2>Wie Shopify Modulgrenzen überprüft hat</h2>
    <p>${cite("shopify-modules", "Kirsten Westeinde beschreibt")}, wie Shopify seine Rails-Anwendung in fachliche Komponenten aufteilte. Das Team ordnete zunächst rund 6.000 Ruby-Klassen zu. Die eigentliche Arbeit folgte danach. Für jede Komponente musste geklärt werden, welche Aufrufe erlaubt sind und wem die Daten gehören.</p>
    <p>Der erste Ansatz protokollierte Methodenaufrufe während der Tests. Laut ${cite("shopify-packwerk", "Philip Müllers Rückblick")} dauerte die Auswertung über eine Stunde. Bei geerbten Methoden war teils unklar, welcher Komponente ein Aufruf zuzurechnen war. Mit Packwerk prüfte Shopify anschließend statische Verweise auf Ruby-Konstanten. Das dauerte wenige Minuten und ließ sich direkt in Pull Requests einsetzen.</p>

    <h2>Wann lohnt sich ein eigener Service?</h2>
    <p>${cite("monolith-first", "Martin Fowler")} empfiehlt, unsichere fachliche Grenzen zunächst innerhalb einer Anwendung auszuprobieren. Beim Shop lässt sich die Preisberechnung so verschieben, ohne gleichzeitig ein Netzwerkprotokoll einzuführen. Eine spätere Aufteilung kann trotzdem aufwendig werden, etwa wenn mehrere Module gemeinsam in einer Datenbanktransaktion schreiben.</p>
    <p>Die gemeinsame Auslieferung hat ihren Preis. Für eine neue Rabattregel durchläuft der ganze Shop den Releaseprozess. Braucht nur die Preisberechnung mehr Rechenleistung, starten wir trotzdem weitere vollständige Shop-Instanzen. Wenn das regelmäßig teuer wird oder das Preisteam unabhängig ausliefern muss, lohnt sich ein Blick auf einen eigenen Service.</p>
    <p class="aside">Für den fehlenden Rabatt genügt eine kleinere Änderung. Der Checkout fragt nach dem Preis für zehn Kabel. Wie dieser Preis zustande kommt, entscheidet das Preismodul.</p>

    <h2>Architektur und Praxisberichte</h2>
    ${reference(0, "monolithic")}
    ${reference(0, "monolith-first")}
    ${reference(0, "shopify-modules")}
    ${reference(0, "shopify-packwerk")}
    <h2>Dokumentation</h2>
    ${reference(0, "modulith-packages")}
    ${reference(0, "modulith-verify")}
  `;
}
