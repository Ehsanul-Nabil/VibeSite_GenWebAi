import crypto from "crypto";

const RAW_KEY =
  process.env.DB_ENCRYPTION_KEY ||
  crypto.createHash("sha256").update(process.env.JWT_SECRET || "vibesite-dev-vault-key").digest("hex");

const KEY_BUFFER = Buffer.from(RAW_KEY.slice(0, 64), "hex");

export function encryptSecret(plainText) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", KEY_BUFFER, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptSecret(cipherPayload) {
  const [ivHex, tagHex, dataHex] = String(cipherPayload).split(":");
  if (!ivHex || !tagHex || !dataHex) throw new Error("Malformed encrypted secret");
  const decipher = crypto.createDecipheriv("aes-256-gcm", KEY_BUFFER, Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

// Mask password in URI before returning metadata to frontend
export function maskConnectionUri(uri) {
  return String(uri).replace(/:\/\/([^:]+):([^@]+)@/, "://$1:****@");
}

// SSRF & format validation before attempting outbound DB connection
export function validateDatabaseUri(uri) {
  const trimmed = String(uri || "").trim();
  if (!/^(mongodb(\+srv)?|postgres(ql)?|mysql):\/\//i.test(trimmed)) {
    throw new Error("Invalid URI scheme. Must start with mongodb+srv://, mongodb://, postgresql://, or mysql://");
  }

  // Block cloud metadata & private link-local endpoints (SSRF protection)
  const BLOCKED_HOSTS = /(169\.254\.169\.254|metadata\.google\.internal|0\.0\.0\.0)/i;
  if (BLOCKED_HOSTS.test(trimmed)) {
    throw new Error("Blocked host in connection URI for security reasons.");
  }

  return trimmed;
}