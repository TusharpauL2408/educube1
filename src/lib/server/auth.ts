import jwt from "jsonwebtoken";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "./db";
import User from "./models/User";
import { env } from "./env";

export type AuthResult =
  | { ok: true; user: any; token: string; response?: undefined }
  | { ok: false; user?: undefined; token?: undefined; response: NextResponse };

const unauthorized = () =>
  NextResponse.json({ message: "Please authenticate" }, { status: 401 });

export async function verifyToken(req: NextRequest): Promise<AuthResult> {
  try {
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice("Bearer ".length).trim()
      : "";

    if (!token) {
      return { ok: false, response: unauthorized() };
    }

    if (!env.JWT_SECRET) {
      return {
        ok: false,
        response: NextResponse.json(
          { message: "Server is not configured" },
          { status: 500 }
        ),
      };
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as { userId: string };

    await connectDB();
    const user = await User.findById(decoded.userId);
    if (!user) {
      return { ok: false, response: unauthorized() };
    }

    return { ok: true, user, token };
  } catch {
    return { ok: false, response: unauthorized() };
  }
}

export function signToken(payload: { userId: string; role: string }) {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: "24h" });
}
