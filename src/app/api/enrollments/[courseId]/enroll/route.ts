import { NextResponse } from "next/server";
import { connectDB } from "@/lib/server/db";
import Enrollment from "@/lib/server/models/Enrollment";
import Course from "@/lib/server/models/Course";
import {
  requireAuth,
  HttpErrors,
  assertObjectId,
} from "@/lib/server/api";

type RouteCtx = { params: { courseId: string } };

export const POST = requireAuth<RouteCtx>(async (_req, { params }, { user }) => {
  assertObjectId(params.courseId, "course id");
  await connectDB();

  const course = await Course.findById(params.courseId);
  if (!course) throw HttpErrors.notFound("Course not found");

  const existing = await Enrollment.findOne({
    user: user._id,
    course: course._id,
  });
  if (existing) {
    throw HttpErrors.conflict("You are already enrolled in this course");
  }

  const enrollment = new Enrollment({
    user: user._id,
    course: course._id,
    modules: course.modules.map((module: any) => ({
      moduleId: module._id,
      lessons: module.lessons.map((lesson: any) => ({
        lessonId: lesson._id,
        timeSpent: 0,
        completed: false,
      })),
    })),
  });

  if (!course.enrolledStudents.includes(user._id)) {
    course.enrolledStudents.push(user._id);
    await course.save();
  }

  await enrollment.save();
  return NextResponse.json(enrollment, { status: 201 });
});
