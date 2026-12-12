# Changelog

## 1.3.0 – 2026-12-12

Feder4Web hat jetzt den Funktionsumfang von Feder 1.3.0 (Linux) und Feder4Mac 1.3.0. Ab dieser Version tragen alle drei Apps dieselbe Versionsnummer für denselben Funktionsumfang, deshalb der Sprung von 1.1.0; eine 1.2.0 gibt es nicht.

### Neu
- **Einstellungen** im Menü (⌘, bzw. Strg+,): Sprache, Schreibziel und automatisches Sichern verknüpfter Dateien. Die Sprache ist aus dem Menü hierher umgezogen, wie in Feder.
- **Schreibziel** (standardmäßig aus): ein Wortziel, 1.000, wenn nichts anderes eingestellt ist, angezeigt als „420 / 1.000 Wörter“ mit schmalem Fortschrittsbalken neben der Statistik: gedecktes Rot, ab 50 % Gelb, Grün bei erreichtem Ziel. Gezählt wird das ganze Dokument oder nur, was in dieser Sitzung geschrieben wurde. Einmalig ein kurzer Hinweis beim Erreichen.
- **Automatisch in verknüpfte Dateien sichern** (Chrome und Edge, standardmäßig an): Texte, die mit einer Datei verknüpft sind, werden zwei Sekunden nach dem Tippen auch in die Datei geschrieben, sofern der Browser das Schreiben in dieser Sitzung erlaubt hat. Die Statuszeile zeigt kurz „Automatisch gesichert“.
- **Diagramm-Knopf** in der Einfügen-Gruppe und ⇧⌘M bzw. Strg+Umschalt+M: fügt ein Beispiel-Flussdiagramm in der Sprache der Oberfläche ein oder macht aus der Auswahl einen Diagrammblock (aus Feder 1.2.0).
- Die pandoc-Schreibweise ```` ```{.mermaid} ```` wird ebenfalls als Diagramm gezeichnet, in Vorschau und Export.
- Mermaid-Lizenz und die enthaltenen Bibliotheken im Dialog **Über Feder4Web**.
- [ROADMAP.md](ROADMAP.md) mit den nächsten Versionen, abgeglichen mit der Roadmap von Feder, und Abschnitte **Versionen** und **Roadmap** in den READMEs.

### Geändert
- Ist ein Diagramm fehlerhaft, bleibt wie in Feder die letzte funktionierende Fassung verblasst stehen, darunter die Fehlermeldung von Mermaid.
- Kreisdiagramme verwenden die GNOME-Farbpalette, wie Feder und Feder4Mac.
- Der Diagramm-Abschnitt der Einführung ist jetzt derselbe wie in Feder; die Einführung erwähnt die Einstellungen.
- Mit eingeschaltetem Schreibziel werden Formatierungsleiste und Statistik früher kompakt, damit nichts überlappt.

## 1.1.0 – 2026-12-06

- Mermaid-Diagramme: Codeblöcke mit der Sprache `mermaid` werden in der Vorschau zu Diagrammen (hell und dunkel), im PDF- und HTML-Export als Vektorgrafik, in Word und OpenDocument als Bild. Fehler im Diagrammcode erscheinen als Hinweis. Mermaid wird nur bei Bedarf geladen und ist offline verfügbar (neue Abhängigkeit: mermaid).

## 1.0.0 – 2026-11-29

Erste Version von Feder4Web, der Progressive Web App zu Feder (Linux) und Feder4Mac.

- Markdown-Editor (CodeMirror 6) mit Hervorhebung, Listen-Fortsetzung, Suchen und Ersetzen
- Live-Vorschau mit Tabellen, Aufgabenlisten, Fußnoten und Scroll-Abgleich
- Formatierungsleiste in drei Gruppen mit Kürzeln wie in Feder4Mac
- Fokus-Modus mit Schreibmaschinen-Scrollen und Hemingway-Modus, beide mit eigenem Knopf oben rechts
- Bibliothek in IndexedDB mit automatischem Sichern; Dateien öffnen, ablegen und (Chrome/Edge) zurückschreiben
- Export als PDF (Druckdialog, A4), Word (.docx), OpenDocument (.odt), HTML und Markdown; Word und ODT direkt im Browser ohne pandoc, mit Formatvorlagen, Listen, Tabellen, Links und echten Fußnoten
- Einführung als Dokument in der Bibliothek, beim ersten Start und jederzeit über das Menü
- Responsive Layout in drei Stufen (schmal, mittel, breit) mit automatischem Rückfall der geteilten Ansicht
- PWA: Manifest, Service Worker mit versioniertem Cache, offline, Update-Toast, Installationshinweis je Plattform
- Läuft in jedem Unterverzeichnis; fertiges Paket zum Hochladen, `.htaccess` für Apache-Webspace, GitHub-Pages-Workflow
- Deutsch und Englisch, Hell- und Dunkelmodus
- Datenschutz: keine Telemetrie, keine Bilder aus dem Internet, Texte bleiben auf dem Gerät
