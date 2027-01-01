function messaging() {
  return `
    <p class="lede">Der Shop soll sechs USB-C-Kabel verschicken. Zwei Lagerprozesse stehen bereit, aber nur einer soll den Versandauftrag anlegen. Eine Woche später möchte der Support wissen, wie oft eine Bestellung in mehreren Paketen verschickt wurde. Welche Nachrichten müssen dann noch da sein?</p>

    <h2>Arbeit verteilen oder den Verlauf behalten?</h2>
    <p>Wir greifen die Bestellung A-42 aus dem <a href="#/software-architecture/2/5">DDD-Beispiel</a> auf. Der Verkauf hat sechs Kabel freigegeben. Das Lager verschickt zuerst vier Kabel in Paket P1 und danach zwei in P2. Aus diesem Ablauf entstehen zwei verschiedene Arten von Nachrichten.</p>
    <p><strong>„Lege einen Versandauftrag an“</strong> ist ein Auftrag, auch <em>Command</em> genannt. Der Verkauf legt ihn in eine Warteschlange. Ein Worker holt ihn ab und bestätigt die Verarbeitung. Weitere Worker können währenddessen die nächsten Aufträge übernehmen.</p>
    <p><strong>„Paket P1 wurde verschickt“</strong> ist ein Ereignis, ein <em>Event</em>. Wir hängen es an einen fortlaufenden Verlauf an. Der Support kann daraus die Pakete einer Bestellung anzeigen. Eine Statistik kann später dieselben Ereignisse lesen und Teillieferungen zählen.</p>
    <figure>
      <div class="sketch-pair">
        <img src="site/sketches/mq-queue.svg" width="413" height="519" alt="Work Queue mit einem Auftrag über sechs Kabel. Worker A übernimmt ihn, Worker B wartet auf weitere Arbeit.">
        <img src="site/sketches/mq-stream.svg" width="413" height="519" alt="Event Stream mit P1 über vier und P2 über zwei Kabel. Verlauf und Statistik lesen beide Pakete unabhängig voneinander.">
      </div>
      <figcaption>Links teilen sich zwei Worker die Arbeit. Rechts hat jede Auswertung einen eigenen Lesestand.</figcaption>
    </figure>
    <p>Die Bedeutung einer Nachricht und ihre Aufbewahrung sind getrennte Entscheidungen. Auch ein Event kann in einer Queue landen. Im Artikel über <a href="#/software-architecture/2/3">Event-driven Architecture</a> bekommt jeder Empfänger über einen ${cite("eda-pubsub", "RabbitMQ Fanout Exchange")} eine eigene Queue. Eine erst morgen angeschlossene Queue erhält dadurch allerdings keine Kopien der gestrigen Ereignisse.</p>

    <h2>Was passiert zwischen Speichern und Bestätigen?</h2>
    <p>Für den Versuch nutze ich NATS JetStream als <strong>Broker</strong>. Das ist der Dienst, der Nachrichten annimmt, speichert und zustellt. Die beiden Worker A und B teilen sich einen ${cite("mq-pool", "dauerhaften Consumer")} namens <code>warehouse</code>. JetStream merkt sich für ihn, welche Aufträge noch auf eine Bestätigung warten.</p>
    <div class="codebox">
      <div>Python · Einen Auftrag abholen und bestätigen</div>
      <pre><code>[msg] = <b>await</b> worker.fetch(
    1, timeout=5
)
save_job(db, msg)
<b>await</b> msg.ack_sync()</code></pre>
    </div>
    <p><code>save_job</code> speichert den Auftrag in SQLite und schließt die Transaktion ab. Erst dann bestätigt der Worker dem Broker per <strong>Acknowledgment</strong>, kurz Ack, dass er fertig ist. Würde er zuerst bestätigen und vor dem Speichern ausfallen, könnte der Auftrag verloren gehen.</p>
    <p>Jetzt unterbreche ich die Verbindung von A direkt nach dem Speichern. Das Ack bleibt aus. Nach der für den Test auf eine Sekunde gesetzten ${cite("mq-ack", "Bestätigungsfrist")} erhält B dieselbe Nachricht. Das ist die Kehrseite von <strong>At-least-once</strong>. Ein Auftrag kann mehrfach zur Verarbeitung ankommen.</p>
    <div class="codebox">
      <div>SQLite · Die Freigabe-ID ist der Primärschlüssel</div>
      <pre><code><b>INSERT INTO</b> jobs
  (release_id, units)
<b>VALUES</b> (?, ?)
<b>ON CONFLICT</b> (release_id)
<b>DO NOTHING</b>;</code></pre>
    </div>
    <p>Für <code>A-42/1:1</code> existiert schon ein Auftrag. B fügt keine zweite Zeile ein und kann bestätigen. Das Ergebnis sind <strong>zwei Zustellungen, ein Auftrag und eine leere Queue</strong>. Die Bestellnummer allein wäre als Schlüssel zu grob, denn dieselbe Bestellung kann später eine weitere Versandfreigabe bekommen.</p>
    <p>Der eindeutige Schlüssel schützt nur die eigene Tabelle. Wenn der Worker beim Paketdienst ein kostenpflichtiges Etikett anfordert, muss auch dieser Aufruf Wiederholungen erkennen können. ${cite("eda-confirms", "RabbitMQ Work Queues")} haben nach einem Verbindungsabbruch ein ähnliches Problem.</p>

    <h2>Wie weit reicht ein Replay?</h2>
    <p>Für die Paketereignisse ändere ich die ${cite("mq-retention", "Aufbewahrungsregel")} im selben Broker. In der Work Queue entfernt das Ack den erledigten Auftrag. Im zweiten Stream bleiben die Ereignisse nach dem Ack gespeichert. Für den Versuch behalte ich höchstens zwei Nachrichten und lasse jeweils die älteste verdrängen.</p>
    <table class="guide-table">
      <caption>Was ein neu gestarteter Leser noch auswerten kann</caption>
      <thead><tr><th scope="col">Leser</th><th scope="col">Pakete</th><th scope="col">Stück</th></tr></thead>
      <tbody>
        <tr><th scope="row">Verlauf</th><td>P1, P2</td><td>6</td></tr>
        <tr><th scope="row">Statistik nach dem Ack</th><td>P1, P2</td><td>6</td></tr>
        <tr><th scope="row">Neuaufbau nach P3</th><td>P2, P3</td><td>5</td></tr>
      </tbody>
    </table>
    <p>Die Statistik startet erst, nachdem der Verlauf beide Pakete bestätigt hat. Mit einem ${cite("mq-replay", "eigenen Consumer")} kann sie trotzdem ab dem ersten gespeicherten Ereignis lesen. Dieses erneute Durchlaufen nennt man <strong>Replay</strong>.</p>
    <div class="codebox">
      <div>Python · Die Statistik erhält einen eigenen Namen</div>
      <pre><code>start = DeliverPolicy.ALL
sub = <b>await</b> js.pull_subscribe(
    <u>"shipping.sent"</u>,
    durable=<u>"analytics"</u>,
    stream=<u>"EVENTS"</u>,
    config=ConsumerConfig(
        deliver_policy=start
    )
)</code></pre>
    </div>
    <p><code>ALL</code> legt fest, wo dieser neue Consumer beginnt. Verbindet sich die Statistik später wieder mit <code>analytics</code>, kennt JetStream ihren bisherigen Stand. Für einen vollständigen Neuaufbau nutzt die Demo deshalb einen neuen Namen.</p>
    <p>Dann kommt Paket P3 mit drei Kabeln für eine andere Bestellung hinzu. P1 fällt aus dem Stream. Ein neuer Leser sieht nur noch zwei plus drei Kabel. Von den insgesamt neun fehlen ihm vier. Für A-42 sieht es jetzt sogar so aus, als hätte es nur ein Paket gegeben.</p>
    <p class="aside">Soll der Support die letzten 30 Tage neu auswerten können, müssen die Ereignisse für diesen Zeitraum verfügbar bleiben. Auch ein zusätzliches Größenlimit muss bei hoher Last dafür ausreichen. Alternativ braucht die Auswertung ein Archiv.</p>
    <p>Die Demo prüft beide Abläufe getrennt. Sie simuliert den Ausfall durch einen Verbindungsschluss und veröffentlicht die drei Paketereignisse als Testdaten.</p>
    <p><a href="https://github.com/werzingerma/werzingerma.github.io/tree/384064ea02731a4e4d778a084123c25da3bdb021/scripts/examples/messaging" target="_blank" rel="noopener">Python-Demo mit lokalem NATS-Server und Prüfungen auf GitHub ↗</a></p>

    <h2>Wie passt Kafka dazu?</h2>
    <p>In ${cite("mq-kafka", "Apache Kafka")} besteht ein Topic aus einer oder mehreren Partitionen. Jede Partition ist eine geordnete Folge von Einträgen. Der <strong>Offset</strong> bezeichnet eine Position innerhalb dieser Partition. Sollen die Paketereignisse einer Bestellung in der Reihenfolge ihrer Veröffentlichung gelesen werden, würde ich die Bestell-ID als Schlüssel verwenden und auf eine stabile Zuordnung zur Partition achten.</p>
    <p>Innerhalb einer klassischen ${cite("mq-consumer", "Consumer Group")} teilen sich die Leser die Partitionen. Bei drei Partitionen und vier Lesern bleibt einer ohne Partition. Eine zweite Gruppe kann dieselben Ereignisse unabhängig auswerten. Nach einem Neustart setzt sie an ihren gespeicherten Offsets wieder an, sofern diese noch verfügbar sind.</p>
    <p>Für den Shop würde ich neue Worker an den bestehenden Versand-Consumer hängen, wenn sich Aufträge stauen. Für die neue Statistik würde ich einen eigenen Lesestand anlegen. Sonst könnten sich Verlauf und Statistik die Pakete untereinander aufteilen und beide Berichte wären unvollständig.</p>

    <h2>Aufträge und Zustellung</h2>
    ${reference(0, "mq-pool")}
    ${reference(0, "mq-ack")}
    ${reference(0, "eda-confirms")}
    ${reference(0, "eda-pubsub")}
    <h2>Aufbewahrung und Lesepositionen</h2>
    ${reference(0, "mq-retention")}
    ${reference(0, "mq-replay")}
    ${reference(0, "mq-kafka")}
    ${reference(0, "mq-consumer")}
  `;
}
