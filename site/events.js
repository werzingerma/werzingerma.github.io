function eventDrivenArchitecture() {
  return `
    <p class="lede">Eine Bestellung über 90 Euro, ein Eintrag im Bestellverlauf und 180 Euro im Bericht. Die Bestellung gibt es nur einmal. Was hat der Bericht zweimal gezählt?</p>

    <h2>Wer muss auf wen warten?</h2>
    <p>Im <a href="#/software-architecture/2/2">Checkout aus dem letzten Artikel</a> braucht der Kunde den Preis, bevor er zehn USB-C-Kabel bestellt. Dafür wartet der Checkout auf eine Antwort. Ob der Tagesbericht schon aktualisiert ist, spielt für den Kauf dagegen keine Rolle.</p>
    <p>Hier bietet sich eine <strong>ereignisgesteuerte Architektur</strong> an. Der Bestellservice veröffentlicht, dass er eine Bestellung angenommen hat. Andere Teile des Systems entscheiden selbst, wie sie darauf reagieren. Ein neuer Empfänger kann hinzukommen, ohne dass wir den Bestellservice um einen weiteren Aufruf erweitern.</p>
    <div class="codebox">
      <div>JSON · Eine angenommene Bestellung</div>
      <pre><code>{
  <u>"eventId"</u>: <u>"evt-7"</u>,
  <u>"type"</u>: <u>"OrderPlaced"</u>,
  <u>"orderId"</u>: <u>"A-42"</u>,
  <u>"totalCents"</u>: 9000,
  <u>"currency"</u>: <u>"EUR"</u>
}</code></pre>
    </div>
    <p><code>PlaceOrder</code> wäre ein <strong>Command</strong>. Er fordert den Bestellservice auf, eine Bestellung anzulegen. Der Service kann ablehnen. <code>OrderPlaced</code> ist ein <strong>Event</strong>. Es beschreibt, was bereits passiert ist. Ob die Bestellung auch bezahlt oder verschickt wurde, sagt es nicht.</p>
    <p>${cite("fowler-events", "Martin Fowler")} warnt vor Aufträgen, die wie Ereignisse aussehen. Wenn der Checkout eine verbindliche Reservierung braucht, sollte er dem Lager einen klaren Auftrag wie <code>ReserveStock</code> geben und das Ergebnis berücksichtigen. Auch dieser Auftrag kann über eine Warteschlange laufen.</p>

    <h2>Wie bekommen beide Empfänger das Event?</h2>
    <p>Beim ${cite("eda-azure", "Publish/Subscribe-Modell")} veröffentlicht der Sender eine Nachricht. Ein Vermittler, der <strong>Broker</strong>, verteilt sie an die Abonnenten. In ${cite("eda-pubsub", "RabbitMQ")} lässt sich das mit einem <em>Fanout Exchange</em> und je einer Warteschlange pro Abonnent umsetzen.</p>
    <figure>
      <img class="article-sketch" src="site/sketches/orders-fanout.svg" width="576" height="540" alt="Der Broker verteilt evt-7 auf zwei Warteschlangen. Der Bestellverlauf hat A-42 schon erfasst, während die Verarbeitung im Bericht noch aussteht.">
      <figcaption>Zwei Abonnenten bekommen je eine Kopie. Zwei Worker an derselben Warteschlange würden sich die Arbeit teilen. Dann könnte eine Bestellung im Verlauf landen und im Bericht fehlen.</figcaption>
    </figure>
    <p>Im gezeigten Moment enthält der Verlauf schon die Bestellung, der Bericht steht noch bei 0 Euro. <strong>Eventual Consistency</strong> bedeutet hier, dass beide Sichten nach dem Verarbeiten aller ausstehenden Nachrichten übereinstimmen, sofern keine neuen Änderungen hinzukommen. Für den Bericht ist die Verzögerung vertretbar. Die Bestellbestätigung im Browser würde ich direkt aus der Antwort des Bestellservices erzeugen.</p>
    <p>Wir könnten nur die Bestellnummer verschicken. Dann müsste der Bericht den Betrag nachladen. Mit <code>totalCents</code> und <code>currency</code> kann er den vereinbarten Wert auch dann erfassen, wenn der Bestellservice gerade offline ist. Dafür müssen alle Beteiligten dieselbe Bedeutung der Felder kennen.</p>

    <h2>Was passiert zwischen Speichern und Senden?</h2>
    <div class="codebox">
      <div>JavaScript · Zwei Schritte mit einer Lücke</div>
      <pre><code><b>await</b> saveOrder(order);
<i>// Hier endet der Prozess.</i>
<b>await</b> publish(event);</code></pre>
    </div>
    <p>Nach dem ersten Schritt steht die Bestellung dauerhaft in der Datenbank. Stürzt der Prozess jetzt ab, erfährt der Bericht nie davon. Tauschen wir die Zeilen, kann der Bericht eine Bestellung zählen, die sich anschließend nicht speichern lässt.</p>
    <p>Bei der ${cite("eda-outbox", "Transactional Outbox")} legt der Bestellservice die Bestellung und die zu versendende Nachricht in derselben Datenbanktransaktion ab. Beide Einträge werden gemeinsam gespeichert oder gemeinsam zurückgenommen.</p>
    <div class="codebox">
      <div>SQLite · Eine Transaktion im Bestellservice</div>
      <pre><code><b>BEGIN</b>;
<b>INSERT INTO</b> orders
  (order_id, total_cents)
  <b>VALUES</b> (?, ?);
<b>INSERT INTO</b> outbox
  (event_id, payload)
  <b>VALUES</b> (?, ?);
<b>COMMIT</b>;</code></pre>
    </div>
    <figure>
      <div class="sketch-pair">
        <img src="site/sketches/orders-gap.svg" width="412" height="504" alt="Abbruch nach dem Speichern der Bestellung und vor dem Senden. Ohne ausstehenden Sendeauftrag erfährt der Bericht nichts von der Bestellung.">
        <img src="site/sketches/orders-outbox.svg" width="412" height="504" alt="Bestellung und Event wurden zusammen gespeichert. Nach dem Neustart kann der Relay das Event aus der Outbox senden.">
      </div>
      <figcaption>Der Abbruch passiert in beiden Fällen direkt nach dem Commit. Nur rechts gibt es danach einen gespeicherten Auftrag zum Senden.</figcaption>
    </figure>
    <p>Ein Hintergrundprozess, der <strong>Outbox Relay</strong>, liest die Outbox und sendet offene Nachrichten. Erst wenn der Broker die Annahme bestätigt hat, entfernt der Prozess den Eintrag. Geht diese Bestätigung verloren, kann er dasselbe Event erneut senden.</p>

    <h2>Wie aus 90 Euro plötzlich 180 werden</h2>
    <p>Auch auf der Empfängerseite gibt es eine Bestätigung. Sie heißt <strong>Acknowledgement</strong>, kurz <strong>Ack</strong>. Bei ${cite("eda-confirms", "manueller Bestätigung in RabbitMQ")} wird eine unbestätigte Nachricht wieder in die Warteschlange gelegt, wenn die Verbindung des Empfängers abbricht. Der Broker kann nicht sehen, ob der Bericht die Änderung vorher schon gespeichert hat.</p>
    <div class="codebox">
      <div>JavaScript · Die Reihenfolge beim Empfänger</div>
      <pre><code><b>await</b> saveToReport(event);
<i>// Abbruch vor dem Ack</i>
channel.ack(message);</code></pre>
    </div>
    <p>In der Demo löse ich den Abbruch genau an dieser Stelle aus. Beim nächsten Versuch erhält der Bericht wieder <code>evt-7</code>. Ich vergleiche zwei Varianten. Die erste addiert jeden eingehenden Betrag zu einer laufenden Summe. Die zweite speichert eine Zeile pro Bestellung und summiert die Zeilen.</p>
    <table class="guide-table">
      <caption>Summe der eingegangenen Bestellungen</caption>
      <thead><tr><th scope="col">Zeitpunkt</th><th scope="col">Addition</th><th scope="col">Pro Bestellung</th></tr></thead>
      <tbody>
        <tr><th scope="row">Vor der Zustellung</th><td>0 €</td><td>0 €</td></tr>
        <tr><th scope="row">Gespeichert, Ack fehlt</th><td>90 €</td><td>90 €</td></tr>
        <tr><th scope="row">Erneut zugestellt</th><td>180 €</td><td><strong>90 €</strong></td></tr>
      </tbody>
    </table>
    <p>Bei einer Zustellung <em>mindestens einmal</em> (At Least Once) müssen wir mit Wiederholungen rechnen. Ein ${cite("eda-consumer", "idempotenter Empfänger")} erzielt bei wiederholter Verarbeitung desselben Ereignisses denselben fachlichen Effekt wie beim ersten Mal.</p>
    <div class="codebox">
      <div>SQLite · Eine Zeile je Bestellung im Bericht</div>
      <pre><code><b>CREATE TABLE</b> order_values (
  order_id TEXT <b>PRIMARY KEY</b>,
  cents INTEGER <b>NOT NULL</b>
) STRICT;

<b>INSERT INTO</b> order_values
  (order_id, cents)
  <b>VALUES</b> (?, ?)
  <b>ON CONFLICT</b>(order_id) <b>DO NOTHING</b>;</code></pre>
    </div>
    <p>Beim zweiten Versuch für <code>A-42</code> verhindert der Primärschlüssel einen weiteren Eintrag. ${cite("eda-upsert", "SQLite überspringt das Einfügen")}. Der Beispielcode prüft dann den vorhandenen Betrag und meldet einen Fehler, falls er abweicht. Eine echte zweite Bestellung <code>A-43</code> über ebenfalls 90 Euro erhöht die Summe dagegen korrekt auf 180 Euro.</p>
    <p><a href="https://github.com/werzingerma/werzingerma.github.io/tree/fc8757fb9668b17e58e7a9b455c33f4059fa5aba/scripts/examples/events" target="_blank" rel="noopener">Demo und neun Tests auf GitHub ↗</a></p>
    <p>Die Demo bildet die Warteschlangen mit SQLite in einem Node.js-Prozess nach. Mit <code>node demo.mjs</code> kannst du den Abbruch reproduzieren. Entferne anschließend in <code>demo.mjs</code> die Zeile <code>throw failure;</code> und starte die Demo erneut. Jetzt wird die erste Zustellung bestätigt und beide Varianten bleiben bei 90 Euro.</p>

    <h2>Welche ID schützt vor Duplikaten?</h2>
    <p>Die <code>eventId</code> identifiziert das Ereignis, die <code>orderId</code> die Bestellung. ${cite("eda-stripe", "Stripe beschreibt für Webhooks")} beide Fälle. Dasselbe Event kann mehrfach eintreffen. Es können aber auch zwei verschiedene Events denselben fachlichen Vorgang melden.</p>
    <p>Für unseren Bericht passt die Bestellnummer, weil pro Bestellung genau ein ursprünglicher Bestellwert zählt. Bei zwei Teillieferungen zur selben Bestellung würde dieser Schlüssel die zweite Lieferung verschlucken. Dort wäre die Lieferungs-ID die bessere Wahl.</p>
    <p class="aside">Und ist das schon Event Sourcing? Im Shop bleibt die Bestellung in der Tabelle <code>orders</code> maßgeblich. Die Outbox darf nach dem Versand leer sein. Bei Event Sourcing bilden die aufgezeichneten Ereignisse die maßgebliche Datenquelle. Aus ihnen lässt sich der Zustand der Bestellung wiederherstellen.</p>
    <h2>Was würde ich im Betrieb überwachen?</h2>
    <p>Wenn die nächste Bestellung im Bericht fehlt, suche ich zuerst nach ihrer <code>eventId</code> in den Logs von Bestellservice, Relay und Empfänger. Liegt sie noch in der Outbox? Hat der Broker sie angenommen? Scheitert der Bericht bei jedem Versuch an denselben Daten? Für einen Tagesbericht ist das Alter der ältesten unbearbeiteten Nachricht oft aussagekräftiger als die Anzahl der wartenden Nachrichten.</p>
    <h2>Fachartikel</h2>
    ${reference(0, "fowler-events")}
    ${reference(0, "eda-consumer")}
    <h2>Dokumentation und Praxisbeispiele</h2>
    ${reference(0, "eda-azure")}
    ${reference(0, "eda-pubsub")}
    ${reference(0, "eda-confirms")}
    ${reference(0, "eda-outbox")}
    ${reference(0, "eda-upsert")}
    ${reference(0, "eda-stripe")}
  `;
}
