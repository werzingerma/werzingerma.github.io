const shortArticles = new Set([
  protection, linuxBasics, lookupCost, machineLearning, hybrid, unitTests, requirements, readingCode,
]);

function protection() {
  return `
    <p class="lede">Ein Backup kann vollständig, lesbar und trotzdem für den falschen Personenkreis zugänglich sein. Die drei Schutzziele helfen, diese Risiken getrennt zu prüfen.</p>
    <h2>Drei Befunde aus einem Wiederherstellungstest</h2>
    <p><strong>Vertraulichkeit.</strong> Ein Testkonto ohne Leserechte auf Kundendaten kann einen Export herunterladen. Die Daten sind korrekt und erreichbar. Das Problem ist, wer sie sehen kann. Für den nächsten Test prüfe ich die Rechte auf den Export getrennt von denen der Anwendung.</p>
    <p><strong>Integrität.</strong> Die Wiederherstellung läuft fehlerfrei durch. Im wiederhergestellten Stand fehlt aber eine vor dem Sicherungszeitpunkt bestätigte Änderung. Ein Vergleich mit einem unabhängig festgehaltenen Prüfdatensatz deckt die Abweichung auf. Erst danach kläre ich, ob der gewählte Sicherungsstand der richtige war.</p>
    <p><strong>Verfügbarkeit.</strong> Die richtige Sicherung liegt vor, doch das Wiederherstellen dauert vier Stunden. Wenn der Dienst nach einer Stunde wieder einsatzbereit sein muss, ist das Ziel verfehlt.</p>
    <h2>Was gehört ins Testprotokoll?</h2>
    <p>Für die drei Befunde brauche ich unterschiedliche Nachweise. Ich dokumentiere die getesteten Rollen, den erwarteten Datenstand und die Zeit bis zur ersten erfolgreichen Anfrage an den wiederhergestellten Dienst. Für die Übung reichen synthetische Daten in einer isolierten Testumgebung.</p>
    <p class="aside">Ein grüner Backup-Job beantwortet nur die Frage, ob der Job erfolgreich beendet wurde. Der Wiederherstellungstest zeigt, was sich daraus tatsächlich nutzen lässt.</p>
    <h2>Zum Weiterlesen</h2>
    ${reference(1, "cia")}
  `;
}

function linuxBasics() {
  return `
    <p class="lede">Ein laufender Prozess, ein offener Port und eine erfolgreiche HTTP-Anfrage sind drei verschiedene Beobachtungen. Mit einem lokalen Testserver lässt sich jede einzeln prüfen.</p>
    <h2>Einen Dienst lokal starten</h2>
    <p>Verwende ein leeres Testverzeichnis. Python liefert dessen Dateien aus. Die Bindung an die Loopback-Adresse begrenzt das Beispiel auf den eigenen Rechner.</p>
    <div class="codebox"><div>Linux · Erstes Terminal</div>
      <pre><code>workdir=$(mktemp -d) || exit 1
cd <u>"$workdir"</u> || exit 1
echo bereit &gt; status.txt
python3 -m http.server 8765 --bind 127.0.0.1</code></pre>
    </div>
    <h2>Vom Socket zum Prozess</h2>
    <div class="codebox"><div>Linux · Zweites Terminal</div>
      <pre><code>ss -ltnp 'sport = :8765'
curl -i http://127.0.0.1:8765/status.txt</code></pre>
    </div>
    <p><code>ss</code> zeigt mit <code>-l</code> lauschende Sockets, mit <code>-t</code> TCP und mit <code>-n</code> numerische Adressen. <code>-p</code> ergänzt Prozessdaten, soweit die eigenen Rechte das erlauben. Die lokale Adresse sollte <code>127.0.0.1:8765</code> sein. Die Prozess-ID kannst du mit <code>ps -p PID -o pid,etime,args</code> prüfen. Ersetze <code>PID</code> durch die angezeigte Zahl.</p>
    <h2>Zwei Fehler unterscheiden</h2>
    <p>Ersetze den Pfad durch <code>/fehlt.txt</code> auf. Bei HTTP 404 hat der Server geantwortet. Im ersten Terminal siehst du die Anfrage samt Statuscode. Beende dann den Server mit Strg+C und wiederhole den ursprünglichen Aufruf. Ist der Port jetzt frei, kann curl keine Verbindung aufbauen. Eine neue Zeile im HTTP-Protokoll kann es dabei nicht geben.</p>
    <p>Der Python-Server eignet sich für diese lokale Übung. Für den Produktivbetrieb ist dieser Testserver ungeeignet.</p>
    <h2>Zum Weiterlesen</h2>
    ${reference(2, "http-serve")}
    ${reference(2, "linux-ss")}
  `;
}

