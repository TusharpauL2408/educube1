import { NextResponse } from "next/server";
import { connectDB } from "@/lib/server/db";
import Enrollment from "@/lib/server/models/Enrollment";
import {
  requireAuth,
  HttpErrors,
  assertObjectId,
} from "@/lib/server/api";

type RouteCtx = { params: { courseId: string } };

export const GET = requireAuth<RouteCtx>(async (_req, { params }, { user }) => {
  assertObjectId(params.courseId, "course id");
  await connectDB();

  const enrollment = await Enrollment.findOne({
    user: user._id,
    course: params.courseId,
  });
  if (!enrollment) {
    throw HttpErrors.notFound("You are not enrolled in this course");
  }
  return NextResponse.json(enrollment);
});
