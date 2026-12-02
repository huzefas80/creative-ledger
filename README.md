# Graphicstaan Hub

One workspace for Creative Ledger, Project Reset, and Tea Tracker, using Graphicstaan’s violet, pink, General Sans, and supplied logo.

Open https://huzefas80.github.io/creative-ledger/ . Connect Hub Sync once using a token with Contents read/write access to the private data repository. Changes save locally first; connected sections sync automatically. Use Sync to fetch the latest records from another device.

## Private data

The public repository contains application code and brand assets only. Records live in the selected **private** `huzefas80/creative-ledger-data` repository:

- `creative-ledger-data.json`: work, prices, payment statuses and brand/format options.
- `project-reset-data.json`: habits, daily logs, tasks, notes and Reset settings. Created on first connected sync.
- `tea-tracker-data.json`: beverages, quantities and payment statuses. Copied from the existing private tea repository; the source is retained.

Existing browser records use their original storage keys. Open the Hub on the same browser/device to sync any unsynced Reset records before switching devices. Sync rejects public data repositories and retains local records on conflict. Tokens stay on the device, never in repository source or backups. “Remember” stores credentials in browser storage; use only on a trusted device.

## Reminders

The Reset calendar supports deadlines, notes, reminders and overdue task carryover. Optional browser notifications require permission and the Hub to remain open; this static app does not deliver push notifications while closed.

## Hosting

GitHub Pages: deploy `main`, `/ (root)`. `index.html` is the Hub, with local modules preserving each tracker’s features. The original standalone Tea and Reset repositories are unchanged.
