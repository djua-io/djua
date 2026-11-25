# Djúa backend implementation plan

Planning date: 11 November 2026. Updated with the confirmed organization hierarchy and first-release sign-in choice. Status: architecture and delivery backlog; no backend service has been created by this document.

## 1. Product outcome and assumptions

Replace browser-only records with authenticated, shared data and client-specific configuration while preserving the current screens and workflows. The backend is Spring Boot with PostgreSQL. The current React/Vite frontend remains the UI.

Confirmed product decisions:

- Orange is one organization; Itel and Sun King can be separate organizations. Each organization contains shops. Each shop has its own administrator, salespeople and technicians. Business records and customization are isolated by organization and owned by the appropriate shop.
- First-release users sign in with email and password. SSO is a possible later extension, not a dependency for the first release.
- Hosting is not decided. Keep the application portable across managed cloud and Orange-hosted infrastructure.

The existing organization-administrator role remains the proposed central management role above shop administration. Its exact action permissions still need agreement. The data hierarchy is:

```text
Organization (Orange / Itel / Sun King)
  Organization administrator(s): central management
  Shops
    Shop administrator(s)
    Salespeople
    Technicians
    Shop-owned customers, sizing sessions, quotes, installations and work
```

Organization administrators oversee only their own organization. Customer site geography and technician service zones are independent of the owning shop. Do not assign business ownership by matching a commune name. A reassignment across shops in the same organization must be an explicit authorized, audited operation; it must not rewrite the original commercial provenance. Cross-organization reassignment is not an ordinary editing operation.

Remaining working assumptions:
- The initial release is online-first. Persisted offline edits and automatic conflict reconciliation are a separate scope decision, especially for field technicians.
- No payment collection, lending decision, inventory reservation, fleet administration UI or AI diagnosis is implied. The current payment choice describes quote terms. The removed Boîtiers settings section stays removed; internal device associations can support future monitoring.

## 2. Application and infrastructure

Start with a modular monolith: one deployable Spring Boot application, with explicit module APIs and database transactions. Spring Modulith can verify module dependencies and test modules independently. Avoid cross-module JPA entity navigation; use identifiers, module services and events.

Proposed baseline: Java 21 LTS, a supported Spring Boot 4.x release, Maven Wrapper, PostgreSQL 18 (or 17 if required by the hosting platform). Pin compatible patch versions and dependencies at scaffolding time. The official documentation checked for this plan lists Boot 4.1.2 as stable and Java 21 is within its supported range; this is not a commitment to an unverified future patch.

| Component | Purpose |
| --- | --- |
| Spring Web MVC + Bean Validation | REST endpoints and validated request DTOs |
| Spring Security | Email/password authentication, server-managed sessions and authorization |
| Spring Data JPA | Transactional business records; explicit SQL projections for reports |
| Flyway | Reviewed, versioned database migrations; Hibernate validates rather than mutates production schemas |
| PostgreSQL | Records, configuration versions, document counters, durable work queue/outbox |
| Object storage with an S3-compatible API | Private images, evidence and generated documents; database stores metadata and keys |
| OpenAPI contract + generated TypeScript types | Shared frontend/backend request, response and error contracts |
| Actuator + structured logs + metrics | Health, operational visibility and request correlation |
| JUnit + Testcontainers PostgreSQL | Domain, transaction, authorization and database integration tests |
| Docker Compose | Local API, PostgreSQL, development mail capture and development object storage |

Do not require Redis, Kafka, a service mesh or Kubernetes for the first release. Run durable jobs against PostgreSQL with explicit leasing and retries. Introduce additional infrastructure only when measured load or hosting requirements justify it.

Production should serve the React application and `/api` through the same HTTPS origin/reverse proxy. Prefer server-managed login sessions with Secure, HttpOnly cookies and CSRF protection for browser mutations. Avoid storing long-lived authentication tokens in localStorage. If mobile or device APIs arrive, give them separate token-based authentication flows and scopes.

