const User = require("../database/models/user.model");

exports.createUser = async (user) => {
  try {
    const hashedPassword = await User.hashPassword(user.password);
    const newUser = new User({
      username: user.username,
      local: {
        email: user.email,
        password: hashedPassword,
      },
    });
    return newUser.save();
  } catch (e) {
    throw e;
  }
};

exports.findUserPerEmail = (email) => {
  return User.findOne({ "local.email": email }).exec();
};

exports.findUserPerId = (id) => {
  return User.findById(id).exec();
};

exports.findUserPerUsername = (username) => {
  return User.findOne({ username }).exec();
};

const SEARCH_MAX_LENGTH = 50;
const SEARCH_MAX_RESULTS = 10;

// Échappe les caractères spéciaux pour que le texte soit cherché tel quel,
// et non interprété comme une expression régulière.
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

exports.searchUsersPerUsername = async (search) => {
  if (typeof search !== "string") return [];
  const text = search.trim().slice(0, SEARCH_MAX_LENGTH);
  if (!text) return [];
  return User.find({ username: { $regex: `^${escapeRegExp(text)}` } })
    .select("username avatar")
    .limit(SEARCH_MAX_RESULTS)
    .exec();
};

exports.addUserIdToCurrentUserFollowing = (currentUser, userId) => {
  currentUser.following = [...currentUser.following, userId];
  return currentUser.save();
};

exports.removeUserIdToCurrentUserFollowing = (currentUser, userId) => {
  currentUser.following = currentUser.following.filter(
    (objId) => objId.toString() !== userId
  );
  return currentUser.save();
};
