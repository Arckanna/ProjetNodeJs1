const app = require("../app");
const session = require("express-session");
const { MongoStore } = require("connect-mongo");
const { clientPromise } = require("../database");
const env = require("./environment");

app.use(
  session({
    secret: env.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: env.cookieSecure,
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 24 * 14,
    },
    store: MongoStore.create({
      clientPromise: clientPromise.then((m) => m.connection.getClient()),
      ttl: 60 * 60 * 24 * 14,
    }),
  })
);
