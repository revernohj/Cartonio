// AUTHORIZATION: API routes call this middleware before reading or changing private data.
function requireAuth(req, res, next) {
  if (!req.session?.user) {
    return res.status(401).json({ message: "Please log in to continue." });
  }
  return next();
}

function requireStaff(req, res, next) {
  if (!req.session?.user) {
    return res.status(401).json({ message: "Please log in to continue." });
  }
  if (!["staff", "admin"].includes(req.session.user.role)) {
    return res.status(403).json({ message: "Staff access is required for this action." });
  }
  return next();
}

module.exports = { requireAuth, requireStaff };
