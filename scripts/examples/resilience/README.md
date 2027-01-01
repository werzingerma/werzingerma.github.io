# Fehlertoleranz und Redundanz · Zwei APIs, ein Bestand

Zum [Artikel im Engineering Atlas](https://werzingerma.github.io/#/software-architecture/3/6). Aus diesem Verzeichnis mit Node.js ab 22.15 ausführen. Weitere Pakete oder laufende Dienste sind nicht erforderlich.

```sh
node demo.mjs
node --test resilience.test.mjs
```

[Die Demo](demo.mjs) startet zwei [API-Prozesse](api.mjs) auf freien Loopback-Ports. Ein gemeinsamer HTTP-Dienst im Testprozess gibt den Bestand für das USB-C-Kabel zurück.

## Ausfall eines Prozesses

Der Client verteilt sechs parallele Anfragen an `/availability` abwechselnd auf A und B. Der Bestandsdienst hält die Antworten so lange zurück, bis alle sechs Anfragen entweder dort angekommen sind oder von der API wegen Überlast abgewiesen wurden. Damit hängt das Ergebnis nicht von einer zufälligen Verzögerung ab.

| Lauf | Plätze pro Instanz | HTTP 200 | HTTP 503 |
| --- | ---: | ---: | ---: |
| A und B aktiv | 4 | 6 | 0 |
| A beendet | 4 | 4 | 2 |
| A und B aktiv | 6 | 6 | 0 |
| A beendet | 6 | 6 | 0 |

Jeder Platz steht für eine gleichzeitig laufende Anfrage. Das Limit ist konfiguriert. Ob eine reale Instanz bei sechs parallelen Anfragen ihre Latenzziele einhält, müsste ein Lasttest klären.

A wird zwischen den Abrufserien tatsächlich beendet. Der Testclient kennt den Prozessstatus und lässt A bei der nächsten Verteilung aus. Er simuliert damit die Verteilung nach einer erfolgreichen Umschaltung. Er misst weder die Erkennungszeit noch den Verlust bereits laufender Anfragen. [Die Tests](resilience.test.mjs) prüfen die Reserve auch beim Ausfall von B.

## Fehler einer gemeinsamen Abhängigkeit

In einem neuen Lauf bleiben beide APIs aktiv. Der Bestandsdienst antwortet auf alle Anfragen mit HTTP 503. Die Tests unterscheiden drei Fälle.

| Situation | Produktseite | Verfügbarkeitsprüfung |
| --- | --- | --- |
| Sechs Kabel | 200, `stock: 6` | 200, `available: true` |
| Ausverkauft | 200, `stock: 0` | 200, `available: false` |
| Dienst ausgefallen | 200, `stock: null` | 503, `reason: "stock"` |

Die Produktinformationen liegen lokal vor. Die Prüfung reserviert keine Ware. Die Tests prüfen auch die Erholung nach dem Fehler. Der schnelle HTTP-Fehler bildet keine hängende Verbindung ab. Beide Endpunkte teilen sich dieselben Plätze und könnten sich bei einer langsamen Abhängigkeit gegenseitig blockieren.