function lookupCost() {
  return `
    <p class="lede">Eine Liste nach einer ID zu durchsuchen kostet im ungünstigsten Fall einen Vergleich pro Element. Ein Set beschleunigt wiederholte Abfragen, kostet aber zunächst Zeit und zusätzlichen Speicher. Ab wann lohnt dieser Aufwand?</p>
    <h2>Was wird hier gemessen?</h2>
    <p>Ich suche in 10.000 Ganzzahlen nach IDs, die garantiert fehlen. Für die Liste ist das der ungünstigste Fall. Die zweite Funktion baut pro Abfrageserie ein neues Set auf. Damit rechne ich die Vorbereitung mit ein.</p>
    <div class="codebox"><div>Python · Laufzeit einer ganzen Abfrageserie</div>
      <pre><code><b>from</b> timeit <b>import</b> repeat

ids = list(range(10_000))

<b>def</b> scan(queries):
    <b>return</b> [q <b>in</b> ids <b>for</b> q <b>in</b> queries]

<b>def</b> indexed(queries):
    keys = set(ids)
    <b>return</b> [q <b>in</b> keys <b>for</b> q <b>in</b> queries]

<b>for</b> n <b>in</b> (1, 10, 100):
    queries = list(range(10_000, 10_000 + n))
    <b>assert</b> scan(queries) == indexed(queries)
    <b>for</b> find <b>in</b> (scan, indexed):
        times = repeat(lambda: find(queries), number=50, repeat=5)
        print(n, find.__name__, round(min(times) * 1e6 / 50))</code></pre>
    </div>
    <h2>Messwerte auf meinem Rechner</h2>
    <table class="guide-table"><caption>CPython 3.13.2 unter Windows · Mikrosekunden pro Serie</caption><thead><tr><th scope="col">Abfragen</th><th scope="col">Liste</th><th scope="col">Set mit Aufbau</th></tr></thead><tbody><tr><th scope="row">1</th><td>89</td><td>268</td></tr><tr><th scope="row">10</th><td>907</td><td>267</td></tr><tr><th scope="row">100</th><td>9.288</td><td>275</td></tr></tbody></table>
    <p>Die Tabelle zeigt jeweils den schnellsten von fünf Durchläufen, geteilt durch 50 Serien. Bei einer Abfrage ist die Liste schneller. Bei zehn hat sich das Verhältnis umgedreht. Wo genau der Wechsel liegt, sagen diese drei Messpunkte nicht.</p>
    <h2>Welche Datenstruktur passt?</h2>
    <p>Eine lineare Suche kostet bei n Einträgen im schlechtesten Fall O(n). Ein Set braucht für den Aufbau im Mittel O(n), danach pro Abfrage im Mittel O(1). Wenn der Index bestehen bleiben kann, verteilt sich sein Aufbau auf viele Zugriffe.</p>
    <p>Als Gegenprobe ersetze die fehlenden IDs durch <code>queries = [0] * n</code>. Jetzt findet die Liste jeden Wert an der ersten Position. Brauchst du zusätzlich die ursprüngliche Reihenfolge oder mehrere Vorkommen, solltest du die Liste behalten und den Index nur ergänzen.</p>
    <h2>Zum Weiterlesen</h2>
    ${reference(3, "timing")}
  `;
}