Email/password login uses Spring Security's PasswordEncoder with a salted adaptive one-way hash and an explicitly selected, benchmarked encoding policy (for example Argon2id). Never store plaintext or reversibly encrypted passwords. Use rate limits, generic login/recovery responses, session rotation on login, logout and session revocation. Store only hashed, short-lived, single-use invitation/reset tokens. Password reset and account activation require verified email ownership through transactional email; use mail capture locally. Disable public self-registration initially: administrators invite users within an authorized organization/shop scope and users set their own passwords. An administrator never reads a user's password. Protect the last active organization administrator and privileged role grants.

Prefer PostgreSQL-backed sessions (Spring Session JDBC) when multiple API instances are enabled, so session validity does not depend on one process. Membership changes and suspension revoke affected access; organization/role context comes from verified server-side membership. Keep identity separate from organization/shop assignments so later SSO can link to an existing account rather than duplicate business ownership.

The GitHub Pages demo can remain a demo. GitHub Pages cannot host Spring Boot or PostgreSQL; an authenticated production frontend should move to the production hosting arrangement. Separate-origin hosting would require an explicit CORS, cookie, CSRF and browser compatibility design.

## 3. Business modules and data ownership

| Module | Owns | Current frontend starting point |
| --- | --- | --- |
| identity-access | Email/password accounts, sessions, organization memberships, shop roles, invitations and recovery | Workspace profile and report-access rules |
| organization | Organization identity, shops, territory reference data and team membership | Settings directory and shop-directory |
| configuration | Validated policy revisions, effective preferences, audit and import/export | domain/settings.ts and settings repositories |
| customers | Customer identity, contact channels, structured addresses | Sizing customer context and commissioning addresses |
| catalog | Products, tenant prices, product revisions and import batches | Catalogue and CSV validation |
| sizing | Energy requirements, calculation inputs, algorithm version and recommendations | domain/sizing.ts and recommendation feature |
| quotes | Drafts, line items, financial calculations, commercial versions, acceptance and numbering | configured-quotes.ts, quote lifecycle rules |
| commissioning | One dossier per accepted quote, appointment, installer, completion | domain/commissioning.ts |
| installations | Installed asset, commercial origin, location and commissioning handoff | Commissioned installation registry and parc views |
| monitoring | Authenticated ingestion, measurements, freshness, incidents and detection versions | Demo monitoring incidents and threshold simulator |
| interventions | Qualification, assignment, planning, cause, solution and verified closure | domain/interventions.ts and detail page |
| communications | Contact reminders, notification inbox, delivery attempts and digest jobs | Contact repository and local notification center |
| documents | Template versions, rendered files and immutable export manifests | QuoteDetails and ConfiguredDocumentExport |
| reporting | Authorized projections, cohorts, comparisons and export jobs | domain/reports.ts and report-access.ts |

Each module can have `api`, `application`, `domain` and `infrastructure` packages when its size warrants them. Keep domain rules independent of HTTP and persistence. Events notify downstream modules; do not make core transactional integrity depend on an external messaging service being available.

## 4. Organization isolation and permissions

Use stable UUID primary keys and a separate human-readable reference such as `OE-2026-00847`. Renaming a shop or changing numbering never changes record identity.

All tenant-owned tables contain `organization_id`. Foreign keys between tenant-owned records include organization identity, preventing cross-tenant associations. Each authenticated request resolves a real membership; a supplied organization or shop ID is never proof of authorization. Organization switching, if supported, must revalidate membership.

| Role | Proposed data scope | Configuration scope |
| --- | --- | --- |
| Organization administrator | All authorized organization records, network comparisons and exports | Organization rules and membership administration |
| Shop administrator (shop manager) | Own shop and its team; additional shops only through explicit grants | Shop contact/team administration within granted rights; organization policy read-only |
| Sales representative | Assigned portfolio within authorized shops | Own account; commercial actions allowed by explicit permissions |
| Technician | Assigned work and the customer/installation details needed to perform it | Own account; permitted field actions |
| Read-only | Explicitly granted organization/shop scope | Personal preferences only; no business mutations |

