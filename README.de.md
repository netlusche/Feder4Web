<p align="center">
  <img src="design/icon.svg" width="112" alt="Feder4Web-Icon">
</p>

<h1 align="center">Feder4Web</h1>

<p align="center">
  <b>Ruhig schreiben in Markdown, als Progressive Web App.</b><br>
  Live-Vorschau mit Mermaid-Diagrammen, Fokus-Modus, Hemingway-Modus und Export nach PDF, Word, OpenDocument, HTML und Markdown.<br>
  Installierbar auf iPhone, iPad, Mac, Linux und Windows. Funktioniert vollständig offline.
</p>

<p align="center">
  <a href="README.md">🇬🇧 English version</a>
</p>

<p align="center">
  <img alt="Version 1.3.0" src="https://img.shields.io/badge/Version-1.3.0-2ec27e">
  <img alt="Lizenz MIT" src="https://img.shields.io/badge/Lizenz-MIT-3584e4">
  <img alt="Progressive Web App" src="https://img.shields.io/badge/PWA-offline%20%7C%20installierbar-5a0fc8">
  <img alt="Responsive" src="https://img.shields.io/badge/Responsive-320%20px%20bis%20Vollbild-555">
  <img alt="Sprachen Deutsch und Englisch" src="https://img.shields.io/badge/Sprachen-DE%20%7C%20EN-6b7280">
</p>

<p align="center">
  <img src="docs/screenshots/de/editor-light.png" width="860" alt="Feder4Web mit Editor und Vorschau">
</p>

