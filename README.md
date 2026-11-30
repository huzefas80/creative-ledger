# Creative Ledger

A private-by-default creative work and payment tracker, served as a static GitHub Pages app.

## Enable the website
Open Settings → Pages. Set Source to Deploy from a branch, choose main and /(root), then Save. GitHub shows the live URL after deployment.

## Features
Add, edit and delete creatives; custom brand and format dropdowns; Pending/Paid tracking; static pricing ₹800 and carousel pricing ₹240 per slide; 10% TDS and net totals; month, brand and payment filters; weekly totals; CSV export; JSON backup and restore; local data file autosave where supported.

## Your data
The public repository contains application code only. It does not contain your client/payment entries. Open data file accepts your existing Creative Ledger JSON, including older array backups. Browser storage is local to each device and can be cleared by cleanup utilities. Save to file keeps a separate JSON on your computer. Reconnect it with Open data file after reopening the app. On unsupported browsers Save to file downloads a fresh snapshot. Never commit financial JSON backups to this public repository. No GitHub data sync or login is configured.

## Local use
Download index.html and open it in a browser. No build or dependencies required.
