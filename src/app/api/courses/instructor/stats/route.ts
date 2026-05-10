import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/server/db";
import Course from "@/lib/server/models/Course";
import Enrollment from "@/lib/server/models/Enrollment";
import { requireAuth } from "@/lib/server/api";

export const GET = requireAuth(
  async (_req: NextRequest, _ctx: unknown, { user }) => {
    await connectDB();
    const courses = await Course.find({ instructor: user._id });
    const courseIds = courses.map((c: any) => c._id);
    const enrollments = await Enrollment.find({
      course: { $in: courseIds },
    });

    const totalEnrollments = enrollments.length;
    const completedEnrollments = enrollments.filter((e: any) => e.completed);
    const totalCompletions = completedEnrollments.length;
    const avgCompletionRate =
      totalEnrollments > 0
        ? (totalCompletions / totalEnrollments) * 100
        : 0;

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentEnrollments = enrollments.filter(
      (e: any) => new Date(e.createdAt) >= thirtyDaysAgo
    ).length;

    const courseStats = courses.map((course: any) => {
      const courseEnrollments = enrollments.filter(
        (e: any) => e.course.toString() === course._id.toString()
      );
      const courseCompletions = courseEnrollments.filter(
        (e: any) => e.completed
      );
      return {
        _id: course._id,
        title: course.title,
        description: course.description,
        thumbnail: course.thumbnail,
        category: course.category,
        enrollmentCount: courseEnrollments.length,
        completionCount: courseCompletions.length,
        completionRate:
          courseEnrollments.length > 0
            ? (courseCompletions.length / courseEnrollments.length) * 100
            : 0,
        avgProgress:
          courseEnrollments.length > 0
            ? courseEnrollments.reduce(
                (sum: number, e: any) => sum + e.progress,
                0
              ) / courseEnrollments.length
            : 0,
        totalModules: course.modules.length,
        totalLessons: course.modules.reduce(
          (sum: number, module: any) => sum + module.lessons.length,
          0
        ),
        totalResources: course.resources.length,
        createdAt: course.createdAt,
        updatedAt: course.updatedAt,
      };
    });

    const coursesWithHighestEnrollment = [...courseStats]
      .sort((a, b) => b.enrollmentCount - a.enrollmentCount)
      .slice(0, 3);
    const coursesWithLowestCompletion = [...courseStats]
      .filter((course) => course.enrollmentCount > 0)
      .sort((a, b) => a.completionRate - b.completionRate)
      .slice(0, 3);

    return NextResponse.json({
      totalCourses: courses.length,
      totalEnrollments,
      totalCompletions,
      avgCompletionRate,
      recentEnrollments,
      coursesWithHighestEnrollment,
      coursesWithLowestCompletion,
    });
  },
  { roles: ["instructor"] }
);
