# Changelog

Alle nennenswerten Änderungen. Neueste oben. Das Projekt hat keine Versionsnummern; gezählt wird in „Runden“ (je ein Entwicklungsschritt). Ausführliche technische Notizen je Runde stehen in [`docs/entwicklung/`](docs/entwicklung/).

## Unveröffentlicht

### Hinzugefügt
- Neues Tool „Familienküche“ (`quellcode/kochen/`): Essenswünsche mit einem Herz je Person, ein Familientermin pro Woche mit Gericht, Zusagen und Vorschlag, wer mit Kochen dran ist; erscheint als Kachel und im Kalender der Startseite.
- Tool-Leiste auf der Startseite und in allen Tools: am PC links, am Handy unten (Heute, Aufgaben, Essen, Planer, Mehr). Sie zeigt nur freigegebene Tools; die Ansichten eines Tools stehen am Handy oben als Reiter.
- Startseite: eine Liste „Heute“ aus Aufgaben, Stundenplan, Abgaben und Abbuchungen mit Filter; Kacheln mit großer Zahl und Verlauf (Gewicht, Kraftwert der meistgemachten Übung, Geld bis Monatsende, Abgaben der nächsten 8 Tage, Lernzeit); Eingabe für Aufgaben und Einkauf.
- Semesterplaner: Erscheinungsdatum und -uhrzeit eines Blatts änderbar (Abgaben → Stift). Die folgenden Blätter laufen ab diesem Datum im Rhythmus weiter, Abgaben bleiben; Feld leeren oder „zurücksetzen“ stellt die Regel des Kurses wieder her.
- Training: Ziel je Übung (Sätze, Wiederholungsbereich, Pause, Gewichtssprung) in der Vorlage; die App schlägt daraus beim nächsten Mal mehr Gewicht, +1 Wiederholung oder „halten“ vor.
- Training: Pausen-Countdown mit ±15 s für Übungen mit Ziel; nach dem letzten geplanten Satz geht es mit der nächsten Übung weiter.
- Training: „Als Nächstes“ auf der Startansicht und der Kachel, Reihenfolge der Vorlagen änderbar.
- Training: „Sätze pro Muskel“ je Woche mit einstellbarem Zielbereich, Muskeln je Übung zuordenbar.
- Training: Aufwärmsätze aus dem Arbeitsgewicht berechnen; sie zählen nicht bei Volumen, Bestwerten und Satzzahlen.
- System: Sicherungen einstellbar unter „Wohin, wann und wie lange“ – Rhythmus der Komplettsicherung (täglich, alle 2 oder 3 Tage, wöchentlich), Anzahl der aufbewahrten Komplettsicherungen auf SD-Karte und USB-Stick, Tageskopien je Tool an/aus und Aufbewahrungsdauer, Download-Erinnerung (Tage, 0 = aus), „Standardwerte“. Ohne Änderung bleibt alles wie bisher.
- Ernährung: Teile einer Mahlzeit stehen in der Zeitleiste zusammen unter dem Namen des Gerichts – zugeklappt mit addierten Nährwerten (auch gesättigte Fettsäuren und Zucker), aufgeklappt mit allen Summen, den Teilen und Knöpfen zum Umbenennen, Ergänzen, als Rezept Speichern und Löschen. Mehrere Mahlzeiten in derselben Stunde stehen getrennt. Name der Mahlzeit beim Eintragen unter dem Teller.
- Ernährung: Datum und Uhrzeit je Mahlzeit im aufgeklappten Gericht änderbar – alle Teile wandern mit (auch auf einen anderen Tag), ihre Abstände bleiben erhalten.
- `ESSEN1`: optionales Feld `m` (Name des Gerichts); der Skill `essen-foto` benennt das Gericht jetzt.
- `ESSEN1`: optionales Feld `z` (Essenszeit); der Skill `essen-foto` setzt die Uhrzeit der Nachricht, das Blatt „Eintragen“ übernimmt sie.
- Einkaufsliste: „Mehrere abhaken“ unter der Liste – alle offenen Artikel in einem Blatt auswählen (Alle/Keine, Abwählen, was es nicht gab) und auf einmal als gekauft abhaken, mit Rückgängig.
- Einkaufsliste: Abholtermine (Datum, Uhrzeit von–bis, Adresse, PIN, Bestellnummer, Zahlungsart, Notiz; Abholinfos aus der Bestätigungsmail lassen sich einfügen und werden erkannt) über der Liste und als Kalender-Abo `/einkauf.ics` mit Erinnerungen 1 Stunde und 15 Minuten vorher; kommende Abholungen erscheinen auch im Monatskalender der Startseite.
- Startseite: Tools mit `"eingeklappt": true` in `apps.json` liegen unten im zugeklappten Bereich „Weitere Tools“; offen/zu merkt sich jedes Gerät.
- Ernährung: Trink-Knöpfe einstellbar (Ziele → Tagesziele → „Trink-Knöpfe“), bis zu 6 Mengen; Standard jetzt 250 ml, 500 ml, 750 ml und 1 l. Die Einstellung gleicht sich zwischen den Geräten ab.
- KI-Unterstützung: Claude-Skills `essen-foto` und `rewe-bestellung` unter `ki/skills/`, Beschreibung der Schnittstellen (`ESSEN1`, Einkaufs-CSV) und Installation in `ki/README.md`, `scripts/pack_skills.py` zum Prüfen und Packen, `CLAUDE.md` mit Regeln für KI-Assistenten.
- Anleitung (`docs/ANLEITUNG.md`), Entwickler-Doku (`docs/ENTWICKLUNG.md`), Lizenz (GPL-3.0), `CONTRIBUTING.md`, `SECURITY.md`, `THIRD_PARTY.md`.
- `scripts/build_all.py` (alle Tools bauen bzw. mit `--check` prüfen) und `scripts/make_update_zip.py` (Update-ZIP für `/system`).
- `quellcode/ernaehrung/mkbls.py`: erzeugt `bls.json.gz` aus dem BLS 4.0.
- `dashboard/www/LICENSE-BLS.txt`: Quelle, Lizenz (CC BY 4.0) und Änderungen am BLS-Auszug.
- GitHub: CI-Workflow, Vorlagen für Issues und Pull Requests, `.editorconfig`, `.gitattributes`.

