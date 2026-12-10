const { describe, test, before, after, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { MongoMemoryServer } = require("mongodb-memory-server");
const mongoose = require("mongoose");
const request = require("supertest");

let mongo;
let app;
let User;
let Actu;

before(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.NODE_ENV = "test";
  process.env.DB_URL = mongo.getUri();
  process.env.SESSION_SECRET = "secret-de-test";
  process.env.COOKIE_SECURE = "false"; // supertest parle HTTP, pas HTTPS

  app = require("../app");
  User = require("../database/models/user.model");
  Actu = require("../database/models/actu.model");
  await require("../database").clientPromise;
});

afterEach(async () => {
  await User.deleteMany({});
  await Actu.deleteMany({});
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

async function signup(username) {
  await request(app)
    .post("/users/signup")
    .type("form")
    .send({ username, email: `${username}@test.fr`, password: "motdepasse" });
  return User.findOne({ username });
}

async function loggedAgent(username) {
  const agent = request.agent(app);
  const res = await agent
    .post("/auth/signin")
    .type("form")
    .send({ email: `${username}@test.fr`, password: "motdepasse" });
  assert.equal(res.status, 302);
  assert.equal(res.headers.location, "/actu");
  return { agent, res };
}

describe("authentification", () => {
  test("une page protégée redirige vers la connexion", async () => {
    const res = await request(app).get("/actu");
    assert.equal(res.status, 302);
    assert.equal(res.headers.location, "/auth/signin/form");
  });

  test("l'inscription stocke un mot de passe haché", async () => {
    const user = await signup("alice");
    assert.ok(user);
    assert.notEqual(user.local.password, "motdepasse");
    assert.equal(await user.comparePassword("motdepasse"), true);
  });

  test("un mauvais mot de passe est refusé", async () => {
    await signup("alice");
    const res = await request(app)
      .post("/auth/signin")
      .type("form")
      .send({ email: "alice@test.fr", password: "faux" });
    assert.equal(res.status, 200);
    assert.match(res.text, /Wrong password/);
  });

  test("le cookie de session est httpOnly et SameSite=Lax", async () => {
    await signup("alice");
    const { res } = await loggedAgent("alice");
    const cookie = res.headers["set-cookie"].join(";");
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /SameSite=Lax/i);
  });
});

describe("actus", () => {
  test("création d'une actu valide", async () => {
    const alice = await signup("alice");
    const { agent } = await loggedAgent("alice");
    const res = await agent
      .post("/actu")
      .type("form")
      .send({ content: "Ma première actu !" });
    assert.equal(res.status, 302);
    const actus = await Actu.find({ author: alice._id });
    assert.equal(actus.length, 1);
  });

  test("une actu trop courte est refusée", async () => {
    await signup("alice");
    const { agent } = await loggedAgent("alice");
    const res = await agent.post("/actu").type("form").send({ content: "court" });
    assert.equal(res.status, 400);
    assert.equal(await Actu.countDocuments(), 0);
  });
});

describe("suivre / ne plus suivre", () => {
  test("l'ancienne route GET n'existe plus", async () => {
    const bob = await signup("bob");
    const res = await request(app).get(`/users/follow/${bob._id}`);
    assert.equal(res.status, 404);
  });

  test("il faut être connecté pour suivre", async () => {
    const bob = await signup("bob");
    const res = await request(app).post(`/users/follow/${bob._id}`);
    assert.equal(res.status, 302);
    assert.equal(res.headers.location, "/auth/signin/form");
  });

  test("suivre puis ne plus suivre, avec le fil d'actualité", async () => {
    await signup("alice");
    const bob = await signup("bob");
    await Actu.create({ content: "Actu publiée par Bob", author: bob._id });
    const { agent } = await loggedAgent("alice");

    let feed = await agent.get("/actu");
    assert.doesNotMatch(feed.text, /Actu publiée par Bob/);

    await agent.post(`/users/follow/${bob._id}`).expect(302);
    let alice = await User.findOne({ username: "alice" });
    assert.deepEqual(alice.following.map(String), [String(bob._id)]);
    feed = await agent.get("/actu");
    assert.match(feed.text, /Actu publiée par Bob/);

    await agent.post(`/users/unfollow/${bob._id}`).expect(302);
    alice = await User.findOne({ username: "alice" });
    assert.equal(alice.following.length, 0);
  });
});

describe("configuration", () => {
  // Recharge config/environment.js avec des variables d'environnement modifiées.
  function loadEnvironmentWith(overrides) {
    const saved = { ...process.env };
    const modulePath = require.resolve("../config/environment");
    for (const [key, value] of Object.entries(overrides)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    delete require.cache[modulePath];
    try {
      return require(modulePath);
    } finally {
      process.env = saved;
      delete require.cache[modulePath];
    }
  }

  test("le cookie est 'secure' par défaut", () => {
    const env = loadEnvironmentWith({ COOKIE_SECURE: undefined });
    assert.equal(env.cookieSecure, true);
  });

  test("l'application refuse de démarrer sans secret de session", () => {
    assert.throws(
      () => loadEnvironmentWith({ SESSION_SECRET: undefined }),
      /sessionSecret/
    );
  });
});
