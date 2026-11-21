import jwt from "jsonwebtoken";

export const verifyToken = (req, res, next) => {
  try {
    if (req.headers["x-user-id"]) {
      req.user = {
        id: req.headers["x-user-id"],
        name: req.headers["x-user-name"] || "VibeSite User",
        email: req.headers["x-user-email"] || "",
      };
      return next();
    }

    const token =
      req.cookies?.token ||
      req.cookies?.jwt ||
      (req.headers.authorization?.startsWith("Bearer ")
        ? req.headers.authorization.split(" ")[1]
        : null);

    if (!token) {
      return res.status(401).json({ error: "Unauthorized: No token provided" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
      id: decoded.id || decoded._id || decoded.userId,
      name: decoded.name || "VibeSite Creator",
      email: decoded.email || "",
    };

    next();
  } catch (error) {
    return res.status(401).json({ error: "Unauthorized: Invalid or expired token" });
  }
};