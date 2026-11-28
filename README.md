# Free CV Editor

A browser-based CV editor built with React, TypeScript, and Vite. It provides inline CV editing, structured sidebar content, rich-text sections, local persistence, and A4 browser print/PDF output.

Import planning is documented in [docs/IMPORT_SOURCES.md](docs/IMPORT_SOURCES.md).
The legal/privacy scope and current implementation risk review are in [docs/LEGAL_PRIVACY_RISK_REVIEW.md](docs/LEGAL_PRIVACY_RISK_REVIEW.md).

## Features

### CV editing

- Click-to-edit name, role, phone, and email
- Add, edit, lock, delete, and reorder CV sections
- Rich-text section bodies with bold, italic, underline, bulleted lists, and numbered lists
- Add, duplicate, delete, and reorder skills
- Editable skill levels with a thin progress line and endpoint marker
- Add, edit, and delete links
- Add, edit, and delete additional professional knowledge items
- Show or hide Personal, Skills, Links, and Applied Knowledge blocks independently

### Persistence and history

- Debounced automatic save to browser `localStorage`
- Undo/redo for CV document changes
- Confirmation before deleting a section or resetting the document
- Reset removes only this application's CV data
- Existing stored CV data without links or knowledge items remains compatible

### Appearance

- Light and dark editor themes
- Eight CV color palettes
- Sans serif, serif, and monospace CV fonts
- 90%, 100%, and 110% user zoom
- Responsive automatic scaling for 2K and larger displays
- English and Hungarian interface labels
- Safe-use guidance for personal and shared devices
- One-click, confirmed removal of all CV and appearance data

### Print and PDF

- A4 portrait print layout
- Editor controls excluded from printed output
- Browser-native print dialog
- Select **Save as PDF** in the browser print destination for PDF output
- Text-based PDF output without the large image conversion layer used by older approaches

## Getting started

Requirements: Node.js and pnpm.

```bash
pnpm install
pnpm dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`.

## Commands

```bash
pnpm dev           # Start the development server
pnpm build         # Type-check and create a production build
pnpm preview       # Preview the production build
pnpm lint          # Run ESLint with zero warnings allowed
pnpm test          # Run the Vitest suite once
pnpm test:watch    # Run tests in watch mode
pnpm test:coverage # Run tests with V8 coverage
```

## Data model

`App.tsx` contains the CV data types:

```text
CVData
├── header: name, title
├── personal: phone, email
├── skills: id, name, progress
├── links?: id, label, url
├── facts?: id, label, detail
├── sections: id, title, body, locked?
└── visibility?: personal, skills, links, facts
```

Section bodies are stored as sanitized HTML so formatting and lists survive reloads, undo/redo, printing, and PDF saving. Allowed formatting is limited to basic emphasis, paragraphs, line breaks, and ordered/unordered lists.

## Persistence

The following `localStorage` keys are used:

| Key | Purpose |
| --- | --- |
| `cv-data` | CV content and structure |
| `cv-theme` | Light/dark editor theme |
| `cv-locale` | English/Hungarian UI |
| `cv-accent` | CV color palette |
| `cv-font` | CV font family |
| `cv-scale` | User zoom preference |

The sidebar's **I am done — erase my data** action removes all six keys above and cancels pending debounced saves. The editor remains available with an empty document, but the removed content cannot be recovered by undo or reload.

## Project structure

```text
src/
├── components/
│   ├── CVEditor.tsx
│   ├── EditorHeader.tsx
│   ├── PersonalSection.tsx
│   ├── RichTextEditor.tsx
│   ├── SectionCard.tsx
│   ├── SectionDeleteDialog.tsx
│   ├── SectionsPanel.tsx
│   ├── SideBar.tsx
│   ├── SidePanel.tsx
│   ├── SidebarListSection.tsx
│   └── SkillsSection.tsx
├── hooks/
│   ├── useHistoryState.ts
│   └── useLocalStorage.ts
├── test/
│   └── setup.ts
├── App.tsx
├── App.css
├── i18n-context.ts
├── i18n-data.ts
├── i18n.tsx
├── index.css
├── main.tsx
└── print.css
```

## Architecture

- `App` owns the CV document and appearance preferences.
- `useLocalStorage` persists data and preferences with a 500 ms debounce.
- `useHistoryState` manages document undo/redo.
- `SideBar` contains history, language, appearance, print, and reset controls.
- `CVEditor` renders the printable document.
- `SidePanel` renders personal details, skills, links, and knowledge items.
- `SectionsPanel` manages the reorderable rich-text CV sections.
- `RichTextEditor` provides and sanitizes basic formatting.

## Testing

Tests use Vitest, jsdom, and React Testing Library. Coverage thresholds are configured for component lines, statements, functions, and branches.

```bash
pnpm test
pnpm test:coverage
```

## Browser support

Current versions of Chrome, Edge, Firefox, and Safari are supported. Rich-text commands and native drag-and-drop rely on modern browser APIs.

## License

MIT
