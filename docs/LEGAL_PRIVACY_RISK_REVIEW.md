# Legal, privacy, and feasibility review

**Review date:** 2026-11-28  
**Scope:** current browser-only CV editor and the import directions documented in [IMPORT_SOURCES.md](IMPORT_SOURCES.md)

This is a technical product risk assessment, not legal advice. Applicability depends on the operator, hosting model, users, jurisdictions, and actual data flows. Before public production use, the final architecture and notices should be reviewed by a qualified EU/Hungarian privacy professional.

## Executive conclusion

The current browser-local design is feasible for a privacy-conscious MVP because CV data is not sent to an application backend. It is **not automatically GDPR-compliant**, and the default persistent `localStorage` behavior remains a high risk on shared devices.

Recommended readiness by feature:

| Feature | Feasibility | Risk | Decision |
| --- | --- | --- | --- |
| Manual CV editing in the browser | Feasible now | Medium | Keep, but add a persistent/save-mode choice and complete privacy notice |
| Local JSON Resume/Europass import | Feasible | Medium | Recommended first |
| Local LinkedIn ZIP/CSV import | Feasible with substantial validation | High | Stage after file-security controls and legal/format review |
| LinkedIn PDF-assisted parsing | Feasible but unreliable | High | Optional, manual-review workflow only |
| GitHub public profile API import | Feasible | Medium-High | Add source notice, rate limits, no token storage, field preview |
| OAuth social/network integrations | Not ready in the current architecture | High | Requires backend, token/security model, and processor/transfer assessment |
| Cloud sync or multi-user accounts | Not ready in the current architecture | High | Defer until a complete privacy, security, retention, and access-control design exists |
| Automated ranking, recommendation, or inferred skills | Not part of the current product | High | Defer; may introduce transparency, fairness, profiling, and AI-specific obligations |

## Current data-flow assessment

### Data that may be present

The CV can contain:

- identity and contact details;
- employment and education history;
- project and publication information;
- links to profiles;
- skills and professional opinions;
- potentially special-category data, for example health, religion, trade-union membership, political views, ethnicity, or sexual orientation if the user voluntarily includes it;
- information about third parties, such as managers, clients, colleagues, or references.

A CV therefore must be treated as personal data, not as harmless profile text.

### Current positive controls

- CV content is held and edited in the browser.
- The current application has no login, backend database, analytics dependency, or automatic third-party CV upload.
- A user can remove all six application storage keys.
- Pending debounced saves are cancelled during the erase flow.
- Rich-text data is limited to an allowlist during editing and paste.
- Print/PDF generation uses the browser and does not send content to a PDF service.
- Import documentation explicitly prohibits credential, cookie, and scraping-based access.

### Current gaps

1. **Persistent storage is enabled by default.**  
   CV data remains in `localStorage` after the tab closes and is readable by same-origin scripts and by another person using the browser profile.

2. **No complete privacy notice is present.**  
   The safe-use modal explains shared-device risk, but a production privacy notice must cover the controller, purposes, storage, recipients, retention, rights, and contact information.

3. **No explicit save-mode selection exists.**  
   The product should distinguish session-only editing, deliberate persistent local saving, and local file export.

4. **No verified Content Security Policy or security headers are documented.**  
   A same-origin script compromise could read `localStorage`; CSP, dependency review, and trusted hosting configuration are important mitigations.

5. **Browser storage is not encrypted by this application.**  
   Device/browser protections may help, but the application must not describe `localStorage` as encrypted or protected by an account.

6. **The downloaded PDF is outside application control.**  
   It may remain in browser downloads, cloud synchronization folders, email, or a shared computer.

7. **No import parser controls exist yet.**  
   File size, archive expansion, unsupported schema, URL scheme, and parser failure handling must be implemented before enabling imports.

8. **Hosting and operations are not documented.**  
   Hosting logs, caches, error telemetry, reverse proxies, CDN behavior, and third-party requests may affect the privacy notice and processor/transfers analysis.

## Main legal rules

### 1. GDPR / EU 2016/679

