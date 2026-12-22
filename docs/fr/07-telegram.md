<p align="center"><img src="../assets/docs-fr.png" alt="Documentation" width="100%" /></p>

# 07 — Telegram et e-mails reçus

**DOC-07** &nbsp;·&nbsp; [← Documentation](README.md)

Le site t'envoie des e-mails à chaque événement important. Ceux que tu mets à « Oui » dans **admin > Réglages > Telegram** arrivent aussi
sur Telegram, en un message court avec un bouton « Ouvrir l'admin ». L'e-mail part toujours. Le site passe par l'API officielle des bots
Telegram, gratuite : `frontend/server/helpers/TelegramHelper.ts`. Sans le jeton du bot, rien ne part et le reste du site ne change pas.
Un refus de Telegram ne bloque jamais rien : il est écrit dans les journaux du serveur.

## 01 — Les e-mails que tu reçois

| Événement | Telegram possible |
| --------- | ----------------- |
| Nouvelle réservation, réservation annulée par le visiteur | Oui |
| Quelqu'un attend dans ton salon visio (un e-mail toutes les 10 minutes au plus) | Oui |
| Paiement en ligne reçu, prélèvement automatique refusé | Oui |
| Devis toujours pas signé 7 jours après l'envoi | Oui |
| Formulaire de rétractation reçu | Oui |
| Licence d'un outil DC achetée, demande d'aide envoyée depuis un outil, synchronisation des outils | Oui |
| Code de connexion à l'admin | Oui (à mettre à « Oui » soi-même) |
| Lien de nouveau mot de passe | Non : e-mail seulement |

Depuis le 2026-12-22, tu ne reçois plus de copie des devis, factures et échéanciers envoyés aux clients : l'admin garde la date d'envoi.

Les messages donnent le **même détail que l'e-mail** : nom, e-mail, téléphone et message du visiteur ou du client. Telegram est cité dans
la politique de confidentialité (sous-traitants, transferts hors d'Europe).

## 02 — Créer le bot (une fois)

1. Dans Telegram, ouvrir **@BotFather** (le compte officiel, coche bleue), envoyer `/newbot`.
2. Lui donner un nom (par exemple `Alertes djason-chery.dev`), puis un identifiant qui finit par `bot` (par exemple `djasonchery_alertes_bot`).
3. BotFather répond avec le **jeton** du bot (`123456789:AA…`) : c'est un secret, il ne va que dans le `.env`.

## 03 — Côté site

1. Le jeton dans `TELEGRAM_BOT_TOKEN` : par **admin > Environnement** (appliqué aussitôt), ou à la main dans le `.env.production`
   chez Infomaniak puis redémarrer le site.
2. **admin > Réglages > Telegram** : **Relier Telegram** ouvre le bot ; y appuyer sur **Démarrer**. La fenêtre de l'admin le voit
   toute seule (le lien vaut 10 minutes) et un premier message arrive.
3. Mettre les événements voulus à « Oui » (chaque changement s'enregistre aussitôt), puis **Envoyer un message d'essai**.

Un compte Telegram ouvert sur plusieurs téléphones (ou sur l'ordinateur) les fait **tous** sonner : relier une seule fois suffit.
**Relier un autre compte** ajoute une autre personne (5 comptes au plus), **Délier** arrête tout. Le jeton ne se renouvelle jamais ;
s'il fuit, `/revoke` dans BotFather en donne un nouveau, à remettre dans le `.env`.

## 04 — Les commandes du bot

En ligne, le bot répond aux commandes (menu « / » de Telegram). Seuls les comptes reliés ont une réponse ; les autres lisent « Ce bot est
privé ».

| Commande | Réponse |
| -------- | ------- |
| `/aujourdhui` | Les rendez-vous du jour : heure, type, mode, nom et téléphone |
| `/rdv` | Les 5 prochains rendez-vous |
| `/impayes` | Les factures à encaisser, le total, celles en retard |
| `/devis` | Les devis en attente de signature |
| `/alertes` | Une case par alerte : la toucher l'active ou la coupe (comme admin > Réglages > Telegram) |
| `/admin` | Un bouton vers l'administration |
| `/aide` | La liste des commandes |

Le bouton « Admin » à côté du champ de message ouvre aussi l'administration. Une nouvelle réservation en visio porte un bouton
« Rejoindre le salon ».

Fonctionnement : quand un téléphone est relié depuis l'admin en ligne, le site déclare à Telegram son adresse
`/api/telegram/webhook` (webhook) avec un secret tiré du jeton, et la liste des commandes. Telegram y envoie chaque message ;
`frontend/server/helpers/TelegramBot.ts` répond. En local (http), pas de webhook : la liaison lit les messages du bot
(getUpdates), les commandes ne répondent pas. Si le bot est relié en ligne, la liaison en local échoue (Telegram n'accepte qu'un
des deux modes) : tester en ligne.

---

<p align="center"><sub><a href="06-documents-admin.md">← 06 — L'admin et les documents</a> &nbsp;·&nbsp; <a href="README.md">Documentation</a> &nbsp;·&nbsp; <a href="08-securite.md">08 — Sécurité →</a></sub></p>
