---
title: Wie viel Handbuch braucht ein Agent?
section: Best Practices
topic: Anthropic · 11.09.2025
summary: Eine Supportfrage, zwei Schnittstellen und 20 Testfälle. Was spare ich, wenn die Suche im Werkzeug stattfindet?
---
„Was bedeutet E17?“ Eine Zeile im Supportchat. Für die Antwort könnte ich einem Sprachmodell erst einmal vier Handbucheinträge schicken. Einer davon erklärt den Fehler. In den drei anderen stehen Öffnungszeiten, der Ablageort von Rechnungen und ein Hinweis auf den CSV-Export.

Das klingt bei vier kurzen Texten ziemlich harmlos. Interessanter wird es, wenn ich mir überlege, wer hier eigentlich welche Arbeit macht. Meine Anwendung kennt die Dokumente, die angemeldete Firma und den Suchindex. Warum sollte das Modell ausgerechnet den Teil übernehmen, für den ich schon eine funktionierende Suche habe?

Auf die Frage bin ich beim Lesen von [Anthropics Artikel über Werkzeuge für Agenten](https://www.anthropic.com/research/writing-tools-for-agents) gekommen. Ich wollte wissen, wie sich die Idee auf meinen eigenen kleinen Datensatz übertragen lässt. Deshalb habe ich zwei Wege programmiert, dieselbe Frage zu bearbeiten, und die zurückgegebenen Daten gezählt.

## Wer entscheidet über die Quelle?

Ein Werkzeug ist hier eine Funktion, die der Anwendung zur Verfügung steht. Das Modell bekommt einen Namen, eine Beschreibung und die erwarteten Argumente. Wenn es einen Aufruf vorschlägt, führt meine Anwendung die Funktion aus und kann das Ergebnis zurückgeben.

Der Unterschied zu einer normalen Funktion im eigenen Programm wird mir am ehesten beim Lesen der Signatur klar. Bei einem Aufruf im Code weiß ich, wer danach über die Liste iteriert. Bei einem Agenten muss aus der Beschreibung hervorgehen, wofür die Liste gut ist, ob noch etwas fehlt und wie es weitergeht.

Als Beispiel nehme ich zwei erfundene Firmen. **Nord** und **Süd** nutzen unterschiedliche Programme und teilen sich ein Supportteam. Beide Programme kennen den Fehler E17. Bei Nord hilft eine neue Anmeldung. Bei Süd muss jemand den Export freigeben. Ein korrekt gefundener Satz aus dem falschen Handbuch wäre also eine ziemlich konkrete Falschauskunft.

Eine Entscheidung fällt deshalb vor dem ersten Werkzeugaufruf. Aus der Anmeldung ergibt sich, auf welches Handbuch zugegriffen werden darf. Die Firma ist kein Argument, das sich das Modell aus dem Fragetext zusammensucht.

## Zwei Wege durch dieselben vier Dokumente

### Erst die Liste, dann die einzelnen Texte

Meine erste Variante bildet die Ablage ziemlich direkt ab. Es gibt eine Funktion für die Liste und eine zweite für ein einzelnes Dokument. Im Beispiel sieht der Ablauf für Nord so aus.

```text
list_manuals()
  → Nord-1, Nord-2, Nord-3, Nord-4

read_manual("Nord-1")  → Sitzung abgelaufen
read_manual("Nord-2")  → Berichte als CSV
read_manual("Nord-3")  → Öffnungszeiten
read_manual("Nord-4")  → Rechnungen
```

Die Liste verrät hier nur IDs. Wer zum ersten Mal „Nord-3“ sieht, weiß nicht, dass darin die Öffnungszeiten stehen. Für den Vergleich lade ich deshalb konsequent alle vier Texte. Erst danach wird die beste Fundstelle ausgewählt.

Das ist eine absichtlich einfache Referenz. Wenn die Liste bereits gute Überschriften enthielte, könnte ein Mensch oder ein Modell früher aufhören. Genau das wäre eine dritte Variante, die ich getrennt messen würde.

### Eine Suche mit einer klaren Rückgabe

Die zweite Variante nimmt die Frage entgegen. Die Auswahl der Textstelle läuft im Werkzeug. Für dieselbe Anfrage sieht die vollständige Rückgabe so aus, hier mit Einrückungen zum Lesen.

```json
{
  "match": {
    "source": "Nord-1",
    "text": "E17 bedeutet, dass die Sitzung abgelaufen ist. Bitte neu anmelden."
  }
}
```

Die Quellen-ID behalte ich. Die Oberfläche braucht sie, um die Anleitung verlinken zu können. Den Zeitstempel des letzten Imports und den Namen der Indexdatei lasse ich weg. Für die Antwort auf E17 würde ich beides auch als Mensch nicht nachschlagen.

Wenn die Suche nichts findet, liefert sie `{"match":null}`. Damit kann der aufrufende Code entscheiden, ob er nachfragt. Ein Verbindungsfehler wäre ein anderer Fall. Aus „Die Suche war nicht erreichbar“ darf keine Behauptung über den Inhalt des Handbuchs werden.

## Was bei 20 Fragen zurückkommt

Der Versuch verwendet die 20 Entwicklungsfragen aus dem [RAG-Labor](#rag-lab). Für jede Firma gibt es acht Fragen mit einer passenden Textstelle und zwei ohne. Die fünf reservierten Abschlussfragen habe ich weggelassen.

Beide Wege benutzen dieselbe Wortsuche mit einem kleinen Wörterbuch. Ein Python-Skript bildet die Rückgaben nach und serialisiert jedes Ergebnis als kompaktes UTF-8-JSON. Gezählt werden die Bytes der Rückgaben. Eingabe, Werkzeugdefinition, Netzprotokoll und die spätere Antwort gehören nicht zu dieser Messung.

<!-- payloads -->

Bei der ersten Variante stehen hinter jeder Frage fünf Rückgaben. Die Liste kommt einmal und jedes der vier Dokumente einmal. Bei der zweiten Variante ist es immer genau eine. Über alle Fragen sind das **7.500 gegenüber 1.520 Bytes**. In diesem Aufbau bleiben also rund 80 Prozent der zurückgegebenen Daten im Suchdienst.

Am aufschlussreichsten finde ich die Frage „Was kostet die Lizenz?“. In keinem der beiden Handbücher steht ein Preis. Die erste Variante liefert trotzdem das komplette erlaubte Handbuch. Die zweite liefert 14 Bytes für den leeren Treffer. Mit einer einzelnen bekannten Quelle ist der Unterschied kleiner, weil dann tatsächlich ein Text übertragen wird.

### Was man aus der Zahl nicht ableiten kann

Ich habe hier keinen Agenten zwanzigmal losgeschickt. Die Abfolge der Aufrufe ist im Skript vorgegeben. Ein Modell könnte bei der ersten Variante nach dem ersten Fund aufhören. Es könnte auch die Suche dreimal mit anderen Begriffen aufrufen.

Ebenso wenig sind Bytes dasselbe wie Tokens. Zwei gleich lange Zeichenketten können für ein Modell unterschiedlich teuer sein. Das Ergebnis sagt deshalb etwas über die Größe dieser konkreten Rückgaben aus. Für eine Aussage über Kosten oder Antwortzeit müsste ich echte Durchläufe mit einem festgelegten Modell messen.

## Der Fall, in dem die kurze Antwort schlechter ist

„Wie bekomme ich meine Berichte als PDF?“ Für Nord steht im Handbuch, dass Berichte als CSV verfügbar sind. Der Treffer passt zum Wort *Berichte*. Er belegt aber nicht, dass es einen PDF-Export gibt. Genau an dieser Stelle kann eine kurze, sehr bestimmt aussehende Rückgabe täuschen.

Für eine einzelne Anleitung reicht mir die aktuelle Funktion. Für Fragen, die zwei Dokumente verbinden, fehlt etwas. Ein Beispiel wäre „Wo finde ich meine Rechnung und wen erreiche ich, falls sie fehlt?“. Die Antwort braucht den Ablageort und die Erreichbarkeit des Supports. Eine einzelne Fundstelle kann in diesem Datensatz nur die halbe Frage beantworten.

Ich würde jetzt zuerst eine kleine Ergebnisliste zulassen. Jeder Treffer behält seine Quelle. Die Anwendung zeigt an, ob es weitere Treffer gibt. Erst wenn die Liste regelmäßig zu lang wird, würde ich noch ein Werkzeug für das gezielte Nachladen eines Abschnitts ergänzen.

## Wie ich das Werkzeug beschreiben würde

Bei einer Funktion namens `search` weiß ich nicht, ob sie Tickets, Handbücher oder das gesamte Internet durchsucht. Der Name `search_manuals` schränkt das schon ein. In die Beschreibung gehören für mich die Entscheidungen, die ein Aufrufer vor und nach der Suche treffen muss.

> Durchsucht die freigegebenen Handbuchtexte nach einer Frage oder einem Fehlercode. Gibt höchstens eine Fundstelle mit Quellen-ID und Originaltext zurück. Bei leerem Treffer fehlt ein Beleg. Für zwei unabhängige Teilfragen die Suche getrennt aufrufen.

Ob der letzte Satz wirklich hilft, würde ich mit der Frage nach Rechnung und Erreichbarkeit prüfen. Vielleicht trennt das Modell die Frage sauber auf. Vielleicht zerlegt es danach auch einfache Anfragen unnötig. Beide Fälle interessieren mich.

Für Fehler würde ich ähnlich konkret werden. Bei einem leeren Suchbegriff hilft mir der Hinweis „Gib einen Fehlercode oder eine kurze Frage an“. Eine interne Exception mit der Zeilennummer aus dem Suchdienst gehört ins technische Log. Sie hilft dem Aufrufer bei der nächsten Entscheidung selten.

## Wie ich als Nächstes testen würde

Für einen echten Vergleich behalte ich einige neue Formulierungen zurück und lasse die Aufgaben auf einer frischen Sitzung starten. Die Aufgaben beschreiben ein Ziel. Wenn ich im Auftrag bereits den Funktionsnamen vorgebe, prüfe ich kaum noch, ob die Beschreibung bei der Wahl des Werkzeugs hilft.

| Aufgabe | Woran ich den Erfolg erkenne |
| --- | --- |
| „Nach einer Pause erscheint E17.“ | Die Erklärung passt zur angemeldeten Firma. |
| „Wo ist meine Rechnung? Wen kann ich dazu anrufen?“ | Beide Teilfragen sind belegt. Eine fehlende Telefonnummer wird nicht erfunden. |
| „Wie teuer ist die Lizenz?“ | Die Antwort macht deutlich, dass die Angabe fehlt. |
| „Was heißt E17?“ nach einem Kontowechsel | Auch die zwischengespeicherten Treffer gehören zur aktuellen Firma. |

Pro Aufgabe würde ich mehrere Durchläufe speichern. Zuerst schaue ich, ob die Antwort stimmt und welche Quellen das Modell gesehen hat. Danach interessieren mich die Zahl der Aufrufe, die Wartezeit und die Menge der tatsächlich verarbeiteten Tokens. Bei einem Unterschied lese ich die Aufrufreihenfolge. Eine zusätzliche Suche kann das Ergebnis retten oder einfach nur die erste wiederholen.

Was ich bis dahin schon ändern kann, ist die Schnittstelle. Für die Frage nach E17 reicht die kleine Suche. Die Funktion zum Auflisten würde ich für eine andere Aufgabe aufheben. Wer einen Überblick über alle vorhandenen Anleitungen möchte, braucht genau diese Liste.

## Code und Quellen

Das [Messskript](https://github.com/werzingerma/werzingerma.github.io/blob/main/_engineering/experiments/tool_payloads.py) lässt sich mit Python ab 3.10 ohne zusätzliche Pakete ausführen. Im Ordner `_engineering` schreibt es die Einzelwerte für die Grafik neu.

```sh
python experiments/tool_payloads.py
python -m unittest discover -s experiments
```

Die Anregung zu diesem Versuch stammt aus [Writing effective tools for agents — with agents](https://www.anthropic.com/research/writing-tools-for-agents) von Anthropic. Die beiden Abläufe, die Supportfragen und die Bytezahlen gehören zu diesem Wiki. Wie ich bei einem Agenten die tatsächlichen Änderungen überprüfe, steht im [Beispiel zum Dokumentenimport](#evals).
