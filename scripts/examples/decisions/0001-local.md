# ADR 0001 · Freigabe und Versandauftrag gemeinsam speichern

**Status** · Abgelöst durch [ADR 0002](0002-outbox.md)

## Ausgangslage

Verkauf und Lager sind getrennte Module derselben Anwendung. Beide können dieselbe Datenbanktransaktion nutzen. Der Support darf eine freigegebene Menge nicht mehr stornieren. Nach einer erfolgreichen Antwort soll ein passender Versandauftrag im Lager vorliegen.

## Entscheidung

Der Anwendungsdienst startet eine Transaktion, lässt den Verkauf die Menge freigeben und ruft das Lagermodul mit dieser Freigabe auf. Jedes Modul schreibt seine eigenen Tabellen. Erst nach dem Commit meldet die API Erfolg.

## Alternativen und Folgen

Eine Outbox würde einen späteren Versandauftrag erlauben. Dann müssten wir einen Zwischenzustand anzeigen und fehlgeschlagene Zustellungen nachverfolgen. Für die gemeinsame Datenbank bringt uns das aktuell keinen Vorteil.

Bei einem Schreibfehler im Lager scheitert auch die Freigabe. Das akzeptieren wir, solange die sofortige Zuordnung eines Auftrags wichtiger ist als die unabhängige Verfügbarkeit des Verkaufs.

## Prüfung und Anlass für eine Neubewertung

Im Integrationstest einen Fehler beim Anlegen des Versandauftrags auslösen. Nach dem Rollback müssen alle zehn Kabel stornierbar bleiben. Im Erfolgsfall existiert ein Auftrag über sechs Kabel und vier sind noch stornierbar.

Die Entscheidung erneut prüfen, wenn das Lager eine eigene Datenbank erhält oder der Verkauf bei einem Ausfall des Lagers weiterarbeiten soll.
