function architectureDecisions() {
  return `
    <p class="lede">Im Code-Review fragt jemand, warum wir eine Tabelle, einen Hintergrundprozess und eine Fehleranzeige brauchen, um einen einzigen HTTP-Aufruf zu machen. Können wir das Lager nicht einfach direkt aufrufen?</p>

    <h2>Was verspricht der Button „Zum Versand freigeben“?</h2>
    <p>Im <a href="#/software-architecture/2/5">Beispiel zu Domain-Driven Design</a> gibt der Verkauf sechs von zehn Kabeln frei. Danach darf der Support nur noch vier stornieren. Bisher arbeiten Verkauf und Lager als Module in einem <a href="#/software-architecture/2/1">Monolithen</a> mit derselben Datenbank.</p>
    <div class="codebox">
      <div>JavaScript · Eine Transaktion für beide Module</div>
      <pre><code><b>await</b> db.transaction(<b>async</b> tx =&gt; {
  <b>const</b> release =
    <b>await</b> sales.release(tx, id, 6);
  <b>await</b> depot.accept(tx, release);
});</code></pre>
    </div>
    <p>Schlägt das Anlegen des Versandauftrags fehl, rollt die Datenbank auch die Freigabe zurück. Alle zehn Kabel bleiben stornierbar. Nach einem erfolgreichen Commit kann der Support dagegen sicher sein, dass der Auftrag im Lager vorliegt. Dafür nehmen wir in Kauf, dass ein Fehler im Lagermodul den Verkauf blockiert.</p>
    <p>Genau hier steckt eine <strong>Architekturentscheidung</strong>. Die beiden Module müssen dieselbe Transaktion nutzen können. Diese Abhängigkeit bestimmt, wie wir die Module später trennen können und welche Zusage unsere API geben darf.</p>

    <h2>Was ändert sich mit einem externen Lager?</h2>
    <p>Ein Dienstleister übernimmt den Versand. Auf den ersten Blick ändert sich nur eine Zeile.</p>
    <div class="codebox">
      <div>Diff · Ein HTTP-Aufruf in der lokalen Transaktion</div>
      <pre><code>- await depot.accept(tx, release);
+ await depotApi.send(release);</code></pre>
    </div>
    <p>Das Lager legt den Auftrag an. Die Antwort geht auf dem Rückweg verloren. Unser HTTP-Client meldet einen Timeout und die lokale Transaktion rollt zurück. Jetzt kann der Support zehn Kabel stornieren, während das Lager gerade sechs verpackt. Auch die umgekehrte Reihenfolge hat eine Lücke. Stürzt der Prozess nach dem Commit und vor dem HTTP-Aufruf ab, wartet das Lager vergeblich auf die Freigabe.</p>
    <p>Bevor wir eine Lösung wählen, fehlt eine fachliche Entscheidung. <strong>Darf der Verkauf eine Freigabe bestätigen, während das Lager unerreichbar ist?</strong> Wenn der Kunde eine garantierte Zusage des Lagers braucht, muss der Verkauf die Anfrage offenlassen oder ablehnen. Für unseren Shop genügt dem Support zunächst die verbindliche Freigabe durch den Verkauf.</p>

    <h2>Aus „hochverfügbar“ wird ein prüfbares Ziel</h2>
    <p>Die ${cite("adr-atam", "Architecture Tradeoff Analysis Method (ATAM)")} des Software Engineering Institute untersucht unter anderem, wie Architekturentscheidungen verschiedene Qualitätsziele beeinflussen. Für unser Review reicht ein einzelnes ${cite("adr-arc42", "Qualitätsszenario nach arc42")}. Die folgenden Zahlen sind Annahmen für den Beispielshop.</p>
    <p class="aside">Das Lager ist 15 Minuten lang unerreichbar. Der Verkauf muss weiterhin 20 Freigaben pro Minute dauerhaft speichern können. Spätestens 15 Minuten nach Wiederanlauf soll das Lager den Rückstand aufgeholt haben. Pro Freigabe darf höchstens ein Versandauftrag entstehen.</p>
    <p>Damit scheidet der direkte Aufruf als Voraussetzung für eine erfolgreiche Freigabe aus. Auch beliebig viele Wiederholungen liefern während des Ausfalls keine Lagerbestätigung. Wir wählen eine ${cite("eda-outbox", "Transactional Outbox")}. Der Verkauf speichert die Freigabe und den Auftrag zur Übermittlung gemeinsam. Ein Worker schickt die Daten später per HTTP ans Lager.</p>
    <figure>
      <div class="sketch-pair">
        <img src="site/sketches/adr-local.svg" width="412" height="462" alt="Bisher speichert eine gemeinsame Transaktion die Freigabe und den Versandauftrag im Lager.">
        <img src="site/sketches/adr-outbox.svg" width="412" height="462" alt="Mit externem Lager speichert die Transaktion die Freigabe und den Outbox-Eintrag. Der Versandauftrag entsteht erst durch einen späteren HTTP-Aufruf.">
      </div>
      <figcaption>Die gestrichelte Linie zeigt, was die Datenbank gemeinsam absichern kann. Der Versandauftrag liegt beim externen Dienst außerhalb dieser Grenze.</figcaption>
    </figure>
    <p>Der <strong>Trade-off</strong> wird im Support sichtbar. Der Verkauf kann weiterarbeiten, dafür verliert der Support die sofortige Gewissheit über den Lagerauftrag. Die Oberfläche muss „Freigegeben · Bestätigung des Lagers ausstehend“ anzeigen können. Lehnt das Lager dauerhaft ab, braucht der Betrieb einen Weg zur Klärung. Die sechs Kabel bleiben bis dahin gesperrt.</p>
    <p>Eine verlorene Antwort bleibt möglich. Bei jedem Versuch sendet der Worker dieselbe Freigabe-ID <code>A-42/1:1</code>. Wir setzen voraus, dass das Lager diese ID dauerhaft mit dem Auftrag speichert und bei einer Wiederholung den vorhandenen Auftrag zurückgibt. So verarbeitet es die Anfrage ${cite("eda-consumer", "idempotent")}. Die Bestellnummer wäre dafür zu grob. Eine zweite Teilfreigabe <code>A-42/1:2</code> braucht einen eigenen Auftrag.</p>

    <h2>Wie schnell muss das Lager aufholen?</h2>
    <p>Nach 15 Minuten warten 300 Freigaben. Schafft das Lager 50 pro Minute, könnte man mit sechs Minuten rechnen. Währenddessen kommen aber weiter 20 pro Minute hinzu. Für den Rückstand bleiben nur 30. Das Aufholen dauert also zehn Minuten.</p>
    <table class="guide-table">
      <caption>300 offene Freigaben bei weiterlaufendem Verkauf</caption>
      <thead><tr><th scope="col">Verarbeitet pro Minute</th><th scope="col">Abbau pro Minute</th><th scope="col">Dauer</th></tr></thead>
      <tbody>
        <tr><th scope="row">50</th><td>30</td><td>10 min</td></tr>
        <tr><th scope="row">40</th><td>20</td><td>15 min</td></tr>
        <tr><th scope="row">35</th><td>15</td><td>20 min</td></tr>
        <tr><th scope="row">20</th><td>0</td><td>Kein Abbau</td></tr>
      </tbody>
    </table>
    <p>Bei gleichmäßiger Last brauchen wir mindestens <strong>40 erfolgreiche Freigaben pro Minute</strong>. Damit fehlt jede Reserve. Im Lasttest würde ich die Verbindung zum Lager unterbrechen, den Worker neu starten und nach der Wiederverbindung zählen, wie viele verschiedene Freigaben das Lager tatsächlich bestätigt. Ein zweiter Test verwirft gezielt eine Antwort und prüft, ob genau ein Auftrag entsteht.</p>

    <h2>Was soll beim nächsten Code-Review noch nachvollziehbar sein?</h2>
    <p>Der Code zeigt, wie die Outbox funktioniert. Warum wir dem Support einen zusätzlichen Status zumuten, steht in einem <strong>Architecture Decision Record (ADR)</strong>. ${cite("adr-nygard", "Michael Nygard")} schlägt vor, jede wichtige Entscheidung mit ihrem Kontext und ihren Folgen kurz festzuhalten. So könnte die Kurzfassung im Repository aussehen.</p>
    <div class="codebox">
      <div>docs/adr/0002-outbox.md · Kurzfassung</div>
      <pre><code><b>Freigaben per Outbox zustellen</b>
Angenommen · ersetzt ADR 0001

<b>Grund</b>
Der Verkauf muss auch bei einem
Lagerausfall freigeben können.

<b>Entscheidung</b>
Wir bestätigen den lokalen Commit.
Ein Worker stellt die Daten zu.

<b>Folge</b>
Der Support sieht, welche Zusagen
ausstehen. Der Betrieb überwacht
die Wartezeit.

<b>Neu prüfen, wenn</b>
der Verkauf sofort einen Auftrag
im Lager garantieren muss.</code></pre>
    </div>
    <p>Die frühere Entscheidung für die gemeinsame Transaktion bleibt als „abgelöst“ erhalten. Wer beide Protokolle liest, sieht, welche Annahme weggefallen ist. Für eigene Entscheidungen bieten die ${cite("adr-madr", "MADR-Vorlagen")} Platz für die verworfenen Optionen. Besonders hilfreich finde ich einen Satz dazu, unter welcher Bedingung die stärkste Alternative gewinnen würde.</p>
    <p><a href="https://github.com/werzingerma/werzingerma.github.io/tree/0b0c0e841007bcd430681f9c50d65253d5595bc6/scripts/examples/decisions" target="_blank" rel="noopener">Beide Protokolle und die Modellrechnung mit Tests auf GitHub ↗</a></p>
    <p><a href="https://github.com/werzingerma/werzingerma.github.io/blob/0b0c0e841007bcd430681f9c50d65253d5595bc6/scripts/examples/decisions/template.md" target="_blank" rel="noopener">Deutsche ADR-Vorlage zum Kopieren ↗</a></p>

    <h2>Entscheidungen dokumentieren und bewerten</h2>
    ${reference(0, "adr-nygard")}
    ${reference(0, "adr-madr")}
    ${reference(0, "adr-atam")}
    ${reference(0, "adr-arc42")}
    <h2>Zustellung und Wiederholungen</h2>
    ${reference(0, "eda-outbox")}
    ${reference(0, "eda-consumer")}
  `;
}
