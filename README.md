# LeadLoop

**From trial enquiry to gym visit.**

LeadLoop helps gym staff track trial enquiries, prioritise replies and coordinate bookings in one place.

[Open LeadLoop](https://leadloop-app.venkatesh-dev.workers.dev/) | [Try the demo](https://leadloop-app.venkatesh.dev.workers.dev/demo/)

The demo uses fictional records stored in your browser, separate from operator workspaces.

## How it works

**Enquiry → Follow-up → Booking → Visit**

1. **Collect enquiries.** A visitor submits a gym-specific enquiry form, or staff add an enquiry with consent.
2. **Follow up.** Staff review the inbox and suggested reply, send the reply themselves, and log it in LeadLoop.
3. **Book a trial.** Staff agree on a time and confirm the booking. Conflicting 30-minute slots are blocked.
4. **Track the outcome.** Record attendance or a no-show, then use the overview and reports to review bookings and follow-up activity.

LeadLoop prepares reply drafts; it does not send email automatically.

## Behind the scenes

- **Interface:** JavaScript for the enquiry form, inbox, calendar and reports.
- **Identity:** Firebase supports email/password and Google sign-in. The backend verifies Firebase ID tokens and issues a session.
- **Storage:** The hosted app uses Cloudflare Workers and D1. The local server uses SQLite. Each operator has a separate workspace.

Hosted and local records are separate; signing in with the same account does not sync them.

## Run locally

Use Node.js 24 or later and a Firebase Web configuration in `firebase.web.json` (this local file is not committed). Do not put service-account credentials in that file.

```bash
npm ci
node server.js
```

Open `http://127.0.0.1:4321/`. On Windows, `Start-LeadLoop.cmd` also starts the app.

Firebase sign-in needs an internet connection. Local SQLite files are unencrypted and remain on this computer; restrict access and reuse the same project folder to keep the records together.

Run `node --test test.js` for the automated checks. `npm run build:cloud` builds the hosted Worker and assets.

## Project files

`public/` contains the interface, `server.js` runs the local server, and `cloud/` contains the hosted backend. See [PRODUCT.md](PRODUCT.md) and [DESIGN.md](DESIGN.md) for more detail.

## Credits
- LeadLoop: [Venkatesh](https://github.com/Venky66635)
- Gym photograph by [Danielle Cerullo on Unsplash](https://unsplash.com/photos/woman-standing-surrounded-by-exercise-equipment-CQfNt66ttZM), [photo file](https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1250&q=85&fit=crop&fm=jpg). Illustrative venue only. No generated people are used.
- Inter and Lucide licenses are in **public/**. The updated icon adapts the original LeadLoop mark. The Inter file came from the existing workspace.
