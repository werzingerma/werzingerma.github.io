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

[Zum Repository mit Profilen und Anleitung ↗](https://github.com/werzingerma/osws-scientific-report)
