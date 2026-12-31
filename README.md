# TicketFlow — Multi-Application Ticket Management System

A frontend-only SaaS ticket management application built with **React + Vite + JavaScript + Tailwind CSS**, using **Google Sheets** as the live database via Service Account RS256 JWT authentication (`jose`).

## Architecture Highlights

- **Frontend-only Google Sheets Integration**: Reuses the `jose` RS256 JWT assertion flow (`src/utils/googleAuth.js`), direct Bearer-token REST client (`src/services/apiClient.js`), extended worksheet/CRUD service (`src/services/googleSheetsService.js`), and multi-application hook (`src/hooks/useGoogleSheets.js`).
- **One Master Spreadsheet**: Automatically initializes `Dashboard` and `Application Registry` worksheets, plus a dedicated formatted worksheet per registered application (with frozen headers, filters, dropdown validations, and conditional formatting).
- **Immutable Collision-Free Ticket IDs**: Generates sequential application-prefixed IDs (e.g., `WL-0001`, `HM-0001`, `TA-0001`) serialized per application with live collision checks. Updates and deletions dynamically locate rows by Ticket ID rather than static row indexes.
- **Reusable `TicketForm`**: Single component supporting Create and Edit modes, immutable Ticket ID & Created Date, automatic Completed Date management on `Done`, dynamic fields by Ticket Type, validation, and expandable Optional Details.
- **Safe Local Persistence**: Stores credentials, spreadsheet ID, and worksheet metadata under `ticket_mgmt_*` keys in `localStorage` without ever calling `localStorage.clear()` on logout.

## Quick Start

```bash
npm install
npm run dev
```

## Google Service Account Setup

1. Create a Service Account in Google Cloud Console with the **Google Sheets API** enabled and download its JSON key.
2. Upload the JSON key on the initial screen.
3. Either:
   - **Connect Existing**: Share your Google Spreadsheet with the Service Account's `client_email` as an **Editor**, then paste the Spreadsheet ID or URL.
   - **Create New Master**: Click **Create New Master** to provision a formatted master spreadsheet automatically.