Bind sales and technician roles to a shop membership, not just a global role flag. Start with one home shop per staff member; multi-shop staffing is an explicit grant if later required, not automatic visibility. Use organization memberships for central administrators and shop memberships for shop administrators/staff. Supporting multiple administrators is a resilience choice; whether staff may belong to multiple shops remains open. Central administrators can filter by owning shop/city/province without crossing organizations. The optional read-only role is an additional capability, not a replacement for the confirmed hierarchy. Platform operators may provision organizations, but provisioning does not automatically authorize reading their customers or commercial data.

These are starting policies, not a claim that the current role simulator provides authentication. Define capabilities such as `quote.accept`, `commissioning.plan`, `commissioning.complete`, `intervention.assign`, `intervention.close` and `configuration.publish`. The current demo lets every profile open operational modules; viewing a menu must remain distinct from the authority to modify any record. Confirm who can accept quotes, complete commissioning and verify ticket closure before implementation.

Scope is applied before list filters, directory options, counts, dashboards, charts, downloads and background exports. A user's revoked membership invalidates sessions/access and is rechecked when downloading generated files.

Add PostgreSQL row-level security as a second tenant boundary on business tables. Use a non-owner, non-superuser application role without BYPASSRLS; migrations use a separate role. Set tenant context transaction-locally after authentication, deny absent context, and test connection-pool reuse. Database owners normally bypass RLS, so owner credentials must not be used by the API. Background jobs establish the tenant context for each job. RLS complements application permissions; it does not express the entire shop/portfolio model by itself.

## 5. PostgreSQL model

Use relational columns for identity, ownership, status, money, dates and queryable relationships. Use validated, schema-versioned JSONB for policy payloads and frozen document/calculation snapshots. Do not store the entire browser workspace as one mutable JSON object.

| Area | Initial tables and important constraints |
| --- | --- |
| Access | organizations, users, password_credentials, sessions, memberships, role_grants, membership_shops, invitations, password_reset_tokens; unique normalized login email, organization membership and shop-role grants; credential material accessible only through authentication infrastructure |
| Shops and team | shops, territories, technician_profiles, technician_skills, technician_zones, availability; unique shop code within organization |
| Settings | configuration_versions, configuration_heads, user_preferences, audit_events; immutable published versions and optimistic version on heads |
| Customers | customers, customer_contacts, addresses; contact validation and no guessed street/GPS from free text |
| Catalog/sizing | products, product_price_versions, catalog_imports, sizing_sessions, sizing_items, recommendation_versions |
| Commercial | quotes, quote_items, quote_versions, quote_acceptances, document_counters; unique organization/reference, exactly one accepted commercial version |
| Operations | commissioning_dossiers, appointments, completion_records, installations, technician_assignments; unique organization/quote dossier and unique commissioning/installation handoff |
| Monitoring | installation_device_associations, telemetry_readings, installation_latest_readings, incidents, detection_runs; provenance and deduplicated ingestion key |
| Tickets | intervention_tickets, ticket_events, evidence_links; unique open incident category per installation under the current duplicate rule |
| Communication/files | contact_reminders, notifications, notification_recipients, delivery_attempts, document_templates, template_versions, document_files, upload_files |
| Reliability | outbox_events, job_runs, idempotency_requests, migration_batches, legacy_id_mappings |

Money: Java BigDecimal and PostgreSQL NUMERIC, with explicit currency and currency-specific rounding. Store conversion rate/source/date when producing another currency. Monetary JSON values use decimal strings. Physical measurements carry units and observation timestamps; distinguish missing data from zero.