Official text: [Regulation (EU) 2016/679](https://eur-lex.europa.eu/eli/reg/2016/679/oj)

Relevant principles and duties:

- **Article 5:** purpose limitation, data minimisation, accuracy, storage limitation, integrity, confidentiality, and accountability.
- **Article 6:** identify and document a lawful basis for each processing purpose. Local convenience is not automatically a substitute for a lawful basis analysis.
- **Article 7:** when consent is used, it must be demonstrable, specific, informed, and withdrawable.
- **Article 9:** special-category data requires an additional lawful condition. CV text may accidentally contain such data.
- **Articles 12–14:** transparent information must be provided at collection; importing from a third party can also trigger source and indirect-collection duties.
- **Articles 15–22:** access, rectification, erasure, portability, objection, and restrictions on automated decisions must be supported by the operating model.
- **Article 25:** privacy by design and by default. Persistent local storage by default on shared devices conflicts with the intent of the safest defaults principle.
- **Articles 26 and 28:** joint-controller or processor arrangements may be needed for hosted services, integrations, or vendors.
- **Article 30:** processing records may be required, subject to applicable thresholds and context.
- **Article 32:** implement security appropriate to the risk, including resilience, confidentiality, integrity, and restoration.
- **Articles 33–34:** define breach escalation and notification analysis before a production incident.
- **Article 35:** consider a Data Protection Impact Assessment for large-scale, systematic, or high-risk processing, particularly if combining several profile imports or special-category data.
- **Articles 44–49:** assess third-country transfers for hosting, APIs, analytics, OAuth, or CDN usage.

### 2. EU electronic communications storage rules

Official directive: [Directive 2002/58/EC (ePrivacy Directive)](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02002L0058)

Article 5(3) is relevant when terminal storage or access to already-stored information occurs, including browser storage, unless a narrowly applicable necessity exemption is met. Because CV persistence is useful beyond the basic requested page rendering, a production review should determine whether prior, clear consent or a strictly necessary characterization applies.

Recommended product approach: use a session-only mode as the privacy-preserving default and ask for explicit opt-in before persistent `localStorage`.

### 3. Hungarian law

The Hungarian framework includes:

- [2011. évi CXII. törvény az információs önrendelkezési jogról és az információszabadságról (Infotv.)](https://njt.hu/jogszabaly/2011-112-00-00)
- [Nemzeti Adatvédelmi és Információszabadság Hatóság (NAIH)](https://naih.hu/)

The applicable law may change and may depend on establishment, target market, and the actual controller. A Hungarian-language notice and complaint/contact information should be available for Hungarian users.

### 4. Platform, API, and source-data obligations

The GDPR permissions of the user do not override the source platform's contract, technical access rules, or copyright/database restrictions.

For each import source, verify:

- whether the export is intended for personal portability;
- whether automated API use permits the planned fields and use;
- developer/API terms, rate limits, and attribution requirements;
- requirements for deletion of cached results;
- whether public data includes third-party personal data;
- whether a platform's OAuth permission exposes more fields than are necessary.

For LinkedIn specifically, do not assume availability of all profile fields through an API. Prefer a user-requested export and follow current LinkedIn terms. Do not scrape, automate normal browser sessions, or request credentials/cookies.

### 5. Other rules to assess before expansion

Depending on the launch model:

- employment/non-discrimination rules when CV data is used by recruiters rather than only by the CV owner;
- consumer transparency and unfair-commercial-practice rules;
- EU accessibility requirements for the relevant operator/service;
- intellectual-property and database rights for imported portfolios and publications;
- California or other non-EU privacy laws if the product establishes a relevant market or meets local thresholds;
- AI-specific obligations only if recommendation, scoring, inference, or AI-generated content is introduced.

## Risk register for the current application

| Risk | Likelihood | Impact | Current state | Required treatment |
| --- | --- | --- | --- | --- |
| Another user reads CV data on a shared browser | High on public/shared devices | High | Safe-use modal and purge exist, but persistence is default | Session-only default or prominent opt-in; automatic expiry; “do not save here” mode |
| Same-origin XSS reads CV `localStorage` | Low-Medium, dependent on future dependencies | Critical | Sanitizer exists, but no documented CSP/security-header baseline | Strict CSP; dependency/code review; safe-link policy; security tests |
| Data remains in browser after use | Medium | High | Purge is available | Expiry timer, startup privacy reminder, close-tab or session mode |
| Downloaded PDF remains on device | High on shared devices | High | User warning exists | Clear post-print warning and simple deletion checklist |
| Incorrect import overwrites CV data | Medium | Medium-High | Not yet implemented | Preview, diff, selection, undoable single transaction |
| Malicious ZIP/XML/JSON exhausts resources or executes content | Medium | High | Not yet implemented | File/entry/size/time limits, XML hardening, schema validation, tests |
| Imported personal data of third parties is retained | Medium | Medium-High | Not yet implemented | Field minimisation and explicit confirmation; exclude unrelated contacts/references by default |
| GitHub API discloses IP/profile lookup to a third party | Certain for that request | Medium | Not yet implemented | Just-in-time source notice, no hidden calls, optional public API mode |
| OAuth tokens stored in `localStorage` | High if naively implemented | Critical | No OAuth exists | Prohibit; backend token vault/session design required |
| Cloud provider receives CV data without documented role/transfer basis | High if cloud is added | High | Cloud does not exist | DPA, transfer assessment, deletion SLA, regional design |
| Special-category information appears in CV text | Medium | High | No categorisation | Warning to avoid sensitive data; no inference or classification; DPIA before scale |
| User cannot exercise rights after no-login/local-only use | Low locally because they can edit/delete | Medium if backend expands | Erase/export are local | Keep export/erase; for future account processing add a rights workflow |

## Required legal/technical deliverables before public production

### Minimum launch package

- Published privacy notice with operator identity and contact details.
- Data inventory and data-flow diagram.
- Clear purpose and retention statements for session and persistent modes.
- Consent/necessity decision for persistent browser storage.
- Session-only default on shared-device warning.
- A documented controller/processor analysis.
- Hosting vendor and subprocessor list, including location.
- Security controls: TLS, CSP, dependency review, and incident process.
- Data deletion and export verification tests.
- User guidance for downloaded PDFs and imported files.

### Before enabling imports

- Source-by-source terms and format review with review date.
- File limits and parser hardening.
- Preview, field selection, and destructive-change confirmation.
- Explicit statement whether processing is local or network-based.
- No credential, cookie, or token request.
- Source-specific data minimisation.
- No raw file retention after selection is cancelled.
- Sanitization and safe URL handling.
- DPIA screening for LinkedIn and multi-source aggregation.

### Before OAuth, cloud sync, or accounts

- Architecture and threat model.
- Login and account recovery.
- Backend secure token storage.
- Encryption in transit and at rest.
- Access control and auditability.
- Retention/deletion workflow.
- Processor agreements and international transfer review.
- Incident response and breach-notification process.
- Reassess the need for a DPO and DPIA.

## Feasibility roadmap

### Feasible immediately

- Improve local-only privacy controls.
- Add session-only mode.
- Add explicit local persistence opt-in.
- Add privacy notice and privacy contact configuration.
- Add local JSON Resume import after schema validation and preview.

### Feasible with targeted engineering and legal review

- Europass JSON and XML import.
- LinkedIn user-export archive parsing.
- GitHub public API import.
- Portable CV backup import/export.

### Not recommended until the operating model changes

- OAuth login to professional networks.
- Credential/token storage.
- Scraping portals without public export/API permission.
- Automatic cloud backup.
- AI ranking or skill inference.
- Automated employment decisions.

## Final feasibility assessment

For the requested browser-only editor, the safest and most realistic path is:

1. session-only editing by default;
2. local persistence only after explicit user choice;
3. privacy notice plus complete purge and expiry controls;
4. local JSON Resume, Europass, and LinkedIn export imports with preview;
5. public GitHub import only after a clear network disclosure;
6. authenticated platform integrations only after adding a backend and completing the required legal/security work.

This can be implemented incrementally without storing user accounts or CV data on a server.
