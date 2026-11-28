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

LinkedIn Member Data Portability requires a backend. For a PHP/shared hosting deployment, build with `pnpm build` and upload the contents of `dist` to the configured subpath, such as `/freecv`. The build includes `api/linkedin.php` and `.htaccess`. Upload `.env` manually to the `/freecv` directory; `.htaccess` prevents direct download of that file.

After the first successful consent, LinkedIn may need time to prepare the Member Snapshot. An empty snapshot is treated as a pending import, not as an empty CV; retry after several minutes.

For Node hosting, copy `.env.example` to `.env`, set the LinkedIn app credentials and an approved exact HTTPS callback URL, then run `pnpm dev` or `pnpm build && pnpm start`. Local OAuth testing requires an HTTPS tunnel. Never commit `.env` or share the client secret.

The LinkedIn developer application's redirect URL must exactly match `LINKEDIN_REDIRECT_URI`. The current self-serve product is intended for the consenting member's own data and is available to LinkedIn members located in the EEA or Switzerland; wider third-party use requires separately approved access.

In the LinkedIn Developer Portal, open the application's **Products** tab and request **Member Data Portability (Member)**. The Auth page must no longer show an unavailable `r_dma_portability_self_serve` permission. Without that approved product, LinkedIn returns `invalid_scope_error`.

For a subpath deployment, set `APP_BASE_PATH=/freecv` and `VITE_BASE_PATH=/freecv/`. Keep a root URL deployment on `/` instead. The Node server must be reachable behind the same HTTPS origin as the frontend callback path.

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
- The `server` Node service performs LinkedIn OAuth and data portability requests; it keeps tokens and client secrets outside the browser.
- LinkedIn import candidates are held in server memory for at most five minutes and are consumed once.
- Shared PHP hosting uses `public/api/linkedin.php`; the candidate is held in an expiring PHP session and is consumed once.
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
