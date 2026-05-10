import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/api";
import { getImageKit } from "@/lib/server/imagekit";

export const GET = requireAuth(async () => {
  const imagekit = getImageKit();
  const params = imagekit.getAuthenticationParameters();
  return NextResponse.json(params);
});
