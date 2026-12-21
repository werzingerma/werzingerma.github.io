---
title: Wie klein dürfen Suchvektoren sein?
section: Wissen
topic: Embeddings und Speicherbedarf
summary: EmbeddingGemma 2 bietet einen konkreten Anlass, Speicherbedarf gegen Trefferqualität zu testen.
---
Google beschreibt für EmbeddingGemma 2 verschiedene Vektorlängen. Teste 128 und 256 Dimensionen mit demselben Textbestand, derselben Vorverarbeitung und demselben Abstandsmaß. Erzeuge für jede Variante auch die Fragevektoren in der passenden Größe.

## Was wird gemessen?

Bei 32-Bit-Fließkommazahlen benötigt der reine Vektor 512 oder 1024 Bytes. Metadaten und Suchindex kommen hinzu. Vergleiche deshalb zusätzlich die tatsächliche Tabellengröße und die Treffer unter den ersten drei Ergebnissen. Die acht Beispieldokumente eignen sich für den Funktionstest. Für eine belastbare Aussage zur Laufzeit brauchst du mehr Daten.

## Was eine Million Texte ausmachen

Bei acht kurzen Dokumenten spare ich durch die kleineren Vektoren gerade einmal 4.096 Bytes. Für eine Million Textabschnitte sieht dieselbe Rechnung schon anders aus. Jede Koordinate belegt in diesem Beispiel vier Bytes.

| Dimensionen | Speicher für eine Million Vektoren |
| --- | --- |
| 128 | 512.000.000 Bytes, rund 488 MiB |
| 256 | 1.024.000.000 Bytes, rund 977 MiB |

Ich zähle dabei Abschnitte. Wenn aus einem langen Handbuch hundert Abschnitte entstehen, brauche ich auch hundert Vektoren. Überlappen sich die Ausschnitte stark, kann allein die Aufteilung des Textes die Ersparnis einer kleineren Dimension wieder aufheben.

## Welche Treffer ich mir einzeln ansehen würde

Ich stelle zwei unterschiedlich formulierte Fragen zum selben Problem. Einmal steht „E17“ direkt im Satz, einmal nur „Nach der Pause muss ich mich immer neu anmelden“. Das Ziel ist in beiden Fällen der Eintrag zur abgelaufenen Sitzung. Ein Fehlercode und eine frei formulierte Beschreibung stellen aber unterschiedliche Anforderungen an die Suche.

Pro Frage schreibe ich die ersten drei IDs für beide Größen nebeneinander. Wenn bei 128 Dimensionen eine neue richtige Quelle dazukommt und eine andere verschwindet, bleibt die Gesamtzahl gleich. Gerade die beiden veränderten Zeilen würde ich lesen. Vielleicht verliere ich ausgerechnet alle kurzen Fehlercodes und gewinne nur bei den längeren Beschreibungen.

## Ein fairer Vergleich

Für den ersten Durchlauf suche ich in allen freigegebenen Vektoren und lasse eine beschleunigte Näherungssuche weg. Sonst kann ich bei einem fehlenden Treffer schwer unterscheiden, ob die Darstellung oder das Suchverfahren dafür verantwortlich ist.

Erst danach würde ich den vorgesehenen Index aufbauen und denselben Satz Fragen wiederholen. Jetzt kann ich die tatsächlich belegte Größe, die Bauzeit des Index und die geänderten Treffer getrennt betrachten. Die Werte in der Tabelle sind reine Speicherrechnungen. Eine Messung auf einem großen Bestand steht noch aus.

[Google Developers](https://developers.googleblog.com/embeddinggemma-2-the-developer-guide/) · [Messverfahren](#retrieval)
