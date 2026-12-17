# Energie VanOns

Dynamische Strompreise Ihres Energie-VanOns-Vertrags.

## Installation

Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen. Suchen Sie **Energie VanOns**, klicken Sie auf **Installieren** und warten Sie, bis der Container gestartet ist.

## Konfiguration

Öffnen Sie den Tab **Konfiguration**. Kein Konto und kein API-Schlüssel: Die stündlichen Marktpreise stammen von EnergyZero, dem Anbieter hinter dem dynamischen Vertrag von Energie VanOns (nur Niederlande, Cloud). Wählen Sie, ob die Preise die MwSt. enthalten, die Schwellen _günstig_ und _teuer_ in €/kWh und das Aktualisierungsintervall (standardmäßig 10 Minuten). Die Schaltfläche **Preisdienst testen** prüft die Verbindung.

## Verwendung

Das Gerät **Energie VanOns - electricity price** erscheint im Tab Erkennung. Seine Sensoren liefern den aktuellen Preis, den der nächsten Stunde sowie Durchschnitt, Minimum und Maximum des Tages in €/kWh. Die Preise für morgen veröffentlicht der Markt am Nachmittag.

## Szenen und Dashboards

- Auslöser **Preisniveau geändert**: wird ausgelöst, wenn die aktuelle Stunde günstig, normal oder teuer wird (Filter auf das neue Niveau; Variablen `level` und `price`).
- Aktion **Strompreise aktualisieren**: ruft die Preise sofort ab und liefert `current_price`, `level` und `cheapest_hour`.
- Widget **Strompreise**: aktueller und nächster Preis, Niveau, günstigste verbleibende Stunde, Preiskurve und Aktualisieren-Schaltfläche.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-energie-vanons/issues).
