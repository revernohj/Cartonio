// PASSWORDS: use Node's built-in scrypt so stored credentials are never plain text.
const { randomBytes, scrypt: scryptCallback, timingSafeEqual } = require("node:crypto");
const { promisify } = require("node:util");

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const key = await scrypt(password, salt, KEY_LENGTH);
  return `scrypt$${salt}$${key.toString("hex")}`;
}

async function verifyPassword(password, storedHash) {
  const match = /^scrypt\$([a-f0-9]{32})\$([a-f0-9]{128})$/.exec(storedHash || "");
  if (!match) return false;

  const [, salt, expectedHex] = match;
  const expectedKey = Buffer.from(expectedHex, "hex");
  const actualKey = await scrypt(password, salt, KEY_LENGTH);
  return timingSafeEqual(actualKey, expectedKey);
}

module.exports = { hashPassword, verifyPassword };