### Geändert
- Neue Oberfläche in Schwarz-Grau mit Blau als einziger Akzentfarbe; ohne eigene Wahl dunkel. Farben für Startseite und alle Tools stehen in `www/shared/shell.css`.
- Startseite: frischt den Browser-Zwischenspeicher für `www/shared/` bei jedem Öffnen auf, damit Änderungen daran sofort wirken.
- Kurzinfo `sum_<id>`: neues optionales Feld `ex` mit Werten für die Kacheln (in `www/shared/shell.js` gerechnet).
- Semesterplaner: Linien-Symbole statt Emoji.
- Aufgaben: neues Layout mit den Reitern „Für mich“, „Von mir“, „Erledigt“ und „Admin“. Statt des Reiters „Listen“ gibt es auf jedem Reiter einen Listenfilter; die 7-Tage-Leiste entfällt.
- Aufgaben: Jede Person sieht nur noch, was für sie ist („Für mich“) oder was sie anderen gegeben hat („Von mir“). Aufgaben für andere sind immer Anfragen, die angenommen oder abgelehnt werden; die Antwort erscheint unter „Neuigkeiten“ und auf der Kachel. Admins haben einen eigenen Reiter mit allen Aufgaben. Die Einstellung „sieht alle“ entfällt.
- Aufgaben: Neue private Aufgaben gibt es nicht mehr, Admins können alle neuen Aufgaben sehen. Ältere private bleiben verborgen, bis die Person sie freigibt.
- Aufgaben: Die App öffnet immer mit „Für mich“; der Personen-Filter wird nicht mehr dauerhaft gemerkt. Neue Aufgaben sind damit für einen selbst vorausgewählt, „mich“ steht in der Auswahl vorn.
- Einkaufsliste: Der Kalender mit den Abholterminen aktualisiert sich von jedem Gerät, das die Liste bearbeiten darf, nicht mehr nur von Admin-Geräten.
- Tageskopien: Beim Aufräumen zählen die Kopien eigener Daten je Person (`tool__person`) nicht mehr zu den Kopien des gemeinsamen Tools – vorher blieben dadurch weniger als 60 Tage übrig.
- Einkaufsliste: Im Artikel-Blatt gibt es jetzt **Marke** (mit „Ähnliche andere Marke ist auch ok“), Knöpfe −/+ für die Menge und **Dringend** (steht ganz oben, auch auf der Kachel). Marke, Notiz und Bereich werden je Artikel gemerkt und beim nächsten Eintragen vorgeschlagen bzw. bei Schnelleingabe und „Oft gekauft“ übernommen.
- Einkaufs-CSV: neue Spalten `marke` und `andere_marke_ok` (hinten angehängt), `suchbegriff` enthält die Marke; Skill `rewe-bestellung` beachtet sie. Den Skill neu hochladen.
- Aufgaben: „Hinzufügen“ (und Enter) öffnet jetzt gleich das Detailblatt mit Titel und Kürzeln aus der Eingabe; eingetragen wird mit „Eintragen“. Der eigene „Details“-Knopf entfällt.
- Einkaufsliste: Ein einzelner Artikel öffnet beim Eintragen gleich das Blatt mit Menge, Notiz und Bereich; mehrere Artikel mit Komma und „Oft gekauft“ tragen weiter sofort ein. Steht der Artikel schon auf der Liste, öffnet sein Blatt.
- Skill `rewe-bestellung`: Ist ein Artikel nicht verfügbar, werden bis zu zwei passende Ersatzprodukte vorgeschlagen (Notiz-Vorgaben erfüllt, Grundpreis höchstens etwa 30 % teurer) oder „weglassen“ angeboten; Ersatz wird in der Übersicht markiert.
- Startdaten des Semesterplaners sind jetzt zwei ausgedachte Beispielkurse; der eingebettete Stand im Notencockpit ist leer.
- Standard-Personen (falls `data/personen.json` fehlt) heißen jetzt Alex, Sam, Kim und Robin.

