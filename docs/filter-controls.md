# Filter controls

Use `FilterPopover` from `shared/ui` for table filter buttons. Installations, Devis, Mise en service, Interventions, Reports and Catalogue use this component.

- The trigger shows the number of applied criteria.
- Opening copies applied values into a local draft. Editing does not update rows or exports.
- Apply commits the draft. Cancel, close, Escape and outside click discard it.
- Reset clears only the popover draft; Apply confirms the reset. Search, status tabs and territory controls stay feature-owned unless explicitly included in the draft.
- The dialog appears below the trigger when space permits, moves above or within the viewport when necessary, and scrolls if taller than the viewport.
- Opening focuses a field; Tab stays in the dialog. Explicit dismissal restores trigger focus.

Feature components supply options, defaults, active counts and the `onApply` callback. Business filtering remains in features/domain. Reports use the optional controlled-open API so choosing a custom period opens the same popover. Resetting advanced report criteria preserves the authorized territory and the separate search/status controls.

Validation: `npm run quality`. Manually verify pending edits, Apply, Cancel, Reset, Escape and narrow widths at `/installations`, `/devis`, `/mise-en-service`, `/interventions`, `/rapports`, and `/produits` (administrator or shop administrator for Catalogue).
