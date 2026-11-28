# Project TODO

## Completed

### Tooling and quality

- [x] pnpm package management
- [x] TypeScript strict mode
- [x] Vite development and production builds
- [x] Vitest, jsdom, and React Testing Library setup
- [x] ESLint with zero-warning validation
- [x] Tests for document state, editor rendering, preferences, and rich text

### Core CV editing

- [x] Editable name, role, phone, and email
- [x] Add, edit, delete, lock, and reorder sections
- [x] Add, duplicate, edit, delete, and reorder skills
- [x] Editable 0–100% skill levels
- [x] Thin skill indicators with endpoint markers
- [x] Undo and redo
- [x] Confirmed section deletion and full reset

### Rich content

- [x] Rich-text section editor
- [x] Bold, italic, underline, bulleted lists, and numbered lists
- [x] Sanitized HTML persistence
- [x] Editable links in the CV sidebar
- [x] Editable additional professional knowledge items
- [x] Individually persist the visibility of Personal, Skills, Links, and Applied Knowledge blocks
- [x] Backward-compatible loading for CVs without the newer sidebar fields

### Persistence and preferences

- [x] Debounced `localStorage` auto-save
- [x] Save status indicators
- [x] Persistent light/dark theme
- [x] Persistent English/Hungarian locale
- [x] Persistent color palette, font, and zoom
- [x] Safe reset limited to `cv-data`
- [x] Safe-use modal for private versus shared devices
- [x] Confirmed purge of all CV and appearance keys, including pending saves

### Presentation

- [x] Responsive editor layout
- [x] Eight CV color palettes
- [x] Three CV font families
- [x] 2K/ultrawide editor scaling
- [x] Visible drag and drop-target states
- [x] A4 portrait print layout
- [x] Browser-native print and **Save as PDF**
- [x] Editor controls hidden in print output
- [x] Large PDF image-conversion dependency removed

## Verification

Current validation commands:

```bash
pnpm build
pnpm test
pnpm lint
```

## Backlog

### Editing and accessibility

- [ ] Keyboard-accessible section and skill reordering
- [ ] Configurable rich-text link insertion
- [ ] Keyboard shortcuts for formatting and undo/redo
- [ ] Accessible focus indicators for all drag/drop states
- [ ] Rich-text toolbar state reflecting the current selection

### Print and layout

- [ ] Verify and tune long CV content across multiple printed pages
- [ ] Define page-break behavior for very long rich-text sections
- [ ] Add browser/E2E print regression checks

### Product

- [ ] Multiple CV templates
- [ ] Build the local import preview and common `ImportCandidate` model ([plan](docs/IMPORT_SOURCES.md))
- [ ] JSON Resume file import
- [ ] GitHub public profile/project import
- [ ] Europass JSON/XML import
- [ ] LinkedIn user-export ZIP/CSV/PDF-assisted import
- [x] LinkedIn Member Data Portability OAuth server and preview UI for the app owner's approved self-serve flow
- [x] Netmask/DirectAdmin-compatible PHP OAuth adapter
- [ ] Obtain approved third-party LinkedIn portability access for importing arbitrary members
- [ ] Import/export of JSON document backups
- [ ] DOCX export
- [ ] Optional cloud synchronization
- [ ] Sharing and collaboration
- [ ] More end-to-end tests

### Privacy and production readiness

- [ ] Add a complete privacy notice with operator, purpose, storage, retention, recipient, transfer, rights, and contact information
- [ ] Make editing session-only by default and require opt-in for persistent `localStorage`
- [ ] Add persistent-storage expiry and a prominent “do not save on this device” mode
- [ ] Document hosting, logs, cache, CDN, and subprocessor behavior
- [ ] Establish CSP, security headers, dependency security review, and incident process
- [ ] Screen local/import architecture for DPIA requirements before production scale
- [ ] Perform source-specific platform terms review before enabling each importer

### Code maintenance

- [ ] Move shared CV types and update helpers into a dedicated model module
- [ ] Normalize CSS selectors and shared design tokens
- [ ] Add integration tests for complete editing and persistence flows
