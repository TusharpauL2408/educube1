import { NextResponse } from "next/server";
import { connectDB } from "@/lib/server/db";
import Enrollment from "@/lib/server/models/Enrollment";
import { requireAuth } from "@/lib/server/api";

export const GET = requireAuth(async (_req, _ctx: unknown, { user }) => {
  await connectDB();

  const enrollments = await Enrollment.find({ user: user._id }).populate({
    path: "course",
    select: "title description thumbnail category",
    populate: { path: "instructor", select: "username" },
  });

  const enhancedEnrollments = enrollments.map((enrollment: any) => {
    let lastActivity = enrollment.updatedAt;
    enrollment.modules.forEach((module: any) => {
      module.lessons.forEach((lesson: any) => {
        if (
          lesson.completedAt &&
          new Date(lesson.completedAt) > new Date(lastActivity)
        ) {
          lastActivity = lesson.completedAt;
        }
      });
    });
    return { ...enrollment.toObject(), lastActivity };
  });

  return NextResponse.json(enhancedEnrollments);
});
