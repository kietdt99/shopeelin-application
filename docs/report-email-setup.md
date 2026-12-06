# Admin report email setup

ShopeeLin sends each selected recipient a separate email from the Admin's Gmail account using the Gmail API. No custom domain or third-party email provider is required. The app asks Google's OAuth flow for only `openid`, `email`, and `https://www.googleapis.com/auth/gmail.send`; it does not read inbox messages. The backend checks that the verified Google email exactly matches the authenticated Admin profile before it can send.

## One-time Google setup

1. In the Admin's Google account, create a Google Cloud project in **Personal mode** and enable the Gmail API.
2. Create an OAuth client of type **Desktop app**. Personal mode binds authorization to the account that created the OAuth app. Do not use an app in External/Testing mode for the long-lived refresh token: Google's standard Testing status expires refresh tokens after seven days. `gmail.send` is classified as a sensitive scope; if Google does not offer Personal mode for the chosen project/account or later changes its requirements, stop and review the Google consent/verification gate before proceeding.
3. In a local PowerShell terminal, set `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, and `ADMIN_EMAIL` (the exact email on the Admin ShopeeLin profile), then run `node scripts/email/create-admin-gmail-refresh-token.mjs`. Open the URL it prints while signed into the Admin Google account and grant the requested permissions. Verify the callback shows the same Admin email. The script prints the refresh token once to that local terminal; treat it as a password.
4. Store `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, and `GMAIL_REFRESH_TOKEN` as Supabase Edge Function secrets. Never put them in Vite variables, browser storage, GitHub Pages variables, logs, screenshots, chat, or committed files.
5. After independent database/security review and an approved migration path, deploy `send-report` with JWT verification enabled and test in an isolated lower environment first. Do not use `supabase db push` against production until its migration history is reconciled.

The Edge Function resolves Admin to the caller's verified profile email. The Viewer toggle resolves only the allowlisted Bé Lin profile; it does not select other Viewer/test aliases. Each person gets a separate message. `get_report_email_snapshot()` returns the debt totals and database timestamp from one stable PostgreSQL snapshot. The function is executable only by `service_role`; the Edge Function rejects a send if the visible preview differs or is older than five minutes.

The function allows local development, the exact `https://shopeelin.vercel.app` production origin, and Vercel Preview hosts scoped to the ShopeeLin project and current Vercel team. It rejects the legacy shared `kietdt99.github.io` origin and unrelated `vercel.app` projects. Update the explicit preview-host rule if the Vercel project or team slug changes.

The email's ShopeeLin link is built from the validated request origin that initiated the send. A lower-environment email therefore links back to that Preview deployment instead of directing the recipient to Production.

## Safety and retries

- The service-role key and OAuth refresh token stay server-side.
- The log stores request UUID, Admin user ID, selected/delivered role names, status, safe error code, and timestamps. It does not store email addresses or report contents. A daily Supabase Cron job purges entries older than 90 days (up to 24 hours of scheduled retention lag); the send path also attempts opportunistic cleanup. Verify the job schedule and at least one successful cleanup run in the lower environment before real sending.
- Reusing one request UUID cannot send it again. A network timeout or Gmail 5xx is recorded as `unknown`; check the mailbox before trying a new send. A partial send reports which roles succeeded so they can be deselected before retrying.
- No setup command or app preview sends an email by itself. Real sends happen only after Admin selects recipients, reviews the confirmation dialog, and confirms.
- OAuth access can be revoked by the Admin from Google Account security settings; the Edge Function then stops sending and reports an error.
