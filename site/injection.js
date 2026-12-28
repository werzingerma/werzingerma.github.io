const photoRoute = "#/software-architecture/1/6/fotoimport";
const photoRepo = "https://github.com/werzingerma/dependency-injection-experiment";

function dependencyInjection() {
  return `
    <p class="lede">Bei <strong>Dependency Injection</strong> bekommt eine Klasse ihre Abhängigkeiten von außen. Wie viel das ausmacht, sieht man an einem Test, der genau den Ablaufzeitpunkt eines Cache-Eintrags treffen soll.</p>
    <div class="codebox"><div>Java 17 · Die Systemzeit steckt in der Methode</div>
      <pre><code><b>final</b> <b>class</b> CachePolicy {
    <b>boolean</b> isExpired(Instant expiresAt) {
        <b>return</b> !Instant.now().isBefore(expiresAt);
    }
}</code></pre>
    </div>
    <p>Ein Eintrag gilt ab seiner Ablaufzeit als veraltet. Die Methode braucht dafür zwei Zeitpunkte. Die Ablaufzeit steht in der Signatur. Die aktuelle Uhrzeit holt sie sich selbst.</p>
    <p>Rufe ich im Test <code>policy.isExpired(Instant.now())</code> auf, wird die Uhr zweimal gelesen. Beim zweiten Aufruf kann die Frist bereits verstrichen sein. So kann selbst eine fehlerhafte Implementierung den Test bestehen.</p>
    <h2>Die Uhr über den Konstruktor übergeben</h2>
    <div class="codebox"><div>Java · Clock und Instant aus java.time</div>
      <pre><code><b>final</b> <b>class</b> CachePolicy {
    <b>private</b> <b>final</b> Clock clock;

    CachePolicy(Clock clock) {
        this.clock = clock;
    }

    <b>boolean</b> isExpired(Instant expiresAt) {
        <b>return</b> !clock.instant().isBefore(expiresAt);
    }
}</code></pre>
    </div>
    <p>Das ist <strong>Constructor Injection</strong>. Der Aufrufer wählt die Uhr. Der Dienst liest sie bei jeder Prüfung neu ab. Würde der Konstruktor stattdessen den aktuellen Zeitpunkt speichern, bliebe die Zeit für diese Instanz stehen.</p>
    <figure>
      <img class="article-sketch" src="site/sketches/cache-clock.svg" width="576" height="321" alt="Der Dienst übergibt die Systemuhr, der Test eine feste Uhr. CachePolicy fragt beide über instant() ab.">
      <figcaption>Die Java-Standardbibliothek liefert beide Implementierungen. Ein eigenes Interface wäre hier überflüssig.</figcaption>
    </figure>
    <h2>Ein reproduzierbarer Grenzfall</h2>
    <p>Mit ${cite("clock-java", "Clock.fixed")} kann ich die Zeit anhalten. Der folgende ${cite("junit", "JUnit-Test")} prüft die Sekunde vor Ablauf, die Grenze selbst und die Sekunde danach.</p>
    <div class="codebox"><div>JUnit Jupiter · Festes Jetzt, drei Ablaufzeiten</div>
      <pre><code>@Test
<b>void</b> expiresExactlyAtTheDeadline() {
    Instant now = Instant.parse(<u>"2026-03-01T12:00:00Z"</u>);
    Clock fixed = Clock.fixed(now, ZoneOffset.UTC);
    CachePolicy policy = <b>new</b> CachePolicy(fixed);

    assertFalse(policy.isExpired(now.plusSeconds(1)));
    assertTrue(policy.isExpired(now));
    assertTrue(policy.isExpired(now.minusSeconds(1)));
}</code></pre>
    </div>
    <p>Ändere ich die Bedingung zu <code>clock.instant().isAfter(expiresAt)</code>, scheitert die mittlere Prüfung. Bei identischen Zeitpunkten ergibt <code>isAfter</code> den Wert <code>false</code>. Genau diesen Unterschied hätte ein Test mit gestern und morgen übersehen.</p>
    <h2>Was übernimmt Spring?</h2>
    <p>Ohne Framework genügt <code>new CachePolicy(Clock.systemUTC())</code>. Sind viele Objekte zusammenzusetzen, bündele ich diese Entscheidungen am Einstieg der Anwendung. ${cite("di-root", "Mark Seemann")} nennt diesen Ort <em>Composition Root</em>.</p>
    <div class="codebox"><div>Spring · Konfiguration einer Anwendung</div>
      <pre><code>@Configuration
<b>class</b> CacheConfig {
    @Bean
    Clock clock() {
        <b>return</b> Clock.systemUTC();
    }

    @Bean
    CachePolicy cachePolicy(Clock clock) {
        <b>return</b> <b>new</b> CachePolicy(clock);
    }
}</code></pre>
    </div>
    <p>Lädt Spring diese Konfiguration, sucht der Container für den Parameter der zweiten ${cite("spring-bean", "Bean-Methode")} eine passende Uhr. Die Klasse <code>CachePolicy</code> lässt sich weiterhin direkt im Unit-Test erzeugen. Das ${cite("di-spring", "Spring-Team")} empfiehlt den Konstruktor für erforderliche Abhängigkeiten. Ein Setter eignet sich für optionale Ergänzungen, wenn die Klasse schon ohne sie sinnvoll arbeitet.</p>
    <h2>Was ist der Unterschied zu IoC, Service Locator und DIP?</h2>
    <p>Bei <strong>Inversion of Control</strong> gibt ein Baustein Kontrolle an eine andere Stelle ab. Hier entscheidet die Konfiguration, welche Uhr der Dienst verwendet. DI ist eine konkrete Art, diese Entscheidung nach außen zu verlagern.</p>
    <p>Ein <strong>Service Locator</strong> sähe im Dienst etwa so aus.</p>
    <div class="codebox"><div>Java · Die Klasse sucht selbst nach der Uhr</div>
      <pre><code>Clock clock = context.getBean(Clock.<b>class</b>);</code></pre>
    </div>
    <p>Jetzt muss die Klasse den Anwendungskontext kennen. Welche Dienste sie dort erwartet, sehe ich erst beim Lesen der Methoden. ${cite("di-fowler", "Martin Fowler")} vergleicht beide Wege. ${cite("di-locator", "Seemann")} kritisiert die versteckten Voraussetzungen. ${cite("di-study", "Laigner und Kollegen")} fanden direkte Containeraufrufe in vier untersuchten Open-Source-Projekten. Im Review würde ich zuerst prüfen, ob der Aufruf zur Startkonfiguration gehört oder mitten in der Fachlogik steckt.</p>
    <p>Das <strong>Dependency Inversion Principle</strong> aus ${cite("solid-martin", "SOLID")} betrifft die Richtung der Abhängigkeiten im Code. Auch eine konkrete SQL-Verbindung lässt sich injizieren. Schreibt die Fachlogik dann selbst SQL, hängt sie weiterhin von Datenbankdetails ab. Ein Vertrag wie <code>CacheStore.find(key)</code> kann diese Details hinter dem Adapter halten.</p>
    <h2>Wann reicht ein Parameter?</h2>
    <div class="codebox"><div>Java · Alle Einträge gegen denselben Stichtag prüfen</div>
      <pre><code><b>static</b> <b>boolean</b> isExpired(Instant expiresAt, Instant now) {
    <b>return</b> !now.isBefore(expiresAt);
}</code></pre>
    </div>
    <p>Kennt der Aufrufer den Stichtag schon, würde ich diese Funktion wählen. Ein Batch kann damit tausend Einträge gegen dasselbe <code>now</code> prüfen. Für einen langlebigen Dienst, der bei jedem Aufruf die aktuelle Zeit ermitteln soll, passt die injizierte Uhr.</p>
    <h2>Wie lange lebt eine Abhängigkeit?</h2>
    <p>Eine Systemuhr können viele Aufrufer gemeinsam nutzen. Bei veränderlichem Zustand ist die Grenze entscheidend. ${cite("di-net", "Microsoft")} unterscheidet im .NET-Container eine neue Instanz bei jeder Auflösung (Transient), je Gültigkeitsbereich (Scoped) oder für den gesamten Container (Singleton). Hält ein langlebiger Dienst eine kurzlebige Abhängigkeit über ihren vorgesehenen Bereich hinaus fest, spricht Seemann von einer ${cite("di-captive", "Captive Dependency")}.</p>
    <p>Wie sich solche Entscheidungen ohne und mit Container treffen lassen, vertiefen ${cite("di-book", "van Deursen und Seemann")}. Die <a href="${photoRoute}">Fallstudie zu geteiltem Zustand</a> zeigt einen Fehler, der auch bei korrekt übergebenen Konstruktorargumenten auftreten kann.</p>
    <h2>Java und Spring</h2>
    ${reference(0, "clock-java")}
    ${reference(0, "junit")}
    ${reference(0, "spring-bean")}
    ${reference(0, "di-spring")}
    <h2>Entwurf und Praxis</h2>
    ${reference(0, "di-book")}
    ${reference(0, "di-fowler")}
    ${reference(0, "di-root")}
    ${reference(0, "di-locator")}
    ${reference(0, "solid-martin")}
    ${reference(0, "di-net")}
    ${reference(0, "di-captive")}
    ${reference(0, "di-study")}
  `;
}

