# User access and authentication UI

The local browser demo signs users into the complete Djúa workspace through `/connexion`. Select **Explorer les parcours de démonstration** to enter the existing Orange Énergie workspace with a role. `/parametres` contains organization setup, shop and user administration, work assignments, account preferences and the existing business policies. Older `/acces/…` links redirect to the corresponding settings section.

| Role | Initial view | Workspace scope |
| --- | --- | --- |
| Djúa platform staff | `/parametres?section=organizations` | Create organizations with 2–3 admins and manage onboarding. |
| Organization administrator | `/dashboard` | All business modules, shops and data in their organization. |
| Shop administrator | `/dashboard` | Business records and team management for their assigned shops. Settings opens their shop details. Shared operational policies are read-only. |
| Salesperson | `/dashboard` | Sizing, own quotes and assigned commissioning. |
| Technician | `/dashboard` | Assigned commissioning, intervention and monitoring records, and read-only shop quotes. |

Members may belong to multiple shops within one organization. The dashboard and operational lists cover the account's permitted shops. Organization administrators can filter by shop in Rapports. When more than one shop is available, the quote and installation forms let the user choose where the new record belongs. The same normalized login cannot create a second identity in another organization.

## Implemented flows

1. Platform staff creates an organization, enters two or three administrator identities, reviews, then creates the organization and invitations together.
2. Organization administrator creates shops with a city, a commune from that city, an address and a contact phone. User invitation collects Nom, optional Postnom, Prénom, email and/or international WhatsApp phone. Role and shop selections are administrative access metadata.
3. Invitation preview contains the purpose, organization, role, login(s), temporary password, 48-hour expiry and first-login instructions. Password appears only in the current receipt, never persisted as plaintext. Copying does not send a message; renewing creates a new receipt and invalidates the old credential.
4. Email or phone login goes to mandatory first-password change before any workspace action. Successful activation enables assignment eligibility.
5. Administrators add/remove memberships. Shop administrators cannot grant other shops or remove memberships outside their scope. Open work must be reassigned before removing a required membership or suspending a user.
6. Commissioning may be assigned to an active salesperson or technician in the same shop. Interventions require an active technician. Completed work cannot be reassigned. Members see their own assignments. Changes in Paramètres are recorded on the originating commissioning dossier or intervention ticket and open the same workflow.
7. Password recovery always presents generic public copy. A labelled test inbox displays a random, one-use code, valid 15 minutes. Reset revokes old sessions and requires signing in again. Account settings supports current-password verification and change.

## Demo implementation boundary

`src/domain/identity-access.ts` owns deterministic permission and validation rules. `src/features/access/access-repository.ts` is a replaceable browser adapter. Local data is under `djua-access-demo-v1`; sessions use sessionStorage, expire after eight hours, and are checked against credential versions. Browser PBKDF2-SHA256 hashes use random salts and 600,000 iterations. Recovery codes are hashed and passwords never appear in URLs or audits. A tab-local attempt limiter illustrates the lockout UI. These mechanisms are tamperable client-side and are not security controls suitable for a deployment with real users.

The Orange Énergie workspace retains existing browser keys and stable record IDs. Stored shop details are carried into the access directory, and existing demo dossiers follow explicit shop mappings. Other organizations start without Orange's shops, quotes, monitoring fixtures or catalogue. Their policies and records use organization-specific storage. Personal preferences follow the account, and sizing drafts follow the account and selected shop.

The local invitation receipt is available to copy. Email and WhatsApp delivery, persistent production sessions and live IoT come from separate services.

## Spring Boot integration contract

Replace the adapter with a server implementation before real onboarding. Do not ship the public role explorer, test inbox, browser password verifier, or shared business-demo entry in production. The production identity provider may later be replaced per operator without changing the UI permission model.

Suggested endpoints (server derives actor, tenant and permitted shops from its session):

| Endpoint | Result / invariant |
| --- | --- |
| `POST /api/auth/login` | Email or E.164 phone + password → session with normal or password-change-only authority. |
| `GET /api/auth/session` | User, organization, accessible shops, permissions and session expiry. |
| `POST /api/auth/logout` | Invalidate the server session. |
| `POST /api/auth/password/change` | Verify current/temporary password; activate; rotate session and revoke other sessions. |
| `POST /api/auth/password/recovery` | Uniform response; rate-limited, out-of-band delivery. |
| `POST /api/auth/password/reset` | Consume hashed, expiring one-time token atomically; revoke existing sessions. |
| `POST /api/platform/organizations` | Organization plus 2–3 admins, credentials and invitation-outbox entries in one transaction; idempotency key. |
| `POST /api/shops` | Create within the actor's organization. |
| `POST /api/users/invitations` | Name/contact + role/shop metadata; validate tenant, role and membership grant limits. |
| `POST /api/users/{id}/invitations/renew` | Rotate temporary credentials, revoke sessions; enqueue a new invitation. |
| `PUT /api/users/{id}/shops` | Versioned membership update; protect outside scope and open assignments. |
| `PUT /api/users/{id}/status` | Protect minimum admins, self-access and open work. |
| `PUT /api/commissioning/{id}/assignee` | Versioned same-tenant/shop assignment to eligible active member. |
| `PUT /api/interventions/{id}/assignee` | Same boundary; technician required. |

Use Spring Security's server-side password encoding, secure HttpOnly session cookies with CSRF protection, global/distributed rate limits, validated tenant ownership on every read/write, database constraints, optimistic locking and an audited transactional delivery outbox. Only verified email/WhatsApp recipients receive credentials; the server does not return temporary credentials to ordinary list APIs. Provider delivery receipts must distinguish queued, delivered and failed invitations. Retrying delivery must not create duplicate accounts. Adapt the UI receipt to delivery status when that service exists. No passwords, reset tokens or provider secrets belong in logs or configuration exports.

References: [Spring Security password storage](https://docs.spring.io/spring-security/reference/features/authentication/password-storage.html), [OWASP recovery guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).

## Verification

Run `npm run quality`. It includes `node scripts/test-access.cjs` for tenant boundaries, privilege escalation, atomic onboarding, activation, credential renewal, session revocation, shop membership and assignments, recovery expiry/reuse and minimum administrators. Browser-check `/connexion`, the dashboard navigation, organization/shop administration and a record assigned from `/parametres?section=assignments`. Only dummy identities and disposable test credentials should be used.
