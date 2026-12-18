const { db } = require("../database/database");
const { hashPassword, verifyPassword } = require("../auth/passwords");

const COOKIE_NAME = "cartonio.sid";
const MAX_NAME_LENGTH = 120;
const MAX_EMAIL_LENGTH = 254;
const MAX_PASSWORD_LENGTH = 128;

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role === "customer" ? "renter" : user.role
  };
}

function saveUserSession(req, user) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error);
      req.session.user = user;
      req.session.save((saveError) => saveError ? reject(saveError) : resolve());
    });
  });
}

async function login(req, res, next) {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
    return res.status(400).json({ message: "Enter your email and password." });
  }

  try {
    const user = db.prepare(`
      SELECT id, name, email, password_hash AS passwordHash, role
      FROM users
      WHERE email = ?
    `).get(email.trim().toLowerCase());

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return res.status(401).json({ message: "Email or password is incorrect." });
    }

    await saveUserSession(req, publicUser(user));

    return res.json({ user: req.session.user });
  } catch (error) {
    return next(error);
  }
}

async function register(req, res, next) {
  const { name, email, password } = req.body ?? {};
  const normalizedName = typeof name === "string" ? name.trim() : "";
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

  if (!normalizedName || !normalizedEmail || typeof password !== "string" || !password) {
    return res.status(400).json({ message: "Enter your full name, email, and password." });
  }
  if (normalizedName.length > MAX_NAME_LENGTH) {
    return res.status(400).json({ message: `Your name must be ${MAX_NAME_LENGTH} characters or fewer.` });
  }
  if (
    normalizedEmail.length > MAX_EMAIL_LENGTH
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
  ) {
    return res.status(400).json({ message: "Enter a valid email address." });
  }
  if (password.length < 8 || password.length > MAX_PASSWORD_LENGTH) {
    return res.status(400).json({
      message: `Your password must be between 8 and ${MAX_PASSWORD_LENGTH} characters.`
    });
  }

  let user;
  try {
    if (db.prepare("SELECT id FROM users WHERE email = ?").get(normalizedEmail)) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const passwordHash = await hashPassword(password);
    const result = db.prepare(`
      INSERT INTO users (name, email, password_hash, role)
      VALUES (?, ?, ?, ?)
    `).run(normalizedName, normalizedEmail, passwordHash, "renter");
    user = publicUser({
      id: Number(result.lastInsertRowid),
      name: normalizedName,
      email: normalizedEmail,
      role: "renter"
    });
  } catch (error) {
    try {
      if (db.prepare("SELECT id FROM users WHERE email = ?").get(normalizedEmail)) {
        return res.status(409).json({ message: "An account with this email already exists." });
      }
    } catch (lookupError) {
      return next(lookupError);
    }
    return next(error);
  }

  try {
    await saveUserSession(req, user);
    return res.status(201).json({ user });
  } catch (error) {
    return next(error);
  }
}

function logout(req, res, next) {
  if (!req.session) return res.json({ message: "You are logged out." });

  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie(COOKIE_NAME, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production"
    });
    return res.json({ message: "You are logged out." });
  });
}

function getCurrentUser(req, res) {
  return res.json({ user: req.session?.user || null });
}

module.exports = { getCurrentUser, login, logout, register };
