# Deployment Guide

## 1. Set Up Google Sheets

1. Create a new blank Google Sheet for your restaurant.
2. Open **Extensions → Apps Script**.
3. Copy `scripts/setup-spreadsheet.js` into a file and run `setupSpreadsheet()` once to create all 9 worksheets and default headers.
4. Populate your dishes inside the `Menu` worksheet and table tokens inside `Tables`.

## 2. Deploy Google Apps Script Backend

1. Copy all 11 files from `backend/` (`Config.gs`, `Utilities.gs`, `Validation.gs`, `Security.gs`, `MenuService.gs`, `TableService.gs`, `OrderService.gs`, `RequestService.gs`, `StaffService.gs`, `AnalyticsService.gs`, `Router.gs`) into your Apps Script project.
2. Open **Project Settings → Script Properties** and add:
   - `SPREADSHEET_ID` = your spreadsheet ID from the sheet URL.
3. Run `setStaffCredential_('owner@yourcafe.np', 'StrongPassword!')` once inside the Apps Script editor for each active staff account listed in the `Staff` worksheet. Passwords are stored strictly as salted hashes in Script Properties — never in Google Sheets.
4. Click **Deploy → New deployment → Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Copy the resulting `/exec` Web App URL.

## 3. Deploy Frontend on Vercel

1. Connect the repository to Vercel.
2. Configure environment variables:
   - `VITE_APPS_SCRIPT_URL` = your deployed Apps Script Web App URL.
   - `VITE_RESTAURANT_ID` = your restaurant identifier (e.g. `patan-hearth`).
3. Build command: `npm run build` · Output directory: `dist`.

## 4. Digital Payments (eSewa / Khalti)

Online digital payments are intentionally disabled until official merchant credentials and server-side verification endpoints are configured. Customers can settle orders via **Pay at Counter** (cash, card, or Fonepay QR at the register).
