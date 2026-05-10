import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/api";
import { getImageKit } from "@/lib/server/imagekit";

export const GET = requireAuth(async (req) => {
  const url = new URL(req.url);
  const token = url.searchParams.get("token") || undefined;
  const expire = Math.floor(Date.now() / 1000) + 60 * 10;

  const imagekit = getImageKit();
  const signature = imagekit.getAuthenticationParameters(token, expire);
  return NextResponse.json(signature);
});
