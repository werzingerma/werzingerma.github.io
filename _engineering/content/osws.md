---
title: Vom Notebook zum Bericht
section: Projekt
topic: Quarto und GitHub Actions
summary: Wie ich aus einem Jupyter Notebook eine Website, ein PDF und eine Word-Datei erstelle.
---
Eine Zahl in der Auswertung ändert sich. Im Notebook ist die Grafik schnell neu erstellt. Jetzt steckt die alte Grafik aber noch im PDF, in der Word-Datei und auf der Website. Genau diese Mehrfacharbeit soll **PRECISION Scientific Reports** vermeiden.

## Eine Quelle für mehrere Formate

Die Auswertung, der erklärende Text und die Abbildungen bleiben in einem Jupyter Notebook. Quarto liest das Notebook und erzeugt daraus die verschiedenen Fassungen. Die Literatur liegt zentral in `references.bib`. Im Text reicht ein Verweis auf den passenden Schlüssel.

Das Layout kann ich getrennt wechseln. Für einen Bericht mit nummerierten Abschnitten nehme ich zum Beispiel das Springer-Profil. Beim Wechsel zum Nature-Profil bleibt die Auswertung dieselbe. Welche Vorgaben tatsächlich für eine Einreichung gelten, prüfe ich am Ende separat.

## Einen Bericht ergänzen

1. Im Ordner `notebooks/` ein Notebook anlegen und die Metadaten in einer Raw-Zelle ergänzen.
2. Den Kernel neu starten und alle Zellen der Reihe nach ausführen. So fällt auf, wenn eine Variable nur noch aus einem alten Durchlauf existiert.
3. Das gespeicherte Notebook ins Repository übernehmen. Der Workflow erzeugt HTML und die Downloads für PDF, Word und LaTeX mit Abbildungen.

Beim Prüfen öffne ich zuerst die Seite mit der breitesten Tabelle. Im Browser kann ich horizontal scrollen. Auf einer PDF-Seite ist irgendwann einfach der Rand erreicht.

## Eine Zahl, drei Stellen zum Nachsehen

Ich stelle mir einen Bericht über die Laufzeit einer Suche vor. Aus fünf Messungen ergibt sich zunächst eine mittlere Laufzeit von 120 Millisekunden. Dann fällt auf, dass der erste Aufruf noch das Modell geladen hat. Er gehört in eine eigene Auswertung. Nach dem Entfernen dieses Werts müsste sich mehr ändern als die Höhe eines Balkens.

| Lauf | Dauer |
| --- | --- |
| 1, mit Laden | 240 ms |
| 2 bis 5 | 80, 90, 90 und 100 ms |

Der neue Mittelwert liegt bei 90 Millisekunden. Die Tabelle enthält vier reguläre Aufrufe, der Balken landet bei 90 und die Bildunterschrift muss erklären, wo der fünfte Wert geblieben ist. Steht im Fließtext noch „fünf Messungen“, habe ich trotz gemeinsamer Quelle einen Widerspruch.

Für so einen Fall würde ich die Zahlen direkt aus derselben Liste berechnen, aus der ich auch die Grafik erzeuge. Die Entscheidung, warum ich den ersten Lauf getrennt ausweise, gehört dagegen als Text ins Notebook. Sonst rätsle ich beim nächsten Öffnen selbst, warum dort eine Zeile übersprungen wird.

## Wenn das Notebook nur auf meinem Rechner stimmt

In Jupyter kann ich Zelle acht vor Zelle drei ausführen. In der gespeicherten Ausgabe sieht man später selten, welche Fassung einer Variablen dabei gerade im Speicher lag. Mein erster Test ist deshalb ein Neustart mit anschließendem Durchlauf von oben nach unten. Die Zahlen aus dem Beispiel kann ich sogar ohne Notebook gegenrechnen.

Ein zweiter Fehler fällt oft erst beim Wechsel des Formats auf. Bei einer interaktiven Grafik fahre ich im Browser mit der Maus über den ersten Messpunkt und sehe die 240 Millisekunden. Auf Papier geht diese Information verloren. Für den Bericht würde ich den Aufwärmlauf deshalb direkt an der Achse beschriften oder die kleine Tabelle danebenstehen lassen.

## Was ich am fertigen Bericht prüfe

Am Ende öffne ich genau eine Abbildung in allen Fassungen. Lässt sich die Beschriftung lesen? Zeigt der Verweis im Text auf die richtige Nummer? Ist die Literaturstelle im Verzeichnis angekommen? Und vor allem, lässt sich die Schlussfolgerung auch nachvollziehen, wenn jemand nur das PDF weitergeschickt bekommt?

Das Beispiel mit den fünf Laufzeiten ist eine kleine Prüfrechnung für diesen Artikel. Im Repository liegen die eigentlichen Vorlagen, die Profile und die Anleitung für den eigenen Bericht.

[Zum Repository mit Profilen und Anleitung ↗](https://github.com/werzingerma/osws-scientific-report)
