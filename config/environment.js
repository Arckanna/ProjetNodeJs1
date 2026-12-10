const fs = require("fs");
const path = require("path");

// Les valeurs viennent des variables d'environnement en priorité,
// sinon du fichier environment/<NODE_ENV>.js (non versionné).
const nodeEnv = process.env.NODE_ENV || "dev";
const file = path.join(__dirname, "..", "environment", `${nodeEnv}.js`);
const fromFile = fs.existsSync(file) ? require(file) : {};

const env = {
  nodeEnv,
  dbUrl: process.env.DB_URL || fromFile.dbUrl,
  sessionSecret: process.env.SESSION_SECRET || fromFile.sessionSecret,
  portHttp: process.env.PORT_HTTP || fromFile.portHttp,
  portHttps: process.env.PORT_HTTPS || fromFile.portHttps,
  key: process.env.SSL_KEY || fromFile.key,
  cert: process.env.SSL_CERT || fromFile.cert,
  // Cookie de session envoyé uniquement en HTTPS, sauf si désactivé explicitement.
  cookieSecure:
    (process.env.COOKIE_SECURE ?? String(fromFile.cookieSecure ?? true)) !==
    "false",
};

for (const key of ["dbUrl", "sessionSecret"]) {
  if (!env[key]) {
    throw new Error(
      `Configuration manquante : "${key}" (variable d'environnement ou environment/${nodeEnv}.js)`
    );
  }
}

module.exports = env;
