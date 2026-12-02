export function requireRole(...allowedRoles) {
  const allowed = allowedRoles.map((r) => String(r).toLowerCase());

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: "Access denied. No session token provided.",
      });
    }

    console.log(req.user)
  
    const role = String(req.user.role || "user").toLowerCase();
    if (!allowed.includes(role)) {
      return res.status(403).json({
        error: "Forbidden. Insufficient permissions.",
      });
    }

    return next();
  };
}