# Round Robin und Least Connections mit NGINX

Zum [Artikel im Engineering Atlas](https://werzingerma.github.io/#/software-architecture/3/2). Die Demo zeigt, welches Backend jede Anfrage bearbeitet. Sie misst keine Antwortzeiten.

## Ausführen

Node.js ab 22 und eine aktuelle [NGINX-Binärdatei](https://nginx.org/en/download.html) genügen. Getestet mit Node.js 22.15 und NGINX 1.30.9 unter Windows. Im Verzeichnis dieses Beispiels ausführen, wenn `nginx` im Suchpfad liegt.

```sh
node demo.mjs
```

Alternativ den absoluten Pfad über `NGINX_BIN` setzen, etwa mit PowerShell.

```powershell
$env:NGINX_BIN = (Resolve-Path .\nginx-1.30.9\nginx.exe).Path
node demo.mjs
```

[Das Skript](demo.mjs) startet zwei lokale HTTP-Server im selben Node-Prozess. Beide geben als Antwort ihren Namen zurück. Es setzt freie Loopback-Ports in eine temporäre Kopie der [Konfiguration](nginx.conf) ein, prüft sie mit `nginx -t` und startet eine eigene NGINX-Instanz mit einem Worker. Die vorhandene Serverkonfiguration bleibt unberührt. Die Demo beendet ihre Instanz über deren eigene PID-Datei.

## Ablauf

1. Zwei aufeinanderfolgende Kontrollanfragen ohne Überschneidung gehen bei beiden Verfahren zuerst an A, dann an B.
2. Der Client startet einen Export. Erst wenn A die Anfrage angenommen hat, geht es weiter. Der Handler wartet auf ein Signal der Demo.
3. Der Client ruft viermal den Warenkorb ab. Vor jeder neuen Anfrage wartet er auf die vorherige Antwort. Der Export bleibt dabei offen.
4. Zum Schluss gibt die Demo den Export frei. Sie prüft beide Folgen mit Assertions und beendet sich bei einer Abweichung mit einem Fehler.

| Verfahren | Export | Lesen 1 | Lesen 2 | Lesen 3 | Lesen 4 |
| --- | --- | --- | --- | --- | --- |
| Round Robin | A | B | A | B | A |
| Least Connections | A | B | B | B | B |

NGINX verwendet zu den Backends HTTP/1.1 mit `Connection: close`. Beide haben dasselbe Gewicht. Die Gruppen haben getrennte Zähler und verwenden dieselben Server. Ein Wechsel bei Fehlern ist für diesen Versuch ausgeschaltet.

Der offene Export belegt eine Verbindung, verbraucht während des Wartens aber kaum CPU. Aus der Verteilung lässt sich daher kein Geschwindigkeitsvorteil ableiten. Das Skript benötigt NGINX und läuft separat von den Node-Tests des Atlas.
