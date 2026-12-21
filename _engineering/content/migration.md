---
title: Alte und neue API mit denselben Anfragen prüfen
section: Best Practices
topic: Anthropic · 25.11.2026
summary: Was ein grüner Testlauf bei einer Migration noch offenlässt.
---
Beim Umstieg der Messages API von Python auf Rust hatte Anthropic ein Problem. Viele Tests waren an die alte Implementierung gekoppelt. Selbst sehr viele bestandene Tests sagten wenig darüber aus, ob beide Dienste im Betrieb dasselbe taten. Das Team nutzte deshalb das laufende System selbst als Vergleich.

## Was ich für einen Umbau übernehmen würde

Für eine neue Ticketsuche speichere ich einen Satz künstlicher Anfragen und schicke ihn an beide Versionen. Neben dem HTTP-Status vergleiche ich die Reihenfolge der Quellen, leere Trefferlisten und die Daten, die beim nächsten Dienst ankommen. Bei zwei gleich guten Treffern kann schon eine andere Sortierung die erste Antwort ändern.

Ein Unterschied ist erst einmal eine offene Frage. Wenn der alte Dienst unberechtigte Treffer ausgibt, soll die neue Version genau davon abweichen. Für schreibende Anfragen würde ich ausschließlich isolierte Testdaten und simulierte Folgedienste verwenden.

[Mehr zu Regressionstests](#n76)

## Originalartikel

[Migrating our Messages API to Rust ↗](https://www.anthropic.com/research/migrating-api-to-rust)