Times: store events as UTC `timestamptz`; appointments carry a local date, slot and IANA timezone. Use organization timezone initially, snapshot it on appointments, and preserve old appointments when defaults change. Confirm whether shops in different timezones need individual calendars. Track created/updated actor IDs and optimistic `version` fields on mutable aggregates.

Telemetry volume must be established before final physical design: devices × messages/day × retention. Partition by observation time when justified, index installation/time, keep latest readings separately and aggregate older data. PostGIS and a time-series extension are optional decisions based on required geographic queries and measured volume, not initial dependencies.

## 6. Client customization that actually applies

Configuration sections remain recognizable: organization, access, shops/teams, sizing, quotes/documents, commissioning, monitoring, interventions, notifications, reports, integrations and personal account. Do not restore a Boîtiers management page.

Separate platform invariants from configurable policy:

- Invariants: tenant isolation; one dossier per accepted quote; explicit completion; quote financial integrity; required resolution/closure facts; issued-number uniqueness. A client cannot disable these using settings.
- Tenant policies: sizing assumptions; payment modes and default duration; tax/fees; document content; numbering; working days/slots; grace days; assignment limits; notification preferences and monitoring thresholds.
- Personal preferences: display formats, units and subscriptions. Organization rules still bound available actions.
- Secrets: provider credentials stay in a secret manager/encrypted server-side store with audited rotation, never in configuration JSON exports or browser storage.

Use draft → validate → publish for organization policies. Publishing atomically creates immutable section revisions and advances their heads using expected versions. Record author, time and changed paths; keep sensitive values out of general audit output. A rollback publishes a new revision referencing an earlier one rather than deleting history.

Existing frontend saves multiple sections together: provide an atomic configuration change-set operation with expected versions per changed section. Save personal preferences through a separate endpoint; the UI must clearly report their separate outcome. Return a preview/diff for imports; preserve unknown historical fields only in migration metadata, not as active settings.

New sizing calculations and quotes retain the algorithm, catalog price, policy and template revisions that produced them. Finalization freezes the commercial document. Acceptance records the accepted version, author and time; it does not recompute amounts from today's defaults. Published template changes apply to future document versions. Accepted-quote corrections require a deliberate revision/amendment workflow rather than silent editing.

Operational policy timing must be explicit: appointment slots/timezone stay frozen on an existing appointment; assignment capacity is checked at assignment time; a detection run retains its threshold revision. Decide and document whether grace/SLA changes apply prospectively or recalculate open records; do not leave that choice implicit.

## 7. Workflow transactions and concurrency

1. Server calculates a sizing recommendation from validated requirements and published assumptions. Client calculations are previews; the server validates the authoritative quote calculation.
2. Finalize a quote transactionally: validate lines and amounts, reserve a unique reference with a locked counter/atomic increment, save immutable version and document-generation outbox event. Never allocate references with `MAX + 1`.
3. Accept only an eligible current quote version, recording acceptance. Sharing/delivery is a separate event; clicking a browser mail link is not delivery evidence.
4. Create commissioning only from an accepted quote. Lock/check the quote and use unique organization/quote constraint. Duplicate requests return the existing dossier. Copy accepted commercial facts and inherit owning shop/salesperson; do not derive shop from customer commune.
5. Plan with date, offered slot and eligible installer; check work calendar and appointment conflict. Serialize/check overlapping assignments in the transaction. Use row locks or exclusion constraints as appropriate, including technician capacity checks.
6. Expose commissioning as TO_PLAN, PLANNED, LATE and DONE in APIs. Persist TO_PLAN/PLANNED/DONE; derive LATE from the appointment date, timezone and chosen grace-policy semantics. A dossier scheduled today is not automatically late.
7. Complete only a planned or late dossier after an explicit confirmation command. In one transaction record completion actor/time, make the completed dossier immutable and create the installation once. Publish downstream monitoring setup after commit. No received telemetry means no monitoring measurements yet.
8. Preserve the existing intervention transition map: NEW, TO_QUALIFY, ASSIGNED, AWAITING_CONTACT, PLANNED, IN_PROGRESS, ON_HOLD, RESOLVED, CLOSED. Hold requires a reason; planning/starting requires assignment; on-site GPS/evidence follow published policy; resolution requires cause and solution; closure requires verification. Assignment checks scope, skills, zone, availability and capacity concurrently.
9. Prevent duplicate open intervention tickets using a database partial unique constraint on organization, installation and incident category where status is not CLOSED, matching today's rule. RESOLVED still counts as open for deduplication but not technician load. Revisit only if distinct simultaneous incidents within one category must be supported.
10. Mutations require expected aggregate versions; reject stale edits with a conflict response. Repeated commands use idempotency keys scoped to organization, user and operation, with a request hash. Record business change and outbox event atomically. Delivery is retried and consumers are idempotent; do not promise exactly-once external delivery.

