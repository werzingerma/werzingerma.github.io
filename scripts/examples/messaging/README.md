# Message Queues und Event Streaming

Zum [Artikel im Engineering Atlas](https://werzingerma.github.io/#/software-architecture/3/4). Ein lokaler NATS-Server zeigt zwei Aufbewahrungsregeln von JetStream. [demo.py](demo.py) enthält die fachlichen Beispiele und Assertions. [broker.py](broker.py) startet den Server auf einem zufälligen Port der Loopback-Adresse und entfernt seine temporären Daten nach dem Lauf.

## Ausführen

Getestet mit Python 3.13, [NATS Server 2.15.4](https://github.com/nats-io/nats-server/releases/tag/v2.15.4) und nats-py 2.17.0. Python ab 3.11 verwenden, das passende Serverarchiv entpacken und `nats-server` in den Suchpfad legen. Alternativ die Umgebungsvariable `NATS_SERVER` auf den absoluten Pfad der ausführbaren Datei setzen.

In diesem Verzeichnis mit einer aktivierten Python-Umgebung ausführen.

```sh
python -m pip install -r requirements.txt
python demo.py
```

Die Demo verwendet eine eigene Broker-Instanz und benötigt keine laufenden Dienste. Die Assertions laufen separat von den Node-Tests des Atlas. Neben dem Startprotokoll des Brokers erscheinen diese vier Zeilen.

```text
Queue: 2 deliveries, 1 job, 0 remaining
history: ['P1', 'P2'], 6 units
analytics: ['P1', 'P2'], 6 units
rebuild: ['P2', 'P3'], 5 units
```

## Was prüft die Demo?

1. **Work Queue** · A und B verwenden denselben dauerhaften Consumer `warehouse`. A speichert einen Auftrag über sechs Kabel und trennt seine Verbindung vor dem Ack. Nach Ablauf der Bestätigungsfrist von einer Sekunde bekommt B dieselbe Nachricht. Ein eindeutiger Schlüssel für die Freigabe verhindert einen zweiten Eintrag. Nach dem Ack ist die Queue leer.
2. **Replay** · Der Verlauf bestätigt die beiden Ereignisse P1 und P2. Die danach angelegte Auswertung hat ihren eigenen Lesestand und liest dieselben zwei Pakete.
3. **Aufbewahrung** · Die Konfiguration begrenzt den Stream auf zwei Nachrichten. Nach P3 sieht ein neu angelegter Consumer nur P2 und P3. Die fünf Stück betreffen zwei Bestellungen. Für alle drei Pakete wären es neun.

## Grenzen

Der Verbindungsschluss simuliert einen Ausfall nach dem Commit. Beide Worker laufen im selben Python-Prozess und verwenden dieselbe SQLite-Datenbank im Arbeitsspeicher. Geprüft wird die Eindeutigkeit des Datenbankeintrags. Ein externer Versanddienst müsste Wiederholungen selbst anhand der Freigabe-ID erkennen. Die Demo setzt voraus, dass eine Freigabe-ID immer dieselben Daten bezeichnet.

Die Versandereignisse sind vorgegebene Testdaten. Die Demo prüft keine atomare Veröffentlichung zwischen Datenbank und Broker. Die Auswertung sammelt die Pakete nur im Speicher. Für einen dauerhaften Bericht müssten die Änderungen vor dem Ack gespeichert und wiederholte Ereignisse erkannt werden.