function machineLearning() {
  return `
    <p class="lede">Beim überwachten Lernen bekommt ein Modell Beispiele mit bekannten Zielwerten. Ob es auf neue Eingaben sinnvoll reagiert, prüfe ich an getrennten Daten und mit einer einfachen Vergleichsregel.</p>
    <h2>Wohin gehört ein Fehlerbericht?</h2>
    <p>Ein kleines Modell soll CI-Fehler und Anmeldeprobleme unterscheiden. Als Vergleich sagt ein <code>DummyClassifier</code> immer die häufigste Trainingsklasse voraus. Beide Verfahren bekommen dieselben Daten.</p>
    <div class="codebox"><div>Python · scikit-learn</div>
      <pre><code><b>from</b> sklearn.dummy <b>import</b> DummyClassifier
<b>from</b> sklearn.feature_extraction.text <b>import</b> CountVectorizer
<b>from</b> sklearn.naive_bayes <b>import</b> MultinomialNB
<b>from</b> sklearn.pipeline <b>import</b> make_pipeline

train = [<u>"Build rot"</u>, <u>"Build hängt"</u>, <u>"Build kaputt"</u>,
         <u>"Login defekt"</u>, <u>"Login gesperrt"</u>]
labels = [<u>"ci"</u>, <u>"ci"</u>, <u>"ci"</u>, <u>"auth"</u>, <u>"auth"</u>]
test = [<u>"Login hängt"</u>, <u>"Build defekt"</u>, <u>"Anmeldung kaputt"</u>]
expected = [<u>"auth"</u>, <u>"ci"</u>, <u>"auth"</u>]

<b>for</b> model <b>in</b> (DummyClassifier(strategy=<u>"most_frequent"</u>),
              MultinomialNB()):
    pipe = make_pipeline(CountVectorizer(), model)
    pipe.fit(train, labels)
    print(pipe.predict(test).tolist())</code></pre>
    </div>
    <p><code>CountVectorizer</code> zählt Wörter. Die Pipeline lernt das Vokabular beim Aufruf von <code>fit</code> aus den Trainingsdaten. <code>MultinomialNB</code> nutzt die beobachteten Worthäufigkeiten, um jeder Nachricht eine Klasse zuzuordnen.</p>
    <h2>Was verrät der falsche Treffer?</h2>
    <table class="guide-table"><thead><tr><th scope="col">Testtext</th><th scope="col">Soll</th><th scope="col">Dummy</th><th scope="col">Modell</th></tr></thead><tbody><tr><th scope="row">Login hängt</th><td>auth</td><td>ci</td><td>auth</td></tr><tr><th scope="row">Build defekt</th><td>ci</td><td>ci</td><td>ci</td></tr><tr><th scope="row">Anmeldung kaputt</th><td>auth</td><td>ci</td><td>ci</td></tr></tbody></table>
    <p>Das Modell trifft zwei von drei Entscheidungen, die Vergleichsregel eine. Das Wort „Anmeldung“ kam im Training nie vor. Der Vektorisierer ignoriert es. Übrig bleibt „kaputt“, das im Training nur zusammen mit „Build“ auftauchte.</p>
    <p>Mit drei Testfällen kann ich den Fehler erklären, aber keine belastbare Trefferquote für echte Tickets angeben. Als Nächstes würde ich weitere Formulierungen sammeln und getrennte Validierungsdaten für Modelländerungen verwenden. Nach dieser Analyse sind die drei Beispiele bereits bekannt.</p>
    <h2>Zum Weiterlesen</h2>
    ${reference(4, "baseline")}
    ${reference(4, "nb")}
  `;
}

