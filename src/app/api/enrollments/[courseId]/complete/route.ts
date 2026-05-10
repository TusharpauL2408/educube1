import { NextResponse } from "next/server";
import { connectDB } from "@/lib/server/db";
import Enrollment from "@/lib/server/models/Enrollment";
import {
  requireAuth,
  HttpErrors,
  assertObjectId,
} from "@/lib/server/api";

type RouteCtx = { params: { courseId: string } };

export const POST = requireAuth<RouteCtx>(async (_req, { params }, { user }) => {
  assertObjectId(params.courseId, "course id");
  await connectDB();

  const enrollment = await Enrollment.findOne({
    user: user._id,
    course: params.courseId,
  });
  if (!enrollment) throw HttpErrors.notFound("Enrollment not found");

  enrollment.modules.forEach((module: any) => {
    module.completed = true;
    module.completedAt = new Date();
    module.lessons.forEach((lesson: any) => {
      lesson.completed = true;
      if (!lesson.completedAt) {
        lesson.completedAt = new Date();
      }
    });
  });

  enrollment.completed = true;
  enrollment.completedAt = new Date();
  enrollment.progress = 100;

  await enrollment.save();
  return NextResponse.json(enrollment);
});
