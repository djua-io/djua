# Djua frontend architecture

Djua is being migrated incrementally from a single-file demo into a feature-first frontend. Existing behaviour takes priority over directory purity: each move must preserve the currently demonstrated flow.

## Dependency direction

```text
app -> features -> domain + shared
```

- `app/` composes routing, providers, and the global shell.
- `features/` owns user-facing capabilities and their route components.
- `domain/` holds deterministic business rules and must not import React, browser APIs, HTTP clients, or CSS.
- `shared/` contains generic UI, infrastructure, styles, and helpers. It must not contain Djua-specific rules.

Features must not import another feature's internal files. Expose an intentional public API from a feature's `index.ts` only when another feature genuinely needs it.

Detail pages reuse `shared/ui/DetailCard` for card headings, content spacing, summary rows and person identities, and `DetailLayout` for the main area and 340px contextual rail. Commercial summaries and salesperson cards belong to the quotes feature's public `QuoteContextCards` API, shared by quote details and commissioning. Keep these as separate cards so the same hierarchy is maintained in every workflow.

`InterventionDetailPage` owns the dedicated intervention view at `/interventions?ticket=…`, using the same detail cards and contextual rail. The query parameter is the source of truth for ticket selection, so direct links and browser back/forward navigation remain consistent. Ticket creation stays in a drawer; existing ticket details render as the page's main content.

`QuoteDetails` is the quotes feature's public read-only document view. Quote details and commissioning consume the same component and explicit quote line items; missing documents or itemization must not fall back to another client's quote.

`shared/ui/WorkflowSummary` provides the saved-facts grid and next-step action block used by draft quote followup and planned commissioning. Each feature owns its labels, facts and transition rules; the shared component only renders the layout. `DraftQuoteFollowup` is exported from the quotes feature so legacy route composition does not duplicate the view.

## Transitional boundary

`src/app/legacy/DjuaApp.tsx` contains the pre-refactor implementation. It is intentionally isolated behind `src/app/App.tsx`; new work must not be added there when a feature folder is available. Move routes and their direct dependencies one vertical feature at a time, deleting the legacy code only after its replacement preserves the route.

`src/app/WorkspaceShell.tsx` now owns the signed-in workspace profile provider and top bar. Access session routing lives in the access feature, with module and record guards composed in `WorkspaceRoutes.tsx`. `WorkspaceSidebar.tsx` owns navigation, its local collapse preference, the account role menu and help drawer. The legacy route composition consumes this shell and its profile hook. Back-link resolution lives in `src/app/route-navigation.ts`.

The sidebar uses a 236px expanded rail and a 72px collapsed rail. Account and Help remain visible in both states; only the central navigation scrolls on short screens. Without a saved preference, widths up to 1000px start collapsed. On mobile, expanding overlays the workspace; Escape, the backdrop or following a link closes it. Browser storage failure must not prevent the toggle from working.

## State and data

- Keep transient UI state in components.
- Keep server data behind feature API modules; adopt generated TypeScript contracts from the Spring Boot OpenAPI schema when the backend is available. The proposed server architecture and migration order are in [backend-plan.md](backend-plan.md).
- Restrict application-wide state to identity, shop, permissions, and preferences.
- Treat the current localStorage store as demo infrastructure, not a domain model or future API boundary.

The quotes feature exposes `quotes/data.ts` as a data-only public API for accepted-quote lookup and commercial fixtures. Commissioning creation checks acceptance in the domain and retains a copy of the complete accepted document. Legacy demo dossiers are enriched without changing operational progress.

Settings policies are pure domain data in domain/settings.ts and settings-catalog.ts. The settings feature exposes data.ts, directory.ts, preferences.ts and documents.ts as deliberate public boundaries; consumers do not import the settings screen. Browser repositories preserve old settings, validate before saving and emit change notifications. New quotes and prepared operational exports retain published policy snapshots. See docs/settings.md for functional coverage and the server boundary.

The access feature owns identity and shop membership. At app startup its assignment adapter is connected to the commissioning and intervention repositories. The workspace applies identity scope before rendering lists, deep links, dashboard metrics, notifications, reports and exports. Browser organization namespaces hold policies and operational data. Personal preferences and sizing drafts are further scoped by account, with sizing drafts also scoped by shop.
