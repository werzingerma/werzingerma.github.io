function domainDrivenDesign() {
  return `
    <p class="lede">„Wie viele Kabel sind bei A-42 noch offen?“ Der Support sagt vier, das Lager sagt zwei. In der Datenbank stehen zehn bestellte und vier verschickte Kabel. Wer hat recht?</p>

    <h2>Welche Entscheidung hängt an der Zahl?</h2>
    <p>Im <a href="#/software-architecture/2/4">Beispiel zur hexagonalen Architektur</a> hatte eine Bestellung genau einen Status. Jetzt kann das Lager eine Position in mehreren Paketen verschicken. Der erste Versuch liegt nahe.</p>
    <div class="codebox">
      <div>JavaScript · Zehn bestellt, vier verschickt</div>
      <pre><code><b>const</b> open = ordered - shipped;
<i>// 10 − 4 = 6</i></code></pre>
    </div>
    <p>Die Rechnung stimmt. Sechs Kabel haben das Lager noch nicht verlassen. Bevor ich <code>open</code> in die API aufnehme, würde ich den Support fragen, was er mit dieser Zahl vorhat. Er will wissen, wie viele Kabel er noch <strong>stornieren</strong> darf. Das Lager will wissen, wie viele es noch <strong>versenden</strong> soll.</p>
    <p>Für unseren Beispielshop gilt eine konkrete Vereinbarung. Sobald der Verkauf eine Menge zum Versand freigibt, kann der Support diese Stücke nicht mehr stornieren. Bei A-42 sind sechs Kabel freigegeben. Vier davon sind schon unterwegs.</p>
    <figure>
      <div class="sketch-pair">
        <img src="site/sketches/ddd-sales.svg" width="412" height="418" alt="Verkauf. Von zehn bestellten Kabeln sind sechs verbindlich freigegeben. Vier lassen sich noch stornieren.">
        <img src="site/sketches/ddd-warehouse.svg" width="412" height="418" alt="Lager. Von den sechs freigegebenen Kabeln wurden vier verschickt. Zwei sind noch zu versenden.">
      </div>
      <figcaption>Beide Teams haben recht. Die Freigabe ist der Zeitpunkt, der für den Support zählt. Der tatsächliche Versand zählt für das Lager.</figcaption>
    </figure>

    <h2>Wie aus „offen“ zwei Begriffe werden</h2>
    <p>Bei <strong>Domain-Driven Design</strong> entwickeln Fachleute und Entwickler gemeinsam ein Modell des Geschäftsbereichs, der <em>Domäne</em>. Ein Modell hilft, bestimmte Fragen zu beantworten. Für eine Stornierung brauche ich die freigegebene Menge. Die Paketnummer kann ich weglassen.</p>
    <p>${cite("ddd-evans", "Eric Evans")} nennt die gemeinsame Sprache dafür <strong>Ubiquitous Language</strong>. Sie taucht im Gespräch, in Tests und im Code auf. Eine gute Probe ist ein Grenzfall. „Alle zehn sind freigegeben, aber noch kein Paket hat das Lager verlassen. Darf ich ein Kabel stornieren?“ Laut unserer Regel lautet die Antwort nein. Wenn der Support hier widerspricht, sollten wir zuerst die Regel klären.</p>
    <div class="codebox">
      <div>JavaScript · Dieselbe Situation aus beiden Perspektiven</div>
      <pre><code><b>const</b> line = <b>new</b> OrderLine(
  <u>"A-42/1"</u>, <u>"USB-C"</u>, 10
);
<b>const</b> warehouse = <b>new</b> Warehouse();

<b>const</b> release =
  line.releaseForShipping(6);
<b>const</b> job =
  warehouse.accept(release);
job.ship(4);

line.cancellable;  <i>// 4</i>
job.remaining;     <i>// 2</i></code></pre>
    </div>

    <h2>Strategisches Design · Wo gilt welches Modell?</h2>
    <p>${cite("ddd-learning", "Vlad Khononov")} unterscheidet zwischen einer fachlichen Teilaufgabe und der Grenze des dafür gewählten Modells. Die Auftragsabwicklung ist eine <strong>Subdomäne</strong> des Handels. Wie wir sie in der Software abbilden, ist eine eigene Entscheidung.</p>
    <p>Strategisch ist auch die Frage, wo sich ein eigenes Modell lohnt. Wenn der Shop Kunden besonders flexible Teillieferungen verspricht und sich damit vom Wettbewerb abhebt, gehört die Aufteilung der Bestellungen zum Kerngeschäft, der <strong>Core Domain</strong>. Für den Etikettendruck reicht vielleicht eine Standardlösung.</p>
    <p>Hier wähle ich zwei <strong>Bounded Contexts</strong>. Im Verkauf geht es um Bestellpositionen, Freigaben und Stornos. Im Lager geht es um Versandaufträge und Pakete. Jeder Kontext legt fest, was seine Begriffe bedeuten und welche Regeln gelten. Beide können im selben <a href="#/software-architecture/2/1">modularen Monolithen</a> leben.</p>
    <figure>
      <img class="article-sketch" src="site/sketches/ddd-contexts.svg" width="574" height="592" alt="Der Verkauf gibt sechs Stück aus Position A-42/1 frei. Das Lager übersetzt ReleasedForShipping in einen eigenen Versandauftrag A-42/1:1.">
      <figcaption>Eine kleine Context Map. Der Verkauf definiert die Freigabe. Das Lager übersetzt sie in sein eigenes Modell. Für dieselbe Position kann es später einen zweiten Versandauftrag geben.</figcaption>
    </figure>
    <p>Wie ${cite("ddd-context", "Martin Fowler")} beschreibt, gehören auch die Beziehungen zwischen den Modellen zum Entwurf. Der Verkauf meldet mit dem <a href="#/software-architecture/2/3">Ereignis</a> <code>ReleasedForShipping</code>, welche Menge er freigegeben hat. Das Lager übernimmt Artikelnummer, Menge und Freigabe-ID. Es braucht keinen Zugriff auf die gesamte Bestellung.</p>
    <p>Ein ähnlicher Unterschied findet sich in ${cite("ddd-shopify", "Shopifys GraphQL-API")}. Zu einer <code>Order</code> können mehrere <code>FulfillmentOrder</code>-Objekte gehören, sogar für denselben Standort. Sie beschreiben die vorgesehene Arbeit. Ein <code>Fulfillment</code> steht für ausgeführte Arbeit. Die Stornoregel unseres Shops ist eine eigene Annahme.</p>

    <h2>Taktisches Design · Wer schützt die Regel?</h2>
    <p>Im Verkauf darf die Summe aus freigegebenen und stornierten Stücken niemals größer sein als die bestellte Menge. Eine solche Regel heißt <strong>Invariante</strong>. ${cite("ddd-aggregate", "Vaughn Vernon")} empfiehlt, daran die Grenze eines <strong>Aggregats</strong> auszurichten. Welche Daten müssen wir bei einer Änderung gemeinsam konsistent halten?</p>
    <p>In unserem Shop lässt sich jede Position einzeln stornieren. Darum genügt die Bestellposition als Aggregat. Über ihre Wurzel, die <strong>Aggregate Root</strong> <code>OrderLine</code>, laufen alle Änderungen an diesen Mengen. Der Support ruft <code>cancel(4)</code> auf. Die Position selbst entscheidet, ob das zulässig ist.</p>
    <div class="codebox">
      <div>JavaScript · Ausschnitt aus OrderLine</div>
      <pre><code><b>get</b> cancellable() {
  <b>return</b> this.#ordered
    - this.#released
    - this.#cancelled;
}

cancel(pieces) {
  checkPieces(pieces);
  <b>if</b> (pieces &gt; this.cancellable)
    <b>throw new</b> RangeError();
  this.#cancelled += pieces;
}</code></pre>
    </div>
    <p>Die Prüfung gilt auch in der anderen Richtung. Storniert der Support zuerst vier Kabel, darf der Verkauf anschließend höchstens sechs freigeben. Im Lager prüft <code>ShippingJob.ship</code> für jedes Paket, ob der Auftrag noch genügend unversandte Stücke enthält.</p>
    <table class="guide-table">
      <caption>Position A-42/1 mit zehn Kabeln</caption>
      <thead><tr><th scope="col">Schritt</th><th scope="col">Stornierbar</th><th scope="col">Zu versenden</th></tr></thead>
      <tbody>
        <tr><th scope="row">6 freigegeben</th><td>4</td><td>6</td></tr>
        <tr><th scope="row">4 verschickt</th><td>4</td><td>2</td></tr>
        <tr><th scope="row">4 storniert</th><td>0</td><td>2</td></tr>
      </tbody>
    </table>
    <p>An der Position sieht man auch den Unterschied zwischen ${cite("ddd-tactical", "Entity und Value Object")}. Die Position bleibt über alle drei Schritte dieselbe <strong>Entität</strong> mit der ID <code>A-42/1</code>. Ihr unveränderlicher Mengenstand <code>line.quantities</code> ist ein <strong>Wertobjekt</strong>. Zwei identische Mengenstände sind austauschbar. Zwei Bestellpositionen mit diesen Mengen bleiben verschiedene Positionen.</p>

    <h2>Was passiert beim fünften Kabel?</h2>
    <p>Nach der Freigabe von sechs Kabeln versucht der Support, fünf zu stornieren. Dieser Test prüft die Ablehnung und stellt sicher, dass der Versuch die stornierbare Menge unverändert lässt.</p>
    <div class="codebox">
      <div>Node.js · Grenzfall vor dem ersten Versand</div>
      <pre><code><b>const</b> line = <b>new</b> OrderLine(
  <u>"A-42/1"</u>, <u>"USB-C"</u>, 10
);
line.releaseForShipping(6);

assert.throws(
  () =&gt; line.cancel(5),
  RangeError
);
assert.equal(line.cancellable, 4);</code></pre>
    </div>
    <p><a href="https://github.com/werzingerma/werzingerma.github.io/tree/2b653d95723c09c5bbb28ed8ba5af74b25d186c5/scripts/examples/ddd" target="_blank" rel="noopener">Demo und neun Tests auf GitHub ↗</a></p>
    <p>Ein Test probiert alle 121 Mengenpaare von null bis zehn in beiden Reihenfolgen aus. Die Demo läuft sequenziell im Speicher. Wenn zwei Prozesse dieselbe Position gleichzeitig bearbeiten, muss auch der Speicher veraltete Änderungen erkennen, etwa über eine Versionsnummer.</p>
    <p class="aside">Die nächste Frage an das Lager wäre, ob sich eine Freigabe noch zurücknehmen lässt. Wenn das Lager erst prüfen muss, ob das Paket schon unterwegs ist, braucht das Modell einen neuen Zustand wie „Rücknahme angefragt“. Erst nach der Bestätigung dürfte der Support die Menge wieder zur Stornierung anbieten.</p>

    <h2>Buch und Referenz</h2>
    ${reference(0, "ddd-learning")}
    ${reference(0, "ddd-evans")}
    <h2>Fachartikel</h2>
    ${reference(0, "ddd-context")}
    ${reference(0, "ddd-aggregate")}
    <h2>Dokumentation und Praxisbeispiel</h2>
    ${reference(0, "ddd-tactical")}
    ${reference(0, "ddd-shopify")}
  `;
}