### Entfernt
- Veraltete `dashboard/ANLEITUNG.md` (ersetzt durch `docs/ANLEITUNG.md`) und `dashboard/umzug.sh` (einmaliger Umzug von `pi-uni` nach `dashboard`, erledigt).

**Hinweis für bestehende Installationen:** Wer die Personen nie in der Verwaltung gespeichert hat (es gibt keine `data/personen.json`), sollte das vor dem Update einmal tun. Sonst gelten danach die neuen Standard-Personen und vorhandene Anmeldungen passen nicht mehr.

## Runde 8 – neues Tool „Einkaufsliste“ (22.11.2026)
- Gemeinsame Liste für die Familie, sortiert nach Bereichen in Laden-Reihenfolge.
- Schnelleingabe mit Mengen und Notizen, „Oft gekauft“, Abhaken in „Im Wagen“, wer eingetragen und wer gekauft hat.
- Tests (nicht im Repo): `test_einkauf.py`, `test_einkauf_export.py`.

## Runde 7 – Familie: eigene Daten je Person, private Aufgaben (22.11.2026)
- Je Person und Tool wählbar: gemeinsame oder eigene (leere) Daten; der Pi legt sie getrennt ab, die Tools merken nichts davon.
- Private Aufgaben: nur die eintragende Person sieht sie, auch kein Admin.
- Geteiltes Gerät: beim Personenwechsel verwirft das Gerät fremde lokale Kopien.
- Tests (nicht im Repo): `test_familie_http.py`, `test_familie_browser.py`.

