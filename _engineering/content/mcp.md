---
title: Wann braucht die Suche einen MCP-Adapter?
section: Radar
topic: Beobachten · 11.11.2026
summary: Das MCP-Team plant einen verlässlicheren Rhythmus für Spezifikationen. Was bedeutet das für eine Spring-API?
---
Das MCP-Team nennt den 30. März 2027 als Ziel für die nächste Spezifikation. Das ist ein Plan und kann sich ändern.

## Entscheidung für das Lab

Solange nur das Angular-Frontend auf die Suche zugreift, reicht ein HTTP-Endpunkt. Sobald ein zweiter Client wie ein Coding-Assistent dieselbe Suche als Werkzeug aufrufen soll, probiere einen schmalen MCP-Adapter aus. Beide Wege sollten denselben Spring-Service und dieselben Berechtigungsprüfungen verwenden.

**Testidee** — Spiele die E17-Fragen über beide Wege ein. Stimmen erlaubte Quellen und Verhalten bei fehlender Berechtigung überein?

[Originalbeitrag des MCP-Teams](https://blog.modelcontextprotocol.io/posts/mcp-release-cycle/)
