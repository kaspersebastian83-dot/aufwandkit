# BelegKit

*Früher „AufwandKit“. Nur der Anzeigename hat sich geändert: Repository, Webadresse (`…/aufwandkit/`), Dateinamen (`Aufwand_<Kürzel>.json`, `_AufwandKit-Einstellungen.json`) und gespeicherte Einstellungen behalten den alten Namen – bestehende Projekte, Lesezeichen und installierte Apps funktionieren weiter.*

Erfasst je Projekt, was in die Rechnung gehört – mit den Positionsnummern der Rechnung, zum Übertragen ins Rechnungsprogramm. Die Rechnung selbst (Nummer, Umsatzsteuer, Archiv) bleibt im Rechnungsprogramm.

**App öffnen:** https://kaspersebastian83-dot.github.io/aufwandkit/ · aktuelle Version **1.19.0** · Schritt für Schritt im [Handbuch](https://kaspersebastian83-dot.github.io/aidkit/#app-belegkit) (Änderungen: Klick auf die Versionsnummer in der App)

Schritt ④ der Büro-App-Suite **Spektron**: **Projektzentrale** (Absprung „Zeiten & Abrechnung“), **LabelKit**, **FotoKit**, **PlanKit**, dazu ohne Projektbezug **SpesenKit** (monatliche Spesenabrechnung je Person). Übersicht im [README der Projektzentrale](https://github.com/kaspersebastian83-dot/Projektzentrale#readme). Alles läuft im Browser (Chrome oder Edge) direkt auf dem Projektordner; nichts wird hochgeladen.

- **Leiste oben (ab 1.3):** wie in LabelKit, FotoKit, ResultKit und PlanKit – Projekt mit Wechsel zu den zuletzt geöffneten, die fünf Arbeitsschritte (ResultKit ab 1.10) mit Haken und „Weiter: …“.
- **Projektdaten (ab 1.2):** Objekt, Auftraggeber und Schaden-Nr. aus `_Projekt.json` stehen oben auf jeder Seite und im gespeicherten Stand (nur Ansicht, geändert wird in der Projektzentrale).
- **Kürzel (ab 1.1.1):** wird mit LabelKit geteilt – einmal eintragen, gilt in beiden Apps.

## Neu in 1.19.0 · 01.01.2027

**Die Abrechnung prüft mehr mit.** Seitenzahl ≠ PDF steht unter „Abrechnung“ mit „18 übernehmen“ / „14 ist richtig“ (bestätigt wird genau dieses Zahlenpaar, Feld `seitenGeprueft` in `_Abrechnung.json`). Zuordnung unter „Proben“ mit „Rückgängig“ direkt an der Liste; nicht abgerechnete Proben stehen grau unter Titel 2. Kürzel, die nicht unter „Personen“ stehen, wählen ihre Rolle selbst (Eintrag ohne `rolle`, mit `rolleOffen: true`; solche Stunden zählen nicht). Angaben, die nicht zählen („7:30“, „184 km“), sind sofort gelb. Änderungen seit dem letzten „Stand speichern“ stehen oben unter „Abrechnung“.

## Neu in 1.18.2 · 29.12.2026

**Asbest-Mischproben zählen als eine Analyse.** LabelKit legt seit 5.11 Laborproben als Zeile „Mischprobe aus Proben …“ an und stellt deren Einzelproben zurück. BelegKit zählt jetzt nur noch die Mischprobe, nicht zusätzlich jede Einzelprobe; ein Hinweis nennt die zurückgestellten. Kontaktproben zählen nicht mehr als Materialproben. Dazu Fehlerbehebungen beim Speichern (Seitenzahl und sofort „Abrechnung“, ungespeicherte Einstellungen) und beim Einlesen (gesperrte PDF, fehlender Projektordner). Alle Änderungen: Klick auf die Versionsnummer in der App.

## Neu in 1.18.1 · 04.12.2026

**Übung:** Solange die Projektzentrale in der Übung ist (Handbuch „Lernen durch Machen“, „Abrechnung mit BelegKit“) und BelegKit im Übungsordner arbeitet, steht oben ein rotes Band „ÜBUNG – du arbeitest im Übungsordner. Deine echten Projekte siehst du nach „Übung beenden“ in der Projektzentrale.“ mit dem Link „Projektzentrale öffnen ↗“. Erkannt wie in BüroKit 1.13.1: Es gibt im Browser den Eintrag `archiv-echt` (setzt nur die Projektzentrale) und der Archivordner von BelegKit liegt genau in `_Spektron-Uebung\Übung <Kürzel>`. Geprüft beim Start, nach „Zugriff erlauben“ und nach der Wahl eines Ordners. BelegKit liest dafür nur: Es schreibt und löscht `archiv-echt` nie und beendet die Übung nicht. Ein schon offenes BelegKit-Fenster zeigt das Band nach „Übung beenden“ weiter, bis es neu geladen wird (es arbeitet ja noch im Übungsordner). Ohne Übung ist alles wie in 1.18.0. Alle Änderungen: Klick auf die Versionsnummer in der App.

## Was gezählt wird

| Rechnung | Woher |
|---|---|
| Titel 1 – Stunden Sachverständiger / Probenehmer, km, Tagesspesen, Übernachtungen | „Meine Zeiten“: jede Person trägt ihre Ortstermine selbst ein (Fahrzeit gehört zum Ortstermin, km nur der Fahrer, Übernachtung mit Betrag lt. Beleg). „+ Ortstermin“ nimmt das Datum des Ortstermins aus der Projektzentrale, solange es dafür noch keine eigene Zeile gibt, sonst heute (ab 1.17). Die Termine werden an den Titeltext angehängt („am 28.07. und 21.08.2026“). |
| Titel 2 – Analysen | LabelKit-Datei dieses Projekts (`…_Daten.json`, Name beginnt mit der Projektnummer – Regel wie LabelKit 5.1; ab 1.16.1, vorher die neueste beliebige): jede nicht stornierte Probe einer Liste ist eine Analyse. Von einer Asbest-Mischprobe zählt nur die Mischprobe, ihre Einzelproben sind zurückgestellt (ab 1.18.2). In LabelKit stornierte Proben werden nie gezählt, ein Hinweis nennt sie (ab 1.17); hat eine laut ResultKit (`_Ergebnisse.json`, Feld `storniertMitWert` ab ResultKit 2.6.0) ein Laborergebnis, steht sie in einem eigenen Hinweis vorne (ab 1.17.1). `_Ergebnisse.json` wird nur gelesen und steht nicht unter den Quellen des Stands; fehlt das Feld, gilt „unbekannt“ – PAK (Wischprobe / Material), Chlorid (Wischprobe / Material, Löschpulverparameter eigens), Asbest, sonstige Proben je Untersuchungsparameter – eine Probe mit „PCB, Schwermetalle“ zählt als je eine PCB- und Schwermetall-Analyse, ein Paket in einem Begriff (z. B. „MKW (KW-Index C10–C40 und C10–C22)“, „Schwermetalle (As, Pb, Cd)“) als eine (DepV-Mischprobe eigens), Brandgeruch. Welche Probenart zu welcher Position gehört, wird einmal unter „Proben“ zugeordnet und gilt für alle Projekte. |
| Titel 3 – Stunden Auswertung / Bericht | „Meine Zeiten“, Tätigkeit „Auswertung / Bericht“. |
| 3.002 Schreib-, Versand- und Nebenkosten, Fotos | Seiten der abzurechnenden Berichte in `Mitteilungen` (aus der PDF-Fassung gezählt oder von Hand bestätigt – die Angabe in der Word-Datei ist oft veraltet) und Fotos in `Fotos` ohne die in FotoKit aussortierten – ab 1.18.0 (zu FotoKit 2.7.0) auch die Fotos in den Unterordnern von `Fotos` (eine Ebene, Ordner mit „_“ oder „.“ vorn nicht; tiefer liegende Bilder zeigt FotoKit nicht, sie zählen nicht und werden genannt). Mit den Sätzen € je Seite / € je Foto / fester Anteil ergibt sich der Pauschalbetrag. |

Hinweise statt stiller Annahmen: in LabelKit stornierte Proben (nicht abgerechnet), Zahlen mit Tausenderpunkt („1.250“) oder ein Preis, der keine Zahl ist (ab 1.3.1), nicht zugeordnete Probenarten, km von zwei Personen am selben Tag (Fahrgemeinschaft?), Ortstermin ohne Stunden, keine Zahl, Bericht ohne bestätigte Seitenzahl, Position ohne Nummer, fehlende Sätze. Ebenso, wenn eine Quelle nicht gelesen werden kann (Zeiten-Datei eines Kollegen, LabelKit-, FotoKit-, Berichts- oder Einstellungsdatei), ein angekreuzter Bericht nicht mehr in `Mitteilungen` liegt oder Fotos in Unterordnern von `Fotos` liegen – nichts fällt still aus der Abrechnung.

**Route in Google Maps (ab 1.4):** 🗺 neben den km eines Ortstermins öffnet Google Maps in einem eigenen Fenster – Start (Standard: Büro Gouleystraße 59, Würselen; änderbar, wird im Browser gemerkt) → Objekt aus der Projektzentrale → zurück zum Start (oder nur Hinfahrt). Route dort bei Bedarf anpassen, km ablesen und übernehmen. Der Link zur Route wird am Eintrag in `Aufwand_<Kürzel>.json` gespeichert (`route`, dazu `routeStart`, `routeZiel`, `routeRund`); ein in Google Maps angepasster Weg kann über „Teilen → Link kopieren“ eingefügt werden. BelegKit selbst lädt nichts von Google – die Content Security Policy bleibt unverändert, die Adressen sieht nur Google Maps im eigenen Fenster.

Beträge (nur Vorschau): Menge × Preis kaufmännisch auf Cent gerundet, mit der Menge wie kopiert (zwei Nachkommastellen). Ein Betrag erscheint nur, wenn alles feststeht – fehlt ein Satz für vorhandene Seiten oder Fotos oder die Seitenzahl eines angekreuzten Berichts, bleibt 3.002 ohne Betrag (Satz „0“ = kostenlos).

## Dateien

| Datei | Inhalt |
|---|---|
| `<Projekt>/Abrechnung/Aufwand_<Kürzel>.json` | Zeiten einer Person. Vollständige Inhaltsrevision, Konfliktprüfung und dauerhaft verifizierte Sicherungskandidaten schützen bestätigte Fassungen bei parallelen Sitzungen. |
| `<Projekt>/Abrechnung/_Abrechnung.json` | Welche Berichte abgerechnet werden und ihre Seitenzahl (frisch lesen → ändern → schreiben). |
| `<Projekt>/Abrechnung/<Nr>_Aufwand_<Datum>.json` / `.csv` | „Stand speichern“: Positionen, Hinweise und SHA-256 jeder Quelle; nie überschreibend. CSV für Excel. |
| `<Archivordner>/_AufwandKit-Einstellungen.json` | Positionen (Nummer, Text, Einheit, Preis für die Vorschau), Zuordnung der Probenarten, Personen, Sätze für 3.002 – gilt für alle Projekte. Vorbelegt nach Rechnung 202600542. |

Sicherungen liegen unter `Abrechnung/_BelegKit_Sicherungen/`. „Zeitfassungen prüfen“ bietet eine vollständige Vorschau und ausdrückliche Wiederherstellung. Keine automatische Löschung oder Auflösung widersprüchlicher Einträge. Details und Testgrenzen: [F4-SPEICHERSCHUTZ.md](F4-SPEICHERSCHUTZ.md).

Gelesen (nie geschrieben): `Laboraufträge/…_Daten.json` (LabelKit), `Fotos/_Bildumbenenner.json` (FotoKit), Berichte in `Mitteilungen`.

## Neue Version veröffentlichen

`APP_VERSION`, `APP_DATE` und `CHANGELOG` in `index.html` anpassen. GitHub Pages veröffentlicht den Stand von `main`.

## Tests

```
node tests/logik.cjs
node tests/f4.cjs
NODE_PATH=… node tests/f4-browser.cjs chromium   # ebenfalls webkit; unabhängige Sitzungen, synthetische Dateibrücke
NODE_PATH=… node tests/browser.cjs chromium   # braucht Playwright (nicht im Repository)
NODE_PATH=… node tests/feinschliff-browser.cjs chromium   # Seitenzahl, Zuordnung, Rolle, Angaben, alter Stand (1.19.0)
NODE_PATH=… node tests/leiste-browser.cjs chromium   # Leiste mit Projekt, Arbeitsschritten und „Weiter“
```

GitHub führt die Tests bei jedem Pull Request und nach jedem Merge auf `main` aus (`.github/workflows/tests.yml`, Chromium). Es gibt nur diesen einen Test-Workflow; zusätzliche Kompatibilitäts- und Integrations-Workflows wurden am 23.10.2026 entfernt.

`tests/leiste-browser.cjs` prüft die gemeinsame Leiste (gleicher Test wie in LabelKit, FotoKit und PlanKit). `tests/logik.cjs` rechnet unter anderem die Beispielrechnung 202600542 nach (Titel 1: 8.166,83 €, Titel 2: 6.570,00 €, netto 15.988,23 €). Der Browsertest bildet einen Projektordner im Origin Private File System nach (LabelKit-Datei, Fotos, Bericht als Word mit veralteter Seitenzahl und als PDF) und prüft Erfassung, Zuordnung, Seitenzahl, Abrechnung, Kopieren und „Stand speichern“; mit `SHOTS=<Ordner>` entstehen Bildschirmfotos. Alle Tests laufen bei jedem Pull Request und nach jedem Merge auf `main` auf GitHub (Browsertests in Chromium; `tests/f4-browser.cjs webkit` läuft nur lokal).
