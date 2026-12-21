---
title: Was ich in eine AGENTS.md schreiben würde
section: Best Practices
topic: OpenAI · 11.02.2026
summary: Ein kurzer Wegweiser zu den richtigen Dateien und Tests im Repository.
---
Wenn ein Coding-Agent hier eine Notiz korrigieren soll, braucht er zuerst den Pfad zum Markdown. Wer stattdessen die fertige JavaScript-Datei bearbeitet, verliert die Änderung beim nächsten Build.

OpenAI beschreibt im Bericht zum eigenen Entwicklungsablauf eine kurze AGENTS.md als Einstieg in die Projektdokumentation. Die Details liegen dort, wo sie zusammen mit dem Code gepflegt werden können.

## Ein Beispiel für dieses Wiki

```md
Die Texte liegen in _engineering/content/wissen/.
Die Nummer im Titel ist Teil des Links und bleibt erhalten.
Für einen neuen Regler auch src/math.ts prüfen.
In _engineering zuerst npm run build, dann npm test.
```

Allgemeine Stilregeln, die schon der Formatter durchsetzt, würde ich weglassen. Bei Codex zählt auch das Arbeitsverzeichnis. Die [Anleitung zu AGENTS.md](https://developers.openai.com/codex/guides/agents-md/) erklärt, wie Hinweise vom Projektstamm bis dorthin zusammenkommen.

## Der Test mit einer kleinen Änderung

Wie merke ich eigentlich, ob diese vier Zeilen etwas bringen? Ich würde einem Agenten in einer frischen Sitzung eine Aufgabe geben, bei der man ziemlich leicht an der falschen Stelle landet.

> Im Beispiel zur Lernrate fehlt der Fall, in dem das Gewicht bei jedem Schritt das Vorzeichen wechselt, der Fehler aber gleich bleibt. Ergänze die Rechnung und prüfe sie am Regler.

Das ist eine Beispielaufgabe. Der Fall steht inzwischen im [Kapitel über neuronale Netze](#n41). Für einen Versuch würde ich den Absatz vorher in einer Arbeitskopie entfernen. Dann gibt es ein recht klares Ziel, das ich nach dem Durchlauf überprüfen kann.

Die Notiz steht in `content/wissen/04.md`. Aus der Nummer 41 entsteht der Link `#n41`. Die Rechnung für den Regler finde ich in `src/math.ts`. In der fertigen HTML-Vorschau taucht derselbe Satz ebenfalls auf. Wer einfach den ersten Suchtreffer bearbeitet, kann eine Vorschau produzieren, die im Browser richtig aussieht und nach dem nächsten Build wieder falsch ist.

## Was davon gehört in die Datei?

Der Pfad zu den Notizen gilt für fast alle Textänderungen. Die Rechnung für genau einen Regler brauche ich dagegen nur in diesem Kapitel. Ich würde sie beim zugehörigen Test lassen. Dort ist auch klar, was mit „gleich bleibt“ gemeint ist.

Bei einem Startgewicht von 2 und einer Lernrate von 1 springt das Gewicht zwischen 2 und −2 hin und her. Der quadratische Fehler bleibt bei 4. Ein Test, der nur den letzten Wert nach einer geraden Anzahl von Schritten prüft, könnte auch dann bestehen, wenn der Regler gar nichts tut. Deshalb würde ich zusätzlich den ersten Zwischenschritt ansehen.

Damit hat sich auch meine ursprüngliche Checkliste geändert. „Tests laufen lassen“ allein ist zu ungenau. Der kurze Hinweis auf den Neuaufbau ist wichtiger als eine ganze Liste möglicher Rechenfehler.

## Ein zweiter Durchlauf ohne Hilfe

Für den Vergleich starte ich zweimal mit demselben Stand und derselben Aufgabe. Ein Durchlauf bekommt den Wegweiser, einer kommt ohne ihn aus. In beiden Fällen schaue ich zuerst in die geänderten Dateien und baue die Seite anschließend neu.

| Beobachtung | Was ich daraus mitnehme |
| --- | --- |
| Der Text verschwindet nach dem Build. | Der Pfad zur Quelle war offenbar nicht klar genug. |
| Der Text stimmt, der alte Link ist kaputt. | Die Nummer braucht einen automatischen Test. |
| In beiden Fällen entstehen dieselben Änderungen. | Für diese Aufgabe kann ich mir weitere Hinweise sparen. |

Ein einzelner Versuch sagt wenig über andere Aufgaben. Für einen zweiten Test würde ich deshalb einen ganz neuen Regler ergänzen lassen. Erst dabei zeigt sich, ob der Hinweis auf die Berechnung reicht oder ob der Einstieg in die Darstellung fehlt.

Wenn dieselbe Regel beim nächsten Umbau wieder verletzt wird, würde ich sie lieber im Build absichern. Eine fehlende Themennummer lässt sich dort zuverlässiger finden als beim Lesen einer Anleitung.

[Wie ich einen Patch prüfe](#n14)

## Originalartikel

[Harness engineering ↗](https://openai.com/index/harness-engineering/)
