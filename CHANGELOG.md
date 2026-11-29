# Changelog

## Unveröffentlicht

- Knöpfe für Fokus- und Hemingway-Modus oben rechts, wie in Feder4Mac (ersetzen die Abzeichen unten)
- Einführung als Dokument in der Bibliothek statt als Dialog, wie in Feder und Feder4Mac
- Export nach Word (.docx) und OpenDocument (.odt), direkt im Browser ohne pandoc: Formatvorlagen, Listen, Tabellen, Links, echte Fußnoten (neue Abhängigkeit: fflate)
- Behoben: Word meldete „nicht lesbaren Inhalt“, wenn eine Fußnote einen Link enthielt (Fußnoten bekommen jetzt eine eigene Verweisliste)
- Behoben: Die Vorschau hat Bilder kurz geladen, bevor sie durch den Alternativtext ersetzt wurden, auch Bilder aus dem Internet

## 1.0.0 – 2026-11-29

Erste Version von Feder4Web, der Progressive Web App zu Feder (Linux) und Feder4Mac.

- Markdown-Editor (CodeMirror 6) mit Hervorhebung, Listen-Fortsetzung, Suchen und Ersetzen
- Live-Vorschau mit Tabellen, Aufgabenlisten, Fußnoten und Scroll-Abgleich
- Formatierungsleiste in drei Gruppen mit Kürzeln wie in Feder4Mac
- Fokus-Modus mit Schreibmaschinen-Scrollen, Hemingway-Modus
- Bibliothek in IndexedDB mit automatischem Sichern; Dateien öffnen, ablegen und (Chrome/Edge) zurückschreiben
- Export als PDF (Druckdialog, A4), HTML und Markdown
- Responsive Layout in drei Stufen (schmal, mittel, breit) mit automatischem Rückfall der geteilten Ansicht
- PWA: Manifest, Service Worker mit versioniertem Cache, offline, Update-Toast, Installationshinweis je Plattform
- Läuft in jedem Unterverzeichnis; `.htaccess` für Apache-Webspace, GitHub-Pages-Workflow
- Deutsch und Englisch, Hell- und Dunkelmodus