## 8. API contract, first version

Prefix `/api/v1`. Use UUIDs in API paths; return display references and French display labels separately from stable enum codes. No direct JPA entity responses or generic arbitrary-status update endpoint.

| API group | Representative endpoints |
| --- | --- |
| Session/principal | GET /auth/csrf; POST /auth/login, /auth/logout, /auth/password-reset/request, /auth/password-reset/confirm, /auth/invitations/accept; GET /me, GET /me/permissions, PUT /me/preferences; session routes integrated with Spring Security |
| Administration | /organizations/current, /shops, /memberships, /invitations, /technicians; explicit suspend/revoke actions with safeguards |
| Configuration | GET /configuration/effective; POST /configuration/change-sets/validate; POST /configuration/change-sets/publish; GET /configuration/versions; import preview |
| Sizing/catalog | /customers, /products, POST /catalog-imports/preview, /catalog-imports/{id}/commit, /sizing-sessions, POST /sizing-sessions/{id}/calculate |
| Quotes | /quotes; GET /quotes/{id}/versions; POST /quotes/{id}/finalize, /accept, /reject, /extend, /duplicate; delivery requests and secure share resources |
| Commissioning | POST /quotes/{id}/commissioning; GET /commissioning; GET /commissioning/{id}; POST /commissioning/{id}/plan and /complete |
| Parc | GET /installations; GET /installations/{id}; GET /installations/{id}/telemetry and /incidents |
| Interventions | /interventions; /interventions/{id}/assign, /plan, /start, /hold, /resolve, /verify-closure |
| Communications/files | /contact-reminders, /notifications, /notifications/{id}/read, /uploads, /documents/{id}/download |
| Reporting | GET /reports/overview, /reports/filters, /reports/distributions, /reports/timeline; POST /report-exports; GET /report-exports/{id} |

Lists use bounded page sizes and whitelisted sort/filter fields. Return page metadata and authorized status counts; tab counts use the same non-status filters as the list. Search, totals, charts and exports share predicates. Reject filters that request an unauthorized scope rather than broadening it. Custom report definitions are data selections, not user-supplied SQL.

Use a consistent Problem Details error body with stable error code, field errors and correlation ID. Unauthorized/nonexistent-resource handling must not disclose another tenant's record. Use optimistic concurrency/ETags and meaningful 400/401/403/404/409/412/422 responses with documented semantics.

## 9. Notifications, documents and monitoring

Outbox workers handle PDF rendering, reminders, notification delivery and digests. Start with in-app notifications and one transactional email provider. Add WhatsApp/SMS when credentials, provider rules and customer permissions are agreed. Apply role/scope, active membership, personal subscriptions, quiet hours and critical bypass at enqueue/send time as appropriate. Save delivery outcomes, retry counts and provider receipt IDs. Periodic jobs use tenant timezone, unique execution keys and recoverable leases.

