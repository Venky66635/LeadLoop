# LeadLoop | Gym trial bookings

LeadLoop helps a gym receptionist decide who needs a reply, agree on a trial time and see how many enquiries become visits. Pulse Fitness and all practice records are fictional. No organisation is presented as a pilot partner.

## Open the hosted app

[Sign in to LeadLoop](https://leadloop-app.venkatesh-dev.workers.dev/) or [open the isolated demo](https://leadloop-app.venkatesh-dev.workers.dev/demo).

Choose **Create account** or **Continue with Google**. Enter your name and gym on the first visit. **Enquiry form** opens the unique visitor link to share for that gym. Submit only appropriate non-sensitive details with permission. **Sign out** ends the operator session. Anyone with access to this project’s Firebase sign-in methods may register a new workspace.

The hosted service uses the Cloudflare Worker **leadloop-app** and the D1 database **leadloop-app**. Firebase provides identity. Each operator’s online profile, enquiries, bookings and activity are stored in D1. The local server uses separate SQLite files. Signing in with the same identity in both places does not sync them. Online records start empty. The public demo uses fictional records saved in the visitor’s browser, separate from operator workspaces.

### Hosted source

- Run `npm ci` and `npm run build:cloud` in the project folder. The build writes the bundled Worker, asset manifest and a public file allowlist under `cloud/dist/`. Local databases, server-only files and test scripts are excluded.
- `cloud/worker.mjs` verifies Firebase ID tokens, issues short-lived HTTPS sessions, checks request origin and workspace, and serves public intake and private operator routes. It imports the same booking rules as the local version.
- `cloud/schema.sql` defines the D1 schema. Only initialise a new database when setting up another deployment. Keep the current binding when updating this site.
- `cloud/metadata.json` describes the existing Cloudflare deployment. For an update, use the Cloudflare plugin to submit the asset manifest, upload requested buckets, add the new completion token under `assets.jwt` at upload time, then upload the Worker module and metadata together. Never save the upload token. Keep the deployed hostname in Firebase Authentication’s authorised domains.
- Smoke tests covered signup, visitor intake, draft saving, logging a reply, booking, logout, returning login, and the Google account chooser. The temporary operator was removed. The browser demo and a functional smoke test provide no evidence of business results.

## Sign in locally

Open **http://127.0.0.1:4321/** while LeadLoop is running. On Windows, start it with **Start-LeadLoop.cmd**. Use the same project folder each time so that the local records stay together. The first launch of an extracted copy installs the Node dependencies. Firebase sign-in needs an internet connection.

1. Choose **Create account** with an email and password, or **Continue with Google**. Enter your name and gym name on first use. Each new operator starts with an empty workspace.
2. Open **Enquiry form** from that operator’s menu. The gym-specific form accepts trial requests on this computer. Only the signed-in operator can open their records. **Add enquiry** records an enquiry directly with consent.
3. Review the follow-up, log the human reply and confirm the agreed trial time. Use **Sign out** under your name or in **Settings** when done. Sign in with the same account to return to your records.
4. **Forgot password?** requests a reset email through Firebase for a password account. Google users recover access through Google.
5. **Try demo** opens the shared fictional practice workspace. Anyone using this local installation can change its sample records. Keep real visitor details out of the demo.

### How the accounts work

The [Firebase Web SDK](https://firebase.google.com/docs/auth/web/start) handles sign-in in memory. The backend uses the [Admin SDK to verify ID tokens](https://firebase.google.com/docs/auth/admin/verify-id-tokens) for the configured project. The local session lasts up to an hour for operators. Signing out revokes that session. Only the server chooses the operator for a private read or write.

**data/operators.sqlite** holds operator profiles keyed by Firebase UID, session digests, enquiries and an activity log. A public form ID routes requests to the right gym. LeadLoop records login, logout and workspace changes without storing passwords in SQLite. Deleting an enquiry removes its linked event rows and leaves an unlinked deletion event. **data/practice.sqlite** holds the separate demo. Database files remain on this computer. Another installation has its own data even if it uses the same Firebase account.

The local configuration is in **firebase.web.json**. It contains the web settings for LeadLoop Web. Do not use a service-account file in its place. The configured project uses email/password and Google. Firebase Hosting is off. The local server listens only on the loopback address. Protect the local files and use a dedicated browser profile for staff.

## Show it in an interview

Open **LeadLoop-Demo.html** from the project pack in Chrome or Edge. It works offline without installation. Use **Settings → Reset demo data** before rehearsing to restore the example and rebase its dates. Reset replaces practice changes. Use only fictional details. Changes normally stay in the same browser profile at the same file location.

> I built LeadLoop to help gym staff follow up on trial requests. It turns each opt-in enquiry into a timed task. Staff review a personalised reply and confirm a slot with the visitor. I can then see where people drop out, how quickly staff respond and which follow-ups they miss. I’ve tested the workflow with simulated data. A gym pilot is the next step.

### A 90-second walkthrough

On smaller screens, use the bottom tabs to move between the five main views. Open the top-left menu for **Enquiry form**, **Case study** and **Settings**.

1. **Overview.** Select **30D**. The reset demo has 96 enquiries, 85 replies, 42 bookings and 31 visits. Each ring shows a share of all 96 enquiries. Choose **Contacted** to see the records. Ask what might stop a visitor who received a reply from booking. The chart alone cannot tell us why.
2. **Enquiry form.** Click **Fill example**, read the permission text, tick the box and request a trial. Return to the dashboard. The new request has a two-hour deadline. Select **Enquiries** and search for Sam.
3. **Review.** Edit the suggested message. Save and point out that Sam is still New. Click **Log first reply** to simulate the human reply. The stage becomes Contacted and a 24-hour follow-up starts. No email is sent.
4. **Book.** Choose a free time tomorrow, tick the agreement box in the simulation and confirm. In **Trial calendar**, find Sam. Conflicting 30-minute slots are blocked. After the appointment, record attendance or a no-show.
5. **Reports.** Show the booking rate and the missed count. A late reply clears the current alert while preserving the historical miss. Export an aggregate CSV. Explain the difference between the simulation and measured field results.

After this walkthrough, **Overview** should show 43 bookings out of 97 enquiries (44.3%) if Sam was the only addition. The case study shows the original sample. Practising changes the totals in that copy of the demo. The offline file and local server each have their own records.

## Run the local app

Use Node.js 24 or later. Open a terminal in the source directory. The standalone HTML demo is independent of Firebase and works offline.

| Command | What opens |
| --- | --- |
| `npm ci` | Install pinned dependencies on first setup |
| `npm run build:auth` | Rebuild the bundled Firebase browser client after editing firebase-client.js |
| `node server.js` | Operator sign-in and Try demo at http://127.0.0.1:4321/ |
| `node server.js --pilot` | Separate, initially empty pilot at http://127.0.0.1:4322/ |
| `node --test test.js` | Eight automated checks with temporary data |
| `node build.js` | Regenerates the self-contained practice file in the current directory |

The server prints links. To stop it use Ctrl+C. **Start-pilot.cmd** preserves the older, separate single-gym pilot with a terminal code. Use **Start-LeadLoop.cmd** for the Firebase accounts. The pilot code changes on restart. Reuse the same project folder to preserve the database.

### Before a real pilot

Read [PILOT.md](PILOT.md). Interview three operators and observe the workflow with permission. Use the blank workbook to measure the baseline before introducing reminders. Verify that the proposed timing, data fields and capacity match actual operations. Proceed only with an agreeing operator.

1. Launch pilot mode. Copy the private operator code from the terminal into the dashboard. Under **Settings**, replace “Your gym” with the consenting gym's name before collecting requests. The gym name locks while any consent records exist.
2. Use **/trial** on the same machine for intake. Keep staff access separate. Use a separate locked-down browser profile for a kiosk or have staff record permission with **Add enquiry**. Never give visitors access to the terminal or the operator session. The loopback URL is unavailable on other devices.
3. Record each human reply immediately after sending it from the gym’s own email client. Use **Close enquiry or opt out** for withdrawals and stop contact. Use **Delete personal data** to erase a record, including its activity and appointment, from the active database. This also changes totals. Apply the gym's approved retention process to any backups.
4. Record aggregate results at the agreed cutoffs. **Reports → Export CSV** exports counts and source summaries only. For record-level workbook calculations use coded records, never contact details. The tracker is a separate manual tool.

### Design choices and limitations

- The app uses JavaScript, Apple system typography where available, bundled Inter and Lucide icons. The coordinator dashboard and visitor form share one set of booking rules. See [the design guide](DESIGN.md) for the sidebar, mobile tabs, review sheet and charts.
- **public/core.js** owns validation, transitions, deadline accounting and metric calculations. **public/app.js** renders the form, dashboard, reports and review panel. **server.js** uses Node HTTP and SQLite. **accounts.js** handles isolated records, sessions and activity. The separate demo and legacy pilot use workspace snapshots. All modes check record versions before saving changes. The offline file uses browser storage and is intended for one demo tab.
- **New → Contacted → Booked → Attended or No-show**. Closing an open request clears reminders. Closing a booking cancels it. Each time a staff member logs contact the next reminder moves forward 24 hours. A repeat active email is deduplicated. Public requests get a generic receipt.
- Drafts use editable templates based on first name, preferred time and gym. Customer drafts stay local. The operator can request password recovery through Firebase. Saving a draft counts as activity only. All clocks include nights and weekends. In-app alerts require an open workspace. Refresh is deferred during editing.
- One operator workspace and one simultaneous 30-minute trial. Local device time determines calendar dates. Booking availability is based on recorded trials. Staff must check coach schedules and opening hours separately.
- This prototype is for a trusted local device. The older pilot mode holds its operator code in tab session storage. SQLite data is local and unencrypted by the app. Restrict access to the machine. Keep a dedicated operator session and sign out between users. Do not expose the server to the internet. Before using customer information, review staff access, retention, backup and deletion practices.
- The delivery does not change any previous Byte Club files, deployments or accounts. The phone layout was checked using browser emulation.

## Credits

- Gym photograph by [Danielle Cerullo on Unsplash](https://unsplash.com/photos/woman-standing-surrounded-by-exercise-equipment-CQfNt66ttZM), [photo file](https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1250&q=85&fit=crop&fm=jpg). Illustrative venue only. No generated people are used.
- Inter and Lucide licenses are in **public/**. The updated icon adapts the original LeadLoop mark. The Inter file came from the existing workspace.
- Keep PRODUCT.md, DESIGN.md, .impeccable/surfaces/ and .impeccable/design.json with the source. Exclude data/, credentials, filled workbooks, operator notes and screenshots of real enquiries from public repositories.
