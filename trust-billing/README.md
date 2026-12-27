# Nanmai Billing

Offline Windows software for a charitable trust: donation receipts (money and goods), donors, expense vouchers, reports and backups.
All data is one SQLite file on the user's computer. The app makes no network requests.

| Command | What it does |
| --- | --- |
| `npm start` | Build and open the desktop app |
| `npm test` | Test the data rules |
| `npm run test:app` | Click through the desktop app (needs a display, or `xvfb-run -a`, and Playwright) |
| `npm run build:demo` | Make the one-file browser demo at `release/demo/index.html` |
| `npm run test:demo` | Build the demo and click through it |
| `npm run dist:win` | Make the Windows installer in `release/` (on Linux this needs Wine) |

- `electron/db.cjs`: all data rules. `electron/main.cjs`: window, files, printing, backup.
- `electron/audit.cjs`: the yearly audit books (receipts and payments, cash and bank books, registers, points to check).
- `src/`: screens. `demo/`: runs the same screens and rules in a browser with made-up data.
- Data on Windows: `%APPDATA%\nanmai-billing\nanmai.db`, with 30 daily copies in `backups\`.
- Receipts and vouchers are cancelled with a reason and never deleted, so numbers have no gaps.
- Tax wording lives in `taxNote` in `src/lib.ts`. Have the trust's auditor confirm it before use.
