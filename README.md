# Our City — Our City, Our Responsibility

A full-featured civic reporting, AI hazard triage, and municipal operations portal connecting residents and city ward teams in real time.

---

## Core Features

### 1. Citizen Reporting & AI Photo Analyzer
- **File Complaint & AI Triage**: Submit municipal hazards across Water, Potholes, Fires, Street Lighting, and Waste with landmark/GPS context and severity ratings (`Low`, `Medium`, `High`, `Critical`).
- **AI Photo Analyzer & Simple Analysis**: Upload an incident photo (or test built-in samples) to get both a plain-English **Simple Analysis** summary for residents and detailed technical triage (confidence score, measurement estimate, assigned municipal department, and crew ETA). Works with **Gemini Vision** when running the Node server and includes a built-in client preview fallback on static hosts.

### 2. Our City, Our Responsibility (Civic Charter & Live Pledges)
- **Four Shared Civic Pillars**: *Keep Storm Drains Clear*, *Report Hazards Within 24h*, *Segregate & Protect Public Spaces*, and *Look Out for Neighbors*.
- **Community Pledges (Firestore)**: Signed-in residents can commit and share ward pledges synced live across users via Cloud Firestore.

### 3. Live Civic Feed, Incident Map & Complaint Tracking
- **Citizen Feed & Priority Log**: Search and filter ward reports, upvote urgent local logs, and post citizen updates/comments.
- **Live Civic Incident Map**: Inspect ward pins by category and status with nearby incident cards and quick-report shortcuts.
- **Complaint Resolution Tracker**: Follow step-by-step progress (`Submitted → Under Review → Dispatched → In Progress → Resolved`) across regular and anonymous tickets.

### 4. Zero-Trace Anonymous Reporting & Emergency SOS
- **Identity-Shielded Grievances**: Submit sensitive reports without exposing your Citizen ID (`EXIF`/metadata stripped).
- **One-Tap Emergency SOS**: Quick dispatch beacons for Unified Emergency (`112`), Fire Brigade (`101`), and Water Burst (`1916`).

### 5. Municipal Admin Console & Multi-City Jurisdictions
- **Admin Operations Desk**: Switch between **Kanban**, **Table**, and **Overview** modes to filter ward tickets and update resolution statuses in real time.
- **Cities & Municipal Jurisdictions Hub**: Switch between `Mumbai`, `Pune`, `New Delhi`, and `Bengaluru`, inspect ward SLA metrics, and register new service zones.

### 6. Responsive Mobile Experience + Built-in 390px Preview
- Responsive bottom-tab mobile shell (`Home`, `Map`, `Report`, `Status`, `Admin`) plus a desktop **Mobile Preview (390px)** toggle with container-adaptive cards.

---

## Firebase Integration (Direct Client Sync)

This repository connects **directly** from the browser to Firebase—**no `VITE_API_BASE_URL` or extra GitHub environment variables are required**:

- **Firebase Auth**: Google Sign-In (`signInWithPopup`)
- **Cloud Firestore (`ai-studio-bd29da5a-853e-4579-864b-be9e7699af1f`)**:
  - `users/{userId}` — Non-PII civic profile (`displayName`, `city`, `ward`, `citizenId`, `points`, `complaintsCount`, `badgesCount`)
  - `users/{userId}/private/info` — Owner-isolated private contact record (`email`, `mobilePhone`)
  - `tickets/{ticketId}` — Municipal issue reports and status tracking
  - `pledges/{pledgeId}` — *Our City, Our Responsibility* community pledges
  - `admins/{adminUid}` — Municipal authority roster
- **Security Rules**: Enforced via `firestore.rules` and verified against `firebase-blueprint.json` and `security_spec.md`.

---

## Deploying Directly to GitHub Pages

1. Push this repository (including `firebase-applet-config.json` and `.github/workflows/deploy-pages.yml`) to `main` or `master` on GitHub.
2. In your GitHub repo, go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. Open **Firebase Console → Authentication → Settings → Authorized domains** and add your GitHub Pages domain (e.g. `<your-username>.github.io`) so Google Sign-In works on your live URL.

The included GitHub Actions workflow automatically runs `npm install --legacy-peer-deps`, builds `dist/` with relative `./` asset paths, adds an SPA `404.html` fallback, and publishes to your `https://<your-username>.github.io/<repo-name>/` URL.

---

## Local Development

```bash
# Install dependencies
npm install --legacy-peer-deps

# Start full-stack dev server (Express + Vite + Gemini endpoints on port 3000)
npm run dev

# Type-check & build production static bundle
npm run lint
npm run build
```

Optional `.env` variables for running `server.ts` locally or on Node hosts:
- `GEMINI_API_KEY` — Enables live Gemini Vision image analysis in `POST /api/analyze-hazard`
- `SESSION_SECRET` — Signing secret for local Express session tokens