function photoReport(d) {
  const theory = route(0, 0, 5);
  const variants = [
    ["Direkt im Importer", "direct", "0"],
    ["Verzeichnis pro Auftrag", "lookup", "0"],
    ["Injektion pro Auftrag", "job", "0"],
    ["Neustart pro Foto", "photo", "13.860"],
    ["Injektion mit gemeinsamem Speicher", "shared", "13.740"],
    ["Zwei Verzeichnisse, ein Speicher", "lookup-shared", "13.740"],
    ["Gemeinsamen Speicher leeren", "reset", "9.336"],
    ["SQLite pro Auftrag", "sqlite", "0"],
  ];
  const rows = variants.map(([name, mode, count]) =>
    `<tr><th scope="row">${name}<small>${mode}</small></th><td${count === "0" ? ' class="correct"' : ""}>${count}</td></tr>`
  ).join("");
  return topNav(d, true) + banner("Software Design", { tag: "h2" }) + `
    <article class="text photo-report">
      <div class="crumb"><a href="${theory}">← Dependency Injection</a></div>
      <h1>Fotoimport-Experiment</h1>
      <p class="lede">Diese Fallstudie untersucht die Lebensdauer von Zustand. Ein gemeinsamer Speicher kann Daten zweier Aufträge vermischen, selbst wenn beide den Speicher per Konstruktor erhalten. Ein Vergleich mit getrennten Speichern macht den Unterschied sichtbar.</p>
      <a class="kwic-source" href="${photoRepo}" target="_blank" rel="noopener">Code und Messdaten auf GitHub ↗</a>

      <h2>Ein Fehler in sechs Schritten</h2>
      <p>Auftrag A bekommt die IDs <strong>1, 2, 1</strong> und soll 1 und 2 behalten. Auftrag B bekommt <strong>3, 3, 2</strong> und soll 3 und 2 behalten. Die 2 gehört in beide Ergebnisse. Ich arbeite nur mit IDs, die Fotos selbst brauche ich dafür nie.</p>
      <p>Meine erste Reparatur für den gemeinsamen Speicher ist eine Zeile Code. Zu Beginn eines Auftrags lösche ich alle gemerkten IDs. Das funktioniert, solange A fertig ist, bevor B beginnt. Jetzt lasse ich A und B nach jedem Foto wechseln.</p>
      <figure>
        <img class="article-sketch" src="site/sketches/di-reset.svg" width="576" height="455"
          alt="B löscht beim Start die von A gemerkte 1. A akzeptiert die 1 später erneut. B verwirft die eigene 2, weil A sie schon eingetragen hat.">
        <figcaption>Die mittlere Spalte zeigt den Speicher nach jedem Schritt. In Zeile zwei verschwindet die 1. In Zeile drei landet die 2 von A im Speicher von B.</figcaption>
      </figure>
      <p>A behält alle drei Fotos, B nur die 3. Wer bloß die Gesamtzahl prüft, sieht vier Fotos und gibt den Import frei. Ich vergleiche deshalb für jeden Auftrag die vollständige Folge der übernommenen IDs.</p>
      <div class="codebox">
        <div>Terminal · Im geklonten Repo mit Python 3.13 und uv</div>
        <pre><code>uv run python -m photos reset --a 121 --b 332 --order ABABAB</code></pre>
      </div>
      <div class="codebox">
        <div>Die letzten beiden Ausgabezeilen · A und B</div>
        <pre><code>expected 12 32
accepted <u>121</u> <u>3</u></code></pre>
      </div>
      <p>Mit <code>--order AAABBB</code> laufen die Aufträge nacheinander. Ersetze ich im ursprünglichen Befehl <code>reset</code> durch <code>job</code>, kommt auch beim Wechsel nach jedem Foto das richtige Ergebnis heraus.</p>

      <h2>Welchen Unterschied macht die Übergabe?</h2>
      <p>Für drei Positionen mit jeweils drei möglichen IDs gibt es 27 Folgen pro Auftrag. Ich kombiniere alle 729 Paare mit den 20 Möglichkeiten, drei A-Schritte und drei B-Schritte anzuordnen. Die Reihenfolge innerhalb jedes Auftrags bleibt erhalten. Das ergibt <strong>14.580 Fälle pro Variante</strong>.</p>
      <p>Meine Referenz schaut für jedes Foto nur auf die früheren IDs desselben Auftrags. Sie verwendet keinen der getesteten Speicher. Ein Fall zählt einmal als falsch, sobald das Ergebnis von A oder B abweicht.</p>
      <table class="kwic-matrix photo-matrix">
        <caption>Falsche Ergebnisse je 14.580 Fälle · Unter jeder Variante steht ihr Name für die Kommandozeile.</caption>
        <thead><tr><th scope="col">Variante</th><th scope="col">Fehler</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p>Die ersten drei Varianten sind gleichauf. Mit einem eigenen Speicher pro Auftrag ist es für das Ergebnis egal, ob der Importer ihn anlegt, nachschlägt oder übergeben bekommt. In den beiden Varianten mit gemeinsamem Speicher fehlen Fotos immer dann, wenn die Aufträge mindestens eine ID gemeinsam haben.</p>
      <p>Den umgekehrten Fehler mache ich bei <code>photo</code>. Ich erzeuge für jedes Foto einen neuen Importer samt Speicher. Damit ist jedes Foto das erste. Nur wenn beide Aufträge jeweils drei verschiedene IDs haben, fällt das nicht auf.</p>

      <h2>Wie gut funktioniert das Leeren?</h2>
      <figure>
        <img src="site/di-reset.png" width="1080" height="900"
          alt="Beim Leeren des gemeinsamen Speichers scheitert AAABBB nie. ABABAB scheitert bei 588 von 729 Paaren, ABAABB bei 600. Alle neun dargestellten überlappenden Abläufe haben Fehler.">
        <figcaption>Jeder Buchstabe steht für ein Foto des jeweiligen Auftrags. Beim Vertauschen von A und B bleiben die Fehlerzahlen gleich. Daher genügen zehn der zwanzig Abläufe.</figcaption>
      </figure>
      <p>In 8.184 Fällen fehlt mindestens ein erstes Vorkommen. In 3.480 Fällen rutscht mindestens eine Wiederholung durch. <strong>2.328 Fälle enthalten beide Fehler</strong>, so wie das Beispiel am Anfang. Zusammen sind das 9.336 fehlerhafte Fälle.</p>
      <p>Die Schritte laufen alle auf einem Thread. Der Versuch zeigt, wie sich zwei überlappende Aufträge gegenseitig beeinflussen können. Ob der Code bei parallelen Zugriffen threadsicher wäre, bleibt offen.</p>

      <h2>Kann ich den Speicher austauschen?</h2>
      <p>Im letzten Durchlauf verwende ich pro Auftrag eine eigene SQLite-Datenbank im Arbeitsspeicher. Die Foto-ID ist der Primärschlüssel. Ein Einfügeversuch liefert mir die Information, ob eine neue Zeile entstanden ist.</p>
      <div class="codebox">
        <div>Python · Zwei getrennte Datenbanken</div>
        <pre><code><b>with</b> (
    database() <b>as</b> a,
    database() <b>as</b> b,
):
    job_a = Importer(a)
    job_b = Importer(b)</code></pre>
      </div>
      <p>Der Importer bleibt unverändert. Alle Fälle bestehen. Zusätzlich prüfe ich, dass die Verbindung nach dem Verlassen des Blocks geschlossen ist, auch wenn der Import mit einer Ausnahme endet.</p>
      <p>Für die kleine Aufgabe würde ich beim Set bleiben. Sobald ich zwischen Speicherarten wechseln muss, zahlt sich der Konstruktorparameter aus. Auch eine gemeinsame Datenbank wäre denkbar, wenn der Schlüssel die Auftrags-ID enthält. Diese Variante habe ich nicht getestet.</p>

      <h2>Code und Daten</h2>
      ${link("Versuch wiederholen", photoRepo + "#reproduce-the-failure", "Installation, Beispielaufrufe und vollständiger Prüflauf")}
      ${link("Versuchsplan", photoRepo + "/blob/protocol-v1/docs/protocol.md", "Vorab festgelegte Erwartungen und Grenzen")}
      ${link("Wechsel zu SQLite", photoRepo + "/compare/memory-v1...sqlite-v1", "Änderungen an Speicher, Aufbau und Tests")}
      ${link("Messdaten je Ablauf", photoRepo + "/blob/main/results/schedules.csv", "Alle acht Varianten und zwanzig Reihenfolgen")}
      <nav class="endlinks"><a href="${theory}">← Dependency Injection</a><a href="${route(0)}">Software Architecture →</a></nav>
    </article>`;
}
