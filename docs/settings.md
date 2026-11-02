# Settings in the demo

`/parametres` is composed by `features/settings/SettingsPage.tsx`. The legacy app only supplies the active role. The responsive section selector replaces the settings sidebar when the available content width is below 950px. Cards, inputs, buttons, tables, filter tabs and empty states use the shared UI library.

Organization settings are saved under `djua-settings-orange-cd-v1`. Personal coordinates and notification subscriptions have separate role-specific keys. The repository validates configuration and rejects organization-policy writes from roles other than `admin`. Shop administrators see their shop and read-only organization policies. These are demo checks, not authenticated tenant isolation: the future API must derive permissions and shop membership from the signed-in identity.

Applied controls:

- The default presence of an IoT box is used when a commissioning dossier is created. The dossier can override it; existing dossiers remain unchanged.
- Automatic assignment and maximum active tickets per technician are used for new intervention tickets. Candidate suggestions and manual reassignment use the same capacity. Resolved and closed tickets are excluded from load. Existing assignments remain in place.
- Mandatory commissioning checks, GPS, box association when equipped, documented resolution and verified closure remain domain invariants.

The interface explicitly labels sizing assumptions, quote conditions, monitoring thresholds and notification subscriptions as drafts awaiting their calculation, document, IoT or delivery integration. Saving them does not claim to change those services. The directory is read-only; invitations, credentials and sessions require an identity service. Reports continue to use their authorized directory and role scope.

For the appliance sizing summary, usage distribution is always a donut. The building housing-distribution summary explicitly opts into the existing columns/donut selector.

Validation: `npm run quality`. Open `/parametres` under Administrateur or Responsable de shop, and `/dimensionnements/nouveau/appareils` under Commercial or Responsable de shop.
