<p align="center"><img src="../assets/docs-fr.png" alt="Documentation" width="100%" /></p>

# 09 — Mise en ligne

**DOC-09** &nbsp;·&nbsp; [← Documentation](README.md)

Le site et l'API sont une seule application Node.js, hébergée chez **Infomaniak** (HTTPS inclus).

## 01 — Base de données (une seule fois)

Dans le Manager Infomaniak, crée une **base MySQL** et son utilisateur, puis écris son serveur, son nom, l'utilisateur et le mot de passe
dans `.env.production` (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`, voir [Configuration](02-configuration.md)).
La base est séparée des fichiers du site : une nouvelle version n'y touche jamais, Infomaniak la sauvegarde,
et tu la vois dans phpMyAdmin depuis le Manager.

Pour avoir la base prête avant la mise en ligne : phpMyAdmin (la base à gauche) → **Importer** → `mysql/init/example.sql`.
Il contient toutes les tables du site et leurs lignes par défaut (services, taux, agenda), sans donnée personnelle ; il est fait depuis
`frontend/server/helpers/DatabaseSchema.ts`. Le site crée de toute façon les mêmes tables à son démarrage, et Docker exécute ce fichier au premier
démarrage de la base locale. Il peut être importé de nouveau : une table existante est gardée, une ligne n'est jamais ajoutée deux fois.

## 02 — Construire

```bash
npm run build      # ou start.bat → B, sur ton PC seulement
```

Crée `.output/`, la version optimisée pour la production. Lit `.env.production` pour l'adresse publique seulement : aucun secret n'est écrit dans `.output/`, le serveur les lit dans le `.env.production` envoyé avec.

## 03 — Envoyer (Infomaniak)

Infomaniak ne donne un accès SFTP que pendant l'installation : chaque nouvelle version **réinitialise le site**, ce qui efface tous ses fichiers
sur le serveur. La base MySQL n'est pas touchée. Les visiteurs voient une page de maintenance pendant l'opération.

**Avant** : une valeur changée en live (admin → Environnement) est à reporter dans ton `.env.production` local, celui du serveur est effacé.

1. Manager Infomaniak → le site → **Avancé** → onglet **Node.js** → **Réinitialiser**
2. Cocher « J'ai pris connaissance de ces alertes », puis **Réinitialiser le site**
3. Méthode d'installation : **SFTP** → **Sélectionner**. La page affiche un serveur, un utilisateur et un mot de passe **temporaires** (port 22)
4. S'y connecter avec un client SFTP (WinSCP, FileZilla) et envoyer, depuis `frontend/` :

```
.output/            version de production
package.json        commande de démarrage
package-lock.json   versions exactes des modules
.env.production     variables d'environnement
```

5. Une fois l'envoi fini, revenir sur la page → **Installer**
6. Remplir les réglages ci-dessous, puis valider avec le bouton en bas à droite
7. « Votre site a été créé avec succès » → **Accéder au dashboard du site** : Node.js doit être **Actif**
8. Sur le site : se connecter à l'admin, puis **Environnement** → **Tester les services**

Au premier démarrage, le site crée les tables manquantes et le compte admin.
La toute première fois, remplis ensuite **admin → Mes infos** (nom, contact, mentions légales, réseaux sociaux).

## 04 — Réglages Node.js (Infomaniak)

| Réglage | Valeur |
| ------- | ------ |
| Version de Node.js | `24` |
| Utiliser une commande de build | **décoché** : le site est déjà construit dans `.output/` |
| Commande d'exécution | `npm run start` |
| Port d'écoute | `3000` |
| Exécuter l'application après l'installation | **activé** |

## 05 — Sauvegarder et restaurer la base

Toute la base tient dans un fichier SQL : les tables, leurs lignes et les images envoyées depuis l'admin (`dc_uploads`).

**En ligne, tout seul** : **DC Sentinel**, l'outil privé de Djason CHERY, sauvegarde la base de production **chaque dimanche** par
`POST https://djason-chery.dev/api/backup` (`frontend/server/api/backup.ts`, en-tête `X-Backup-Key`). Le site ne garde que l'empreinte SHA-256 de la clé
(`BACKUP_KEY_SHA256` dans `.env.production` ; une clé différente par environnement, vide dans `.env.example` : seule la production est sauvegardée).
Les copies (`.sql.gz`, les 10 plus récentes) sont rangées sur le Google Drive de Djason ; les images sont dans la base, elles en font donc partie.
Pour en remettre une : la décompresser (7-Zip), puis phpMyAdmin du Manager → **Importer**, ou `npm run db:restore` plus bas.

**À la main** (`start.bat` puis `K` / `O` ne servent qu'à la base locale) :

| Action | Commande, dans `frontend/` |
| ------ | --------------------- |
| Sauvegarder la base locale | `npm run db:backup` |
| Sauvegarder la base en ligne | `npm run db:backup -- --env .env.production` |
| Remettre une sauvegarde en local | `npm run db:restore -- ../backups/<fichier>.sql` |
| Remettre une sauvegarde en ligne | `npm run db:restore -- ../backups/<fichier>.sql --env .env.production` (demande de taper le nom de la base) |

- Les fichiers vont dans `backups/` à la racine du projet, jamais envoyé sur Git
- La restauration **remplace** chaque table par celle du fichier : fais d'abord une sauvegarde de l'état actuel
- La base en ligne n'accepte que les ordinateurs autorisés dans le Manager Infomaniak (**Bases de données** → **Accès distant**). Sinon : phpMyAdmin du Manager → **Exporter** pour sauvegarder, **Importer** le fichier pour restaurer
- Infomaniak garde en plus des sauvegardes automatiques de la base : **Manager** → **Bases de données** → **Sauvegardes** → **Restaurer**
- Avant chaque mise en ligne importante : `npm run db:backup -- --env .env.production`

---

<p align="center"><sub><a href="08-securite.md">← 08 — Sécurité</a> &nbsp;·&nbsp; <a href="README.md">Documentation</a> &nbsp;·&nbsp; <a href="10-depannage.md">10 — Dépannage →</a></sub></p>
