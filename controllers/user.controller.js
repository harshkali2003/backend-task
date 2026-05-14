const bcrypt = require("bcrypt");
const redis = require("redis");
const User = require("../models/user.model");
const { generateToken } = require("../middleware/jwt.middleware");

const client = redis.createClient();
client.connect()

exports.register = async (req, resp, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return next(new Error("All fields are required"));
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(new Error("email already registered"));
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    const result = user.toObject();
    delete result.password;

    return resp.status(201).json({
      success: true,
      message: "user registered",
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

exports.login = async (req, resp, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return next(new Error("All fields are required"));
    }

    const isUser = await User.findOne({ email });
    if (!isUser) {
      return next(new Error("You are not registered"));
    }

    const isMatch = await bcrypt.compare(password, isUser.password);
    if (!isMatch) {
      return next(new Error("password is wrong"));
    }

    const result = isUser.toObject();
    delete result.password;
    const token = generateToken(result);

    return resp.status(200).json({
      success: true,
      message: "login successfully",
      token: token,
    });
  } catch (err) {
    return next(err);
  }
};

exports.refreshToken = async (req, resp, next) => {
  try {
    const user = req.user;
    if (!user) {
      return next(new Error("You are not logged in"));
    }
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return next(new Error("missing token"));
    }

    const token = authHeader.split(" ")[1];

    const blacklist = await client.get(`blacklist${token}`);
    if (!blacklist) {
      return next(
        new Error("token is active , so no new token can be created"),
      );
    }

    const token = generateToken(user);

    return resp.status(200).json({
      success: true,
      message: "token recreated",
      token: token,
    });
  } catch (err) {
    return next(err);
  }
};
