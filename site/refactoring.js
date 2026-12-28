function refactoring() {
  const commit = (sha, label) =>
    `<a class="commit-link" href="https://github.com/werzingerma/werzingerma.github.io/commit/${sha}" target="_blank" rel="noopener" aria-label="${label} auf GitHub ansehen">${sha.slice(0, 7)} ↗</a>`;

  return `
    <p class="lede">Ein Job soll nach dem ersten Fehler aufhören. Du setzt <code>retries: 0</code> und siehst im Log trotzdem vier Versuche. Im Review schlägt jemand vor, die doppelte Berechnung aufzuräumen. Welcher Teil der Änderung ist das Refactoring, welcher behebt den Bug?</p>
    <div class="codebox">
      <div>JavaScript · Dieselbe Zeile in zwei Funktionen</div>
      <pre><code><b>const</b> limit = (options.retries || 3) + 1;</code></pre>
    </div>
    <p><code>describeJob</code> zeigt vor dem Start die maximale Anzahl der Versuche an. <code>runJob</code> entscheidet anhand derselben Formel, wann es aufgibt. Die 1 steht für den ersten Aufruf. Die 3 ist der Standard für zusätzliche Versuche, wenn die Einstellung fehlt.</p>
    <p>Der Operator <code>||</code> nimmt auch bei der Zahl 0 den Ersatzwert. Deshalb ergibt die Rechnung vier. Ändere ich die Formel nur in der Vorschau, verspricht sie einen Versuch, während der Job weiterhin bis zu viermal läuft.</p>

    <h2>Bug, Code Smell oder technische Schuld?</h2>
    <p>Der <strong>Bug</strong> ist das beobachtbare Fehlverhalten bei 0. Die doppelte Formel ist ein <strong>Code Smell</strong>, also ein Anlass, genauer hinzusehen. Entscheidend ist, dass beide Funktionen laut Vertrag dieselbe Regel verwenden müssen. Schon die nächste Änderung erfordert, beide Kopien zu finden und synchron zu halten.</p>
    <p>Dieser zusätzliche Aufwand ist der <strong>Zins</strong> in der Schuldenmetapher von ${cite("wycash", "Ward Cunningham")}. Eine erste Lösung kann sinnvoll sein, weil man früh etwas ausliefert und dabei mehr über das Problem lernt. Bleibt die alte Struktur bestehen, bezahlt man bei späteren Änderungen immer wieder dafür. Zur <strong>Tilgung</strong> gehört hier, die Regel an einer Stelle zusammenzuführen und die Aufrufer zu prüfen.</p>
    <figure>
      <img class="article-sketch retry-rule" src="site/sketches/retry-rule.svg" width="577" height="575"
        alt="Bei einer einseitigen Korrektur zeigt describeJob einen Versuch an, während runJob vier ausführt. Nach dem Umbau beziehen beide das Limit aus attemptLimit.">
      <figcaption>Mit einer absichtlich einseitigen Korrektur konnte ich den Widerspruch reproduzieren. Eine gemeinsame Funktion verhindert, dass die beiden Formeln auseinanderlaufen. Sie kann immer noch das falsche Ergebnis liefern.</figcaption>
    </figure>

    <h2>1. Das aktuelle Verhalten festhalten</h2>
    <p>Nach ${cite("refactoring-book", "Martin Fowlers Definition")} verändert ein Refactoring die innere Struktur und erhält das beobachtbare Verhalten. Dafür brauche ich eine Ausgangsbasis. Ein <strong>Charakterisierungstest</strong> hält fest, was der vorhandene Code tatsächlich macht. Auch dann, wenn ich es anschließend ändern will.</p>
    <div class="codebox">
      <div>node:test · Ein Fall aus der Testsuite ${commit("433c7ed48683a2dcb8794d87bd6a5314d2ad4597", "Ausgangsstand und Tests")}</div>
      <pre><code><b>import</b> assert <b>from</b> <u>"node:assert/strict"</u>;
<b>import</b> test <b>from</b> <u>"node:test"</u>;
<b>import</b> { describeJob, runJob } <b>from</b> <u>"./jobs.mjs"</u>;

test(<u>"retries: 0"</u>, <b>async</b> () => {
  <b>const</b> options = { retries: 0 };
  <b>const</b> expected = 4;
  <b>let</b> calls = 0;
  <b>const</b> fail = <b>async</b> () => {
    calls++;
    <b>throw new</b> Error(<u>"failed"</u>);
  };

  assert.equal(describeJob(options).maxAttempts, expected);
  <b>await</b> assert.rejects(runJob(fail, options), /failed/);
  assert.equal(calls, expected);
});</code></pre>
    </div>
    <p>Der Test zählt die echten Aufrufe einer lokalen Funktion. Würde ich nur die Vorschau prüfen, bliebe der Fehler im ausführenden Code unsichtbar. Der vollständige Testlauf deckt auch fehlende Werte, positive Wiederholungszahlen und den Abbruch nach einem Erfolg ab.</p>

    <h2>2. Die Berechnung herausziehen</h2>
    <p>Das Refactoring heißt ${cite("extract-function", "Extract Function")}. Ich gebe der Berechnung einen Namen und ersetze beide Kopien. Im Diff bleibt <code>||</code> bewusst stehen.</p>
    <div class="codebox ref-diff">
      <div>jobs.mjs · Refactoring ${commit("b60325f5d24c8b0d445233faa4077a2339d7e407", "Diff des Refactorings")}</div>
      <pre><code><ins>+function attemptLimit(options) {
+  return (options.retries || 3) + 1;
+}
+</ins>
 export function describeJob(options) {
<del>-  const limit = (options.retries || 3) + 1;</del>
<ins>+  const limit = attemptLimit(options);</ins>
   return { maxAttempts: limit };
 }

 export async function runJob(task, options) {
<del>-  const limit = (options.retries || 3) + 1;</del>
<ins>+  const limit = attemptLimit(options);</ins></code></pre>
    </div>
    <p>Die sieben Tests bestehen vor und nach dem Umbau unverändert. Sie prüfen weiterhin die beiden öffentlichen Funktionen. Ob der Code intern eine Hilfsfunktion verwendet, müssen die Tests nicht wissen. Für Eingaben außerhalb der geprüften Fälle ist das keine Garantie.</p>

    <h2>3. Erst jetzt das Verhalten korrigieren</h2>
    <p>Für <code>retries: 0</code> ändere ich die Erwartung von vier auf einen Versuch. Genau dieser Test schlägt mit <code>4 !== 1</code> fehl. Jetzt genügt eine Änderung an der gemeinsamen Regel.</p>
    <div class="codebox ref-diff">
      <div>jobs.mjs · Bugfix ${commit("5e1e9384f88e9c8d329f7c567602d284b42af057", "Diff der Fehlerkorrektur")}</div>
      <pre><code> function attemptLimit(options) {
<del>-  return (options.retries || 3) + 1;</del>
<ins>+  return (options.retries ?? 3) + 1;</ins>
 }</code></pre>
    </div>
    <p>Der ${cite("nullish", "Operator ??")} verwendet den Standardwert nur bei <code>null</code> oder <code>undefined</code>. Die 0 bleibt erhalten. Das Beispiel setzt voraus, dass der Aufrufer nur ganze Zahlen von 0 bis 10, <code>null</code> oder einen fehlenden Wert zulässt. Die Wahl des Operators ersetzt diese Validierung nicht.</p>
    <table class="guide-table">
      <caption>Maximale Aufrufe bei durchgehendem Fehlschlag</caption>
      <thead><tr><th scope="col">retries</th><th scope="col">Vorher</th><th scope="col">Umbau</th><th scope="col">Fix</th></tr></thead>
      <tbody>
        <tr><th scope="row">fehlt</th><td>4</td><td>4</td><td>4</td></tr>
        <tr><th scope="row">0</th><td>4</td><td>4</td><td><strong>1</strong></td></tr>
        <tr><th scope="row">2</th><td>3</td><td>3</td><td>3</td></tr>
      </tbody>
    </table>
    <p>Die Trennung hilft im Review. Im ersten Diff prüfe ich, ob der Umbau die vorhandene Regel erhält. Im zweiten entscheide ich, ob die neue Regel stimmt. ${cite("small-cls", "Googles Leitfaden für kleine Änderungen")} empfiehlt, jeweils eine zusammenhängende Änderung mit dem nötigen Kontext vorzulegen.</p>
    <div class="codebox">
      <div>Im geklonten Wiki-Repository · Node.js 22</div>
      <pre><code>cd scripts/examples/refactoring
node --test jobs.test.mjs</code></pre>
    </div>
    <p>Der ${cite("node-test", "Test-Runner von Node.js")} benötigt hier keine zusätzlichen Pakete. Die Links an den Codeblöcken öffnen die drei Git-Stände. Das Beispiel behandelt nur die Anzahl der Aufrufe. Welche Fehler einen erneuten Aufruf erlauben und ob eine Operation gefahrlos wiederholt werden kann, sind eigene Entscheidungen.</p>

    <h2>Welche Schulden würde ich zuerst abbauen?</h2>
    <p>Ein schwer lesbarer Importer, der in zwei Wochen abgeschaltet wird, kann warten. Eine verteilte Regel, die sich mit jedem Release ändert, kostet schon beim nächsten Ticket wieder Zeit. Für diese Abwägung hilft ${cite("debt-interest", "Fowlers Unterscheidung zwischen Zins und Tilgung")}. Neben der Häufigkeit zählt der mögliche Schaden. Eine selten geänderte Routine mit teuren Fehlerfolgen kann dringender sein.</p>
    <p class="aside"><strong>So würde ich die Schuld im Ticket beschreiben</strong><br>Vorschau und Ausführung berechnen das Retry-Limit separat. Eine einseitige Änderung lässt die Vorschau einen Versuch melden, obwohl der Job viermal läuft. Vor der nächsten Änderung der Standardwerte führen wir die Regel zusammen. Der Test prüft die Anzeige und die tatsächliche Zahl der Aufrufe.</p>
    <p>Auch die Forschung spricht für einen Blick auf den Kontext. ${cite("szoke-maintenance", "Szőke und Kollegen")} untersuchten 315 Refactoring-Commits in sechs industriellen Systemen. Einzelne Änderungen hatten im verwendeten Wartbarkeitsmodell oft nur geringe, gelegentlich negative Effekte. Über längere Refactoring-Phasen fiel die Bilanz günstiger aus. Gemessen wurde ein Modellwert, keine eingesparte Arbeitszeit.</p>
    <p>${cite("debt-priority", "Lenarduzzi und Kollegen")} fanden in ihrer Literaturübersicht keine einheitliche Gewichtung der Kriterien zur Priorisierung. Für den nächsten Pull Request hilft mir deshalb eine konkrete Frage. Welche Änderung lässt sich nach dem Umbau einfacher und mit geringerem Risiko durchführen?</p>
    <h2>Buch und Grundlagen</h2>
    ${reference(0, "refactoring-book")}
    ${reference(0, "wycash")}
    ${reference(0, "debt-interest")}
    <h2>Praxis und Dokumentation</h2>
    ${reference(0, "extract-function")}
    ${reference(0, "small-cls")}
    ${reference(0, "nullish")}
    ${reference(0, "node-test")}
    <h2>Forschung</h2>
    ${reference(0, "szoke-maintenance")}
    ${reference(0, "debt-priority")}
  `;
}