Evidence uploads use private object storage, content-size/type validation, safe generated keys and a quarantine/scan step before use. Do not trust extensions or client MIME. Authorize both upload attachment and download. PDFs use a validated renderer/template model; arbitrary client HTML or remote URL loading is not allowed. Secure share links are revocable, expiring and scoped to a document version.

Before real IoT work, agree the device payload/protocol, provisioning and authentication, observation units, frequency, clock tolerance and offline buffering behavior. An ingestion identity binds to its installation and tenant; payload tenant IDs are not trusted. Preserve event/receipt times, deduplicate replayed messages and distinguish manual, simulated and device data. Missing readings produce unavailable/learning states, not artificial zero values or anomalies. Baseline comparisons require an agreed minimum history and detection test data.

## 10. Frontend and existing-data migration

Keep the frontend's deliberate feature APIs and swap browser repositories for typed HTTP adapters. Do not distribute fetch calls through UI components or add new business work to legacy/DjuaApp.tsx. Keep an explicit demo mode with separate persistence; API mode must never silently fall back to demo records on a network or permission error.

Migrate in vertical slices: principal/settings → customers/catalog/sizing → quotes → commissioning/parc → interventions → reporting/communications → real monitoring. During each slice designate one authoritative write path. Browser storage may retain unsent draft data with a visible state but must not be mistaken for a successful server save.

Existing stores include djua-settings-orange-cd-v1, per-role personal preferences, djua-configured-quotes-v1, djua-commissioning-v1, djua-interventions-v1 and djua-client-contact-plans-v1, plus sizing drafts and the commissioned installation/document stores. Inventory every key before writing the importer; current JSON configuration export does not include all business records.

Chrome and Codex have independent local records. Do not merge them automatically. Export from the selected source browser, preview duplicates and invalid links, map legacy references to UUIDs, explicitly assign real organization/shop/owner, distinguish fixtures from user-created records, then import transactionally in batches with provenance and idempotency. Never trust imported roles, completion authors or tenant IDs as authenticated facts. Preserve legacy provenance separately. Reconcile counts and quote totals; retain a recovery export before switching writes. Demo identities and fabricated metrics do not become production facts.

## 11. Delivery backlog and acceptance gates

| Milestone | Deliverables | Exit gate |
| --- | --- | --- |
| 0 — Decisions and contract | Record confirmed organization → shop → shop administrator/staff hierarchy and email/password login; settle remaining permissions, hosting constraints, device volume/protocol and offline scope; initial OpenAPI and schema ADRs | Product/security owners agree behavior and deployment constraints |
| 1 — Foundation | backend/ scaffold, Maven wrapper, Compose, migrations, email/password login, account activation/recovery, session revocation, organization/shop principal, isolation, /me, health/logging and CI | Orange and Itel cannot access each other's records; one Orange shop's staff cannot access another shop without a grant; login/recovery/session tests pass; local setup reproducible |
| 2 — Administration | Organization/shops/team, invitations, versioned settings, preferences, storage and audit | A policy saved by an authorized admin is visible from a second signed-in browser; shop managers cannot publish organization policy |
| 3 — Commercial flow | Customer/sizing/catalog, authoritative finance, quote versions, numbering, templates and acceptance | Complete needs → quote → acceptance using real API; concurrent finalization cannot duplicate references; historical version unchanged after policy edits |
| 4 — Mise en service and parc | Accepted-quote creation, planning, derived lateness, explicit completion and atomic parc handoff | Concurrent create/complete produces one dossier and one installation; all four visible states match the UI |
| 5 — Interventions | Qualification, guarded transitions, assignment capacity, evidence and verified closure | Concurrent assignment respects capacity; duplicate open incident reuses ticket; unverified closure rejected |
| 6 — Reports and communications | Scoped aggregates/filters, export jobs, contact reminders, inbox/email and retries | Chart/list/export totals agree; revoked users cannot download; retry tests do not duplicate effects |
| 7 — Monitoring pilot and release | Device ingestion contract, freshness/baselines/detection, first real devices; restore/load tests and deployment runbook | No fabricated monitoring values; recovery and tenant isolation tested at expected load |

