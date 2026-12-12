<p align="center">
  <img src="design/icon.svg" width="112" alt="Feder4Web icon">
</p>

<h1 align="center">Feder4Web</h1>

<p align="center">
  <b>Calm writing in Markdown, as a Progressive Web App.</b><br>
  Live preview with Mermaid diagrams, focus mode, Hemingway mode and export to PDF, Word, OpenDocument, HTML and Markdown.<br>
  Installable on iPhone, iPad, Mac, Linux and Windows. Works completely offline.
</p>

<p align="center">
  <a href="README.de.md">🇩🇪 Deutsche Version</a>
</p>

<p align="center">
  <img alt="Version 1.3.0" src="https://img.shields.io/badge/Version-1.3.0-2ec27e">
  <img alt="License MIT" src="https://img.shields.io/badge/License-MIT-3584e4">
  <img alt="Progressive Web App" src="https://img.shields.io/badge/PWA-offline%20%7C%20installable-5a0fc8">
  <img alt="Responsive" src="https://img.shields.io/badge/Responsive-320%20px%20to%20full%20screen-555">
  <img alt="Languages English and German" src="https://img.shields.io/badge/Languages-EN%20%7C%20DE-6b7280">
</p>

<p align="center">
  <img src="docs/screenshots/en/editor-light.png" width="860" alt="Feder4Web with editor and preview">
</p>

