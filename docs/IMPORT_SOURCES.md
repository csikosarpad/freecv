# CV import source strategy

## Scope and constraints

The application currently stores CV content and preferences only in the user's browser. It has no login, user database, backend, or authenticated account storage.

Legal scope, current-state risks, and implementation readiness are assessed in [LEGAL_PRIVACY_RISK_REVIEW.md](LEGAL_PRIVACY_RISK_REVIEW.md).

Import features must therefore use one of these paths:

1. **Local file import:** the user explicitly selects an export file and it is processed in the browser.
2. **Public, unauthenticated data retrieval:** only publicly available data may be fetched, and the user must first see and approve the resulting preview.
3. **Manual paste/import:** the user supplies copied text or a downloaded PDF.
4. **Authenticated integrations:** future work only, after a separate consent, OAuth, secrets, backend, and privacy review.

The following activities are not acceptable:

- Asking for a LinkedIn password or other platform credentials.
- Reading, copying, or storing platform session cookies.
- Automated scraping, bot detection bypass, CAPTCHA bypass, or ignoring access restrictions.
- Importing data without showing the detected fields and receiving confirmation.
- Uploading CV files to a third-party service by default.
- Silently retaining raw import files after processing.

## Mapping goal

Each importer should convert source-specific data to a common preview model before modifying the CV:

```text
ImportCandidate
├── header
├── personal details
├── experience
├── education
├── projects
├── publications
├── certificates
├── skills
├── links
└── warnings
```

After parsing:

1. show detected and skipped fields;
2. let the user select individual items;
3. map selected items to `CVData`;
4. show a confirmation and merge strategy;
5. update `cv-data` only after final confirmation;
6. support undo immediately after the import.

## Recommended first implementations

### 1. JSON Resume

**Priority:** highest

**Reason:** JSON Resume uses a documented, machine-readable CV schema, making deterministic validation and mapping practical.

**Suggested input:** local `resume.json`

**Mapped fields:** name, label, contact data, summary, work history, education, projects, skills, certificates, awards, and profiles.

**Implementation notes:**

- Validate the root object and supported versions.
- Accept only supported fields; report unknown fields without dropping the whole file.
- Convert dates and multiline text without changing source values.
- Merge profile URLs into links.
- Keep the original file in memory only while the import dialog is open.

### 2. Europass

**Priority:** high

**Reason:** Europass is relevant in the European market and may provide structured export formats.

**Suggested input:** user-downloaded JSON or XML Europass document

**Mapped fields:** personal information, employment, education, language skills, skills, achievements, and certificates.

**Implementation notes:**

- Treat XML as untrusted input.
- Disable external entities and network resolution.
- Keep schema/version-specific parsers isolated.
- Verify the current Europass export format before implementation.
- Map language proficiency and occupation metadata separately from general skills.

### 3. LinkedIn user export

**Priority:** high

**Reason:** LinkedIn can provide a broad professional history in a user-requested data export.

**Suggested input:** ZIP archive or supported PDF/profile export selected by the user

**Mapped fields:** profile details, experience, education, skills, positions, and links when present in the export.

**Implementation notes:**

- Process ZIP files locally.
- Reject encrypted, oversized, or excessive archives.
- Limit extraction depth, file count, and decompressed size to prevent archive bombs.
- Do not interpret spreadsheets as executable content.
- Use CSV headers to detect export variants rather than relying on fixed row or column positions.
- PDF import is less deterministic and should be labeled as assisted/manual parsing.
- Verify LinkedIn's current export contents and terms before implementing a specific parser.

### LinkedIn Member Data Portability API

**Status in this branch:** implemented as an OAuth-based optional import adapter.

The EU/EEA/Switzerland Member Data Portability product uses the `r_dma_portability_self_serve` scope for a member's own data and the Snapshot API. This requires:

1. a LinkedIn developer application;
2. the Member Data Portability (Member) product;
3. an approved HTTPS redirect URL;
4. a server-held client secret;
5. member consent on LinkedIn.

The redirect URL must be exact, absolute, and HTTPS. During local testing, expose both the app and callback through an HTTPS development tunnel; LinkedIn must not receive a localhost callback.

The regular “Sign in with LinkedIn” OIDC product is not enough for experience, education, skills, or projects. It provides lite identity fields only.

The implementation:

- requests only the CV-relevant snapshot domains;
- keeps OAuth state in an HttpOnly cookie;
- keeps the client secret and access token outside the browser;
- stores the resulting preview in server memory for five minutes;
- consumes the preview once;
- requires item selection before changing `CVData`;
- imports in a single undoable update.
- distinguishes an asynchronous `pending` snapshot from a completed import.

Two server adapters are included:

- `server/index.mjs` for Node hosting/local development, with short-lived in-memory previews.
- `public/api/linkedin.php` for DirectAdmin/shared PHP hosting, with short-lived HTTP-only PHP-session previews.

For Netmask/DirectAdmin deployment, upload the contents of `dist` to the `/freecv` web directory and upload `.env` beside `index.html`. Verify that Apache rewrite rules and PHP 8 are enabled. The included `.htaccess` blocks direct `.env` requests and routes `/freecv/api/linkedin/*` to PHP.

For a product intended to import arbitrary members' LinkedIn data, LinkedIn's self-serve scope may be insufficient; approved third-party Member Data Portability access and a separate legal/terms review are required.

### 4. GitHub public profile

**Priority:** high for technical users

**Reason:** public repositories, languages, contribution activity, and profile README content can improve project and skill entries.

**Suggested input:** public GitHub username or profile URL

**Mapped fields:** profile bio and website, selected repositories, descriptions, topics, primary languages, and profile links.

