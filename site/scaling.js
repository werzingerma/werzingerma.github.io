function scaling() {
  return `
    <p class="lede">Ich lege ein USB-C-Kabel in den Warenkorb. Die API bestätigt ein Stück. Beim Öffnen des Warenkorbs ist er leer. Beide Anfragen waren erfolgreich. Die einzige Änderung am Shop war der Start einer zweiten API-Instanz.</p>

    <h2>Ein größerer Server oder zwei kleine?</h2>
    <p>Angenommen, die Shop-API läuft auf einer virtuellen Maschine mit zwei virtuellen CPU-Kernen und 4 GiB Arbeitsspeicher. Wenn viele Kunden gleichzeitig bestellen, steigen die Antwortzeiten. Für eine erste Überlegung nehmen wir an, dass wir die verfügbaren Ressourcen verdoppeln können.</p>
    <figure>
      <div class="sketch-pair">
        <img src="site/sketches/scale-up.svg" width="413" height="510" alt="Vertikal skalieren. Eine Instanz wächst von zwei auf vier vCPU und von 4 auf 8 GiB RAM.">
        <img src="site/sketches/scale-out.svg" width="412" height="510" alt="Horizontal skalieren. Eine zweite Instanz mit ebenfalls zwei vCPU und 4 GiB RAM kommt hinzu.">
      </div>
      <figcaption>In beiden Fällen stehen insgesamt vier vCPU und 8 GiB RAM zur Verfügung. Nur links kann ein einzelner Prozess auf mehr als 4 GiB zugreifen.</figcaption>
    </figure>
    <p><strong>Vertikal skalieren</strong> heißt, einer Instanz mehr Ressourcen zu geben (<em>Scale-up</em>). Braucht ein einzelner Import 6 GiB Arbeitsspeicher, kann die größere Maschine helfen. Auf zwei kleinen Maschinen müsste ich den Import erst aufteilen. Beim Verkleinern spricht man von <em>Scale-down</em>.</p>
    <p><strong>Horizontal skalieren</strong> heißt, weitere Instanzen zu starten (<em>Scale-out</em>). Unabhängige Anfragen können dann auf verschiedenen Maschinen laufen. Das funktioniert auch mit einem <a href="#/software-architecture/2/1">modularen Monolithen</a>. Wir starten dieselbe Anwendung zweimal. Beim späteren <em>Scale-in</em> entfernen wir wieder Instanzen.</p>
    <p>${cite("scale-azure", "Autoscaling")} automatisiert diese Anpassungen. Es kann zum Beispiel bei anhaltender Last eine weitere Instanz starten. Bis sie bereit ist, arbeiten die bisherigen weiter. Bei einer kurzen Lastspitze kann der Ansturm schon vorbei sein, bevor die neue Instanz ihre erste Anfrage erhält.</p>

    <h2>Warum ist der Warenkorb leer?</h2>
    <p>Für den Versuch habe ich die API zweimal als eigenen Node.js-Prozess gestartet. Beide verwenden denselben Code. Der Client schickt seine Anfragen gezielt abwechselnd an A und B, damit sich der Wechsel auch ohne Load Balancer reproduzieren lässt.</p>
    <div class="codebox">
      <div>JavaScript · In jedem Prozess läuft dieselbe Zeile</div>
      <pre><code><b>const</b> db =
  <b>new</b> DatabaseSync(<u>":memory:"</u>);</code></pre>
    </div>
    <p>Jeder Prozess hat damit seine eigene SQLite-Datenbank im Arbeitsspeicher. A speichert das Kabel, B kennt den Warenkorb noch gar nicht. Im zweiten Durchlauf öffnen beide Prozesse dieselbe lokale Datenbankdatei. Die Anfragen bleiben unverändert.</p>
    <table class="guide-table">
      <caption>Stückzahl in der HTTP-Antwort für Warenkorb a-42</caption>
      <thead><tr><th scope="col">Anfrage</th><th scope="col">Getrennt</th><th scope="col">Gemeinsam</th></tr></thead>
      <tbody>
        <tr><th scope="row">A · Hinzufügen</th><td>1</td><td>1</td></tr>
        <tr><th scope="row">B · Lesen</th><td><strong>0</strong></td><td>1</td></tr>
        <tr><th scope="row">B · Hinzufügen</th><td>1</td><td>2</td></tr>
        <tr><th scope="row">A · Lesen</th><td>1</td><td>2</td></tr>
      </tbody>
    </table>
    <p>Man könnte alle Anfragen desselben Kunden immer an A schicken. Solche <em>Sticky Sessions</em> verdecken den Fehler, bis A ausfällt oder beim Scale-in beendet wird. Die ${cite("scale-process", "Twelve-Factor App")} empfiehlt deshalb zustandslose Anwendungsprozesse. Der Warenkorb hat weiterhin einen Zustand. Jede Instanz kann ihn aus einem gemeinsamen Speicher laden.</p>

    <h2>Was passiert bei zwei gleichzeitigen Klicks?</h2>
    <p>Auch mit einer gemeinsamen Datenbank kann ein Kabel verloren gehen. Lesen A und B beide die Menge eins und schreiben danach jeweils zwei zurück, fehlt die dritte Einheit. In der Demo übernimmt die Datenbank das Erhöhen in einem einzigen ${cite("eda-upsert", "UPSERT")}.</p>
    <div class="codebox">
      <div>SQLite · Der Beispielshop verkauft nur ein Produkt</div>
      <pre><code><b>INSERT INTO</b> cart (id, quantity)
<b>VALUES</b> (?, 1)
<b>ON CONFLICT</b> (id) <b>DO UPDATE</b>
<b>SET</b> quantity = quantity + 1
<b>RETURNING</b> quantity;</code></pre>
    </div>
    <p>Der Test schickt 20 Anfragen parallel an die beiden Prozesse. Danach beendet er beide und startet einen neuen. Der liest alle 20 Kabel aus der Datei. Jeder POST zählt in diesem Versuch als eigener Klick. Ein automatisch wiederholter POST würde ebenfalls mitzählen.</p>
    <p><a href="https://github.com/werzingerma/werzingerma.github.io/tree/0c3ce33cc0ce4037b5fae7235fdcb097de1c1b2e/scripts/examples/scaling" target="_blank" rel="noopener">Code und drei Tests für beide Varianten auf GitHub ↗</a></p>
    <p class="aside">Beide Prozesse laufen auf demselben Rechner. ${cite("scale-sqlite", "SQLite")} lässt pro Datei nur einen gleichzeitigen Schreiber zu. Für mehrere Hosts würde ich eine Datenbank wie PostgreSQL über das Netzwerk ansprechen. Der Versuch zeigt, ob die Daten beim Instanzwechsel stimmen. Er misst keinen Geschwindigkeitsgewinn.</p>

    <h2>Wann machen mehr Instanzen den Shop langsamer?</h2>
    <p>Angenommen, nach Abzug der Reserve für Betrieb und andere Dienste bleiben 60 Datenbankverbindungen für den Shop. Jeder API-Prozess darf über seinen ${cite("scale-pool", "Verbindungspool")} bis zu zehn öffnen. Vier Prozesse kommen zusammen auf höchstens 40. Während eines Rollouts laufen kurzzeitig acht Prozesse. Jetzt könnten sie 80 Verbindungen anfordern.</p>
    <p>Damit können gerade beim Hochskalieren Verbindungsfehler auftreten. Soll das Budget auch mit acht Prozessen eingehalten werden, dürfen die Pools bei gleicher Aufteilung jeweils höchstens sieben Verbindungen öffnen. Ob sieben für die Last reichen, zeigt erst die Wartezeit auf eine freie Verbindung.</p>

    <h2>Wie würde ich zwischen beiden Varianten entscheiden?</h2>
    <p>Ich würde für beide Konfigurationen dieselbe Mischung aus Lesen und Hinzufügen abspielen und die Anfragerate schrittweise erhöhen. In Anlehnung an die ${cite("scale-sre", "vier Signale aus dem Google-SRE-Buch")} beobachte ich dabei Durchsatz, Antwortzeiten, Fehler und die Auslastung der knappen Ressource.</p>
    <p>Ein mögliches Ziel für den Shop wäre, bei weniger als einem Prozent Fehlern mindestens 95 Prozent der erfolgreichen Anfragen in 200 Millisekunden zu beantworten. Dann vergleiche ich, wie viele Anfragen pro Sekunde jede Variante unter diesen Bedingungen dauerhaft schafft und was sie kostet.</p>
    <p>Ist ein einzelner JavaScript-Thread mit Berechnungen ausgelastet, verteilt Node.js diese Arbeit nicht automatisch auf zusätzliche Kerne. Dann würde ich ${cite("scale-workers", "Worker Threads")} oder mehrere Prozesse testen. Warten die Anfragen dagegen überwiegend auf dieselbe langsame Datenbankabfrage, würde ich zuerst deren Ausführungsplan untersuchen.</p>
    <p>Für den Warenkorb ist jetzt geklärt, dass jede Instanz die nächste Anfrage übernehmen kann. Damit bleibt eine Frage für das <strong>Load Balancing</strong> offen. Wie verteilen wir Anfragen sinnvoll, wenn A bereits beschäftigt ist und B gerade frei wird?</p>

    <h2>Skalierung und Betrieb</h2>
    ${reference(0, "scale-azure")}
    ${reference(0, "scale-sre")}
    ${reference(0, "scale-process")}
    <h2>Code und Datenhaltung</h2>
    ${reference(0, "scale-workers")}
    ${reference(0, "scale-sqlite")}
    ${reference(0, "eda-upsert")}
    ${reference(0, "scale-pool")}
  `;
}
