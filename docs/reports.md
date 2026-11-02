# Reports

Route: `/rapports`. Local check: `npm run quality`.

The report reads the same quote status, commissioning dossiers, intervention tickets and known installation summaries as the other demo modules. The four activity views and custom report share one filtered dataset. Zone options come from recorded locations; unknown quote communes remain at the recorded city level. No province totals are extrapolated.

Dates select quote/dossier creation and ticket detection cohorts, inclusive of both endpoints. Statuses describe their current state, not their historical state at the end of the period. Monitoring has no time series in this demo and remains a current snapshot, explicitly excluded from date filtering. The owner filter applies only to commissioning and interventions, whose records contain an assigned technician.

Acceptance rate uses accepted / (accepted + rejected). Commissioning validation rate uses validated / all filtered dossiers. Remote resolution rate uses remotely resolved or closed / all resolved or closed. Resolution duration requires an explicit `Statut : Résolu` history event and uses the latest such event minus detection time. Missing denominators and timestamps display `Non mesuré`. Fresh telemetry is a latest measurement within 24 hours, distinct from current GSM connectivity or confirmed kit integrity.

Exports include the selected metrics or all matching dossiers, not just the visible page. CSV escapes spreadsheet formulas; Excel is an XML workbook with string cells. PDF tables wrap cells, repeat headers and paginate. Custom models save activity and metric choices on this device; period and geography remain explicit report filters.

No monetary collections, operational cost, historical availability, alert accuracy or unrecorded energy totals are inferred. These require backend instrumentation and timestamped IoT data. Demo data is visibly labelled throughout the screen.

Each distribution has independent Colonnes / Circulaire controls, defaulting to vertical columns. The activity chart defaults to columns; its circular alternative totals the same displayed creation/detection records by activity. Filters and export values are independent of the selected chart view. The sizing summary reuses these controls for its usage and housing distributions.

## Access and territory

Reports receive the active demo role from the app shell. The repository applies organization, shop, portfolio or assignment scope before returning records. The view reapplies that scope before geography, filters, options, KPI calculations, charts, comparisons and exports. Changing role remounts the report and clears previous criteria and open export menus. Report models are namespaced by organization, user and role, and loaded activity choices are intersected with permitted modules.

- Administrator: the Orange RDC directory, province/city filters, multi-shop selection, team filters and territory comparisons.
- Shop manager: Shop Gombe and its team in the demo; no city or shop selector.
- Sales: USER-CHRIS's portfolio within Shop Gombe; no team or network selector.
- Technician: TECH-02's assigned commissioning dossiers/tickets and their linked known installations; no quote metrics or team/network selectors.

Demo ownership is explicit in report-directory.ts. Newly created commissioning dossiers inherit ownership from a known quote; tickets inherit from their installation. An unrecognized record has no shop and is excluded from restricted roles. Administrators can still see such records within their organization. Shops are never assigned from customer communes. Province and city identify the owning shop, while zone describes the customer/site location. The shared directory matches Settings; Kisangani has no report records yet and therefore shows an empty result.

This repository remains a local frontend demonstration with a role simulator. It is not an authenticated security boundary: the future API must derive the principal from the authenticated session, enforce the same authorization predicates server-side on queries and exports, and return only authorized directory options. Other demo module repositories have not been converted to tenant-aware APIs by this report change.
