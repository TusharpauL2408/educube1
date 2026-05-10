/**
 * Centralized, validated server-side env access.
 *
 * Import `env` from this module instead of reading `process.env.*` directly
 * inside route handlers / server libs. The strict production checks fire
 * lazily — at first read — so `next build` doesn't crash if a placeholder
 * value is in the build environment, but a real request in production will.
 */

const isProd = process.env.NODE_ENV === "production";
// next build sets this; we want validation to skip during the build phase
// itself so CI can produce artifacts without leaking secrets into the
// build env.
const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";

class EnvError extends Error {
  constructor(message: string) {
    super(`[env] ${message}`);
    this.name = "EnvError";
  }
}

const BANNED_SECRETS = new Set([
  "SECRET",
  "secret",
  "changeme",
  "dev_only_change_me_before_deploy",
  "replace_me_with_a_long_random_string",
]);

function readRequired(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    if (isProd && !isBuildPhase) {
      throw new EnvError(`${name} is required in production`);
    }
    return "";
  }
  return value;
}

function readOptional(name: string): string {
  return process.env[name]?.trim() ?? "";
}

function validateJwtSecret(value: string) {
  if (!isProd || isBuildPhase) return;
  if (!value) {
    throw new EnvError("JWT_SECRET is required in production");
  }
  if (BANNED_SECRETS.has(value) || value.length < 32) {
    throw new EnvError(
      "JWT_SECRET is too weak for production (must be >= 32 chars and not a placeholder)."
    );
  }
}

// Lazy proxy so reads happen at runtime, not at import time.
let validatedJwt = false;

export const env = {
  get isProd() {
    return isProd;
  },
  get isDev() {
    return !isProd;
  },
  get MONGODB_URI() {
    return readRequired("MONGODB_URI");
  },
  get JWT_SECRET() {
    const value = readRequired("JWT_SECRET");
    if (!validatedJwt) {
      validateJwtSecret(value);
      validatedJwt = true;
    }
    return value;
  },
  get CLOUDINARY_CLOUD_NAME() {
    return readOptional("CLOUDINARY_CLOUD_NAME");
  },
  get CLOUDINARY_API_KEY() {
    return readOptional("CLOUDINARY_API_KEY");
  },
  get CLOUDINARY_API_SECRET() {
    return readOptional("CLOUDINARY_API_SECRET");
  },
  get IMAGEKIT_PUBLIC_KEY() {
    return readOptional("IMAGEKIT_PUBLIC_KEY");
  },
  get IMAGEKIT_PRIVATE_KEY() {
    return readOptional("IMAGEKIT_PRIVATE_KEY");
  },
  get IMAGEKIT_URL_ENDPOINT() {
    return readOptional("IMAGEKIT_URL_ENDPOINT");
  },
};

export function ensureCloudinaryConfigured() {
  if (
    !env.CLOUDINARY_CLOUD_NAME ||
    !env.CLOUDINARY_API_KEY ||
    !env.CLOUDINARY_API_SECRET
  ) {
    throw new Error("Cloudinary is not configured");
  }
}

export function ensureImageKitConfigured() {
  if (
    !env.IMAGEKIT_PUBLIC_KEY ||
    !env.IMAGEKIT_PRIVATE_KEY ||
    !env.IMAGEKIT_URL_ENDPOINT
  ) {
    throw new Error("ImageKit is not configured");
  }
}
