import { NextResponse } from "next/server";
import { isDBHealthy } from "@/lib/server/db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const dbOk = await isDBHealthy();
  const status = dbOk ? "ok" : "degraded";
  const httpStatus = dbOk ? 200 : 503;

  return NextResponse.json(
    {
      status,
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      checks: {
        database: dbOk ? "ok" : "down",
      },
    },
    { status: httpStatus }
  );
}
