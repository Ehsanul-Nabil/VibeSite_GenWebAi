import jwt from "jsonwebtoken";

export function optionalAuth(req, res, next) {
  req.user = null;
  const token = req.cookies?.token;

  if (!token) {
    return next();
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    req.user = null;
  }

  return next();
}