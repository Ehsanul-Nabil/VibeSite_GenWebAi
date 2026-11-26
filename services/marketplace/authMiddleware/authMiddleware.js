import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "fallback_secret";

export function authMiddleware(req, res, next) {
  const token = req.cookies?.token;

  if (!token) {
    return res.status(401).json({
      error: "Access denied. No session token provided.",
    });
  }

  try {
    console.log("hiiejijidiid")
    console.log(JWT_SECRET)
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = {
      ...decoded,
      role: decoded.role || "user",
    };
    return next();
  } catch (error) {
    return res.status(401).json({
      error: "Session expired or invalid. Please sign in again.",
    });
  }
}