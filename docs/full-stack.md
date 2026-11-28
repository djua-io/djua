# Run Djúa with Spring Boot

Run the React frontend and the Spring Boot backend in separate PowerShell terminals. Use JDK 21 and the [online acceptance backend branch](https://github.com/djua-io/djua-backend/tree/codex/online-acceptance). The [online acceptance guide](https://github.com/djua-io/djua-backend/blob/codex/online-acceptance/docs/online-acceptance.md) covers hosting and the invitation workflow.

## Backend

From the backend checkout:

```powershell
.\mvnw.cmd spring-boot:run
```

This starts the local API on port 8080 with synthetic users and data in a persistent H2 database. The backend README lists the local accounts. The PostgreSQL development profile uses port 8081. For that profile, set `$env:DJUA_API_PROXY = 'http://127.0.0.1:8081'` before starting Vite.

## Frontend

From the frontend checkout:

```powershell
npm ci
npm run dev
```

Open `http://localhost:5173/connexion` using the port shown by Vite. For the commercial workflow, open `/clients` and create or choose a customer. Calculate a sizing, open its recommendation, create a quote, then finalize, share and record acceptance. Plan the commissioning as a shop manager and finish it as the assigned technician with GPS and the four checks. Verify the active record in `/installations`. The matching intervention is accessible from its installation.

The connected build expects the app and `/api` on the same origin. Configure the host to forward `/api` to Spring Boot and serve `index.html` for client routes. For development deployments on separate origins, set `VITE_DJUA_API_URL` and add the frontend origin to `DJUA_CORS_ORIGINS` on the backend.

Use `npm run dev -- --mode demo` to open the browser-backed demo. GitHub Pages uses demo mode. Connected users see only API records in their authenticated scope.

## Commercial policy and payments

Organization administrators publish the default installment duration, deposit, interest, taxes and fees under **Mon compte**. New quotes freeze the applied revision and server-calculated amounts. Existing quotes keep their saved amounts. Use the print action to print or save each Orange Énergie quote as a PDF.

Kit sales record payments received by cash, Mobile Money or bank transfer. A sale with recorded payments needs a refund workflow before it can be cancelled. The app records payment information and leaves settlement to the selected payment channel.

## Verification

Run `npm run quality` from the frontend. Run `.\mvnw.cmd verify` from the backend. With a disposable seeded API running, its `frontend-client/test` scripts cover the field handoff, kit stock and payments, account changes and quote financing.

The connected workspace uses email/password, one assigned shop for each non-admin account, server-calculated sizing against the catalogue, and manual or simulated telemetry. Configure the transactional email service to enable invitations and customer quote links. Password recovery, multi-shop account grants and live devices remain separate workflows.
