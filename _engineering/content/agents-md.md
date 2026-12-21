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

[Wie ich einen Patch prüfe](#n14)

## Originalartikel

[Harness engineering ↗](https://openai.com/index/harness-engineering/)