function hybrid() {
  return `
    <p class="lede">Die Anfrage „E17 Waschmaschine pumpt nicht ab“ enthält zwei Hinweise. Eine Volltextsuche kann den Fehlercode direkt finden. Eine Vektorsuche kann die Beschreibung mit „Ablauf blockiert“ verbinden. Hybrid Search kombiniert beide Trefferlisten.</p>
    <h2>Wie wird aus zwei Ranglisten eine?</h2>
    <p>Angenommen, die Volltextsuche stellt eine allgemeine Fehlercodeliste an die Spitze. Die Vektorsuche bevorzugt einen allgemeinen Artikel über Pumpen. Nur die Reparaturanleitung erscheint in beiden kurzen Listen.</p>
    <table class="guide-table"><caption>Beispiel mit jeweils zwei Treffern</caption><thead><tr><th scope="col">Dokument</th><th scope="col">Text</th><th scope="col">Vektor</th><th scope="col">RRF</th></tr></thead><tbody><tr><th scope="row">E17 · Ablauf blockiert</th><td>2</td><td>2</td><td>0,0323</td></tr><tr><th scope="row">Alle Fehlercodes</th><td>1</td><td>–</td><td>0,0164</td></tr><tr><th scope="row">Pumpe prüfen</th><td>–</td><td>1</td><td>0,0164</td></tr></tbody></table>
    <p>Bei <strong>Reciprocal Rank Fusion</strong> (RRF) erhält ein Dokument pro Liste den Beitrag <code>1 / (k + Rang)</code>. Die Ränge beginnen bei eins. Fehlt das Dokument, trägt die Liste null bei. Für dieses Beispiel wähle ich k = 60. Damit schlägt zweimal Platz zwei mit <code>2 / 62</code> einen einzelnen ersten Platz mit <code>1 / 61</code>.</p>
    <div class="codebox"><div>Python · Dokument-IDs zusammenführen</div>
      <pre><code><b>from</b> collections <b>import</b> defaultdict

<b>def</b> rrf(rankings, k=60):
    scores = defaultdict(float)
    <b>for</b> ranking <b>in</b> rankings:
        <b>for</b> rank, doc <b>in</b> enumerate(ranking, 1):
            scores[doc] += 1 / (k + rank)
    <b>return</b> sorted(scores, key=scores.get, reverse=True)

hits = rrf([[<u>"codes"</u>, <u>"e17"</u>], [<u>"pump"</u>, <u>"e17"</u>]])
<b>assert</b> hits[0] == <u>"e17"</u></code></pre>
    </div>
    <h2>Wann hilft das nicht?</h2>
    <p>Kürze beide Listen auf einen Treffer. Die Anleitung verschwindet vor der Zusammenführung. Auch die beste Rangformel kann sie jetzt nicht mehr zurückholen.</p>
    <p>Für eine echte Bewertung würde ich die drei Verfahren mit denselben Suchanfragen vergleichen. Für jede Anfrage muss vorher feststehen, welches Dokument zum Gerät und zur Modellnummer passt. Die Ranglisten oben sind ein Rechenbeispiel, keine gemessenen Suchergebnisse.</p>
    <h2>Zum Weiterlesen</h2>
    ${reference(4, "hybrid-search")}
    ${reference(4, "rrf")}
  `;
}

