import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/server/auth";

export async function GET(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth.ok) return auth.response;

  const { user } = auth;
  return NextResponse.json({
    id: user._id,
    username: user.username,
    email: user.email,
    role: user.role,
  });
}
