function resilience() {
  return `
    <p class="lede">Sechs Kunden prüfen gleichzeitig, ob das USB-C-Kabel lieferbar ist. Mit zwei API-Instanzen bekommen alle eine Antwort mit dem aktuellen Bestand. Dann fällt A aus. Die Umschaltung auf B klappt, trotzdem sehen zwei Kunden eine Fehlermeldung. Was fehlt dem Shop?</p>

    <h2>Welchen Ausfall soll der Shop verkraften?</h2>
    <p><strong>Redundanz</strong> heißt, dass für eine Aufgabe zusätzliche Komponenten oder Kapazitäten bereitstehen. Im Shop können A und B dieselben Anfragen bearbeiten. <strong>Fehlertoleranz</strong> beschreibt, welche Funktion trotz eines bestimmten Fehlers erhalten bleibt. Das lässt sich mit einer konkreten Anforderung prüfen.</p>
    <p class="aside">Wenn ein API-Prozess ausfällt, soll der Shop nach der Umschaltung weiterhin sechs gleichzeitige Bestandsanfragen korrekt beantworten können.</p>
    <p>Für eine solche ${cite("ft-fma", "Fehleranalyse")} gehe ich den Weg einer Anfrage entlang. Der <a href="#/software-architecture/3/2">Load Balancer</a> wählt A oder B. Beide kennen die Produktbeschreibung, fragen die Stückzahl aber beim selben Bestandsdienst ab.</p>
    <figure>
      <div class="sketch-pair">
        <img src="site/sketches/resilience-api.svg" width="412" height="536" alt="API A ist ausgefallen. API B erreicht weiterhin den Bestandsdienst und kann Anfragen übernehmen.">
        <img src="site/sketches/resilience-stock.svg" width="412" height="536" alt="Der gemeinsame Bestandsdienst ist ausgefallen. Beide APIs sind erreichbar, aber die Bestandsprüfung liefert jeweils HTTP 503.">
      </div>
      <figcaption>Für den Ausfall von A gibt es einen zweiten Weg. Beide Wege führen beim Prüfen des Bestands durch denselben Dienst.</figcaption>
    </figure>

    <h2>Wie viel Reserve braucht B?</h2>
    <p>In der Demo laufen zwei Node.js-Prozesse auf demselben Rechner. Der Testclient verteilt sechs HTTP-Anfragen abwechselnd auf A und B. Jede Instanz lässt zunächst vier Anfragen gleichzeitig zu. Der Bestandsdienst hält die Antworten so lange zurück, bis alle sechs Anfragen angekommen oder abgewiesen sind. So wird kein Platz vorzeitig wieder frei.</p>
    <table class="guide-table">
      <caption>Sechs gleichzeitige Bestandsprüfungen</caption>
      <thead><tr><th scope="col">Aktive APIs</th><th scope="col">Plätze je API</th><th scope="col">Erfolg</th><th scope="col">HTTP 503</th></tr></thead>
      <tbody>
        <tr><th scope="row">A und B</th><td>4</td><td>6</td><td>0</td></tr>
        <tr><th scope="row">Nur B</th><td>4</td><td>4</td><td>2</td></tr>
        <tr><th scope="row">Nur B</th><td>6</td><td>6</td><td>0</td></tr>
      </tbody>
    </table>
    <p>Im Normalbetrieb sind auf jeder Instanz drei von vier Plätzen belegt. Fällt A weg, braucht B zusätzlich zu den eigenen drei Plätzen noch drei weitere. Ein freier Platz reicht also nicht. Erst mit sechs Plätzen pro Instanz besteht der Shop den Ausfalltest in beide Richtungen.</p>
    <p>Bei der ${cite("ft-redundancy", "Aktiv-Aktiv-Konfiguration")} bedienen beide Instanzen schon im Normalbetrieb Kunden. Bei <strong>Aktiv-Passiv</strong> wartet eine Instanz in Reserve und übernimmt bei Bedarf. Diese Umschaltung heißt <strong>Failover</strong>. In beiden Fällen muss die verbleibende Kapazität für die vereinbarte Last reichen.</p>
    <p>Das Prinzip lässt sich auf <strong>N+1</strong> übertragen. Wenn wir für sechs Anfragen zwei Instanzen mit je drei Plätzen brauchen, können wir eine dritte dazustellen. Nach einem Ausfall bleiben sechs Plätze. Die ${cite("ft-stability", "Amazon Builders’ Library")} beschreibt, warum es sich lohnt, diese Reserve schon vor einer Störung bereitzuhalten. Das System kann die Last dann auch übernehmen, wenn gerade keine neuen Maschinen starten können.</p>
    <p>Die Demo beendet einen Prozess und prüft die nächste Anfrageserie nach der Umschaltung. Der Testclient kennt den Prozessstatus. Wie schnell ein echter Load Balancer den Ausfall bemerkt und was mit laufenden Anfragen passiert, bleibt offen. Die Plätze sind ein konfiguriertes Limit. Für die tatsächliche Leistungsgrenze braucht es einen Lasttest.</p>

    <h2>Warum überhaupt Anfragen ablehnen?</h2>
    <p>Wenn B immer mehr Arbeit annimmt, können die Wartezeiten steigen. Clients erreichen ihr Zeitlimit und versuchen es erneut. Diese zusätzliche Last kann schließlich auch B zum Ausfall bringen. Das Google-SRE-Buch beschreibt solche ${cite("ft-cascades", "Kaskadenausfälle")} und den ${cite("ft-overload", "Umgang mit Überlast")}.</p>
    <div class="codebox">
      <div>JavaScript · Vereinfachte Begrenzung pro Prozess</div>
      <pre><code><b>if</b> (active &gt;= limit) {
  <b>return</b> send(503, {
    reason: <u>"capacity"</u>
  });
}

active++;
<b>try</b> {
  <b>await</b> checkStock();
} <b>finally</b> {
  active--;
}</code></pre>
    </div>
    <p>Dieses gezielte Abweisen heißt <strong>Load Shedding</strong>. Vier Anfragen können weiterlaufen, zwei bekommen sofort einen Fehler. Der <code>finally</code>-Block gibt den Platz auch dann frei, wenn der Abruf fehlschlägt. Sofortige, unbegrenzte Wiederholungen durch die Clients würden B erneut belasten.</p>

    <h2>Was lässt sich ohne Bestandsdienst noch anzeigen?</h2>
    <p>Im zweiten Versuch laufen beide APIs. Ihre Bereitschaftsprüfung antwortet jeweils mit HTTP 200. Der gemeinsame Bestandsdienst liefert jetzt HTTP 503. Für die Verfügbarkeitsprüfung ist er ein <strong>Single Point of Failure</strong>. Auch zehn weitere API-Instanzen müssten ihn fragen.</p>
    <div class="codebox">
      <div>HTTP · Auszüge aus den Antworten während der Störung</div>
      <pre><code><b>GET</b> /product → 200
{
  <u>"title"</u>: <u>"USB-C-Kabel"</u>,
  <u>"stock"</u>: null
}

<b>GET</b> /availability → 503
{ <u>"reason"</u>: <u>"stock"</u> }</code></pre>
    </div>
    <p>Die Produktseite kann den Namen anzeigen und „Bestand momentan unbekannt“ melden. Der Wert <code>0</code> würde „ausverkauft“ bedeuten. An der Kasse fehlt dagegen die Grundlage für eine Lieferzusage. Diese bewusste Einschränkung auf weiterhin verlässliche Funktionen nennt man ${cite("ft-degrade", "Graceful Degradation")}.</p>
    <p>Der Test verwendet einen schnellen Fehler. Hängt der Bestandsdienst stattdessen, können wartende Aufrufe alle Plätze belegen. Dann leidet auch die Produktseite. Als Nächstes würde ich deshalb das Zeitlimit für die optionale Bestandsanzeige verkürzen und prüfen, ob die Seite bei einem langsamen Dienst bedienbar bleibt.</p>
    <p><a href="https://github.com/werzingerma/werzingerma.github.io/tree/503e8d00766146c57e345fa18e6a44eaa0f6d881/scripts/examples/resilience" target="_blank" rel="noopener">Demo mit zwei API-Prozessen und vier Tests auf GitHub ↗</a></p>

    <h2>Was kann beide Instanzen gleichzeitig treffen?</h2>
    <p>Eine <strong>Fehlerdomäne</strong> umfasst Komponenten, die durch denselben Fehler ausfallen können. Unsere zwei Prozesse teilen sich einen Rechner. Gegen dessen Ausfall hilft ein zweiter Host. Gegen eine fehlerhafte Konfiguration auf beiden Hosts hilft diese Trennung wenig.</p>
    <p>Beim ${cite("ft-cloudflare", "Cloudflare-Ausfall vom 2. Juli 2019")} lastete eine weltweit ausgerollte Firewall-Regel die CPU-Kerne für den Webverkehr an vielen Standorten gleichzeitig aus. Für den Shop würde ich neue Regeln deshalb zuerst auf einem kleinen Teil der Instanzen aktivieren. Vor dem weiteren Rollout würde ich dort echte Bestandsprüfungen mit der bisherigen Version vergleichen.</p>

    <h2>Architektur und Betrieb</h2>
    ${reference(0, "ft-fma")}
    ${reference(0, "ft-redundancy")}
    ${reference(0, "ft-stability")}
    ${reference(0, "ft-degrade")}
    <h2>Überlast und Ausfallberichte</h2>
    ${reference(0, "ft-cascades")}
    ${reference(0, "ft-overload")}
    ${reference(0, "ft-cloudflare")}
  `;
}