function unitTests() {
  return `
    <p class="lede">Ein Unit-Test prüft eine kleine, beobachtbare Zusage. Für den Parameter <code>limit</code> einer API lautet sie hier, dass nur ganze Zahlen von 1 bis einschließlich 100 erlaubt sind.</p>
    <figure>
      <img class="article-sketch" src="site/sketches/parse-limit.svg" width="576" height="365" alt="HTTP-API und Kommandozeile nutzen parse_limit. Es liefert eine Zahl zwischen 1 und 100 oder löst ValueError aus.">
      <figcaption>Beide Aufrufer übersetzen denselben Fehler in ihre eigene Ausgabe. Für die Regel selbst brauche ich weder Webserver noch Terminal.</figcaption>
    </figure>
    <h2>Erst den Fehler reproduzieren</h2>
    <div class="codebox"><div>Python · Fehlerhafte erste Fassung in limits.py</div>
      <pre><code><b>def</b> parse_limit(raw):
    value = int(raw)
    <b>if</b> value &gt; 100:
        <b>raise</b> ValueError(<u>"limit out of range"</u>)
    <b>return</b> value</code></pre>
    </div>
    <p>Die obere Grenze stimmt. Bei <code>"0"</code> liefert die Funktion aber null zurück und der Client erhält möglicherweise eine leere Seite. Ich teste deshalb die erlaubten Grenzen und jeweils den ersten Wert außerhalb.</p>
    <div class="codebox"><div>pytest · test_limits.py</div>
      <pre><code><b>import</b> pytest
<b>from</b> limits <b>import</b> parse_limit

@pytest.mark.parametrize(<u>"raw, expected"</u>, [
    (<u>"1"</u>, 1), (<u>"100"</u>, 100)
])
<b>def</b> test_valid(raw, expected):
    <b>assert</b> parse_limit(raw) == expected

@pytest.mark.parametrize(<u>"raw"</u>, [<u>"0"</u>, <u>"101"</u>, <u>"abc"</u>])
<b>def</b> test_invalid(raw):
    <b>with</b> pytest.raises(ValueError):
        parse_limit(raw)</code></pre>
    </div>
    <h2>Was bedeutet das Ergebnis?</h2>
    <p><code>python -m pytest -q</code> meldet genau einen fehlgeschlagenen Test. Bei <code>"abc"</code> löst schon <code>int</code> den erwarteten Fehler aus. Bei <code>"0"</code> ist die Umwandlung erfolgreich, aber die Prüfung unvollständig.</p>
    <div class="codebox"><div>Python · Korrigierte Fassung</div>
      <pre><code><b>def</b> parse_limit(raw):
    value = int(raw)
    <b>if</b> not 1 &lt;= value &lt;= 100:
        <b>raise</b> ValueError(<u>"limit out of range"</u>)
    <b>return</b> value</code></pre>
    </div>
    <p>Jetzt bestehen alle fünf Fälle. Ob die API bei <code>ValueError</code> tatsächlich HTTP 400 zurückgibt, prüft ein separater Test am HTTP-Handler. Ein Beispiel dafür findest du bei <a href="#/software-architecture/1/1">Separation of Concerns</a>.</p>
    <h2>Zum Weiterlesen</h2>
    ${reference(5, "pytest-param")}
    ${reference(5, "unit-book")}
  `;
}

function requirements() {
  return `
    <p class="lede">„Ich möchte meine Notizen unterwegs öffnen können.“ Dahinter können zwei verschiedene Anforderungen stecken. Eine langsame Verbindung verlangt eine andere Lösung als ein Zug ohne Netz.</p>
    <h2>Welche Frage ändert die Implementierung?</h2>
    <p>Eine nützliche Rückfrage ist, ob der Nutzer die App im Flugmodus nach einem Neustart öffnen können muss. Falls ja, reicht ein schnellerer Server nicht aus. Die Daten müssen bereits auf dem Gerät liegen. Welche Daten das sind, ist eine weitere Entscheidung.</p>
    <p>Für dieses Beispiel vereinbaren wir, dass Nutzer einzelne Notizen ausdrücklich offline verfügbar machen. Lesen genügt. Änderungen ohne Netz sind zunächst nicht vorgesehen.</p>
    <h2>Eine überprüfbare Anforderung</h2>
    <p class="aside">Nach einer erfolgreich bestätigten Offline-Speicherung kann der Nutzer die zuletzt gespeicherte Version der Notiz auf demselben Gerät auch nach einem Neustart der App ohne Netzwerk lesen.</p>
    <table class="guide-table"><caption>Akzeptanzkriterien für die erste Version</caption><thead><tr><th scope="col">Ausgangslage</th><th scope="col">Erwartetes Verhalten</th></tr></thead><tbody><tr><th scope="row">Version 3 wurde gespeichert</th><td>Nach Neustart im Flugmodus wird Version 3 angezeigt.</td></tr><tr><th scope="row">Version 4 lädt nur teilweise</th><td>Version 3 bleibt lesbar. Die App bestätigt Version 4 nicht als gespeichert.</td></tr><tr><th scope="row">Keine lokale Fassung vorhanden</th><td>Die App erklärt, dass die Notiz offline nicht verfügbar ist.</td></tr></tbody></table>
    <h2>Was folgt daraus für den Code?</h2>
    <p>Der zweite Fall entscheidet über die Reihenfolge der Schreibvorgänge. Löscht die App Version 3 vor dem Download, kann eine abgebrochene Verbindung beide Fassungen unbrauchbar machen. Eine Möglichkeit ist, die neue Fassung zunächst separat zu speichern und erst nach vollständigem Schreiben umzuschalten.</p>
    <p>Welche lokale Datenbank dafür eingesetzt wird, bleibt offen. Vor der Umsetzung müssen wir dagegen noch klären, was beim Abmelden oder Löschen einer Notiz mit der lokalen Kopie geschieht.</p>
    <h2>Zum Weiterlesen</h2>
    ${reference(6, "requirements-book")}
  `;
}

