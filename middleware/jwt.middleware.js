require("dotenv").config();
const jwt = require("jsonwebtoken");
const redis = require("redis");

const client = redis.createClient();
client.connect()

function generateToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET_KEY, { expiresIn: "1m" });
}

async function verifyToken(req, resp, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return next(new Error("missing token"));
  }

  const token = authHeader.split(" ")[1];

  const blacklist = await client.get(`blacklist${token}`);
  if (blacklist) {
    return next(new Error("expired token"));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);

    req.user = decoded;

    next();
  } catch (err) {
    return next(err);
  }
}

async function logout(req, resp, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return next(new Error("missing token"));
  }

  const token = authHeader.split(" ")[1];

  const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);

  const currTime = Math.floor(Date.now() / 1000);

  const timeLeft = decoded.exp - currTime;

  if (timeLeft > 0) {
    await client.set(`blacklist${token}`, timeLeft, "true");
  }

  return resp.status(200).json({
    success: true,
    message: "logout successfully",
  });
}

module.exports = { generateToken, verifyToken, logout };
