# Live NutriPlan site snapshot (2026-12-10)

This folder is a byte-for-byte copy of the NutriPlan app that is running on the live host, taken on 10 December 2026.

- Live URL: https://sheryhamza.rf.gd/nutriplan/
- Host: InfinityFree, hosting account `if0_41306818`
- Server path: `htdocs/nutriplan`
- Files: 68

## Why this exists

The PHP/MySQL build of NutriPlan only ever existed on the host. The React app in the root of `main` is the Google AI Studio export pushed on 9 December, and the deployed bundle was built from a later state, so the repo had no copy of what is actually serving users. This branch captures the deployed files.

## What is in here

| Path | What it is |
| --- | --- |
| `index.html` | SPA shell. Loads `assets/index-C0h95kwd.js` and `assets/index-DL6qzgtV.css`, plus `assets/doctor-entry.js` (the doctor card injector). |
| `assets/` | Built React bundle (minified, no source map), the CSS, and `doctor-entry.js`. |
| `api/` | PHP endpoints: auth (`register`, `login`, `logout`, `me`), plans (`generate-plan`), payments (`payments-submit`, `payments-status`, coach and admin billing), coach clients, water reminder, plus `db.php` (shared bootstrap) and the one-time installer. |
| `doctor/` | The doctor account area added on 10 December: signup, login, patient list, patient page (overview / medical file / visits / plan), billing, and `lib.php` (Gemini plan generation with the deterministic base-plan fallback). |
| `schema.sql` | Database schema. |
| `.htaccess` | Rewrites `/api/...` to the PHP endpoints, blocks `schema.sql` and `config.local.php`, and falls back to `index.html` for SPA routes. |

## Values replaced before committing

The live files carried real secrets. These three files were edited in this snapshot only:

1. `config.local.php` - real database host, database name, database user, database password and Gemini API key replaced with `YOUR_*` placeholders.
2. `api/install.token` - the live one-time installer token replaced with `REPLACE_WITH_INSTALL_TOKEN`.
3. `api/install.php` - the installer's pre-filled default database host, name and user replaced with `YOUR_*` placeholders.

Everything else is exactly as it is served. No other file contained a key or a password.

## Notes for the next build

- `assets/` holds 11 JavaScript bundles and 6 stylesheets left behind by earlier deploys. Only `index-C0h95kwd.js` and `index-DL6qzgtV.css` are referenced by `index.html`; the rest are dead weight kept here so the snapshot matches the host exactly. They can be deleted safely.
- The bundle is minified and has no source map, so it cannot be turned back into readable source. If the React front end needs changes, either rebuild from the source in `main` or edit the bundle's source project, not the minified file.
- To redeploy: upload the contents of `nutriplan/` to `htdocs/nutriplan` on the host (FTP host `ftpupload.net`, or the host's file manager), create `config.local.php` from the placeholders, and if the database is empty run `api/install.php` once with the token in `api/install.token`, then delete that token file.