## Runde 6b – Lebensmittel-Formular am Handy (20.11.2026)
- Formular „Neues Lebensmittel“ scrollt am Handy wieder (Nährwert-Tabelle wurde gequetscht).
- Neu angelegtes Lebensmittel erscheint direkt in der Trefferliste.
- Eigene Lebensmittel lassen sich aus „Eintragen“ und aus einem Eintrag heraus bearbeiten.
- Test (nicht im Repo): `test_lebensmittel_bearbeiten.py`.

## Runde 6, Schritt 3 – neues Tool „Training“ (20.11.2026)
- Vorlagen, Satz- und Pausen-Timer, kg/Wdh., Notizen, Fortschritt (Bestgewicht, Volumen, 1RM, Bestwert-Hinweis).
- Kachel mit Start-Knöpfen je Vorlage, Auffrischen im Hintergrund.
- Test (nicht im Repo): `test_schritt3.py` (Chromium und WebKit).

## Runde 6 – Umsetzung der Grill-Runde, Schritt 1 und 2 (20.11.2026)
- Sicherheitsnetz Uhr: geht die Pi-Uhr nach, löscht und archiviert der Pi nichts und zeigt einen roten Hinweis.
- Erinnerung, die Komplettsicherung herunterzuladen (nach 35 Tagen).
- Anmelde-Cookie 1 Jahr, verlängert sich bei jeder Nutzung.
- Tests (nicht im Repo): `harness.py`, `run_server.py`, `test_schritt1.py`, `test_schritt2.py`.

## Runde 5 – Ernährung: Eingabe am Handy (14.11.2026)
- Schnell- und Foto-Einträge lassen sich wieder bearbeiten (Menge optional, Umrechnen erst bei gültigem Bezug).
- Fokus bleibt beim Weitertippen erhalten: neu gezeichnet wird erst, wenn kein Feld mehr aktiv ist.
- Hinweis „Code unvollständig“ beim Foto-Code nur noch einmal je Eingabe.
- Test (nicht im Repo): `test_eingabe_handy.py`.

## Runde 4 – Tracker-Ergänzungen und Haushaltsbuch (12.11.2026)
- Ernährung: „Was passt noch?“, Wochenkonto, Bauchumfang.
- Neues Tool **Haushaltsbuch**: Buchungen per Schnellzeile („12,50 Rewe“), Kategorien nach 50/30/20, Fixkosten buchen sich selbst, Auswertung und Monatsplan, Kachel „frei im Monat“.
- Tests (nicht im Repo): `test_haushalt.py`, `test_essen3.py`.

## Rework – Startseite, gemeinsame Schicht, Delta-Sync (11.11.2026)
- Gemeinsame Schicht `www/shared/` (`shell.js`, `shell.css`): Home-Knopf, ein Theme für alle Tools, einheitlicher Kopf, Notencockpit auf Blau.
- Startseite: Kachel „Heute & Kalender“ über die ganze Breite, Gruppen, alle Tool-Kacheln 2x2.
- Kacheln mit Aktions-Knöpfen (z. B. „+250 ml“ Wasser), Addons `noten-sum.js` und `essen-sum.js`.
- Delta-Sync: Geräte schicken und holen nur Geändertes (laufende Nummer je Eintrag).
- Update-Seite unter `/system`: Programm-ZIP einspielen, Selbsttest, Rückweg über Programmsicherung.
- Health-Import vom iPhone-Kurzbefehl (aktive kcal, Gewicht) in die Ernährung.
- Tests (nicht im Repo): `seed.py`, `test_rework.py` (375/768/1280, hell/dunkel).

## Anfänge (Oktober bis 09.11.2026)
- 30.10.2026: erster Sync-Server für Semesterplaner und Notencockpit.
- 02.11.2026: Ordner `pi-uni` mit Planer, Cockpit und lokalen Schriften.
- 05./06.11.2026: neue Fassungen von Cockpit und Planer.
- 08./09.11.2026: Umbau zum Personal Dashboard: Anmeldung, Rechte, Komplettsicherung, Systemseite; neue Tools Aufgaben (Familie) und Ernährung.
