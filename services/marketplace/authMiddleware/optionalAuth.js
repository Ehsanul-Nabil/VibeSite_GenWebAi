import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "fallback_secret";

export function optionalAuth(req, res, next) {
  req.user = null;
  const token = req.cookies?.token;

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = {
      ...decoded,
      role: decoded.role || "user",
    };
  } catch {
    req.user = null;
  }

  return next();
}