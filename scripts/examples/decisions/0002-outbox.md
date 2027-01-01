# ADR 0002 · Versandfreigaben über eine Outbox ans externe Lager übergeben

**Status** · Angenommen im Beispielshop · Ersetzt [ADR 0001](0001-local.md)

## Neue Bedingungen

Ein externer Dienst betreibt das Lager und bietet eine HTTP-API mit dauerhafter Deduplizierung je Freigabe-ID. Eine gemeinsame Transaktion entfällt. Der Verkauf soll auch bei 15 Minuten Ausfall des Lagers verbindlich freigeben können. Bei 20 Freigaben pro Minute soll der Rückstand spätestens 15 Minuten nach Wiederanlauf abgebaut sein.

## Entscheidung

Verkauf und Outbox speichern die Freigabe und den Zustellauftrag in einer lokalen Transaktion. Nach dem Commit zeigt der Support „Freigegeben · Bestätigung des Lagers ausstehend“. Ein Worker sendet die Freigabe per HTTP, wiederholt vorübergehend fehlgeschlagene Aufrufe mit derselben ID und vermerkt die Bestätigung dauerhaft.

Das Lager legt pro Freigabe-ID höchstens einen Auftrag an. Eine Wiederholung erhält das vorhandene Ergebnis. Die Bestellnummer allein reicht nicht aus, da mehrere Teilfreigaben möglich sind.

## Warum kein direkter HTTP-Aufruf im Anfragepfad?

Eine sofortige Lagerbestätigung wäre für den Support einfacher. Bei einem Ausfall müsste der Verkauf aber warten oder die Anfrage ablehnen. Bei einer verlorenen Antwort wäre zudem unklar, ob das Lager schon einen Auftrag angelegt hat. Eine Freigabe-ID schützt vor Duplikaten, ersetzt aber keinen dauerhaften Zustellauftrag.

## Folgen und Prüfung

- Die Freigabe bindet die Menge auch während der Wartezeit. Der Support sieht, ob das Lager bestätigt hat. Dauerhafte Ablehnungen landen zur Klärung beim Betrieb. Die Menge bleibt bis zur Klärung gesperrt.
- Alter der ältesten offenen Freigabe und Anzahl der offenen Einträge überwachen. Ausgehend von einer leeren Outbox entstehen im Szenario 300 offene Einträge. [Das Modell](capacity.mjs) ergibt mindestens 40 erfolgreiche Freigaben pro Minute für das Aufholziel, ohne Reserve.
- **Ausfalltest** · Lager für 15 Minuten abschalten. Alle 300 Freigaben müssen nach Neustart des Workers noch zustellbar sein. Bei weiterlaufendem Eingang muss der Rückstand binnen 15 Minuten verschwinden.
- **Verlorene Antwort** · Nach dem Anlegen des Auftrags für `A-42/1:1` die Antwort verwerfen. Ein erneuter Versuch muss denselben Auftrag bestätigen. Eine zweite Teilfreigabe `A-42/1:2` muss einen eigenen Auftrag erzeugen.

## Wann neu entscheiden?

Falls die API eine Freigabe erst nach verbindlicher Lagerzusage bestätigen darf, genügt der lokale Commit nicht mehr. Falls der Anbieter keine zuverlässige Deduplizierung mehr unterstützt, müssen wir die Wiederholungsstrategie vor dem Wechsel neu bewerten.