function readingCode() {
  return `
    <p class="lede">Bei einer Suche steht der beste Treffer in der API-Antwort plötzlich ganz unten. Um den Fehler einzugrenzen, folge ich derselben Liste durch den Code und notiere, wo sich ihre Reihenfolge ändert.</p>
    <h2>Vom Aufrufer zur Definition</h2>
    <p>In einem Git-Repository suche ich zuerst nach dem Feldnamen der Antwort und anschließend nach Aufrufen der gefundenen Funktion. Mit <code>-n</code> zeigt Git die Zeilennummern an.</p>
    <div class="codebox"><div>Terminal · Suche in versionierten Python-Dateien</div>
      <pre><code>git grep -n '<u>"results"</u>' -- '*.py'
git grep -n 'search(' -- '*.py'</code></pre>
    </div>
    <p>Im folgenden Ausschnitt ist <code>rows</code> eine Liste von Paaren aus Dokument-ID und Suchwert. Höhere Werte sollen zuerst erscheinen.</p>
    <div class="codebox"><div>Python · Die Antwort wird für die Anzeige aufbereitet</div>
      <pre><code><b>def</b> search(rows):
    <b>return</b> sorted(rows, key=lambda row: row[1], reverse=True)

<b>def</b> response(rows):
    hits = search(rows)
    ids = [doc <b>for</b> doc, score <b>in</b> hits]
    <b>return</b> {<u>"results"</u>: sorted(ids)}</code></pre>
    </div>
    <h2>Welche Zeile verändert das Ergebnis?</h2>
    <div class="codebox"><div>Python · Ein Gegenbeispiel mit zwei Dokumenten</div>
      <pre><code>rows = [(<u>"a"</u>, 0.2), (<u>"z"</u>, 0.9)]
<b>assert</b> search(rows)[0] == (<u>"z"</u>, 0.9)
<b>assert</b> response(rows)[<u>"results"</u>] == [<u>"z"</u>, <u>"a"</u>]</code></pre>
    </div>
    <p>Die erste Prüfung besteht. Direkt nach <code>search</code> lautet die Reihenfolge <code>z, a</code>. Die List Comprehension entfernt die Werte und behält die Reihenfolge bei. Erst <code>sorted(ids)</code> sortiert ein zweites Mal, jetzt alphabetisch. Die zweite Prüfung schlägt fehl.</p>
    <h2>Die kleinste Änderung</h2>
    <p>Im letzten Schritt genügt <code>return {"results": ids}</code>. Ich behalte die zweite Prüfung als Regressionstest. Hätte ich dem Dokument <code>a</code> den höheren Suchwert gegeben, wären beide Sortierungen zufällig gleich ausgefallen.</p>
    <p>Diese Art der Codelektüre hilft auch beim Einstieg in ein größeres Projekt. Starte mit einer Eingabe, die zwei mögliche Erklärungen unterscheidet. Dann musst du nur die Stellen lesen, an denen sich diese Unterscheidung verlieren kann.</p>
    <h2>Zum Weiterlesen</h2>
    ${reference(7, "git-grep")}
    ${reference(7, "legacy-book")}
  `;
}
