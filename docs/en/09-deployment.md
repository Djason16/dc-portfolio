<p align="center"><img src="../assets/docs-en.png" alt="Documentation" width="100%" /></p>

# 09 — Deployment

**DOC-09** &nbsp;·&nbsp; [← Documentation](README.md)

The site and the API are one Node.js application, hosted on **Infomaniak** (HTTPS included).

## 01 — Database (once)

In the Infomaniak Manager, create a **MySQL database** and its user, then write its server, name, user and password
in `.env.production` (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`, see [Configuration](02-configuration.md)).
The database is separate from the files of the site: deploying a new version never touches it, Infomaniak backs it up,
and you see it in phpMyAdmin from the Manager.

To have the database ready before going online: phpMyAdmin (the database on the left) → **Import** → `mysql/init/example.sql`.
It holds every table of the site and its default rows (services, rates, agenda), no personal data; it is made from
`frontend/server/helpers/DatabaseSchema.ts`. The site makes the same tables at its start anyway, and Docker runs this file on the first start of
the local database. It can be imported again: a table that exists is kept, a row is never added twice.

## 02 — Build

```bash
npm run build      # or start.bat → B, on your PC only
```

This creates `.output/`, the optimized production build. It reads `.env.production` for the public address only: no secret is written into `.output/`, the server reads them in the `.env.production` sent with it.

## 03 — Upload (Infomaniak)

Infomaniak only gives SFTP access during the installation: every new version **resets the site**, which erases all its files on the server.
The MySQL database is not touched. Visitors see a maintenance page meanwhile.

**Before**: copy any value changed live (admin → Environment) into your local `.env.production`, the one on the server is erased.

1. Infomaniak Manager → the site → **Avancé** (Advanced) → **Node.js** tab → **Réinitialiser** (Reset)
2. Tick the box that confirms the warnings, then **Réinitialiser le site**
3. Installation method: **SFTP** → **Sélectionner** (Select). The page shows a **temporary** host, user and password (port 22)
4. Connect with an SFTP client (WinSCP, FileZilla) and upload, from `frontend/`:

```
.output/            production build
package.json        start command
package-lock.json   exact versions of the modules
.env.production     environment variables
```

5. Once the upload is done, go back to the page → **Installer** (Install)
6. Fill in the settings below, then confirm with the button at the bottom right
7. "Votre site a été créé avec succès" → **Accéder au dashboard du site**: Node.js must be **Actif** (active)
8. On the site: log in to the admin, then **Environment** → test the services

On its first start, the site creates the missing tables and the admin account.
The very first time, then fill in **admin → My info** (name, contact, legal notice, social networks).

## 04 — Node.js settings (Infomaniak)

| Setting | Value |
| ------- | ----- |
| Node.js version | `24` |
| Use a build command | **unticked**: the site is already built in `.output/` |
| Run command | `npm run start` |
| Listening port | `3000` |
| Run the application after the installation | **on** |

## 05 — Back up and restore the database

The whole database fits in one SQL file: the tables, their rows and the images uploaded from the admin (`dc_uploads`).

**Online, automatic**: **DC Sentinel**, the private tool of Djason CHERY, backs up the production database **every Sunday** through
`POST https://djason-chery.dev/api/backup` (`frontend/server/api/backup.ts`, `X-Backup-Key` header). The site only keeps the SHA-256 of the key
(`BACKUP_KEY_SHA256` in `.env.production`; a different key per environment, empty in `.env.example`: only production is backed up).
The copies (`.sql.gz`, the 10 newest) are kept on Djason's Google Drive; the images are in the database, so they are part of it.
To restore one: unzip it (7-Zip), then phpMyAdmin from the Manager → **Import**, or `npm run db:restore` below.

**By hand** (`start.bat` then `K` / `O` only work on the local database):

| Action | Command, in `frontend/` |
| ------ | ------------------ |
| Back up the local database | `npm run db:backup` |
| Back up the online database | `npm run db:backup -- --env .env.production` |
| Restore a backup locally | `npm run db:restore -- ../backups/<file>.sql` |
| Restore a backup online | `npm run db:restore -- ../backups/<file>.sql --env .env.production` (asks you to type the database name) |

- Files go to `backups/` at the root of the project, never sent to Git
- A restore **replaces** every table with the one in the file: back up the current state first
- The online database only accepts computers allowed in the Infomaniak Manager (**Databases** → **Remote access**). Otherwise: phpMyAdmin from the Manager → **Export** to back up, **Import** the file to restore
- Infomaniak also keeps automatic backups of the database: **Manager** → **Databases** → **Backups** → **Restore**
- Before any big release: `npm run db:backup -- --env .env.production`

---

<p align="center"><sub><a href="08-security.md">← 08 — Security</a> &nbsp;·&nbsp; <a href="README.md">Documentation</a> &nbsp;·&nbsp; <a href="10-troubleshooting.md">10 — Troubleshooting →</a></sub></p>
