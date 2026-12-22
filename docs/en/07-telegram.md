<p align="center"><img src="../assets/docs-en.png" alt="Documentation" width="100%" /></p>

# 07 — Telegram and e-mails

**DOC-07** &nbsp;·&nbsp; [← Documentation](README.md)

The site e-mails you at every important event. The ones you set to "Yes" in **admin > Settings > Telegram** also come on Telegram, as a
short message with an "Ouvrir l'admin" button. The e-mail always goes. The site uses the official Telegram Bot API, which is free:
`frontend/server/helpers/TelegramHelper.ts`. Without the bot token nothing is sent and the rest of the site does not change. A refusal
from Telegram never blocks anything: it is written in the server logs.

## 01 — The e-mails you get

| Event | Telegram possible |
| ----- | ----------------- |
| New booking, booking cancelled by the visitor | Yes |
| Someone is waiting in your video room (one e-mail every 10 minutes at most) | Yes |
| Payment received online, automatic debit refused | Yes |
| Quote still not signed 7 days after it was sent | Yes |
| Withdrawal form received | Yes |
| DC tool licence bought, help request sent from a tool, tools sync | Yes |
| Admin login code | Yes (to set to "Yes" yourself) |
| New password link | No: e-mail only |

Since 2026-12-22 you no longer get a copy of the quotes, invoices and payment schedules sent to clients: the admin keeps the sending date.

The messages give the **same details as the e-mail**: name, e-mail, phone and message of the visitor or client. Telegram is named in the
privacy policy (processors, transfers outside Europe).

## 02 — Create the bot (once)

1. In Telegram, open **@BotFather** (the official account, blue tick), send `/newbot`.
2. Give it a name (for example `Alertes djason-chery.dev`), then a username ending in `bot` (for example `djasonchery_alertes_bot`).
3. BotFather answers with the bot **token** (`123456789:AA…`): it is a secret, it only goes in the `.env`.

## 03 — On the site

1. The token in `TELEGRAM_BOT_TOKEN`: through **admin > Environment** (applied at once), or by hand in the `.env.production` at
   Infomaniak, then restart the site.
2. **admin > Settings > Telegram**: **Link Telegram** opens the bot; press **Start** there. The admin window sees it by itself (the link
   lasts 10 minutes) and a first message comes.
3. Set the events you want to "Yes" (each change is saved at once), then **Send a test message**.

One Telegram account open on several phones (or on the computer) makes them **all** ring: linking once is enough. **Link another
account** adds another person (5 accounts at most), **Unlink** stops everything. The token never expires; if it leaks, `/revoke` in
BotFather gives a new one, to put back in the `.env`.

## 04 — The bot commands

Online, the bot answers commands (Telegram "/" menu). Only the linked accounts get an answer; anyone else reads "Ce bot est privé".

| Command | Answer |
| ------- | ------ |
| `/aujourdhui` | Today's appointments: time, type, mode, name and phone |
| `/rdv` | The next 5 appointments |
| `/impayes` | Invoices left to be paid, the total, the late ones |
| `/devis` | Quotes waiting for a signature |
| `/alertes` | One box per alert: a tap switches it on or off (like admin > Settings > Telegram) |
| `/admin` | A button to the admin |
| `/aide` | The command list |

The "Admin" button next to the message field also opens the admin. A new video booking carries a "Rejoindre le salon" button.

How it works: when a phone is linked from the admin online, the site gives Telegram its `/api/telegram/webhook` address (webhook)
with a secret made from the token, and the command list. Telegram sends every message there; `frontend/server/helpers/TelegramBot.ts`
answers. In local (http), no webhook: linking reads the bot messages (getUpdates), the commands do not answer. Once the bot is linked
online, linking in local fails (Telegram takes only one of the two modes): test online.

---

<p align="center"><sub><a href="06-admin-documents.md">← 06 — Admin and documents</a> &nbsp;·&nbsp; <a href="README.md">Documentation</a> &nbsp;·&nbsp; <a href="08-security.md">08 — Security →</a></sub></p>
