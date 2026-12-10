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
| Serveur | Node.js, Express 4 |
| Base de données | MongoDB, Mongoose 5 |
| Authentification | Passport, passport-local, bcrypt |
| Vues | Pug |
| Upload | Multer |
| Exécution | nodemon (dev), PM2 (prod) |

## Structure

```
app.js              # Configuration Express
bin/www             # Lancement des serveurs HTTP (redirection) et HTTPS
config/             # Session, Passport, guards
controllers/        # Logique des routes (actus, auth, users)
database/           # Connexion MongoDB et modèles Mongoose
queries/            # Requêtes vers la base
routes/             # Définition des routes
views/              # Templates Pug
public/             # CSS, JS client, images
ecosystem.config.js # Configuration PM2
```

## Installation

### Prérequis

- Node.js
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
  portHttp: 3000,
  portHttps: 3001,
  key: "./ssl/local.key",
  cert: "./ssl/local.crt",
};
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

> Les scripts `npm start` utilisent la syntaxe `SET NODE_ENV=...` de Windows. Sous macOS / Linux, lance plutôt `NODE_ENV=dev npx nodemon ./bin/www`.

En production avec PM2 :

```bash
npx pm2 start ecosystem.config.js --env production
```

## Pistes d'amélioration

- Sortir le secret de session du code (variable d'environnement)
- Passer le cookie de session en `httpOnly: true` et `secure: true`
- Utiliser des requêtes `POST` plutôt que `GET` pour suivre / ne plus suivre
- Mettre à jour les dépendances (Mongoose 5 → 8)
- Ajouter des tests
