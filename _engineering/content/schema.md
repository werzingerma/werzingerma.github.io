---
title: Strukturierte Antworten im Backend prüfen
section: Best Practices
topic: OpenAI · 06.08.2024
summary: Eine gültige JSON-Struktur kann immer noch die falsche Quelle enthalten.
---
Eine Suchfunktion erwartet genau eine Quellen-ID. Die Antwort „Das steht in Dokument 17“ ist für mich verständlich. Im Backend müsste ich erst erraten, welcher Teil davon die ID ist.

OpenAI hat mit Structured Outputs eine Möglichkeit beschrieben, Antworten an ein JSON-Schema zu binden. Bei einer vollständig erzeugten regulären Antwort kann die Anwendung dadurch mit festen Feldern arbeiten. Ablehnungen und abgebrochene Ausgaben brauchen eigene Behandlung.

## Was nach der Strukturprüfung bleibt

Ich erlaube als Wert eine ID oder null, falls die vorhandenen Dokumente nicht ausreichen. Dann prüfe ich die ID gegen die Treffer dieser Anfrage. Zuletzt schaue ich, ob der zitierte Abschnitt die Aussage tatsächlich stützt. Drei verschiedene Fehler mit drei unterschiedlichen Reaktionen.

## Ein Beispiel, das alle Typprüfungen besteht

Ich bin mit dem Testkonto der Firma Nord angemeldet und frage „Was bedeutet E17?“. Die Suche liefert zwei Ausschnitte. Nord-1 erklärt, dass die Sitzung abgelaufen ist. Nord-3 nennt die Öffnungszeiten. Jetzt kommt diese Antwort zurück.

```json
{ "source": "Nord-3" }
```

Das ist gültiges JSON. Die ID ist ein String, sie existiert, sie gehört zur richtigen Firma und sie war sogar Teil der Anfrage. Trotzdem habe ich damit keine Erklärung für E17. Genau diesen Fall hätte ich bei einem Test mit ausschließlich erfundenen Quellen-IDs übersehen.

## Wie klein kann das Schema bleiben?

Für die Auswahl reicht ein einziges Feld. Ich mache es verpflichtend, damit ich bei jeder regulären Ausgabe an derselben Stelle nachsehen kann. Fehlt ein Beleg, gibt das Modell ausdrücklich `null` zurück. Ein leeres Objekt hat eine andere Bedeutung und ist ungültig.

```json
{
  "type": "object",
  "properties": {
    "source": { "type": ["string", "null"] }
  },
  "required": ["source"],
  "additionalProperties": false
}
```

Das ist das Schema für den Inhalt. Den umgebenden API-Aufruf habe ich weggelassen. Für eine kleine feste Treffermenge könnte ich die erlaubten IDs auch direkt aufzählen. Dann würde die ID eines fremden Dokuments schon bei der Erzeugung ausscheiden. Die Öffnungszeiten aus dem ersten Beispiel wären aber weiterhin eine erlaubte Wahl.

## Der Übergang in die Anwendung

Im folgenden Beispiel ist die Antwort bereits vollständig und gegen das Schema geprüft. `hits` enthält nur die für diese Anfrage freigegebenen Treffer. Im Zweifel breche ich die Zuordnung ab, bevor irgendein Dokument nachgeladen wird.

```python
def resolve(answer, hits):
    source = answer["source"]
    if source is None:
        return None

    allowed = {hit.source: hit for hit in hits}
    if source not in allowed:
        raise ValueError("Unbekannte Quelle für diese Anfrage")
    return allowed[source]
```

Ich gebe den ursprünglichen Treffer zurück. Die Oberfläche kann den Wortlaut und den Link daraus übernehmen. Hätte ich das Modell den Link nochmals schreiben lassen, müsste ich eine weitere Angabe überprüfen, die meine Anwendung längst kennt.

Beim Wechsel des Kontos kann selbst ein ursprünglich gültiger Treffer veraltet sein. Kommt eine Antwort für die vorige Sitzung verspätet an, verwerfe ich sie. Beim späteren Öffnen des Links prüft der Dienst den Zugriff erneut.

## Vier Antworten für denselben Test

| Rückgabe | Erwartetes Verhalten bei E17 |
| --- | --- |
| `{"source":"Nord-1"}` | Den Abschnitt zur Sitzung anzeigen. |
| `{"source":"Nord-3"}` | Die Zuordnung klappt. Der fachliche Test muss fehlschlagen. |
| `{"source":"Süd-1"}` | Die Zuordnung bricht ab. Kein weiterer Abruf. |
| `{"source":null}` | Kein Beleg wird angezeigt. Im Test zählt das als verpasster Treffer. |

Die letzte Zeile ist für mich der Grund, Fragen ohne Antwort mitzunehmen. Bei der Frage nach dem Lizenzpreis wäre genau dieselbe Ausgabe richtig. Ob ich mich über `null` freue, hängt also von der Frage ab.

Eine abgebrochene Generierung landet in keiner dieser vier Zeilen. Dann hat die Anwendung keine verwertbare Entscheidung erhalten. Würde ich daraus automatisch „keine Quelle gefunden“ machen, könnte eine Störung wie eine Lücke im Handbuch aussehen.

[Zum Test mit ungültigen IDs](#n66)

## Originalartikel

[Introducing Structured Outputs in the API ↗](https://openai.com/index/introducing-structured-outputs-in-the-api/)
