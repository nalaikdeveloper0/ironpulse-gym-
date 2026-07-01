const jwt = require("jsonwebtoken");

function getJwtSecret() {
  const secret = process.env.JWT_SECRET || process.env.SESSION_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV !== "production") {
    return "dev-only-secret-do-not-use-in-production-32chars";
  }
  throw new Error("JWT_SECRET or SESSION_SECRET must be at least 32 characters.");
}

function signAdminToken(admin) {
  return jwt.sign({ sub: admin.id, email: admin.email, role: "admin" }, getJwtSecret(), {
    expiresIn: "8h",
  });
}

function requireAdmin(req, res, next) {
  const token = req.cookies?.admin_token;
  if (!token) {
    return res.status(401).json({ error: "Authentication required." });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());
    if (payload.role !== "admin") {
      return res.status(403).json({ error: "Forbidden." });
    }
    req.admin = payload;
    next();
  } catch {
    res.clearCookie("admin_token", { httpOnly: true, sameSite: "strict", secure: isSecure() });
    return res.status(401).json({ error: "Session expired. Please log in again." });
  }
}

function isSecure() {
  return process.env.NODE_ENV === "production";
}

function setAdminCookie(res, token) {
  res.cookie("admin_token", token, {
    httpOnly: true,
    sameSite: "strict",
    secure: isSecure(),
    maxAge: 8 * 60 * 60 * 1000,
    path: "/",
  });
}

function clearAdminCookie(res) {
  res.clearCookie("admin_token", {
    httpOnly: true,
    sameSite: "strict",
    secure: isSecure(),
    path: "/",
  });
}

module.exports = { signAdminToken, requireAdmin, setAdminCookie, clearAdminCookie, isSecure };
