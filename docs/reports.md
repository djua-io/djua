# Reports

Route: `/rapports`. Local check: `npm run quality`.

The report reads the same quote status, commissioning dossiers, intervention tickets and known installation summaries as the other demo modules. The four activity views and custom report share one filtered dataset. Zone options come from recorded locations; unknown quote communes remain at the recorded city level. No province totals are extrapolated.

Dates select quote/dossier creation and ticket detection cohorts, inclusive of both endpoints. Statuses describe their current state, not their historical state at the end of the period. Monitoring has no time series in this demo and remains a current snapshot, explicitly excluded from date filtering. The owner filter applies only to commissioning and interventions, whose records contain an assigned technician.

Acceptance rate uses accepted / (accepted + rejected). Commissioning validation rate uses validated / all filtered dossiers. Remote resolution rate uses remotely resolved or closed / all resolved or closed. Resolution duration requires an explicit `Statut : Résolu` history event and uses the latest such event minus detection time. Missing denominators and timestamps display `Non mesuré`. Fresh telemetry is a latest measurement within 24 hours, distinct from current GSM connectivity or confirmed kit integrity.

Exports include the selected metrics or all matching dossiers. CSV escapes spreadsheet formulas; Excel is an XML workbook with string cells. PDF tables wrap cells, repeat headers and paginate. Custom models save activity and metric choices on this device; period and geography remain explicit report filters.

No monetary collections, operational cost, historical availability, alert accuracy or unrecorded energy totals are inferred. These require backend instrumentation and timestamped IoT data. Demo data is visibly labelled throughout the screen.

Each distribution has independent Colonnes / Circulaire controls, defaulting to vertical columns. The activity chart defaults to columns; its circular alternative totals the same displayed creation/detection records by activity. Filters and export values are independent of the selected chart view. The sizing summary reuses these controls for its usage and housing distributions.

## Access and territory

Reports derive the principal from the signed-in account. The repository checks organization, shop membership, portfolio and work assignments before the report applies filters or calculates KPIs, charts, comparisons and exports. Changing role remounts the report and clears previous criteria and open export menus. Report models are namespaced by organization, user and role, and loaded activity choices are intersected with permitted modules.

- Organization administrator: the organization directory, province and city filters, multi-shop selection, team filters and territory comparisons.
- Shop administrator: activity and team statistics for assigned shops. Accounts with multiple assignments can pick a shop in Reports.
- Salesperson: own quotes and permitted work and installations within assigned shops.
- Technician: assigned commissioning dossiers, interventions and linked installations within assigned shops.

Demo ownership uses stable record IDs. New commissioning dossiers inherit the shop from their quote and tickets inherit it from their installation. Records with no shop are visible only to organization administrators in that organization. Province and city identify the owning shop, while zone describes the customer/site location. The territory table compares the active view’s indicators or the metrics selected in a custom report. Each row recalculates the indicators for its shop, city or province. Territories without records show zero counts.

This repository remains a local frontend demonstration with a role simulator. It is not an authenticated security boundary: the future API must derive the principal from the authenticated session, enforce the same authorization predicates server-side on queries and exports, and return only authorized directory options. Other demo module repositories have not been converted to tenant-aware APIs by this report change.
