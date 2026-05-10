import { NextResponse } from "next/server";
import { connectDB } from "@/lib/server/db";
import Course from "@/lib/server/models/Course";
import Enrollment from "@/lib/server/models/Enrollment";
import Resource from "@/lib/server/models/Resource";
import { requireAuth } from "@/lib/server/api";

export const GET = requireAuth(async (_req, _ctx: unknown, { user }) => {
  await connectDB();

  const enrollments = await Enrollment.find({ user: user._id }).populate(
    "course",
    "title description thumbnail category"
  );

  const enrolledCourseIds = enrollments.map(
    (enrollment: any) => enrollment.course._id
  );
  const availableCourses = await Course.find({
    _id: { $nin: enrolledCourseIds },
    isDraft: false,
  }).populate("instructor", "username");

  const totalTimeSpent = enrollments.reduce(
    (total: number, enrollment: any) => total + enrollment.totalTimeSpent,
    0
  );
  const coursesInProgress = enrollments.filter(
    (e: any) => e.progress > 0 && e.progress < 100
  ).length;
  const completedCourses = enrollments.filter((e: any) => e.completed).length;
  const averageProgress =
    enrollments.length > 0
      ? enrollments.reduce(
          (total: number, enrollment: any) => total + enrollment.progress,
          0
        ) / enrollments.length
      : 0;

  const recentResources = await Resource.find({
    course: { $in: enrollments.map((e: any) => e.course._id) },
  })
    .sort({ createdAt: -1 })
    .limit(5)
    .populate("course", "title");

  return NextResponse.json({
    enrollments,
    availableCourses,
    recentResources,
    stats: {
      totalTimeSpent,
      coursesInProgress,
      completedCourses,
      averageProgress,
    },
  });
});
