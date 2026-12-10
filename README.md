# ProjetNodeJs1 — mini réseau social (type Twitter)

Application web réalisée avec **Node.js / Express** et **MongoDB** : les utilisateurs s'inscrivent, publient de courtes « actus », suivent d'autres utilisateurs et voient un fil d'actualité personnalisé.

## Fonctionnalités

- Inscription et connexion (Passport, stratégie locale, mots de passe hachés avec bcrypt)
- Sessions persistées en base (express-session + connect-mongo)
- Création, modification et suppression d'actus (10 à 250 caractères)
- Fil d'actualité : mes actus + celles des utilisateurs que je suis
- Suivre / ne plus suivre un utilisateur
- Barre de recherche d'utilisateurs
- Page de profil avec changement de photo (upload via multer)
- Routes protégées par un guard d'authentification
- Serveur HTTPS avec redirection automatique depuis HTTP

## Stack technique

| Côté | Outils |
|---|---|
| Serveur | Node.js, Express 5 |
| Base de données | MongoDB, Mongoose 9 |
| Authentification | Passport, passport-local, bcrypt |
| Vues | Pug |
| Upload | Multer |
| Exécution | nodemon (dev), PM2 (prod) |
| Tests | node:test, Supertest, mongodb-memory-server |

## Structure

```
app.js              # Configuration Express
bin/www             # Lancement des serveurs HTTP (redirection) et HTTPS
config/             # Environnement, session, Passport, guards
controllers/        # Logique des routes (actus, auth, users)
database/           # Connexion MongoDB et modèles Mongoose
queries/            # Requêtes vers la base
routes/             # Définition des routes
views/              # Templates Pug
public/             # CSS, JS client, images
tests/              # Tests automatisés
ecosystem.config.js # Configuration PM2
```

## Installation

### Prérequis

- Node.js 20 ou plus
- Une base MongoDB (locale ou Atlas)
- Un certificat SSL (auto-signé suffit en local)

### 1. Installer les dépendances

```bash
npm install
```

### 2. Créer la configuration d'environnement

Le dossier `environment/` n'est pas versionné. Crée `environment/dev.js` :

```js
module.exports = {
  dbUrl: "mongodb://localhost:27017/projetnodejs1",
  sessionSecret: "une-longue-chaine-aleatoire",
  portHttp: 3000,
  portHttps: 3001,
  key: "./ssl/local.key",
  cert: "./ssl/local.crt",
};
```

Chaque valeur peut aussi être fournie par une variable d'environnement, qui est alors prioritaire : `DB_URL`, `SESSION_SECRET`, `PORT_HTTP`, `PORT_HTTPS`, `SSL_KEY`, `SSL_CERT`.
L'application refuse de démarrer si `dbUrl` ou `sessionSecret` manque.

Pour générer un secret :

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Générer un certificat local

Le dossier `ssl/` n'est pas versionné non plus :

```bash
mkdir ssl
openssl req -x509 -newkey rsa:2048 -nodes -keyout ssl/local.key -out ssl/local.crt -days 365 -subj "/CN=localhost"
```

### 4. Lancer l'application

```bash
npm start
```

Puis ouvre <https://localhost:3001> (le navigateur signalera le certificat auto-signé).

En production avec PM2 (avec un fichier `environment/production.js`) :

```bash
npm run start:prod
```

### 5. Lancer les tests

```bash
npm test
```

Les tests démarrent une base MongoDB temporaire en mémoire : aucune base n'est nécessaire. Le premier lancement télécharge le binaire MongoDB, ce qui prend un peu de temps.

## Sécurité

- Secret de session hors du code (variable d'environnement ou fichier non versionné)
- Cookie de session `httpOnly`, `secure` (HTTPS uniquement) et `SameSite=Lax`
- Mots de passe hachés avec bcrypt
- Actions qui modifient des données (suivre / ne plus suivre) en `POST` et réservées aux utilisateurs connectés
