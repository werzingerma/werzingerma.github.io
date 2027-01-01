function loadBalancing() {
  return `
    <p class="lede">Instanz A exportiert gerade die Bestellungen des letzten Monats. Instanz B hat den Warenkorb schon ausgeliefert und ist wieder frei. Jetzt öffnet der nächste Kunde seinen Warenkorb. Warum schickt NGINX die Anfrage ausgerechnet an A?</p>

    <h2>Wer wählt die Instanz aus?</h2>
    <p>Im <a href="#/software-architecture/3/1">Beispiel zur horizontalen Skalierung</a> hat der Testclient die beiden Instanzen direkt angesprochen. Im Shop kennt der Browser nur eine Adresse. Unter dieser Adresse antwortet ein <strong>Load Balancer</strong>. Er nimmt die Anfrage entgegen, wählt eine verfügbare Instanz aus und leitet die Antwort zurück. In diesem Aufbau arbeitet er als Reverse Proxy.</p>
    <p>Entscheidend ist, wann er diese Wahl trifft. Ein <strong>Layer-4-Load-Balancer</strong> kann eine TCP-Verbindung an A weiterreichen. Über diese Verbindung laufen dann auch die folgenden Anfragen an A. Ein <strong>Layer-7-Proxy</strong>, der HTTP verarbeitet, kann für jede Anfrage neu entscheiden und dabei etwa den Pfad berücksichtigen. ${cite("lb-haproxy", "HAProxy")} beschreibt diese Unterscheidung anhand seiner Betriebsarten für TCP und HTTP.</p>
    <p>Der Unterschied fällt besonders bei ${cite("lb-http2", "HTTP/2")} auf. Ein Browser kann über dieselbe Verbindung mehrere Anfragen gleichzeitig schicken. Ein HTTP-Proxy kann daraus getrennte Anfragen an A und B machen.</p>

    <h2>Die dritte Anfrage entscheidet</h2>
    <p>Für den Vergleich habe ich NGINX vor zwei lokale HTTP-Server gesetzt. Beide haben dasselbe Gewicht. Die erste Anfrage startet auf A einen Export, dessen Antwort die Demo absichtlich zurückhält. Die zweite geht an B und liefert sofort den Warenkorb. Bis hierher verhalten sich beide Verfahren gleich.</p>
    <figure>
      <div class="sketch-pair">
        <img src="site/sketches/lb-round.svg" width="412" height="553" alt="Round Robin wählt für die dritte Anfrage wieder A, obwohl dort der Export noch läuft.">
        <img src="site/sketches/lb-least.svg" width="412" height="551" alt="Least Connections wählt B mit null aktiven Verbindungen. A hält noch eine Verbindung für den Export.">
      </div>
      <figcaption>Dieselbe Ausgangslage vor dem zweiten Abruf des Warenkorbs. Der farbige Pfeil zeigt, welche Instanz die nächste Anfrage erhält.</figcaption>
    </figure>
    <p><strong>Round Robin</strong> verteilt die Anfragen der Reihe nach. Nach A und B ist wieder A dran. Das ist bei gleichen Gewichten das ${cite("lb-nginx", "Standardverhalten von NGINX")}. Mit <code>weight=2</code> für A und dem Standardgewicht eins für B bekäme A auf Dauer ungefähr doppelt so viele Anfragen. Das ist sinnvoll, wenn Lasttests eine entsprechend höhere Kapazität zeigen.</p>
    <p><strong>Least Connections</strong> berücksichtigt die aktiven Verbindungen von NGINX zu den Backends. Bei gleichem Gewicht gewinnt die Instanz mit weniger aktiven Verbindungen. Bei Gleichstand entscheidet ${cite("lb-upstream", "NGINX nach gewichtetem Round Robin")}. Da B vor jedem weiteren Abruf fertig wird und A den Export offen hält, fällt die Wahl immer wieder auf B.</p>
    <table class="guide-table">
      <caption>Beobachtete Verteilung mit NGINX 1.30.9</caption>
      <thead><tr><th scope="col">Anfrage</th><th scope="col">Round Robin</th><th scope="col">Least Connections</th></tr></thead>
      <tbody>
        <tr><th scope="row">Export</th><td>A</td><td>A</td></tr>
        <tr><th scope="row">Abruf 1</th><td>B</td><td>B</td></tr>
        <tr><th scope="row">Abruf 2</th><td><strong>A</strong></td><td><strong>B</strong></td></tr>
        <tr><th scope="row">Abruf 3</th><td>B</td><td>B</td></tr>
        <tr><th scope="row">Abruf 4</th><td>A</td><td>B</td></tr>
      </tbody>
    </table>

    <h2>Eine Zeile in der NGINX-Konfiguration</h2>
    <p>Der Block <code>upstream</code> fasst die beiden Instanzen unter dem Namen <code>shop</code> zusammen. <code>proxy_pass</code> leitet eingehende Anfragen an diese Gruppe weiter. Für Round Robin reicht es, die Zeile <code>least_conn;</code> wegzulassen.</p>
    <div class="codebox">
      <div>nginx.conf · Ausschnitt aus dem http-Block</div>
      <pre><code><b>upstream</b> shop {
    <b>least_conn</b>;
    server 127.0.0.1:3001;
    server 127.0.0.1:3002;
}

<b>server</b> {
    listen 127.0.0.1:8080;
    location / {
        proxy_pass http://shop;
    }
}</code></pre>
    </div>
    <p>Die Demo verwendet freie Ports und zwei getrennte Gruppen für den direkten Vergleich. Zu den Backends nutzt sie HTTP/1.1 und schließt die Verbindung nach jeder Antwort. So entspricht in diesem Versuch jede offene Backend-Verbindung genau einer laufenden Anfrage. Automatische Wiederholungen sind f?r den Vergleich ausgeschaltet.</p>
    <p><a href="https://github.com/werzingerma/werzingerma.github.io/tree/67792f9c266b213f8cf241a5fb6dd72fd2dc36fe/scripts/examples/balancing" target="_blank" rel="noopener">NGINX-Konfiguration und ausführbare Demo auf GitHub ↗</a></p>

    <h2>Ist B wirklich weniger ausgelastet?</h2>
    <p>Der Export in der Demo wartet auf ein Signal und verbraucht dabei kaum CPU. A könnte in dieser Zeit problemlos einen Warenkorb ausliefern. Würde der Export dagegen den einzigen freien Datenbankzugang von A belegen, müsste der nächste Abruf dort warten. Für <code>least_conn</code> sehen beide Situationen gleich aus.</p>
    <p>Das ${cite("lb-sre", "Google-SRE-Buch")} beschreibt, wie unterschiedlich teuer Anfragen an denselben Dienst sein können. Für den Shop würde ich beide Verfahren bei derselben Anfragerate und demselben Anteil an Exporten vergleichen. Beim Öffnen des Warenkorbs interessiert mich, wie lange es dauert, bis 95 Prozent der Abrufe beantwortet sind. Diese Antwortzeit am 95. Perzentil und die Fehlerquote würde ich für <code>GET /cart</code> getrennt von den Exporten auswerten.</p>

    <h2>Was passiert, wenn A ausfällt?</h2>
    <p>Eine Instanz mit null Verbindungen kann gerade erst starten. Ein <strong>Health Check</strong> hilft bei der Frage, ob sie überhaupt Anfragen bekommen soll. Eine ${cite("lb-probes", "Readiness-Probe in Kubernetes")} kann einen Pod aus der regulären Verteilung nehmen, solange er noch Daten lädt. Eine Liveness-Probe prüft dagegen, ob der Container neu gestartet werden sollte.</p>
    <p>NGINX kann auch aus Fehlern im laufenden Verkehr lernen. Mit <code>max_fails=2 fail_timeout=10s</code> gilt A nach zwei gewerteten Fehlversuchen innerhalb von zehn Sekunden für zehn Sekunden als nicht verfügbar. Welche Fehler zählen und wann NGINX eine Anfrage an B weitergeben darf, regelt ${cite("lb-proxy", "proxy_next_upstream")}.</p>
    <p class="aside">Beim Hinzufügen eines Kabels kann A die Änderung bereits gespeichert haben, bevor die Verbindung abbricht. Wiederholt B denselben POST, liegen womöglich zwei Kabel im Warenkorb. NGINX wiederholt bereits weitergeleitete POSTs standardmäßig nicht. Soll der Shop solche Wiederholungen erlauben, muss er denselben Klick etwa über eine gemeinsame Aktions-ID wiedererkennen.</p>

    <h2>Verfahren und Betrieb</h2>
    ${reference(0, "lb-sre")}
    ${reference(0, "lb-haproxy")}
    ${reference(0, "lb-http2")}
    ${reference(0, "lb-probes")}
    <h2>NGINX-Konfiguration</h2>
    ${reference(0, "lb-nginx")}
    ${reference(0, "lb-upstream")}
    ${reference(0, "lb-proxy")}
  `;
}
