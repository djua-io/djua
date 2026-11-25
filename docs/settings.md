# Settings and client configuration

The settings route is `/parametres`. Sign in from `/connexion` and choose the **Administrateur d’organisation** demonstration profile to edit organization policies. Shop administrators open `/parametres?section=shops` to edit their assigned shops’ name, location, contact information and opening hours. Their shared policy sections are limited to commissioning and notifications in read-only mode. Salespeople and technicians have shops, assigned work, and personal preferences. Every role can edit its own display and notification preferences at `/parametres?section=account`.

## Implemented configuration

- Organization identity, raster logo upload, legal coordinates, country, commercial currency, timezone and display preferences.
- Users and access use the signed-in organization, the role hierarchy, shop memberships and the invitation lifecycle. Field-team skills and availability remain operational settings for active technician accounts.
- Editable shops, codes, territories, contacts, hours and availability. Shop IDs remain stable for historical report ownership. Editable technician names, zones, skills and availability feed operational assignment and capacity checks.
- Sizing autonomy, safety margin, reference panel power, solar hours, efficiency, battery usable capacity and inverter margin feed the extracted recommendation and payment recap. Optional reinforced-autonomy recommendations follow the commercial policy.
- Cash/monthly payment availability, system-selected duration, deposit, minimum deposit, financing rate, VAT and separate charges are applied to newly created quotes. The customer payment screen still has only two modes and no prices. The final installment absorbs cent rounding. Currency changes require a client-entered USD conversion rate; no exchange-rate service is implied.
- Document prefixes, separators, shop/year/month components and reset periods feed collision-safe allocation for new quote, commissioning, intervention and order references. Numbers already issued are immutable. A failed record write can leave a sequence gap; a reserved number is never intentionally reused.
- The five document settings tabs include commercial rules, numbering, branding/default text/sharing, validity/status policy and published template fields/context. Published fields and policy are copied into each new quote. Completed quotes retain their commercial version when admin defaults change. Published operational templates can prepare versioned order, commissioning and intervention exports.
- Quote expiry and refused-quote archival are derived when local data is read. Extensions are explicit and bounded. Status visibility controls commercial lists; it is not an access-security mechanism.
- Commissioning IoT default, offered calendar days/time slots and grace days. Completion remains explicit and cannot be bypassed by a setting. Existing completed records are not rewritten. Registered box association conflicts are checked before completion.
- Intervention assignment mode/capacity, GPS planning and evidence requirements, plus priority-specific response targets. Cause, solution and verified closure remain required invariants.
- Monitoring thresholds and enable switches with a working, non-mutating qualification simulator. Existing demo anomalies are not reclassified as real telemetry.
- The boîtier settings section and registry UI have been removed. Existing saved associations remain compatible with commissioning records and completion checks; the retired `section=devices` link redirects to Organization (or My account for personal-only roles).
- Notifications: rules by event, recipient role and channel, personal subscriptions, quiet hours and critical bypass. A local notification center derives current authorized states, supports read markers and shows digest preferences. It is not an historical delivery log or a background scheduler.
- Report defaults for period, graph, timeline granularity and export content, while existing role/territory authorization remains in force. Quote values in non-USD documents are normalized to USD for aggregate financial reports using their stored conversion rate.
- Real CSV catalog import with validation, preview and explicit confirmation; existing products are never silently overwritten. Spreadsheet export is available; importing XLSX is not implemented.
- Account name, phone, e-mail, raster photo, unit/date/timezone preferences and personal notifications. Organization defaults can be inherited. Display preferences are consumed by the shell, sizing recap and dashboard; historical document text remains frozen.
- Configuration JSON export/import, version-compatible merging, validation, a 50-entry audit trail and a single-write save for workspace plus personal drafts. Invalid input and storage failure do not partially commit that bundle. JSON export includes business policy and shop contact information. Credentials and user grants live in the access directory.

## Server boundary

This repository is a browser-only demonstration. Saving configuration applies it **in the current browser**, not to all users or devices. Network-wide tenant persistence, authentication, actual user access enforcement, invitation delivery, password/2FA/PIN/session administration, e-mail/SMS/WhatsApp automation, scheduled digests, webhooks, Orange API and live IoT require server services. Their preferences/connection information can be prepared, but the UI does not claim those services are connected. API keys and passwords are not collected or stored here.

The Orange workspace retains the `djua-settings-orange-cd-v1` key for backward compatibility. Additional organizations use isolated local keys. A production deployment must replace the browser repositories with tenant-scoped server APIs and server-side authorization before granting real organizational access. No settings toggle replaces that requirement.

## Checks

Run `npm run quality`. The suite exercises old-settings migration, administrator/role boundaries, atomic storage failure, duplicate protection, numbering collisions and resets, currency/VAT/deposit rounding, frozen commercial snapshots, sizing assumptions, operational grace/GPS/evidence rules, local notifications and CSV validation, in addition to the existing end-to-end domain checks.
