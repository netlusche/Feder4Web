# Feder4Web Roadmap

This is the plan for the next versions of Feder4Web: what each release contains, how it will work and what still needs deciding. It is a plan, not a promise. Details change as the work shows what fits, and this file changes with them.

Feder4Web follows the version numbers and themes of [Feder for Linux](https://github.com/netlusche/Feder) and its [roadmap](https://github.com/netlusche/Feder/blob/main/ROADMAP.md): the same number means about the same features in Feder, Feder4Mac and Feder4Web. This file lists only what applies to a web app, and says below why some of Feder's points are [not taken over](#not-taken-over).

Suggestions are welcome as an [issue](https://github.com/netlusche/Feder4Web/issues).

**Status:** 📝 Planned · 🚧 In progress · ✅ Done

## Overview

| Version | Theme | Status | Main points |
|---|---|---|---|
| [1.3.0](#130--preferences-and-writing-goal) | Preferences and writing goal | ✅ Done | Preferences, writing goal, auto-save into linked files, diagram button |
| [1.4.0](#140--tidy-code-formatted-editor) | Tidy code, formatted editor | 📝 Planned | `main.ts` split up, tests, formatted Markdown in the editor, hidden markup in focus and Hemingway mode |
| [1.5.0](#150--overview-and-safety) | Overview and safety | 📝 Planned | Outline, back up and restore the whole library, search in the library |
| [1.6.0](#160--language-and-export) | Language and export | 📝 Planned | Spell checking that skips code and links, own styles for Word and ODT (to be checked) |
| [Later](#later) | Ideas | 💭 | Project or book mode |

The order follows Feder. The Markdown structure used in 1.4.0 is also the base for the outline (1.5.0) and for keeping code and links out of the spell checker (1.6.0).

---

## 1.3.0 – Preferences and writing goal

✅ Released. Brings Feder4Web to the level of Feder 1.3.0 and Feder4Mac 1.3.0; version 1.2.0 was skipped to align the numbers.

- **Preferences** (⌘, / Ctrl+,): language, writing goal, auto-save into linked files.
- **Writing goal** (off by default): “420 / 1,000 words” with a slim bar, counting the whole document or only this session.
- **Auto-save into linked files** (Chrome and Edge): two seconds after typing, if the browser already allows writing.
- From Feder 1.2.0: **diagram button** (⇧⌘M / Ctrl+Shift+M), pandoc's `{.mermaid}`, the last working diagram stays visible while one is broken, pie charts in the GNOME palette, Mermaid's license in About.

---

## 1.4.0 – Tidy code, formatted editor

**Goal:** the code stays easy to work on, and the editor shows Markdown formatting directly: bold looks bold, headings are larger, and the Markdown characters fade into the background. In focus and Hemingway mode they disappear completely, except on the line you are writing.

As in Feder, **phase 1 is finished and checked before phase 2 starts.**

### Phase 1: Tidy code and tests (internal, no new behavior)

Feder4Web is already split into modules (`src/editor`, `src/preview`, `src/library`, `src/export`, …). Only `src/main.ts` has grown to about 900 lines and does too much. It becomes a slim start file:

| New module | Takes over from `main.ts` |
|---|---|
| `src/app/library-view.ts` | library list, creating, opening, deleting, drag and drop |
| `src/app/documents.ts` | current document, saving to the library and to linked files |
| `src/app/menus.ts` | main menu, formatting bar and its overflow menu |
| `src/app/dialogs.ts` | export, preferences, install hint, introduction, about |
| `src/app/shortcuts.ts` | global keyboard shortcuts |
| `src/app/goal.ts` | writing goal |

**Tests** for everything that needs no browser window, with Node's built-in test runner (no new dependency): word count, sentence boundaries (focus mode), titles from Markdown, the Word/ODT document model, Mermaid detection, shortcut labels. `npm test` runs them; the GitHub workflow runs them before every deploy.

**Acceptance:** `npm run build` and `npm test` pass; a manual checklist confirms that nothing changed (library, every formatting button, preview with diagrams, focus and Hemingway mode, writing goal, preferences, every export, light and dark, offline, update).

### Phase 2: Formatted and hidden markup

**Display only.** File contents, saving, export, undo, search and statistics stay as they are.

**Stage 1: formatted markup (all modes).** Most of it exists already through CodeMirror's Markdown highlighting. What is new:
- Headings H1 to H3 larger, as in Feder (scale 1.6, 1.35, 1.15), H4 to H6 bold only.
- Links show their text in the link color; `[`, `](url)` fade like the other markup.
- Colors checked for contrast in light and dark mode.

**Stage 2: hidden markup (focus and Hemingway mode only).**
- The faded characters become invisible (CodeMirror replace decorations), similar to Obsidian's live preview.
- **The line with the cursor always shows its Markdown.** With a selection, every selected line shows it.
- Focus dimming and typewriter scrolling keep working. Hemingway mode keeps blocking deletion; hidden characters can never be deleted by any route, and the formatting buttons keep working.
- **Checkpoint first:** a small prototype checks cursor movement over hidden text (arrow keys, Home/End, click, double-click, wrapping, cursor set by code, search) on desktop and on iPhone/iPad with the on-screen keyboard. Problems and a proposed solution come before the larger work.

**Left as they are:** list markers, quotes, tables, code blocks including Mermaid, footnotes, HTML, images.

**Preferences:** a new group **Editor** with “Show formatting in the editor” (on) and “Hide Markdown characters in focus and Hemingway mode” (on, only with the first one on). Both take effect at once.

**Performance goal:** smooth typing at 40,000 words (the size Feder4Mac was tested with). CodeMirror only decorates the visible part, which keeps this cheap.

---

## 1.5.0 – Overview and safety

**Goal:** finding your way in long documents, and losing nothing.

### Outline

- A button in the top bar opens a **list of all headings**, indented by level: a popover on wide screens, a page of its own on the iPhone.
- A tap moves the cursor to the heading and scrolls it into view; the preview follows.
- The heading at the cursor is highlighted. Headings inside code blocks are ignored (CodeMirror's syntax tree).
- **Open:** keyboard shortcut (⇧⌘O is the task list, as in Feder); whether Setext headings (`===`, `---`) count.

### Back up and restore the library

This replaces Feder's drafts (see [not taken over](#not-taken-over)) and fits the theme better for a web app: texts live only in the browser, so a backup is the most important protection against losing them, for example when Safari clears website data or when moving to another device.

- **Back up library:** all texts as one ZIP of Markdown files (named after their titles), plus a small index with dates.
- **Restore:** reads such a ZIP (or several `.md` files) back into the library. Texts that are already there are not overwritten; duplicates get a note.
- A gentle reminder in the library if there has never been a backup and there are more than a few texts. Off with one tap.
- **Open:** whether the backup should also contain the preferences.

### Search in the library

- A search field at the top of the library that filters by title and content as you type, once there are more than a few texts.

---

## 1.6.0 – Language and export

**Goal:** typos are pointed out reliably, and Word and ODT exports can use your own layout.

### Spell checking

Browsers already check spelling in Feder4Web, with underlines and suggestions in the context menu. Feder needs libspelling for this; Feder4Web does not. What is new:
- **Not checked:** code blocks, inline code, URLs and Markdown characters (CodeMirror marks them with `spellcheck="false"`).
- **Preferences:** spell checking on or off (default on).
- **Hemingway mode:** replacing a word with a suggestion would delete text, so it stays blocked, with the usual note.
- The language is chosen by the browser and the system, not by Feder4Web. The README says how to change it.

### Own styles for Word and ODT (to be checked)

Feder passes a template to pandoc. Feder4Web writes Word and ODT itself, so the idea becomes:
- In Preferences, pick a `.docx` and an `.odt` file whose **paragraph styles** (fonts, sizes, colors, spacing) Feder4Web uses for its exports. Styles Feder4Web needs but the template lacks are added.
- The template is stored in the browser, not uploaded anywhere.
- **Open:** how reliably this works with arbitrary templates. A prototype with templates from Word, Pages and LibreOffice decides whether it ships in 1.6.0 or moves to later.

---

## Later

- **Project or book mode:** several texts of the library as chapters of one work, with an order, an overview across all chapters and a combined export.

---

## Not taken over

Points from [Feder's roadmap](https://github.com/netlusche/Feder/blob/main/ROADMAP.md) that do not apply to a web app:

| Feder | Why not in Feder4Web |
|---|---|
| 1.4.0: split `feder.py` into a Python package | Feder4Web was modular from the start; the equivalent is splitting `main.ts` (see 1.4.0). |
| 1.5.0: drafts for never-saved documents | There are no unsaved documents in Feder4Web: every text is in the library from the first keystroke. |
| 1.5.0: cursor position per file | Done since 1.0.0: every text in the library keeps its cursor and selection. |
| 1.5.0: clear the Open Recent list | Feder4Web has no such list; the library takes its place. |
| 1.6.0: libspelling | The browser provides spell checking. |

---

## How a release is made

1. Work in small commits with clear messages, `CHANGELOG.md` updated as you go.
2. Before the release: version in `package.json` (the service worker cache version follows from it), READMEs, introduction texts and screenshots, the changelog section gets its version and date.
3. `npm run build`, then pack `dist/` as `release/Feder4Web-X.Y.Z.zip` (folder `feder4web`, including `.htaccess`).
4. Tag `vX.Y.Z`, GitHub release “Feder4Web X.Y.Z” with notes in German and English and the ZIP attached. GitHub Pages deploys automatically on every push to `main`.
5. Check: download the ZIP, update a copy of the previous version in a sub-folder, confirm the update notice, the unchanged library and offline use.
6. This roadmap gets its status updated.