**Implementation notes:**

- Use GitHub's public API.
- Respect CORS, rate limits, pagination, and GitHub API/terms changes.
- Do not request repository contents, private repositories, or account tokens by default.
- Let the user select repositories instead of importing all public repositories.
- Contribution charts and language percentages require separate product interpretation; they should not automatically become proficiency values.
- A token-based option is a later feature and must not be stored in `localStorage`.

## Other source candidates

### General professional networks

| Source | Intended use | Likely method | Required checks |
| --- | --- | --- | --- |
| Xing | Experience, education, skills | User-requested export or manual PDF/text; no scraping | Current export support, regional terms, format stability |
| Viadeo | Experience and profile data | User-requested export or manual import | Current export availability and terms |
| Polywork | Projects, collaborations, skills | Export or public profile URL if a permitted API exists | Service status, ownership, public data policy |
| Read.cv | Design/development portfolio and structured CV data | Existing user export only; do not rely on live service availability | Confirm service and historical export availability |

### Developer and designer platforms

| Source | Intended use | Likely method | Required checks |
| --- | --- | --- | --- |
| GitLab | Repositories and projects | Public API or project export selected by user | Instance differences, API scopes, rate limits |
| Stack Overflow | Technical topics and reputation evidence | Public API using profile/user ID | Profile data meaning, attribution, API quota |
| Behance | Creative projects | Public portfolio URL or officially supported API/export | Adobe policies and API availability |
| Dribbble | Design projects and tools | Public portfolio data where permitted | API/auth requirements and terms |
| Wellfound | Startup experience and skills | User export/manual import | Current product/export support and permissions |

### Research and education

| Source | Intended use | Likely method | Required checks |
| --- | --- | --- | --- |
| ORCID | Publications, affiliations, identifiers | Public ORCID API after permission scope review | Public/private field rules, current API scopes |
| Google Scholar | Publications and citations | Manual BibTeX/structured copy only unless an approved export exists | No scraping; ambiguous profile ownership |
| ResearchGate | Publications and profile information | User-supplied export/manual import | Export and automated access policy |
| Credly | Badges and certifications | Official verification URL, share URL, or permitted public data | Badge privacy and verification API conditions |
| Accredible | Certificates and credentials | Certificate URL or official integration | Verification endpoint and user consent |

### Regional job portals and standards

| Source | Intended use | Likely method | Required checks |
| --- | --- | --- | --- |
| Profession.hu | Saved professional profile | User download or manual copy/paste | No public import API should be assumed |
| CVonline.hu | CV and employment profile | User download or manual copy/paste | Export format and service terms |
| No Fluff Jobs | Candidate profile and skills | User download or manual copy/paste | Export/API availability |
| Europass | Structured full CV | JSON/XML file import | Current schema and XML security |
| JSON Resume | Portable full CV | Local JSON validation and mapping | Supported schema version |

## Privacy and security requirements

### Shared-device workflow

Users may edit a CV on a public computer or an internet cafe. The import UI must:

- warn before opening a personal file;
- keep parsing local to the browser;
- avoid uploading raw files unless a future backend flow is explicitly designed and approved;
- provide a clear **Cancel and discard imported file** action;
- not log imported field values;
- remind the user to delete the downloaded PDF from the shared device;
- keep the existing “I am done — erase my data” purge action visible after import.

### Untrusted file handling

- Validate MIME type and extension, but do not trust either.
- Limit file size before reading the complete file.
- Limit ZIP entries and decompressed size.
- Parse JSON with strict structural limits.
- Reject XML external entities, DTDs, and network references.
- Sanitize imported rich text using the same allowlist as the CV editor.
- Normalize URLs and accept only safe schemes such as `https:` and `http:`.
- Never evaluate JavaScript or insert imported HTML unsanitized.

### Authentication

No OAuth or token integration should be added to the current browser-only model until a separate design establishes:

- consent screens and scopes;
- token lifetime and revocation;
- backend secret storage;
- account/session ownership;
- audit and deletion behavior;
- a production privacy notice.

## Product flow

1. User selects **Import data**.
2. User chooses a source type:
   - JSON Resume
   - Europass JSON/XML
   - LinkedIn ZIP/PDF
   - GitHub public profile
   - Paste/manual
3. User sees a privacy notice for the selected method.
4. Parser validates and processes the source locally.
5. Preview shows mapped CV fields and ignored or failed fields.
6. User selects entries and chooses replace, merge, or append behavior.
7. User confirms the import.
8. `CVData` is updated in one undoable operation.
9. User can immediately purge all data with the existing erase flow.

## Delivery phases

### Phase 1: local structured imports

- Common `ImportCandidate` types
- File selection and privacy dialog
- JSON Resume parser
- Import preview and field selection
- Replace/merge behavior
- Tests for malformed, oversized, and partially valid files

### Phase 2: public developer profile

- GitHub public API client
- Rate-limit and empty-state handling
- Repository and language preview
- Opt-in skill/project conversion

### Phase 3: European and LinkedIn exports

- Europass XML/JSON parsers
- LinkedIn ZIP/CSV parser
- Archive limits and parser diagnostics
- Optional assisted PDF extraction without third-party upload

### Phase 4: additional integrations

- GitLab, Stack Overflow, ORCID
- Certification link verification
- Authenticated APIs only after a separate privacy/backend design

## Verification rule

Platform availability, export formats, public APIs, rate limits, and terms can change. Before implementing an importer, verify the platform's current official documentation and record:

- reviewed date;
- source format/version;
- data fields available;
- user permissions required;
- known missing fields;
- terms or rate limits affecting the integration.
