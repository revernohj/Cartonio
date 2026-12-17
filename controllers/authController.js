const { db } = require("../database/database");
const { verifyPassword } = require("../auth/passwords");

const COOKIE_NAME = "cartonio.sid";

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role === "customer" ? "renter" : user.role
  };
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

    await new Promise((resolve, reject) => {
      req.session.regenerate((error) => error ? reject(error) : resolve());
    });
    req.session.user = publicUser(user);
    await new Promise((resolve, reject) => {
      req.session.save((error) => error ? reject(error) : resolve());
    });

    return res.json({ user: req.session.user });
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

module.exports = { getCurrentUser, login, logout };
