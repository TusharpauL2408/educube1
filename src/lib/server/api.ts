import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import mongoose from "mongoose";
import { env } from "./env";
import { verifyToken } from "./auth";

export class ApiError extends Error {
  status: number;
  expose: boolean;
  details?: unknown;

  constructor(
    message: string,
    status = 500,
    options: { expose?: boolean; details?: unknown } = {}
  ) {
    super(message);
    this.status = status;
    this.expose = options.expose ?? status < 500;
    this.details = options.details;
  }
}

export const HttpErrors = {
  badRequest: (msg = "Bad request", details?: unknown) =>
    new ApiError(msg, 400, { details }),
  unauthorized: (msg = "Please authenticate") => new ApiError(msg, 401),
  forbidden: (msg = "Not authorized") => new ApiError(msg, 403),
  notFound: (msg = "Not found") => new ApiError(msg, 404),
  conflict: (msg = "Conflict") => new ApiError(msg, 409),
  internal: (msg = "Internal server error") => new ApiError(msg, 500),
};

type Handler<TCtx> = (
  req: NextRequest,
  ctx: TCtx
) => Promise<NextResponse | Response> | NextResponse | Response;

/**
 * Throw a 400 if the given string isn't a valid Mongo ObjectId.
 * Avoids letting malformed IDs reach Mongoose where they'd produce
 * 500-level CastErrors with leaky details.
 */
export function assertObjectId(id: string, label = "id") {
  if (!mongoose.isValidObjectId(id)) {
    throw HttpErrors.badRequest(`Invalid ${label}`);
  }
}

/**
 * Wrap a handler so the user object is resolved from the JWT before
 * the inner function runs. Throws 401 if the token is missing/invalid.
 */
export function requireAuth<TCtx = unknown>(
  handler: (
    req: NextRequest,
    ctx: TCtx,
    auth: { user: any; token: string }
  ) => Promise<NextResponse | Response> | NextResponse | Response,
  options: { roles?: Array<"learner" | "instructor"> } = {}
) {
  return apiHandler<TCtx>(async (req, ctx) => {
    const auth = await verifyToken(req);
    if (!auth.ok) return auth.response;

    if (options.roles && options.roles.length > 0) {
      if (!options.roles.includes(auth.user.role)) {
        throw HttpErrors.forbidden(
          `This action requires one of: ${options.roles.join(", ")}`
        );
      }
    }

    return handler(req, ctx, { user: auth.user, token: auth.token });
  });
}

/**
 * Wrap a Next.js route handler with consistent error handling.
 *
 * - ApiError → status + sanitized message
 * - ZodError → 400 with validation issues
 * - Mongo duplicate key (E11000) → 409
 * - Anything else → 500, with stack-trace details only in development
 */
export function apiHandler<TCtx = unknown>(handler: Handler<TCtx>) {
  return async (req: NextRequest, ctx: TCtx) => {
    try {
      return await handler(req, ctx);
    } catch (error: any) {
      if (error instanceof ApiError) {
        return NextResponse.json(
          {
            message: error.expose ? error.message : "Internal server error",
            ...(error.expose && error.details
              ? { details: error.details }
              : {}),
          },
          { status: error.status }
        );
      }

      if (error instanceof ZodError) {
        return NextResponse.json(
          {
            message: "Validation failed",
            details: error.errors.map((e) => ({
              path: e.path.join("."),
              message: e.message,
            })),
          },
          { status: 400 }
        );
      }

      // Mongo duplicate key
      if (error?.code === 11000) {
        return NextResponse.json(
          { message: "Duplicate value", details: error?.keyValue },
          { status: 409 }
        );
      }

      // Always log unhandled errors server-side
      console.error("[api] unhandled error:", error);

      return NextResponse.json(
        {
          message: "Internal server error",
          ...(env.isDev && error instanceof Error
            ? { error: error.message, stack: error.stack }
            : {}),
        },
        { status: 500 }
      );
    }
  };
}
