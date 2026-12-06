# Changelog

## 1.1.0 – unveröffentlicht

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
