const buckets = new Map();

export function createRateLimiter({ windowMs = 60_000, maxRequests = 30, keyPrefix = "default" }) {
  return (req, res, next) => {
    const actorKey = req.user?.userId || req.user?._id || req.ip || "anonymous";
    const bucketKey = `${keyPrefix}:${actorKey}`;
    const now = Date.now();

    let entry = buckets.get(bucketKey);
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      buckets.set(bucketKey, entry);
    }

    entry.count += 1;

    const remaining = Math.max(0, maxRequests - entry.count);
    res.setHeader("X-RateLimit-Limit", String(maxRequests));
    res.setHeader("X-RateLimit-Remaining", String(remaining));
    res.setHeader("X-RateLimit-Reset", String(Math.ceil(entry.resetAt / 1000)));

    if (entry.count > maxRequests) {
      return res.status(429).json({
        error: "Rate limit exceeded. Please wait a moment before sending more requests.",
      });
    }

    return next();
  };
}