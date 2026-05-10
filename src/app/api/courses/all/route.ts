import { NextResponse } from "next/server";
import { connectDB } from "@/lib/server/db";
import Course from "@/lib/server/models/Course";
import { apiHandler } from "@/lib/server/api";

export const dynamic = "force-dynamic";

export const GET = apiHandler(async () => {
  await connectDB();
  const courses = await Course.find();
  return NextResponse.json(courses);
});
