# Ernährung: Mahlzeiten zusammengefasst (03.12.2026)

- Zeitleiste: Innerhalb einer Stunde steht jede Mahlzeit als eigene Zeile. Mahlzeiten aus mehreren Teilen (oder mit Namen) sind zugeklappt: Name, Uhrzeit, Anzahl Teile, Menge, kcal, Eiweiß/KH/Fett, gesättigte Fettsäuren und Zucker addiert. Antippen klappt auf: Summen (Eiweiß, Kohlenhydrate, Zucker, Ballaststoffe, Fett, gesättigt, Salz, Menge bzw. Alkohol), die einzelnen Teile (antippen = bearbeiten wie bisher) sowie Name ändern, „+ Teil hinzufügen“, „Als Rezept speichern“, „Löschen“. Aufgeklappt merkt sich nur das offene Fenster.
- Daten: Einträge bekommen `mid` (Mahlzeit-ID) und optional `mn` (Name, an jedem Teil). Ältere Einträge ohne `mid` gelten als eine Mahlzeit, wenn sie genau dieselbe Uhrzeit haben (so hat der Teller bisher eingetragen); beim Umbenennen oder Hinzufügen bekommen sie eine `mid`. Ohne Namen setzt die App einen aus den Teilen zusammen („Reis · Hähnchenbrust“). Keine Migration.
- Eintragen: Unter dem Teller Feld „Name der Mahlzeit“; der Teller wird eine Mahlzeit. Kopieren (Block, Tag) behält die Mahlzeiten, „Duplizieren“ eines Teils legt ihn als eigene Mahlzeit an.
- `ESSEN1`: neues optionales Feld `m` (Name des Gerichts) im ersten Teil, alternativ `ESSEN1 {"m":"…","teile":[…]}`. Der Skill `essen-foto` benennt das Gericht jetzt und setzt `m`. Ältere App-Stände ignorieren `m`.
- „Mahlzeiten“-Kachel unter „Tag“ und „eiweißreiche Mahlzeiten“ zählen jetzt Mahlzeiten statt Stunden. Dashboard-Kachel zeigt die letzten Mahlzeiten statt Einzelteile.
- Geändert: `quellcode/ernaehrung/app1.js`, `app2.js`, `app3.js`, `style.css` → `www/Ernaehrung.html`; `ki/skills/essen-foto/SKILL.md`, `ki/README.md`. Kein Neustart.
- Getestet (Chromium, 375/768/1280 px, hell und dunkel): alte Einträge mit gleicher Uhrzeit werden eine Mahlzeit, Auf-/Zuklappen, Summen inkl. gesättigt und Zucker, Umbenennen einer alten Mahlzeit, ESSEN1 mit `m` setzt den Namen, Teil zu bestehender Mahlzeit hinzufügen, kein waagrechtes Scrollen, keine Skriptfehler.

## Ernährung: Essenszeit im Foto-Code (17.12.2026)
- `ESSEN1`: neues optionales Feld `z` (`"HH:MM"`) im ersten Teil oder in der Objektform. Der Skill `essen-foto` setzt die Uhrzeit der Nachricht mit dem Foto, beim Einfügen stellt das Blatt „Eintragen“ die Uhrzeit darauf (das Datum bleibt).
- Nicht übernommen bei „+ Teil hinzufügen“, selbst geänderter Uhrzeit (`sheet.zt`) oder schon belegtem Teller. Ungültige oder fehlende Zeit: wie bisher. Ältere App-Stände ignorieren `z`.
- Geändert: `quellcode/ernaehrung/app3.js` → `www/Ernaehrung.html`; `ki/skills/essen-foto/SKILL.md`, `ki/README.md`. Kein Neustart.
