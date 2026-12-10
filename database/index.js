const mongoose = require("mongoose");
const env = require("../config/environment");

exports.clientPromise = mongoose.connect(env.dbUrl).catch((err) => {
  console.log(err);
  throw err;
});
