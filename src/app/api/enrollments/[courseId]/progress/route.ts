import { NextResponse } from "next/server";
import { connectDB } from "@/lib/server/db";
import Enrollment from "@/lib/server/models/Enrollment";
import {
  requireAuth,
  HttpErrors,
  assertObjectId,
} from "@/lib/server/api";
import { EnrollmentProgressSchema } from "@/lib/server/validators";

type RouteCtx = { params: { courseId: string } };

export const POST = requireAuth<RouteCtx>(async (req, { params }, { user }) => {
  assertObjectId(params.courseId, "course id");
  await connectDB();

  const body = await req.json().catch(() => null);
  const data = EnrollmentProgressSchema.parse(body);

  const enrollment = await Enrollment.findOne({
    user: user._id,
    course: params.courseId,
  });
  if (!enrollment) throw HttpErrors.notFound("Enrollment not found");

  const moduleIndex = enrollment.modules.findIndex(
    (m: any) => m.moduleId.toString() === data.moduleId
  );
  if (moduleIndex === -1) throw HttpErrors.notFound("Module not found");

  const lessonIndex = enrollment.modules[moduleIndex].lessons.findIndex(
    (l: any) => l.lessonId.toString() === data.lessonId
  );
  if (lessonIndex === -1) throw HttpErrors.notFound("Lesson not found");

  const lesson = enrollment.modules[moduleIndex].lessons[lessonIndex];
  lesson.timeSpent = (lesson.timeSpent || 0) + (data.timeSpent || 0);
  if (data.completed) {
    lesson.completed = true;
    lesson.completedAt = new Date();
  }

  const allLessonsCompleted = enrollment.modules[moduleIndex].lessons.every(
    (l: any) => l.completed
  );
  if (allLessonsCompleted) {
    enrollment.modules[moduleIndex].completed = true;
    enrollment.modules[moduleIndex].completedAt = new Date();
  }

  const totalLessons = enrollment.modules.reduce(
    (sum: number, m: any) => sum + m.lessons.length,
    0
  );
  const completedLessons = enrollment.modules.reduce(
    (sum: number, m: any) =>
      sum + m.lessons.filter((l: any) => l.completed).length,
    0
  );
  enrollment.progress = totalLessons
    ? (completedLessons / totalLessons) * 100
    : 0;

  enrollment.totalTimeSpent = enrollment.modules.reduce(
    (total: number, module: any) =>
      total +
      module.lessons.reduce(
        (sum: number, lesson: any) => sum + (lesson.timeSpent || 0),
        0
      ),
    0
  );

  const allModulesCompleted = enrollment.modules.every(
    (m: any) => m.completed
  );
  if (allModulesCompleted) {
    enrollment.completed = true;
    enrollment.completedAt = new Date();
  }

  await enrollment.save();
  return NextResponse.json(enrollment);
});