Feder4Web is the web version of [Feder](https://github.com/netlusche/Feder) (Linux) and [Feder4Mac](https://github.com/netlusche/Feder4Mac) (macOS). It is a **Progressive Web App (PWA)**: open it once in your browser, install it to your home screen or Dock, and from then on it starts like an app, in its own window without browser bars and **without an internet connection**. Your texts stay on your device.

---

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Install as an app](#install-as-an-app)
- [Hosting on your own server](#hosting-on-your-own-server)
- [Updating](#updating)
- [Building from source](#building-from-source)
- [Responsive layout](#responsive-layout)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Your data](#your-data)
- [Kept in sync with Feder and Feder4Mac](#kept-in-sync-with-feder-and-feder4mac)
- [Project structure](#project-structure)
- [Known limitations](#known-limitations)
- [Checklist](#checklist)
- [Versions](#versions)
- [Roadmap](#roadmap)
- [License](#license)

## Features

### ✍️ Writing
- Markdown highlighting in a narrow, centred column with a monospace font
- Lists continue on Enter (`-`, `*`, `+`, `1.`, tasks `- [ ]`, quotes `> `), an empty item ends the list
- Find and replace, adjustable font size
- Statistics at the bottom right: line, column, words, characters and reading time; compact in narrow windows (tap to switch)

### 🧰 Formatting bar
At the bottom left, in three groups, every button shows its shortcut as a tooltip:
- **Text:** bold, italic, strikethrough, inline code
- **Structure:** heading 1 to 3, bulleted list, numbered list, task list, quote
- **Insert:** link, image, table, code block, Mermaid diagram

When space runs out, groups move behind the **+** button. Lists and quotes apply to all selected lines and are removed by tapping again.

### 👁️ Live preview
- Three views: editor only, editor and preview, preview only
- The preview follows the line at the top of the editor
- Tables, task lists, footnotes and code blocks
- Links open outside the app, footnotes jump within the preview

### 🎯 Focus mode
Only the sentence you are writing stays bright. The line stays centred, like on a typewriter. Preview, library and formatting bar step back.

Both modes have their own toggle at the top right (⌖ focus, ✎ Hemingway), as in Feder4Mac.

### 🚫 Hemingway mode
Deleting, cutting, overwriting a selection, moving text by drag and drop and undo are disabled, with a friendly hint. Write first, edit later. Formatting still works.

### 📚 Library
All texts are saved automatically and appear in the library: a sidebar on wide screens, a slide-in panel on medium ones, a page of its own on the iPhone. Open Markdown files or drop them onto the window.

In Chrome and Edge an opened file stays linked to its text: **Save as Markdown File** writes straight back to the same file. After that Feder4Web also saves it **automatically**, two seconds after you stop typing (can be switched off in Preferences). Safari and iOS download the file instead.

On the next start Feder4Web reopens the text you last worked on, with the cursor in the same place.

### ⚙️ Preferences and writing goal
**Preferences** in the menu (⌘, or Ctrl+,): language, writing goal and auto-saving linked files.

The **writing goal** is off by default:
- A goal in words, 1,000 unless you set another
- Shown as **“420 / 1,000 words”** with a slim progress bar next to the statistics: muted red, yellow from 50 %, green when the goal is reached
- Counts the **whole document** or only what you wrote **in this session** (since the text was opened, never below zero)
- A short note when you reach the goal, that's all

### 📤 Export
- **PDF:** A4 with 20 mm margins, looks like the preview, via the print dialog (“Save as PDF”)
- **Word (.docx)** and **OpenDocument (.odt):** created right in the app, without pandoc and without internet, with real paragraph styles (headings, quote, code), lists, tables, links and real footnotes. A4 with 20 mm margins.
- **HTML:** standalone page with embedded style
- **Markdown:** your original as `.md`

### 📊 Diagrams with Mermaid
Code blocks in the `mermaid` language become diagrams: flowcharts, sequence, class, state and ER diagrams, Gantt, pie charts, mind maps and more ([Mermaid syntax](https://mermaid.js.org/intro/)).

````markdown
```mermaid
flowchart LR
  Idea --> Draft --> Text
```
````

- The **diagram button** (⇧⌘M or Ctrl+Shift+M) inserts a small example, or turns the selected text into a diagram block. pandoc's ```` ```{.mermaid} ```` works too.
- The preview draws them live, matching light and dark mode, pie charts in the GNOME palette.
- **Calm while typing:** while a diagram is incomplete, the last working version stays visible, faded, with Mermaid's error message below.
- **PDF and HTML** contain the diagrams as vector graphics, **Word and OpenDocument** as pictures.
- Mermaid is loaded only when a text contains diagrams, and works offline. Diagram code cannot run scripts.

### 🌍 Two languages
English and German, following the system language, switchable in **Preferences**. The switch takes effect at once, without reloading.

### 👋 Introduction
On first start Feder4Web opens the introduction as a text in the library, like Feder and Feder4Mac. **⋯ → Show Introduction** brings it back at any time; if you edited or deleted it, you get a fresh copy.

### 📲 Progressive Web App
- Installable on iPhone, iPad, Mac (Safari and Chrome), Linux and Windows (Chrome, Edge)
- Starts in its own window without browser UI when installed
- Works **completely offline** after the first visit
- New versions announce themselves with a hint; tapping **Reload** activates them, your texts stay untouched

## Screenshots

| Dark mode | Focus mode |
|---|---|
| <img src="docs/screenshots/en/editor-dark.png" alt="Dark mode" width="420"> | <img src="docs/screenshots/en/focus-dark.png" alt="Focus mode" width="420"> |
| **iPad landscape** | **iPhone: editor and preview** |
| <img src="docs/screenshots/en/ipad-landscape.png" alt="iPad landscape" width="420"> | <img src="docs/screenshots/en/iphone-editor.png" alt="iPhone editor" width="140"> <img src="docs/screenshots/en/iphone-preview.png" alt="iPhone preview" width="140"> |
| **Mermaid diagrams** | **Diagrams in dark mode** |
| <img src="docs/screenshots/en/diagrams-light.png" alt="Flowchart and pie chart in the preview" width="420"> | <img src="docs/screenshots/en/diagrams-dark.png" alt="Diagrams in dark mode" width="420"> |

## Install as an app

Open Feder4Web once in your browser, then:

| Platform | How |
|---|---|
| **iPhone and iPad** (Safari) | Tap **Share**, then **Add to Home Screen**. |
| **Mac** (Safari on macOS Sonoma or later) | Menu **File → Add to Dock …** |
| **Mac, Linux, Windows** (Chrome, Edge) | Click the install icon on the right of the address bar, or **Install as App …** in Feder4Web's menu. |

Feder4Web also shows these steps itself, matched to your device: menu at the top right → **Install as App …**. Firefox cannot install web apps on the desktop; there Feder4Web runs as a normal tab, offline too.

**Uninstalling:** like any app (iOS: long-press the icon → Remove App; Mac Dock app: delete it from Applications; Chrome/Edge: app window menu → Uninstall). This also removes the saved texts, so export them first.

## Hosting on your own server

Feder4Web needs no server code, only static files and **HTTPS**. All paths are relative, so the same build runs unchanged in any sub-directory, for example `example.com/feder4web/`, or at a domain root.

1. Download `Feder4Web-1.3.0.zip` from the [releases page](https://github.com/netlusche/Feder4Web/releases) and unzip it. You get a folder `feder4web`.
2. Upload this folder by SFTP/FTP to your web space, e.g. to `htdocs/feder4web/`. Any name and location will do. Include the `.htaccess`: it is a hidden file (⇧⌘. shows it in the Finder; in your FTP client you may need to turn on “show hidden files”).
3. Open `https://example.com/feder4web/`. Done.

**Build it yourself** instead of using the ZIP (see [Building from source](#building-from-source)): `npm ci` and `npm run build`, then upload the **contents** of `dist/`.

The `.htaccess` (Apache) enforces HTTPS (required for service workers), serves the manifest with the right MIME type, makes sure `index.html`, `sw.js` and the manifest are never stale and caches the hashed files in `assets/` for a year.

**Several apps on one domain:** apps on the same domain share browser storage. Feder4Web therefore uses only its own names (cache `feder4web-…`, database `feder4web`, settings `feder4web:…`) and only cleans up its own caches. Two Feder4Web copies in different folders of the same domain keep separate caches but share the library.

**GitHub Pages:** every push to `main` builds and publishes Feder4Web via `.github/workflows/deploy.yml` at `https://netlusche.github.io/Feder4Web/`, which is a sub-directory too.

## Updating

1. Download the ZIP of the new version (or build it) and upload its contents into the same folder again. You may delete old files in `assets/`, but you don't have to.
2. Open Feder4Web windows notice the update on their next start or when they come back to the front, and show **“A new version of Feder4Web is ready. Reload”**.
3. After **Reload** the new version is active. The open text is saved first; the library is untouched.

The cache version is derived automatically from the version number and the contents of all files; there is nothing to bump by hand.

## Building from source

You need **Node.js 20** or later.

```bash
git clone https://github.com/netlusche/Feder4Web.git
cd Feder4Web
npm ci
npm run dev
```

`npm run dev` starts a development server (without service worker). `npm run build` creates the finished PWA in `dist/`, `npm run preview` serves it locally. `npm run icons` re-renders the PNG icons from `design/*.svg` with Chrome.

## Responsive layout

The layout follows the **available width**, not the device. It adapts live when you rotate, use Split View, Slide Over or Stage Manager on the iPad, or resize a desktop window, without reloading and without horizontal scrolling.

| Tier | Width | Behaviour |
|---|---|---|
| narrow | below 700 px | one view with an editor/preview switch, library as its own page, compact bars |
| medium | 700 to 1099 px | editor or split, library as a slide-in panel |
| wide | from 1100 px | split, permanent collapsible sidebar |

Split view needs at least 700 px for editor and preview. With less room Feder4Web shows a single view, and split view returns by itself as soon as the window is wide enough again. Cursor, selection and scroll position are kept. Within the tiers, bars, statistics and spacing adapt continuously with container queries and `clamp()`.

## Keyboard shortcuts

⌘ on Apple devices, Ctrl elsewhere.

| Action | Keys |
|---|---|
| Bold / italic / inline code | ⌘B / ⌘I / ⇧⌘C |
| Strikethrough | ⇧⌘X |
| Heading 1 to 3 | ⌘1 / ⌘2 / ⌘3 |
| Bulleted / numbered / task list | ⇧⌘L / ⇧⌘N / ⇧⌘O |
| Quote | ⌘' |
| Link / image / table | ⌘K / ⇧⌘I / ⇧⌘T |
| Code block / Mermaid diagram | ⌥⌘C / ⇧⌘M |
| Switch view | ⌥⌘P |
| Focus mode | ⌘D |
| Hemingway mode | ⇧⌘H |
| Export | ⌘E |
| Open file / save as file | ⌘O / ⌘S |
| Find | ⌘F |
| Larger / smaller / normal font | ⌘+ / ⌘− / ⌘0 |
| Preferences | ⌘, |

In a browser tab some shortcuts are taken by the browser (e.g. ⌘1–3, ⇧⌘N, ⇧⌘T and ⇧⌘M in Chrome). In the installed app most of them are free. Every function is also available from the bar or the menu, including on an iPhone without a keyboard.

## Your data

- Feder4Web collects nothing and sends nothing. No account, no cloud, no telemetry.
- Texts live in this browser's **IndexedDB** on this device. The service worker caches only the app itself, **never your texts**.
- The preview loads **no images from the internet**; it shows the alt text instead. Scripts in Markdown never run.
- Safari clears data of websites you have not visited for a while. Installed apps are exempt. So install Feder4Web, and export important texts as Markdown.
- Other devices or browsers do not see your library. To move: save the text as Markdown and open it on the other device.

## Kept in sync with Feder and Feder4Mac

The three apps share no code, but these contents:

| Content | Feder (Linux) | Feder4Mac | Feder4Web | Status |
|---|---|---|---|---|
| Preview style | `data/preview.css` | `Resources/preview.css` | `src/styles/preview.css` | same values, scoped to `.preview`, link colour slightly darker for contrast |
| Introduction | `data/welcome.*.md` | `Resources/welcome.*.md` | `src/content/welcome.*.md` | adopted, diagram section word for word as in Feder; plus library, offline, preferences and installation |
| App icon | `io.github.netlusche.Feder.svg` | `design/AppIcon.svg` | `design/icon.svg`, `icon-maskable.svg` | same motif, plus a maskable variant |
| Terms | `po/de.po` | `Localizable.xcstrings` | `src/i18n/de.ts` | adopted, web texts added |
| Shortcuts | Ctrl | ⌘ | ⌘ or Ctrl | as in Feder4Mac |
| Mermaid | `data/mermaid/` | `Resources/mermaid.min.js` | npm package `mermaid` | the same version (12.4.1), same pie colors |
| Version number | 1.3.0 | 1.3.0 | 1.3.0 | same number, same features (see [Versions](#versions)) |
| Open Recent | main menu | macOS | library | Feder4Web has the library instead of the list |
| Auto-save | into the file | macOS | always into the library, also into linked files (Chrome/Edge) | |

## Project structure

```
index.html                 app shell with manifest link and Apple meta tags
public/                    manifest, icons, .htaccess (copied to dist/ as is)
sw/sw.template.js          service worker; filled with file list and version at build time
vite.config.ts             build with relative paths, writes dist/sw.js
src/main.ts                wiring: editor, preview, library, menu, shortcuts
src/app/                   layout tiers, settings, platform detection
src/editor/                CodeMirror setup, formatting, focus, Hemingway, statistics
src/preview/               Markdown rendering, scroll sync
src/library/               IndexedDB library, opening and saving files
src/export/                PDF, Word, OpenDocument, HTML, Markdown
src/pwa/                   service worker registration, update toast, install hint
src/i18n/                  English and German
src/styles/                app, preview, print
design/, tools/            icon sources and icon script
```

## Known limitations

**Export**
- **Word and OpenDocument without pandoc:** Feder4Web writes the files itself, leaner than pandoc in Feder and Feder4Mac. Code blocks have no syntax colours, HTML inside Markdown is left out, there are no formulas. Feder4Web does not insert a table of contents; thanks to real heading styles, Word or LibreOffice can add one in a click. Fonts: Calibri and Consolas (LibreOffice substitutes metric-compatible fonts if needed).
- **Images:** images with a relative path (`![](image.png)`) and images from the internet appear only as their alt text in the preview, PDF, Word and OpenDocument. A web app has no access to the file's folder, and Feder4Web deliberately does not load images from the internet. Embedded `data:` images are shown in the preview.
- **Diagrams in Word and OpenDocument** are pictures (PNG), not editable graphics. A few diagram types, such as *User Journey*, cannot be turned into a picture in the browser; they appear there as Mermaid code. The preview, PDF and HTML show all types.
- **Storage:** for diagrams Feder4Web downloads about 2 MB (compressed) once on first start, so they also work offline.
- **PDF** is made through the browser's print dialog. Turn off the browser's headers and footers (date, address) there under “More settings”.
- **iPhone and iPad:** exported files open via the share sheet or go to the Files app, not to a downloads folder.

**Files and data**
- **Writing back to an opened file** only works in Chrome and Edge. Safari and iOS download a copy. **Auto-saving into the file** needs the browser's write permission; after the browser restarts it asks again only when you press ⌘S once. Until then Feder4Web saves to the library only.
- The library is **per browser and device**; there is no sync. Two Feder4Web copies on the same domain share one library.
- Safari deletes the data of non-installed web apps after about **7 days without a visit**. Installed apps are exempt.

**Using it**
- In a browser tab some shortcuts are taken by the browser (e.g. ⌘1–3, ⇧⌘N, ⇧⌘T in Chrome). In the installed app they are free.
- **Firefox** cannot install web apps on the desktop; there Feder4Web runs as a normal tab, offline too.

## Checklist

- [x] PWA: manifest and service worker without errors, installable, starts standalone and offline
- [x] Update: deploy a new version → toast appears → active after reload, data unchanged
- [x] Responsive: 320 px to full screen without horizontal scrolling; sizes 375 px, 430 px, 1024×768, 1366×1024, Split View 1/3 (438 px), landscape 812×375; selection and scroll position kept
- [ ] Lighthouse: Accessibility ≥ 95, Best Practices without errors (check in Chrome DevTools → Lighthouse)

## Versions

Since 1.3.0, Feder (Linux), Feder4Mac and Feder4Web carry **the same version number for the same features**. That is why Feder4Web jumped from 1.1.0 straight to 1.3.0; there is no 1.2.0. Feder4Web already had the Mermaid diagrams of Feder 1.2.0 in 1.1.0. All changes are in the [CHANGELOG](CHANGELOG.md).

## Roadmap

Coming next, in step with Feder: tidier code and formatted Markdown right in the editor (1.4.0), an outline and backing up and restoring the whole library (1.5.0), spell checking that skips code and links, and your own styles for Word and ODT (1.6.0).

The detailed plan, with status, open questions and the points from Feder that do not apply to a web app, is in [ROADMAP.md](ROADMAP.md). Suggestions are welcome as an [issue](https://github.com/netlusche/Feder4Web/issues).

## License

[MIT](LICENSE) © 2026 netlusche