Feder4Web ist die Web-Version von [Feder](https://github.com/netlusche/Feder) (Linux) und [Feder4Mac](https://github.com/netlusche/Feder4Mac) (macOS). Sie ist eine **Progressive Web App (PWA)**: Du öffnest sie einmal im Browser, installierst sie auf dem Home-Bildschirm oder im Dock, und ab dann startet sie wie eine App, in einem eigenen Fenster ohne Browserleiste und **ohne Internetverbindung**. Deine Texte bleiben auf deinem Gerät.

---

## Inhalt

- [Features](#features)
- [Screenshots](#screenshots)
- [Installation als App](#installation-als-app)
- [Auf dem eigenen Server betreiben (z. B. Strato)](#auf-dem-eigenen-server-betreiben)
- [Aktualisieren](#aktualisieren)
- [Aus dem Quellcode bauen](#aus-dem-quellcode-bauen)
- [Responsive Layout](#responsive-layout)
- [Tastenkürzel](#tastenkürzel)
- [Deine Daten](#deine-daten)
- [Abgleich mit Feder und Feder4Mac](#abgleich-mit-feder-und-feder4mac)
- [Projektstruktur](#projektstruktur)
- [Bekannte Grenzen](#bekannte-grenzen)
- [Prüfliste](#prüfliste)
- [Versionen](#versionen)
- [Roadmap](#roadmap)
- [Lizenz](#lizenz)

## Features

### ✍️ Schreiben
- Markdown-Hervorhebung in einer schmalen, mittigen Textspalte mit Monospace-Schrift
- Listen setzen sich mit Enter fort (`-`, `*`, `+`, `1.`, Aufgaben `- [ ]`, Zitate `> `), ein leerer Punkt beendet die Liste
- Suchen und Ersetzen, anpassbare Schriftgröße
- Statistik unten rechts: Zeile, Spalte, Wörter, Zeichen und Lesezeit; in schmalen Fenstern kompakt (Tippen wechselt die Anzeige)

### 🧰 Formatierungsleiste
Unten links in drei Gruppen, jeder Knopf zeigt sein Kürzel als Tooltip:
- **Text:** fett, kursiv, durchgestrichen, Inline-Code
- **Struktur:** Überschrift 1 bis 3, Aufzählung, nummerierte Liste, Aufgabenliste, Zitat
- **Einfügen:** Link, Bild, Tabelle, Codeblock, Mermaid-Diagramm

Wird es eng, wandern Gruppen hinter den Knopf **+**. Listen und Zitate gelten für alle markierten Zeilen und lassen sich durch erneutes Tippen wieder entfernen.

### 👁️ Live-Vorschau
- Drei Ansichten: nur Editor, Editor und Vorschau, nur Vorschau
- Die Vorschau folgt beim Scrollen der Stelle, die im Editor oben steht
- Tabellen, Aufgabenlisten, Fußnoten und Codeblöcke
- Links öffnen außerhalb der App, Fußnoten springen innerhalb der Vorschau

### 🎯 Fokus-Modus
Nur der Satz, an dem du gerade schreibst, bleibt hell. Die Zeile bleibt mittig wie bei einer Schreibmaschine. Vorschau, Bibliothek und Formatierungsleiste treten zurück.

Beide Modi schaltest du mit den zwei Knöpfen oben rechts ein und aus (⌖ Fokus, ✎ Hemingway), wie in Feder4Mac.

### 🚫 Hemingway-Modus
Löschen, Ausschneiden, Überschreiben einer Auswahl, Verschieben per Drag & Drop und Widerrufen sind gesperrt, mit einem freundlichen Hinweis. Erst schreiben, später redigieren. Formatieren funktioniert weiterhin.

### 📚 Bibliothek
Alle Texte werden automatisch gesichert und erscheinen in der Bibliothek: breit als Seitenleiste, mittel als einblendbares Panel, auf dem iPhone als eigene Seite. Markdown-Dateien kannst du öffnen oder ins Fenster ziehen.

In Chrome und Edge bleibt eine geöffnete Datei mit dem Text verknüpft: **Als Markdown-Datei sichern** schreibt direkt zurück in dieselbe Datei. Danach sichert Feder4Web sie auch **automatisch**, zwei Sekunden nachdem du aufhörst zu tippen (in den Einstellungen abschaltbar). Safari und iOS laden die Datei stattdessen herunter.

Beim nächsten Start öffnet Feder4Web den Text, an dem du zuletzt geschrieben hast, mit dem Cursor an derselben Stelle.

### ⚙️ Einstellungen und Schreibziel
**Einstellungen** im Menü (⌘, bzw. Strg+,): Sprache, Schreibziel und automatisches Sichern verknüpfter Dateien.

Das **Schreibziel** ist standardmäßig aus:
- Ziel in Wörtern, 1.000, wenn du nichts anderes einstellst
- Anzeige wie **„420 / 1.000 Wörter“** mit schmalem Fortschrittsbalken neben der Statistik: gedecktes Rot, ab 50 % Gelb, Grün bei erreichtem Ziel
- Gezählt wird das **ganze Dokument** oder nur, was du **in dieser Sitzung** geschrieben hast (seit dem Öffnen des Textes, nie unter null)
- Ein kurzer Hinweis, wenn du das Ziel erreichst, mehr nicht

### 📤 Export
- **PDF:** A4 mit 20 mm Rand, gesetzt wie die Vorschau, über den Druckdialog („Als PDF sichern“)
- **Word (.docx)** und **OpenDocument (.odt):** direkt in der App erzeugt, ohne pandoc und ohne Internet, mit echten Formatvorlagen (Überschriften, Zitat, Code), Listen, Tabellen, Links und echten Fußnoten. A4 mit 20 mm Rand.
- **HTML:** eigenständige Seite mit eingebettetem Stil
- **Markdown:** dein Original als `.md`

### 📊 Diagramme mit Mermaid
Codeblöcke mit der Sprache `mermaid` werden zu Diagrammen: Ablaufdiagramme, Sequenz-, Klassen-, Zustands- und ER-Diagramme, Gantt, Kreisdiagramme, Mindmaps und mehr ([Mermaid-Syntax](https://mermaid.js.org/intro/)).

````markdown
```mermaid
flowchart LR
  Idee --> Entwurf --> Text
```
````

- Der **Diagramm-Knopf** (⇧⌘M bzw. Strg+Umschalt+M) fügt ein kleines Beispiel ein oder macht aus dem markierten Text einen Diagrammblock. Auch die pandoc-Schreibweise ```` ```{.mermaid} ```` funktioniert.
- Die Vorschau zeichnet sie live, passend zu Hell- und Dunkelmodus, Kreisdiagramme in der GNOME-Farbpalette.
- **Ruhig beim Tippen:** Solange ein Diagramm unvollständig ist, bleibt die letzte funktionierende Fassung verblasst stehen, darunter die Fehlermeldung von Mermaid.
- **PDF und HTML** enthalten die Diagramme als Vektorgrafik, **Word und OpenDocument** als Bild.
- Mermaid wird nur geladen, wenn ein Text Diagramme enthält, und funktioniert auch offline. Diagrammcode kann keine Skripte ausführen.

### 🌍 Zwei Sprachen
Deutsch und Englisch, nach Systemsprache, umschaltbar in den **Einstellungen**. Der Wechsel greift sofort, ohne Neuladen.

### 👋 Einführung
Beim ersten Start öffnet Feder4Web die Einführung als Text in der Bibliothek, wie Feder und Feder4Mac. Über **⋯ → Einführung anzeigen** kommt sie jederzeit wieder; hast du sie bearbeitet oder gelöscht, gibt es eine frische Kopie.

### 📲 Progressive Web App
- Installierbar auf iPhone, iPad, Mac (Safari und Chrome), Linux und Windows (Chrome, Edge)
- Startet installiert im eigenen Fenster ohne Browseroberfläche
- Funktioniert nach dem ersten Laden **vollständig offline**
- Neue Versionen kündigen sich mit einem Hinweis an; ein Tippen auf **Neu laden** aktiviert sie, deine Texte bleiben dabei unverändert

## Screenshots

| Dunkelmodus | Fokus-Modus |
|---|---|
| <img src="docs/screenshots/de/editor-dark.png" alt="Dunkelmodus" width="420"> | <img src="docs/screenshots/de/focus-dark.png" alt="Fokus-Modus" width="420"> |
| **iPad quer** | **iPhone: Editor und Vorschau** |
| <img src="docs/screenshots/de/ipad-landscape.png" alt="iPad im Querformat" width="420"> | <img src="docs/screenshots/de/iphone-editor.png" alt="iPhone Editor" width="140"> <img src="docs/screenshots/de/iphone-preview.png" alt="iPhone Vorschau" width="140"> |
| **Mermaid-Diagramme** | **Diagramme im Dunkelmodus** |
| <img src="docs/screenshots/de/diagrams-light.png" alt="Flussdiagramm und Kreisdiagramm in der Vorschau" width="420"> | <img src="docs/screenshots/de/diagrams-dark.png" alt="Diagramme im Dunkelmodus" width="420"> |

## Installation als App

Öffne Feder4Web einmal im Browser. Danach:

| Plattform | So geht's |
|---|---|
| **iPhone und iPad** (Safari) | Tippe auf **Teilen** und dann auf **Zum Home-Bildschirm**. |
| **Mac** (Safari ab macOS Sonoma) | Menü **Ablage → Zum Dock hinzufügen …** |
| **Mac, Linux, Windows** (Chrome, Edge) | Klicke auf das Installationssymbol rechts in der Adressleiste, oder im Menü von Feder4Web auf **Als App installieren …** |

Feder4Web zeigt dir diese Anleitung auch selbst: im Menü oben rechts unter **Als App installieren …**, passend zu deinem Gerät. Firefox kann Web-Apps auf dem Desktop nicht installieren; dort läuft Feder4Web als normaler Tab, auch offline.

**Deinstallieren:** wie jede App (iOS: Symbol lange drücken → App entfernen; Mac-Dock: im Finder unter „Programme“ löschen; Chrome/Edge: im App-Fenster Menü → Deinstallieren). Damit verschwinden auch die gespeicherten Texte, exportiere sie also vorher.

## Auf dem eigenen Server betreiben

Feder4Web braucht keinen Server-Code, nur statische Dateien und **HTTPS**. Alle Pfade sind relativ. Dasselbe Build läuft deshalb unverändert in jedem Unterverzeichnis, etwa `example.com/feder4web/` oder `example.org/schreiben/`, zum Beispiel auf einem Webspace bei Strato, und genauso auf einer Domain-Wurzel.

1. Lade `Feder4Web-1.3.0.zip` von der [Release-Seite](https://github.com/netlusche/Feder4Web/releases) herunter und entpacke es. Du erhältst einen Ordner `feder4web`.
2. Lade diesen Ordner per SFTP/FTP auf deinen Webspace, z. B. nach `htdocs/feder4web/`. Den Namen darfst du frei wählen, auch einen anderen Ort. Die mitgelieferte `.htaccess` gehört dazu: Sie ist eine versteckte Datei, im Finder mit ⇧⌘. sichtbar, im FTP-Programm ggf. „versteckte Dateien anzeigen“ einschalten.
3. Im Browser `https://deine-domain.de/feder4web/` öffnen. Fertig.

**Selbst bauen** statt das ZIP zu nehmen (siehe [Aus dem Quellcode bauen](#aus-dem-quellcode-bauen)): `npm ci` und `npm run build`, dann den **Inhalt** von `dist/` hochladen.

Die `.htaccess` erzwingt HTTPS (Pflicht für Service Worker), liefert das Manifest mit dem richtigen MIME-Typ aus, sorgt dafür, dass `index.html`, `sw.js` und das Manifest nie veralten und dass die Dateien mit Hash in `assets/` ein Jahr gecacht werden.

**Mehrere Apps unter einer Domain:** Apps unter derselben Domain teilen sich Browser-Speicher. Feder4Web benutzt deshalb nur eigene Namen (Cache `feder4web-…`, Datenbank `feder4web`, Einstellungen `feder4web:…`) und räumt nur die eigenen Caches auf. Andere Apps unter derselben Domain bleiben unberührt. Zwei Feder4Web-Kopien in verschiedenen Ordnern derselben Domain behalten je ihren eigenen Cache, teilen sich aber die Bibliothek.

**GitHub Pages:** Jeder Push auf `main` baut und veröffentlicht Feder4Web über `.github/workflows/deploy.yml` unter `https://netlusche.github.io/Feder4Web/`, auch das ist ein Unterverzeichnis.

## Aktualisieren

1. Das ZIP der neuen Version herunterladen (oder neu bauen) und den Inhalt wieder in denselben Ordner hochladen. Alte Dateien in `assets/` darfst du löschen, müssen aber nicht.
2. Offene Feder4Web-Fenster bemerken das Update beim nächsten Start oder wenn sie wieder in den Vordergrund kommen, und zeigen **„Eine neue Version von Feder4Web ist bereit. Neu laden“**.
3. Nach **Neu laden** ist die neue Version aktiv. Der offene Text wird vorher gesichert, die Bibliothek bleibt unverändert.

Die Cache-Version ergibt sich automatisch aus Versionsnummer und Inhalt aller Dateien; du musst sie nicht von Hand hochzählen.

## Aus dem Quellcode bauen

Du brauchst **Node.js 20** oder neuer.

```bash
git clone https://github.com/netlusche/Feder4Web.git
cd Feder4Web
npm ci
npm run dev
```

`npm run dev` startet einen Entwicklungsserver (ohne Service Worker). `npm run build` erzeugt die fertige PWA in `dist/`, `npm run preview` zeigt sie lokal an. `npm run icons` rendert die PNG-Icons aus `design/*.svg` mit Chrome neu.

## Responsive Layout

Das Layout richtet sich nach der **verfügbaren Breite**, nicht nach dem Gerät. Es passt sich live an, beim Drehen, in Split View, Slide Over und Stage Manager auf dem iPad oder beim Ziehen eines Desktop-Fensters, ohne Neuladen und ohne horizontales Scrollen.

| Stufe | Breite | Verhalten |
|---|---|---|
| schmal | unter 700 px | eine Ansicht mit Umschalter Editor/Vorschau, Bibliothek als eigene Seite, kompakte Leisten |
| mittel | 700 bis 1099 px | Editor oder geteilt, Bibliothek als einblendbares Panel |
| breit | ab 1100 px | geteilt, Seitenleiste dauerhaft und einklappbar |

Geteilt braucht mindestens 700 px für Editor und Vorschau. Ist weniger Platz, zeigt Feder4Web eine Ansicht. Wird das Fenster wieder breit genug, kehrt die geteilte Ansicht von selbst zurück. Cursor, Auswahl und Scrollposition bleiben dabei erhalten. Innerhalb der Stufen passen sich Leisten, Statistik und Abstände über Container Queries und `clamp()` stufenlos an.

## Tastenkürzel

Auf Apple-Geräten mit ⌘, sonst mit Strg.

| Aktion | Kürzel |
|---|---|
| Fett / Kursiv / Inline-Code | ⌘B / ⌘I / ⇧⌘C |
| Durchgestrichen | ⇧⌘X |
| Überschrift 1 bis 3 | ⌘1 / ⌘2 / ⌘3 |
| Aufzählung / Nummerierte Liste / Aufgabenliste | ⇧⌘L / ⇧⌘N / ⇧⌘O |
| Zitat | ⌘' |
| Link / Bild / Tabelle | ⌘K / ⇧⌘I / ⇧⌘T |
| Codeblock / Mermaid-Diagramm | ⌥⌘C / ⇧⌘M |
| Ansicht wechseln | ⌥⌘P |
| Fokus-Modus | ⌘D |
| Hemingway-Modus | ⇧⌘H |
| Exportieren | ⌘E |
| Datei öffnen / als Datei sichern | ⌘O / ⌘S |
| Suchen | ⌘F |
| Schrift größer / kleiner / normal | ⌘+ / ⌘− / ⌘0 |
| Einstellungen | ⌘, |

Im Browser-Tab belegt der Browser einige Kürzel selbst (z. B. ⌘1–3, ⇧⌘N, ⇧⌘T und ⇧⌘M in Chrome). In der installierten App sind die meisten frei. Jede Funktion erreichst du außerdem über die Leiste oder das Menü, auch auf dem iPhone ohne Tastatur.

## Deine Daten

- Feder4Web sammelt nichts und sendet nichts. Es gibt kein Konto, keine Cloud und keine Telemetrie.
- Texte liegen in der **IndexedDB** dieses Browsers auf diesem Gerät. Der Service Worker cacht nur die App selbst, **nie deine Texte**.
- Die Vorschau lädt **keine Bilder aus dem Internet**; sie zeigt stattdessen den Alternativtext. Skripte in Markdown werden nie ausgeführt.
- Safari löscht Daten von Websites, die du länger nicht besuchst. Installierte Apps sind davon ausgenommen. Installiere Feder4Web deshalb, und exportiere wichtige Texte als Markdown.
- Andere Geräte oder Browser sehen deine Bibliothek nicht. Zum Umziehen: Text als Markdown sichern und auf dem anderen Gerät öffnen.

## Abgleich mit Feder und Feder4Mac

Die drei Apps teilen sich keinen Code, aber diese Inhalte:

| Inhalt | Feder (Linux) | Feder4Mac | Feder4Web | Stand |
|---|---|---|---|---|
| Vorschau-Stil | `data/preview.css` | `Resources/preview.css` | `src/styles/preview.css` | gleiche Werte, auf `.preview` begrenzt, Linkfarbe für Kontrast etwas dunkler |
| Einführung | `data/welcome.*.md` | `Resources/welcome.*.md` | `src/content/welcome.*.md` | übernommen, Diagramm-Abschnitt wortgleich mit Feder; ergänzt um Bibliothek, Offline, Einstellungen und Installation |
| App-Icon | `io.github.netlusche.Feder.svg` | `design/AppIcon.svg` | `design/icon.svg`, `icon-maskable.svg` | gleiches Motiv, zusätzlich eine maskable-Variante |
| Begriffe | `po/de.po` | `Localizable.xcstrings` | `src/i18n/de.ts` | übernommen, Web-eigene Texte ergänzt |
| Kürzel | Strg | ⌘ | ⌘ bzw. Strg | wie Feder4Mac |
| Mermaid | `data/mermaid/` | `Resources/mermaid.min.js` | npm-Paket `mermaid` | dieselbe Version (12.4.1), gleiche Farben für Kreisdiagramme |
| Versionsnummer | 1.3.0 | 1.3.0 | 1.3.0 | gleiche Nummer, gleicher Funktionsumfang (siehe [Versionen](#versionen)) |
| Zuletzt geöffnet | Hauptmenü | macOS | Bibliothek | Feder4Web hat statt der Liste die Bibliothek |
| Automatisch sichern | in die Datei | macOS | immer in die Bibliothek, zusätzlich in verknüpfte Dateien (Chrome/Edge) | |

## Projektstruktur

```
index.html                 App-Shell mit Manifest-Link und Apple-Meta-Tags
public/                    Manifest, Icons, .htaccess (unverändert nach dist/)
sw/sw.template.js          Service Worker; beim Build mit Dateiliste und Version gefüllt
vite.config.ts             Build mit relativen Pfaden, erzeugt dist/sw.js
src/main.ts                Verdrahtung: Editor, Vorschau, Bibliothek, Menü, Kürzel
src/app/                   Layout-Stufen, Einstellungen, Plattform-Erkennung
src/editor/                CodeMirror-Setup, Formatierung, Fokus, Hemingway, Statistik
src/preview/               Markdown-Rendering, Scroll-Abgleich
src/library/               IndexedDB-Bibliothek, Dateien öffnen und sichern
src/export/                PDF, Word, OpenDocument, HTML, Markdown
src/pwa/                   Service-Worker-Registrierung, Update-Toast, Installationshinweis
src/i18n/                  Deutsch und Englisch
src/styles/                App, Vorschau, Druck
design/, tools/            Icon-Quellen und Icon-Skript
```

## Bekannte Grenzen

**Export**
- **Word und OpenDocument ohne pandoc:** Feder4Web schreibt die Dateien selbst, schlanker als pandoc in Feder und Feder4Mac. Codeblöcke haben keine Syntaxfarben, HTML im Markdown wird weggelassen, Formeln gibt es nicht. Ein Inhaltsverzeichnis fügt Feder4Web nicht ein; dank echter Überschriften-Formatvorlagen kann Word oder LibreOffice es aber mit einem Klick erzeugen. Schriften: Calibri und Consolas (LibreOffice ersetzt sie, falls nötig, durch gleich breite Schriften).
- **Bilder:** Bilder mit relativem Pfad (`![](bild.png)`) und Bilder aus dem Internet erscheinen in Vorschau, PDF, Word und OpenDocument nur als Alternativtext. Eine Web-App hat keinen Zugriff auf den Ordner der Datei, und Bilder aus dem Netz lädt Feder4Web bewusst nicht. Eingebettete `data:`-Bilder zeigt die Vorschau an.
- **Diagramme in Word und OpenDocument** sind Bilder (PNG), keine bearbeitbaren Grafiken. Einzelne Diagrammtypen, etwa *User Journey*, lassen sich im Browser nicht in ein Bild umwandeln; sie stehen dort als Mermaid-Code. In Vorschau, PDF und HTML erscheinen alle Typen.
- **Speicherbedarf:** Für Diagramme lädt Feder4Web beim ersten Start einmalig etwa 2 MB (komprimiert) zusätzlich, damit sie auch offline funktionieren.
- **PDF** entsteht über den Druckdialog des Browsers. Kopf- und Fußzeilen des Browsers (Datum, Adresse) schaltest du dort unter „Weitere Einstellungen“ ab.
- **iPhone und iPad:** Exportierte Dateien öffnen sich über das Teilen-Menü oder landen in der Dateien-App, nicht in einem Download-Ordner.

**Dateien und Daten**
- **Direkt in eine geöffnete Datei zurückschreiben** geht nur in Chrome und Edge. Safari und iOS laden eine Kopie herunter. Das **automatische Sichern in die Datei** braucht die Schreiberlaubnis des Browsers; nach einem Neustart des Browsers fragt er erst wieder, wenn du einmal ⌘S drückst. Bis dahin sichert Feder4Web nur in die Bibliothek.
- Die Bibliothek gilt **pro Browser und Gerät**; es gibt keine Synchronisation. Zwei Feder4Web-Kopien unter derselben Domain teilen sich eine Bibliothek.
- Safari löscht die Daten nicht installierter Web-Apps nach etwa **7 Tagen ohne Besuch**. Installierte Apps sind davon nicht betroffen.

**Bedienung**
- Im Browser-Tab belegt der Browser einige Kürzel selbst (z. B. ⌘1–3, ⇧⌘N, ⇧⌘T in Chrome). In der installierten App sind sie frei.
- **Firefox** kann Web-Apps auf dem Desktop nicht installieren; dort läuft Feder4Web als normaler Tab, auch offline.

## Prüfliste

- [x] PWA: Manifest und Service Worker ohne Fehler, installierbar, startet standalone und offline
- [x] Update: neue Version deployen → Toast erscheint → nach Neuladen aktiv, Daten unverändert
- [x] Responsive: 320 px bis Vollbild ohne horizontales Scrollen; Testgrößen 375 px, 430 px, 1024×768, 1366×1024, Split View 1/3 (438 px), Quer 812×375; Auswahl und Scrollposition bleiben erhalten
- [ ] Lighthouse: Accessibility ≥ 95, Best Practices ohne Fehler (in Chrome DevTools → Lighthouse prüfen)

## Versionen

Seit 1.3.0 tragen Feder (Linux), Feder4Mac und Feder4Web **dieselbe Versionsnummer für denselben Funktionsumfang**. Feder4Web ist deshalb von 1.1.0 direkt auf 1.3.0 gesprungen; eine 1.2.0 gibt es nicht. Die Mermaid-Diagramme aus Feder 1.2.0 hatte Feder4Web schon in 1.1.0. Alle Änderungen stehen im [CHANGELOG](CHANGELOG.md).

## Roadmap

Als Nächstes, im Gleichschritt mit Feder: aufgeräumter Code und formatiertes Markdown direkt im Editor (1.4.0), eine Gliederung sowie das Sichern und Wiederherstellen der ganzen Bibliothek (1.5.0), Rechtschreibprüfung ohne Code und Links sowie eigene Formatvorlagen für Word und ODT (1.6.0).

Der ausführliche Plan, mit Stand, offenen Fragen und den Punkten aus Feder, die für eine Web-App nicht gelten, steht in der [ROADMAP.md](ROADMAP.md) (auf Englisch, wie bei Feder). Vorschläge gern als [Issue](https://github.com/netlusche/Feder4Web/issues).

## Lizenz

[MIT](LICENSE) © 2026 netlusche
