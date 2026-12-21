---
title: Wie klein dürfen Suchvektoren sein?
section: Wissen
topic: Ausprobieren · Oktober 2026
summary: EmbeddingGemma 2 bietet einen konkreten Anlass, Speicherbedarf gegen Trefferqualität zu testen.
---
Google beschreibt für EmbeddingGemma 2 verschiedene Vektorlängen. Teste 128 und 256 Dimensionen mit demselben Textbestand, derselben Vorverarbeitung und demselben Abstandsmaß. Erzeuge für jede Variante auch die Fragevektoren in der passenden Größe.

## Was wird gemessen?

Bei 32-Bit-Fließkommazahlen benötigt der reine Vektor 512 oder 1024 Bytes. Metadaten und Suchindex kommen hinzu. Vergleiche deshalb zusätzlich die tatsächliche Tabellengröße und die Treffer unter den ersten drei Ergebnissen. Die acht Beispieldokumente eignen sich für den Funktionstest. Für eine belastbare Aussage zur Laufzeit brauchst du mehr Daten.

[Google Developers](https://developers.googleblog.com/embeddinggemma-2-the-developer-guide/) · [Messverfahren](#retrieval)
