function caching() {
  return `
    <p class="lede">Der Shop hat den Preis für ein USB-C-Kabel gerade auf 9,99 € gesenkt. Auf der Produktseite steht noch 12,99 €. Nach dem Neuladen stimmt der Preis, beim nächsten Aufruf ist er wieder falsch. Wie kann das passieren, obwohl beide API-Instanzen den Eintrag nach der Preisänderung invalidiert haben?</p>

    <h2>Welche Abfrage können wir uns sparen?</h2>
    <p>Im <a href="#/software-architecture/3/2">Shop mit Load Balancer</a> kann jede Anfrage bei A oder B landen. Beide lesen die Preise aus derselben Datenbank. Wenn tausend Kunden dasselbe Kabel ansehen, fragen wir immer wieder denselben Wert ab. Ein <strong>Cache</strong> hält eine Kopie bereit, die sich schneller oder mit weniger Aufwand abrufen lässt.</p>
    <p>Bei ${cite("cache-aside", "Cache-Aside")} prüft die Anwendung zuerst den Cache. Fehlt der Preis oder ist er abgelaufen, liest sie ihn aus der Datenbank und speichert eine Kopie. Das ist ein <strong>Cache Miss</strong>. Beim nächsten Abruf kann sie den Preis direkt zurückgeben. Das ist ein <strong>Cache Hit</strong>.</p>
    <figure>
      <div class="sketch-pair">
        <img src="site/sketches/cache-miss.svg" width="412" height="454" alt="Cache Miss. Die API findet keinen Eintrag, liest 9,99 Euro aus der Datenbank und speichert den Preis im Cache.">
        <img src="site/sketches/cache-hit.svg" width="412" height="454" alt="Cache Hit. Der Cache liefert 9,99 Euro. Die API überspringt die Datenbankabfrage.">
      </div>
      <figcaption>Zwei aufeinanderfolgende Abrufe desselben Preises auf derselben Instanz.</figcaption>
    </figure>

    <h2>Wer darf dieselbe Antwort bekommen?</h2>
    <p>Für den öffentlichen Preis des Kabels verwenden wir den Schlüssel <code>price:cable:DE:EUR</code>. Er unterscheidet Artikel, Markt und Währung. Enthält das Ergebnis bereits einen persönlichen Rabatt, könnte der nächste Kunde denselben Rabatt sehen. Ich würde deshalb den öffentlichen Preis zwischenspeichern und den Rabatt anschließend berechnen.</p>
    <p>Eine <strong>Time to Live (TTL)</strong> von 30 Sekunden bedeutet in unserem Code, dass wir die Kopie ab dem Speichern 30 Sekunden lang verwenden dürfen. Sobald sich der Preis ändert, löschen wir sie vorzeitig. Das heißt <strong>Invalidierung</strong>. Wird der Speicher knapp, kann ein Cache auch noch gültige Einträge verdrängen. ${cite("cache-redis", "Redis")} bietet dafür unter anderem eine Annäherung an <em>Least Recently Used</em> an. Sie bevorzugt beim Entfernen Schlüssel, auf die lange niemand zugegriffen hat.</p>

    <h2>Wie kommen die 12,99 € zurück?</h2>
    <p>Die entscheidende Stelle steckt direkt hinter dem <code>await</code>. Während A auf das Ergebnis wartet, kann B den Preis ändern.</p>
    <div class="codebox">
      <div>JavaScript · Was bei einem Cache Miss passiert</div>
      <pre><code><b>const</b> value = <b>await</b> load();
entries.set(key, {
  value,
  until: now() + ttlMs
});
<b>return</b> value;</code></pre>
    </div>
    <p>Für die Demo habe ich zwei lokale Caches und eine gemeinsame SQLite-Datenbank in einem Node.js-Prozess verwendet. Ich halte die erste Antwort gezielt zurück. Die Datenbank hat die Abfrage dabei schon ausgeführt.</p>
    <table class="guide-table">
      <caption>Der alte Preis bekommt eine neue TTL</caption>
      <thead><tr><th scope="col">Schritt</th><th scope="col">Datenbank</th><th scope="col">Cache A</th></tr></thead>
      <tbody>
        <tr><th scope="row">A liest, Antwort wartet</th><td>12,99 €</td><td>leer</td></tr>
        <tr><th scope="row">B speichert und invalidiert</th><td>9,99 €</td><td>leer</td></tr>
        <tr><th scope="row">A erhält die alte Antwort</th><td>9,99 €</td><td><strong>12,99 €</strong></td></tr>
      </tbody>
    </table>
    <p>Die Invalidierung kam bei A an. Zu diesem Zeitpunkt gab es dort noch gar keinen Eintrag zum Löschen. Erst danach schreibt A den alten Preis in den Cache. Seine 30 Sekunden beginnen jetzt. ${cite("cache-meta", "Meta Engineering")} beschreibt diese Art von Wettlauf zwischen dem Befüllen und dem Invalidieren eines Caches.</p>

    <h2>Was ändert sich, wenn wir den laufenden Abruf speichern?</h2>
    <p>Ein JavaScript-Promise steht für ein Ergebnis, das erst später vorliegt. Wir können es sofort in die Map eintragen. Kommt während des Ladens die Invalidierung, entfernt sie genau diesen Eintrag.</p>
    <div class="codebox">
      <div>JavaScript · Laufenden Abruf teilen, Fehlerpfad gekürzt</div>
      <pre><code><b>const</b> hit = entries.get(key);
<b>if</b> (hit &amp;&amp; now() &lt; hit.until) {
  <b>return</b> hit.promise;
}

<b>const</b> entry = { until: Infinity };
entry.promise = Promise.resolve()
  .then(load)
  .then(value =&gt; {
    entry.until = now() + ttlMs;
    <b>return</b> value;
  });

entries.set(key, entry);
<b>return</b> entry.promise;</code></pre>
    </div>
    <p>Die erste Anfrage erhält weiterhin 12,99 €. Wenn ihr Ergebnis eintrifft, ändert sie nur noch das Ablaufdatum ihres eigenen Objekts. Dieses Objekt hängt nach dem Löschen nicht mehr in der Map. Die nächste Anfrage an A lädt deshalb die korrekten <strong>9,99 €</strong>. Im vollständigen Code entfernt ein fehlgeschlagener Abruf seinen Eintrag nur, wenn ihn inzwischen niemand ersetzt hat.</p>
    <p>Das hilft auch bei einem <strong>Cache Stampede</strong>. Treffen viele Anfragen gleichzeitig auf einen leeren Cache, können sie alle dieselbe teure Abfrage auslösen. In einem zweiten Test starten 20 Abrufe für denselben Schlüssel. Mit der ersten Variante läuft die Ladefunktion 20-mal, mit dem gemeinsamen Promise <strong>einmal</strong>. Amazon nennt das ${cite("cache-aws", "Request Coalescing")}. In Go gibt es dafür das Paket ${cite("cache-singleflight", "singleflight")}.</p>
    <p><a href="https://github.com/werzingerma/werzingerma.github.io/tree/7f49af844b0595fd1d524e2f254816399fe9b4d9/scripts/examples/caching" target="_blank" rel="noopener">Beide Cache-Varianten und sieben Tests auf GitHub ↗</a></p>

    <h2>Wo endet diese Garantie?</h2>
    <p><code>Infinity</code> hält den Eintrag gültig, bis der Abruf abgeschlossen ist. Hängt der Abruf, warten alle weiteren Aufrufer mit. Im Betrieb braucht der Abruf deshalb ein Zeitlimit. Außerdem würde ich die Größe der Map begrenzen. Die Demo ersetzt abgelaufene Einträge erst beim nächsten Zugriff.</p>
    <p>Das Promise gehört zu einer Instanz. Verpasst A die Nachricht über die Preisänderung, liefert A im Test wieder den alten Preis. Bei einem gemeinsamen Cache können sich mehrere Prozesse ebenfalls gegenseitig überholen. Im Paper ${cite("cache-leases", "Scaling Memcache at Facebook")} beschreiben die Autoren dafür <em>Leases</em>. Ein Client bekommt beim Miss ein Token zum späteren Schreiben. Eine Invalidierung kann dieses Token entwerten, sodass der Cache die verspätete Antwort ablehnt.</p>
    <p>Auch der Browser kann eine Kopie besitzen. <code>Cache-Control: no-cache</code> erlaubt ihm, die HTTP-Antwort zu speichern, verlangt aber vor der Wiederverwendung eine erfolgreiche Validierung. <code>no-store</code> untersagt das Speichern dieser Antwort im ${cite("cache-http", "HTTP-Cache")}. Beide Header lassen unsere JavaScript-Map unberührt.</p>
    <p class="aside">Für den Shop würde ich an der Kasse den verbindlichen Preis erneut gegen die maßgebliche Datenquelle prüfen. Eine hohe Trefferquote zeigt, wie oft der Cache eine Anfrage bedient hat. Ob der angezeigte Preis stimmt, lässt sich daraus nicht ablesen.</p>

    <h2>Praxis und Forschung</h2>
    ${reference(0, "cache-aside")}
    ${reference(0, "cache-aws")}
    ${reference(0, "cache-meta")}
    ${reference(0, "cache-leases")}
    <h2>Werkzeuge und Standards</h2>
    ${reference(0, "cache-redis")}
    ${reference(0, "cache-singleflight")}
    ${reference(0, "cache-http")}
  `;
}
