function distributedSystems() {
  return `
    <p class="lede">Der Shop fragt im Lager nach einem Versandauftrag. „Kein Auftrag vorhanden.“ Der Kunde storniert, das Lager bestätigt mit HTTP 200. Kurz darauf stehen sechs USB-C-Kabel zum Versand bereit. Wie kann das passieren, wenn das Lager zu keinem Zeitpunkt eine falsche Auskunft gegeben hat?</p>

    <h2>Was macht ein System verteilt?</h2>
    <p>Der Shop nimmt Bestellungen an, das Lager verwaltet Versandaufträge. Beide Programme haben ihren eigenen Zustand und tauschen Nachrichten aus. Sie können unabhängig voneinander weiterarbeiten, langsamer werden oder ausfallen. Zusammen sollen sie dem Kunden eine verlässliche Zusage machen.</p>
    <p>Solche verteilten Systeme begegnen uns schon bei einer Webanwendung mit separatem Datenbankserver. Auch die beiden API-Instanzen hinter dem <a href="#/software-architecture/3/2">Load Balancer</a> gehören dazu. Wir können Arbeit auf mehrere Rechner verteilen. Dafür müssen wir mit <strong>Teilausfällen</strong> umgehen. Zum Beispiel kann das Lager noch Aufträge speichern, obwohl der Shop keine Antwort mehr von ihm erhält. Die ${cite("ds-aws", "Amazon Builders’ Library")} beschreibt, warum solche Situationen schwer zu erkennen sind.</p>

    <h2>Was weiß der Shop nach einem Timeout?</h2>
    <p>Der Shop beauftragt das Lager, sechs Kabel zu versenden. Die ID <code>A-42-1</code> gehört zu dieser einen Freigabe. Der Shop kennt sie schon vor dem ersten Aufruf.</p>
    <div class="codebox">
      <div>HTTP · Versandauftrag anlegen</div>
      <pre><code><b>PUT</b> /jobs/A-42-1 HTTP/1.1
Host: lager
Content-Type: application/json
Content-Length: 11

{<u>"units"</u>:6}</code></pre>
    </div>
    <p>Für die Demo laufen Shop und Lager als getrennte Node.js-Prozesse auf demselben Rechner. Ich halte die Verarbeitung im Lager einmal unmittelbar vor dem Speichern an und einmal direkt danach. Der Shop bricht in beiden Fällen nach Ablauf seiner Wartefrist den HTTP-Aufruf ab und fragt per GET nach dem aktuellen Stand.</p>
    <figure>
      <div class="sketch-pair">
        <img src="site/sketches/ds-before.svg" width="412" height="544" alt="Links der Shop, rechts das Lager. Der PUT wartet vor dem Speichern. Nach dem Timeout findet der GET keinen Auftrag.">
        <img src="site/sketches/ds-after.svg" width="412" height="544" alt="Das Lager speichert den Auftrag, hält die Antwort aber zurück. Nach demselben Timeout liefert der GET einen offenen Auftrag.">
      </div>
      <figcaption>Die Zeit läuft von oben nach unten. Beim Timeout kann der Shop die beiden Fälle noch nicht unterscheiden.</figcaption>
    </figure>
    <p>Der Timeout bedeutet nur, dass der Shop innerhalb seiner Frist kein Ergebnis erhalten hat. Ein Abbruch kann dem Server signalisieren, dass er laufende Arbeit beenden soll. Die ${cite("ds-cancel", "gRPC-Dokumentation")} erklärt, wie Client und Server dabei zusammenarbeiten. Ein bereits abgeschlossener Datenbank-Commit bleibt bestehen.</p>
    <p>Auch der GET im linken Bild ist korrekt. Er beschreibt den Zustand <strong>zum Zeitpunkt der Abfrage</strong>. Darüber, ob der erste Aufruf noch etwas speichern wird, sagt er nichts aus.</p>

    <h2>Welche Reihenfolge ist tatsächlich garantiert?</h2>
    <p>${cite("ds-lamport", "Leslie Lamport")} nennt die kausale Reihenfolge von Ereignissen <em>happened-before</em>. Ein Prozess führt seine lokalen Schritte in einer Reihenfolge aus. Das Senden einer Nachricht geht ihrem Empfang voraus. Solche Beziehungen lassen sich verketten. Gibt es in keiner Richtung eine solche Kette, sind die Ereignisse nebenläufig. Sie müssen dafür nicht zur selben Uhrzeit stattfinden.</p>
    <p>Eine erfolgreiche Antwort nach dem Speichern hätte dem Shop eine solche Kette geliefert. Das Lager speichert, sendet die Bestätigung und der Shop empfängt sie, bevor er die nächste Anfrage abschickt. Beim Timeout fehlt diese Bestätigung. Der Shop kann die Stornierung losschicken, während der erste Handler im Lager noch wartet.</p>

    <h2>Warum reicht ein idempotentes DELETE nicht?</h2>
    <p>Der Kunde möchte jetzt stornieren. In der ersten Variante entfernt das Lager den offenen Auftrag. Fehlt die Zeile bereits, meldet es ebenfalls Erfolg.</p>
    <div class="codebox">
      <div>SQLite · Die erste Variante vergisst die Stornierung</div>
      <pre><code><b>DELETE FROM</b> jobs
<b>WHERE</b> id = ?
  <b>AND</b> state = <u>'open'</u>;</code></pre>
    </div>
    <p>Im linken Ablauf löscht das Lager null Zeilen. Dann lasse ich den wartenden PUT weiterlaufen. Er findet eine freie ID und legt den Auftrag an. Die Stornierung hat den ursprünglichen Auftrag überholt.</p>
    <p>PUT und DELETE sind nach ${cite("ds-http", "RFC 9110")} idempotent. Eine identische Wiederholung soll dieselbe beabsichtigte Wirkung haben wie ein einzelner Aufruf. <strong>Die Reihenfolge zweier unterschiedlicher Operationen kann das Ergebnis trotzdem verändern.</strong> Auch eine spätere Wiederholung eines alten PUT kann einen gelöschten Auftrag zurückbringen. Amazon diskutiert solche ${cite("ds-retry", "verspäteten Anfragen")} am Beispiel von EC2.</p>

    <h2>Wie bleibt eine bestätigte Stornierung gültig?</h2>
    <p>Für unseren Shop vereinbaren wir eine Regel. Sobald das Lager die Stornierung bestätigt hat, darf unter dieser Freigabe-ID kein neuer Versandauftrag mehr entstehen. Deshalb speichert das Lager die Stornierung auch dann, wenn der Auftrag noch fehlt.</p>
    <div class="codebox">
      <div>SQLite · Storno vermerken, offene Aufträge schließen</div>
      <pre><code><b>INSERT INTO</b> jobs (id, state)
<b>VALUES</b> (?, <u>'cancelled'</u>)
<b>ON CONFLICT</b> (id) <b>DO UPDATE</b>
<b>SET</b> state = <u>'cancelled'</u>
<b>WHERE</b> jobs.state = <u>'open'</u>;</code></pre>
    </div>
    <p>Beim Anlegen verwendet der PUT <code>ON CONFLICT (id) DO NOTHING</code>. Der Stornovermerk belegt die ID und verhindert so das spätere Einfügen. Ist das Paket schon verschickt, bleibt der Status <code>shipped</code> erhalten und das Lager lehnt die Stornierung mit HTTP 409 ab.</p>
    <table class="guide-table">
      <caption>Endzustand, nachdem auch der erste PUT fertig ist</caption>
      <thead><tr><th scope="col">Pause beim PUT</th><th scope="col">Nur löschen</th><th scope="col">Mit Vermerk</th></tr></thead>
      <tbody>
        <tr><th scope="row">Vor dem Speichern</th><td><strong>offen</strong></td><td>storniert</td></tr>
        <tr><th scope="row">Nach dem Speichern</th><td>kein Eintrag</td><td>storniert</td></tr>
      </tbody>
    </table>
    <p>Die Demo behält den Vermerk dauerhaft. Ein ähnliches Prinzip nutzt ${cite("ds-tombstones", "Apache Cassandra mit Tombstones")}, damit gelöschte Daten beim Abgleich mit einer alten Replik nicht wieder auftauchen. Im Shop müsste ich vor dem Aufräumen klären, wie lange ein alter Auftrag noch aus einem Retry oder einer <a href="#/software-architecture/3/4">Warteschlange</a> eintreffen kann.</p>
    <p class="aside">Nach einem Timeout zeigt der Shop zunächst „Bestätigung ausstehend“. Erst wenn das Lager die Stornierung verbindlich gespeichert und bestätigt hat, darf der Shop dem Kunden „Storniert“ anzeigen. Auch die Antwort auf die Stornierung selbst kann verloren gehen.</p>
    <p><a href="https://github.com/werzingerma/werzingerma.github.io/tree/79309a8736ba9f18b9313a4d41d4997a790d831c/scripts/examples/distributed" target="_blank" rel="noopener">Beide HTTP-Abläufe und sieben Tests auf GitHub ↗</a></p>

    <h2>Grundlagen und Praxis</h2>
    ${reference(0, "ds-aws")}
    ${reference(0, "ds-lamport")}
    ${reference(0, "ds-retry")}
    <h2>Protokolle und Speicherung</h2>
    ${reference(0, "ds-http")}
    ${reference(0, "ds-cancel")}
    ${reference(0, "ds-tombstones")}
  `;
}