Commercial and field workflows can launch before live IoT if the product clearly shows monitoring as unavailable and supports explicit manual incident reporting. No calendar estimates are assigned until team capacity, hosting constraints and device volume are known. Email/password authentication is confirmed; SSO integration is not on the first-release critical path.

## 12. Test and operational requirements

- Port existing TypeScript business examples into Java tests, especially the 65 current checks covering ownership, financial rounding, snapshots and operational invariants. Keep the frontend tests during migration; server tests are authoritative for API mutations.
- Use real PostgreSQL integration tests for tenant RLS/pool reuse, constraints, counter locking, scheduling overlap, concurrent assignment, duplicate commands and outbox recovery.
- Exercise API/UI journeys for every role, disabled/suspended membership, read-only scope, unauthorized exports and deep links. Check permissions on every mutation, not only routes.
- Seed two organizations with at least two shops each for access tests. Verify organization-wide administrator visibility, shop administrator boundaries, salesperson portfolio boundaries, assigned technician access and forbidden cross-shop/cross-organization foreign keys. Test expired/replayed reset tokens, generic recovery responses, login throttling and revoked sessions.
- Inject a Clock for date, grace, expiry, reminder and timezone tests. Include midnight, DST where supported, leap days and policy-version changes.
- Test file rejection, spreadsheet formula escaping, signed link expiry/revocation and retry/provider failure behavior.
- Deploy separate dev/staging/production databases, credentials, buckets and identities. Include readiness/liveness, migration failure behavior, job backlog and error alerts. Never log credentials or entire contact/evidence payloads.
- Agree recovery point/recovery time, retention and data residency with the client. Enable encrypted backups and prove restoration; a backup checkbox alone is not a recovery test.

Future backend local commands to provide when scaffolding exists: `docker compose up -d`, `./mvnw spring-boot:run` (Windows `mvnw.cmd spring-boot:run`) and `./mvnw verify`. These commands are not runnable in this repository yet. Current frontend verification remains `npm run quality`; current settings route is `/parametres?section=organization`.

## 13. Decisions still needed

1. The model must support separate organizations such as Orange, Itel and Sun King, each with its own shops and shop administrators, salespeople and technicians. Confirm whether staff can have more than one shop membership and who provisions the initial organization administrator. No cross-client group administrator is assumed.
2. Email/password is confirmed for release one. Agree who can invite, approve, deactivate and grant privileged roles, password/session policy, and the transactional email provider for account activation/recovery. SSO can be considered later.
3. Cloud versus Orange infrastructure, allowed providers, data residency, operating team and expected availability/recovery targets?
4. Real roles allowed to accept quotes, complete commissioning and verify closure? Does technician closure require a second person?
5. Active users, installations, device message rate/retention and export sizes? Is offline technician editing required for release one?
6. Which policy changes affect existing open work, and which must only affect future work? Are shops allowed any bounded local overrides?
7. Quote amendment, acceptance evidence and tax/financing calculation rules approved by the client; actual collections remain out of scope unless requested.

## Primary technical references

- [Spring Boot system requirements](https://docs.spring.io/spring-boot/system-requirements.html)
- [Spring Modulith module boundaries](https://docs.spring.io/spring-modulith/reference/fundamentals.html)
- [Spring Security password storage](https://docs.spring.io/spring-security/reference/7.0/features/authentication/password-storage.html)
- [Spring Security CSRF protection](https://docs.spring.io/spring-security/reference/servlet/exploits/csrf.html)
- [PostgreSQL supported versions](https://www.postgresql.org/support/versioning/)
- [PostgreSQL row security policies and bypass behavior](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)

Technical versions and compatibility should be rechecked when creating the backend build.
