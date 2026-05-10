import { NextResponse } from "next/server";
import { connectDB } from "@/lib/server/db";
import Course from "@/lib/server/models/Course";
import {
  requireAuth,
  HttpErrors,
  assertObjectId,
} from "@/lib/server/api";
import { CourseProgressSchema } from "@/lib/server/validators";

type RouteCtx = { params: { id: string } };

export const GET = requireAuth<RouteCtx>(async (_req, { params }, { user }) => {
  assertObjectId(params.id, "course id");
  await connectDB();

  const course = await Course.findById(params.id);
  if (!course) throw HttpErrors.notFound("Course not found");

  const userProgress = course.progress.filter(
    (p: any) => p.student.toString() === user._id.toString()
  );
  return NextResponse.json(userProgress);
});

export const POST = requireAuth<RouteCtx>(async (req, { params }, { user }) => {
  assertObjectId(params.id, "course id");
  await connectDB();

  const body = await req.json().catch(() => null);
  const data = CourseProgressSchema.parse(body);

  const course = await Course.findById(params.id);
  if (!course) throw HttpErrors.notFound("Course not found");

  if (!course.enrolledStudents.includes(user._id)) {
    throw HttpErrors.forbidden("You are not enrolled in this course");
  }

  const progressRecord: any = {
    student: user._id,
    moduleId: data.moduleId,
    lessonId: data.lessonId,
    completed: data.progress.completed,
    timeSpent: data.progress.timeSpent,
    quizScore: data.progress.quizScore,
  };

  const existingProgress = course.progress.findIndex(
    (p: any) =>
      p.student.toString() === user._id.toString() &&
      p.moduleId === data.moduleId &&
      p.lessonId === data.lessonId
  );

  if (existingProgress > -1) {
    course.progress[existingProgress] = progressRecord;
  } else {
    course.progress.push(progressRecord);
  }

  await course.save();
  return NextResponse.json({ message: "Progress updated successfully" });
});
