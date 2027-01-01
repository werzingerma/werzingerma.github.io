// Keys match the permanent links in the table of contents.
const articles = {
  "#/software-architecture/1/1": separation,
  "#/software-architecture/1/2": abstraction,
  "#/software-architecture/1/3": coupling,
  "#/software-architecture/1/4": principles,
  "#/software-architecture/1/5": designPatterns,
  "#/software-architecture/1/6": dependencyInjection,
  "#/software-architecture/1/7": refactoring,
  "#/software-architecture/2/1": monolith,
  "#/software-architecture/2/2": microservices,
  "#/software-architecture/2/3": eventDrivenArchitecture,
  "#/software-architecture/2/4": hexagonalArchitecture,
  "#/software-architecture/2/5": domainDrivenDesign,
  "#/software-architecture/2/6": architectureDecisions,
  "#/software-architecture/3/1": scaling,
  "#/software-architecture/3/2": loadBalancing,
  "#/software-architecture/3/3": caching,
  "#/software-architecture/3/4": messaging,
  "#/software-architecture/3/5": distributedSystems,
  "#/software-architecture/3/6": resilience,
  "#/security-engineering/1/1": protection,
  "#/site-reliability/1/1": linuxBasics,
  "#/performance/1/1": lookupCost,
  "#/ai-engineering/1/1": machineLearning,
  "#/ai-engineering/3/5": hybrid,
  "#/ai-engineering/4/10": bloodLanguage,
  "#/testing/1/1": unitTests,
  "#/requirements/1/1": requirements,
  "#/debugging/1/1": readingCode,
};

function reference(index, id) {
  const item = data[index].books.find((entry) => entry.id === id);
  return link(item.name, item.url, item.tag);
}

function cite(id, label, index = 0) {
  const source = data[index].books.find((item) => item.id === id);
  return `<a href="${source.url}" target="_blank" rel="noopener">${label}</a>`;
}

