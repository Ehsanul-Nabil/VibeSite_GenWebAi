import mongoose from "mongoose";

export function getHealth(req, res) {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    success: connected,
    service: "marketplace",
    dbState: mongoose.connection.readyState,
    timestamp: new Date().toISOString(),
  });
}

export function getCurrentUserContext(req, res) {
  res.json({
    success: true,
    user: req.user,
  });
}

export function getAdminPing(req, res) {
  res.json({
    success: true,
    message: "Admin access verified",
    adminId: req.user.id,
  });
}