function separation() {
  return `
    <p class="lede">Ein HTTP-Endpoint soll Versandkosten liefern. Was muss ich ändern, wenn der Tarif steigt? Und was, wenn ein zweiter Client die Antwort als CSV braucht? An diesen beiden Änderungen lässt sich Separation of Concerns erklären.</p>
    <div class="codebox"><div>Python · Ein Flask-Endpoint vor dem Umbau</div>
      <pre><code><b>from</b> flask <b>import</b> Flask, request

app = Flask(__name__)

@app.get(<u>"/shipping"</u>)
<b>def</b> shipping():
    cents = request.args.get(<u>"subtotal"</u>, type=int)
    <b>if</b> cents is None or cents &lt; 0:
        <b>return</b> {<u>"error"</u>: <u>"invalid subtotal"</u>}, 400
    fee = 0 <b>if</b> cents &gt;= 6000 <b>else</b> 490
    <b>return</b> {<u>"shipping_cents"</u>: fee}</code></pre>
    </div>
    <p>Hier treffen drei Entscheidungen aufeinander. Wie lese ich den Warenwert aus der Anfrage? Was kostet der Versand? Wie sieht die Antwort aus? Wenn die Filiale denselben Tarif braucht, möchte ich ihr dafür keinen HTTP-Request bauen müssen.</p>
    <h2>Die fachliche Regel herauslösen</h2>
    <strong>Separation of Concerns</strong> heißt, unterschiedliche Aspekte einer Aufgabe so zu trennen, dass man sie einzeln bearbeiten kann. Ich ziehe die Grenze dort, wo die zweite Anwendung dieselbe Berechnung braucht.
    <div class="codebox"><div>Python · Ersatz für die bisherige Route</div>
      <pre><code><b>def</b> shipping_fee(cents):
    <b>if</b> cents &lt; 0:
        <b>raise</b> ValueError(<u>"negative subtotal"</u>)
    <b>return</b> 0 <b>if</b> cents &gt;= 6000 <b>else</b> 490

@app.get(<u>"/shipping"</u>)
<b>def</b> shipping():
    cents = request.args.get(<u>"subtotal"</u>, type=int)
    <b>if</b> cents is None or cents &lt; 0:
        <b>return</b> {<u>"error"</u>: <u>"invalid subtotal"</u>}, 400
    <b>return</b> {<u>"shipping_cents"</u>: shipping_fee(cents)}</code></pre>
    </div>
    <figure>
      <img class="article-sketch" src="site/sketches/soc-http.svg" width="576" height="261" alt="Der HTTP-Handler übersetzt die Anfrage in einen Warenwert, ruft shipping_fee auf und gibt die Gebühr als JSON zurück.">
      <figcaption>Ein CSV-Export kann dieselbe Berechnung aufrufen. Die Funktion kennt weder Flask noch das Antwortformat.</figcaption>
    </figure>
    <p>Der ${cite("flask", "Flask-Handler")} übersetzt eine ungültige Eingabe in eine HTTP-Antwort. Die Funktion weist negative Beträge auch bei direktem Aufruf zurück. Falls die Gültigkeitsregel komplexer wird, würde ich sie einmal im Fachcode prüfen und den Fehler am HTTP-Rand übersetzen.</p>
    <h2>Zwei Tests mit verschiedenen Aufgaben</h2>
    <div class="codebox"><div>Python · Tarifgrenze und API-Vertrag</div>
      <pre><code><b>assert</b> shipping_fee(5999) == 490
<b>assert</b> shipping_fee(6000) == 0

client = app.test_client()
response = client.get(<u>"/shipping?subtotal=5500"</u>)
<b>assert</b> response.json == {<u>"shipping_cents"</u>: 490}
<b>assert</b> client.get(<u>"/shipping"</u>).status_code == 400</code></pre>
    </div>
    <p>Ändert sich der JSON-Schlüssel, bleiben die ersten zwei Tests gleich. Verschiebt sich die Freigrenze, gehört der Grenztest zur Änderung. Auch der API-Test kann dann betroffen sein, falls sein Warenkorb in den neuen Tarif fällt. Eine Modulgrenze hebt die fachliche Abhängigkeit der Antwort vom Tarif nicht auf.</p>
    <h2>Welche Entscheidung bleibt verborgen?</h2>
    <p>${cite("dijkstra", "Edsger Dijkstra")} beschreibt, wie man einen Aspekt gründlich betrachtet und die übrigen im Blick behält. Für die Korrektheit des Tarifs kann ich HTTP ausblenden. Bei der Frage, welche Fehler ein Client sieht, muss ich den Handler wieder einbeziehen.</p>
    <p>${cite("parnas", "David Parnas")} überträgt die Frage auf Modulgrenzen. Exportiere ich nur <code>FREE_FROM = 6000</code>, müssen alle Aufrufer selbst entscheiden, ob exakt 60 Euro genügen. <code>shipping_fee</code> verbirgt auch diese Entscheidung. Was passiert, wenn zwei Aufrufer die Formel selbst pflegen, zeigt der Artikel über <a href="#/software-architecture/1/3">Coupling und Cohesion</a>.</p>
    <h2>Wann lohnt sich die Trennung?</h2>
    <p>Ein zusätzlicher <code>ShippingService</code>, der seine Argumente unverändert an <code>ShippingManager</code> weiterreicht, kostet einen Sprung im Editor. Welches Detail kann ich jetzt ausblenden? ${cite("ousterhout", "John Ousterhout")} nennt ein Modul tief, wenn es hinter einer kleinen Schnittstelle viel Arbeit übernimmt. Seine ${cite("ousterhout-modules", "Stanford-Vorlesung")} zeigt die Gegenfälle.</p>
    <p>Die Forschung liefert keine ideale Anzahl von Funktionen. Bei ${cite("tempero-2023", "Tempero und Kollegen")} gelangen mehr Änderungen an der stärker modularisierten Fassung. Der Vorteil beim Verständnis blieb unklar. In einer ${cite("tempero-2024", "weiteren Untersuchung")} und einer ${cite("costa-2026", "Studie mit Java-Anfängern")} hing der Nutzen ausgelagerter Funktionen von der Aufgabe ab.</p>
    <h2>Fallstudie aus der Literatur · KWIC</h2>
    <p>Parnas verglich zwei Entwürfe für einen Stichwortindex. Damit ein Titel unter jedem Wort auffindbar ist, erzeugt das Programm zyklische Verschiebungen und sortiert sie. In einer Variante kennen Sortierung und Ausgabe die interne Speicherung, in der anderen fragen sie die Einträge über eine Schnittstelle ab.</p>
    <p>Im <strong>KWIC-Experiment</strong> habe ich beim Wechsel des Speicherformats einmal vier Dateien und einmal nur eine geändert. Beim Stoppwortfilter war die bequeme Schnittstelle dagegen im Weg. Sie lieferte für ein einziges benötigtes Wort immer den ganzen Text. Auch das ${cite("sullivan-kwic", "Modell von Sullivan und Kollegen")} bewertet Modulgrenzen anhand der erwarteten Änderungen.</p>
    <a class="kwic-source soc-report" href="${kwicRoute}">${stamp(2)} Zum Versuchsbericht →</a>
    <h2>Grundlagen und Praxis</h2>
    ${reference(0, "flask")}
    ${reference(0, "dijkstra")}
    ${reference(0, "parnas")}
    ${reference(0, "ousterhout")}
    ${reference(0, "ousterhout-modules")}
    <h2>Forschung</h2>
    ${reference(0, "sullivan-kwic")}
    ${reference(0, "tempero-2023")}
    ${reference(0, "tempero-2024")}
    ${reference(0, "costa-2026")}
  `;
}

function abstraction() {
  return `
    <p class="lede"><strong>Abstraktion</strong> legt fest, was eine Schnittstelle verspricht. <strong>Kapselung</strong> schützt die Regeln, die dieses Versprechen einhalten. Ein Getter kann die erste Aufgabe erfüllen und bei der zweiten scheitern.</p>
    <div class="codebox"><div>Python · Eine öffentliche Abfrage mit Schreibzugriff</div>
      <pre><code><b>class</b> Train:
    <b>def</b> __init__(self):
        self._reserved = {<u>"12A"</u>, <u>"12B"</u>}

    <b>def</b> reserved_seats(self):
        <b>return</b> self._reserved

train = Train()
seats = train.reserved_seats()
seats.clear()
<b>assert</b> train.reserved_seats() == set()</code></pre>
    </div>
    <p>Der Aufrufer hat keine Stornierung angefordert und trotzdem alle Reservierungen gelöscht. <code>seats</code> und <code>self._reserved</code> zeigen auf dasselbe Objekt. Dieses <em>Aliasing</em> ist hier gefährlich, weil eine öffentliche Methode die interne Darstellung veränderbar nach außen gibt. Das MIT nennt den Fehler ${cite("mit-rep", "Representation Exposure")}.</p>
    <h2>Was soll die Abfrage garantieren?</h2>
    <p>Für eine Belegungsliste möchte ich den Stand zum Zeitpunkt des Abrufs. Spätere Buchungen dürfen einen laufenden Export nicht verändern. Das ist der Vertrag. Ob die Klasse intern ein Set oder eine Liste verwendet, kann offenbleiben. Diese Trennung von Verhalten und Darstellung ist der Kerngedanke ${cite("liskov-zilles", "abstrakter Datentypen")}.</p>
    <div class="codebox"><div>Python · Änderungen laufen über reserve</div>
      <pre><code><b>class</b> Train:
    <b>def</b> __init__(self, seats):
        self._plan = frozenset(seats)
        self._reserved = set()

    <b>def</b> reserve(self, seat):
        <b>if</b> seat not <b>in</b> self._plan:
            <b>raise</b> ValueError(<u>"unknown seat"</u>)
        <b>if</b> seat <b>in</b> self._reserved:
            <b>return</b> False
        self._reserved.add(seat)
        <b>return</b> True

    <b>def</b> reserved_seats(self):
        <b>return</b> frozenset(self._reserved)</code></pre>
    </div>
    <p><code>frozenset</code> löst hier zwei Probleme. Der Aufrufer kann die zurückgegebene Menge nicht verändern. Außerdem übernimmt der Konstruktor eine Momentaufnahme des Sitzplans. Leert der Aufrufer später seine Eingabeliste, bleiben die Plätze gültig. ${cite("bloch-period", "Joshua Bloch")} erläutert solche defensiven Kopien an beiden Grenzen.</p>
    <p class="aside">Die Sitznummern sind unveränderliche Strings. Enthielte die Abfrage veränderbare Objekte, könnte deren Inhalt trotz einer unveränderlichen äußeren Sammlung noch geändert werden.</p>
    <h2>Schreibgeschützt oder eingefroren?</h2>
    <div class="codebox"><div>Python · Ein Test für den Unterschied</div>
      <pre><code>plan = [<u>"12A"</u>, <u>"12B"</u>, <u>"12C"</u>]
train = Train(plan)
plan.clear()

<b>assert</b> train.reserve(<u>"12A"</u>)
<b>assert</b> train.reserve(<u>"12B"</u>)
before = train.reserved_seats()

<b>assert</b> train.reserve(<u>"12C"</u>)
<b>assert</b> before == {<u>"12A"</u>, <u>"12B"</u>}
<b>assert</b> not train.reserve(<u>"12C"</u>)
<b>assert</b> train.reserved_seats() == before | {<u>"12C"</u>}</code></pre>
    </div>
    <figure>
      <img class="article-sketch" src="site/sketches/ab-snapshot.svg" width="576" height="302" alt="Nach einer weiteren Buchung zeigt die Live-Ansicht auch 12C. Die Momentaufnahme enthält weiterhin nur 12A und 12B.">
      <figcaption>Eine schreibgeschützte Live-Ansicht kann sich ändern, obwohl der Aufrufer selbst keine Schreibrechte hat. Der Test für before erkennt den Unterschied.</figcaption>
    </figure>
    <h2>Was muss nach einer Buchung stimmen?</h2>
    <p>Die ${cite("mit-adt", "MIT-Unterlagen")} unterscheiden zwischen den Operationen eines Datentyps und seiner Implementierung. ${cite("meyer-oosc", "Bertrand Meyer")} liefert zwei präzise Begriffe für Tests. Eine <strong>Invariante</strong> verlangt hier, dass jeder reservierte Platz existiert. Eine <strong>Nachbedingung</strong> beschreibt, was ein Aufruf verändert hat. Bei Erfolg muss genau der angeforderte Platz hinzukommen. Eine Prüfung der Anzahl allein würde auch eine Buchung auf dem falschen Platz akzeptieren.</p>
    <p>Ein Wechsel zur Liste wäre möglich, solange die Klasse selbst Duplikate verhindert. Dieses Verbergen einer veränderlichen Entscheidung beschreibt ${cite("parnas", "Parnas")} als Information Hiding.</p>
    <h2>Wie groß sollte die Schnittstelle sein?</h2>
    <p>Eine Belegungsliste braucht alle Plätze. Für eine einzelne Verfügbarkeitsabfrage reicht eine gezielte Methode. Die Kopie des ganzen Sets wäre dafür unnötig. ${cite("ousterhout-extract", "Ousterhout")} beschreibt, wie eine kleine Schnittstelle interne Arbeit verbergen kann. Sobald eine Methode Schalter für jeden Aufrufer braucht, lohnt sich ein Blick auf ${cite("metz-wrong", "Sandi Metz’ Kritik an voreiligen Abstraktionen")}.</p>
    <p>Die Momentaufnahme garantiert keine spätere Buchung. Zwischen Lesen und Buchen kann ein anderer Aufrufer schneller sein. Das einfache Beispiel oben setzt aufeinanderfolgende Aufrufe voraus. Bei einem entfernten Dienst kommt hinzu, dass ein Timeout den Ausgang offenlassen kann. Diese Grenze der Abstraktion beschreibt ${cite("spolsky-leaky", "Joel Spolsky")}.</p>
    <h2>Vier Varianten im Vergleich</h2>
    <p>Die Fallstudie vergleicht direkte Rückgabe, Kopie, Live-Ansicht und Momentaufnahme. Für den Einstieg genügt der Vergleich der Abfragen. Kopierkosten und konkurrierende Buchungen sind getrennte Vertiefungen.</p>
    <a class="kwic-source soc-report" href="${reservationRoute}">${stamp(2)} Zum Versuchsbericht →</a>
    <h2>Grundlagen</h2>
    ${reference(0, "liskov-zilles")}
    ${reference(0, "parnas")}
    ${reference(0, "meyer-oosc")}
    ${reference(0, "ousterhout-extract")}
    <h2>Kursunterlagen, Code und Artikel</h2>
    ${reference(0, "mit-adt")}
    ${reference(0, "mit-rep")}
    ${reference(0, "bloch-period")}
    ${reference(0, "metz-wrong")}
    ${reference(0, "spolsky-leaky")}
  `;
}
