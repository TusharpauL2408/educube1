import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/server/db";
import Course from "@/lib/server/models/Course";
import Enrollment from "@/lib/server/models/Enrollment";
import { requireAuth } from "@/lib/server/api";

export const GET = requireAuth(
  async (_req: NextRequest, _ctx: unknown, { user }) => {
    await connectDB();
    const courses = await Course.find({ instructor: user._id });

    const courseStats = await Promise.all(
      courses.map(async (course: any) => {
        const enrollments = await Enrollment.find({ course: course._id });
        const completedEnrollments = enrollments.filter(
          (e: any) => e.completed
        );
        return {
          _id: course._id,
          title: course.title,
          description: course.description,
          thumbnail: course.thumbnail,
          category: course.category,
          enrollmentCount: enrollments.length,
          completionCount: completedEnrollments.length,
          completionRate:
            enrollments.length > 0
              ? (completedEnrollments.length / enrollments.length) * 100
              : 0,
          avgProgress:
            enrollments.length > 0
              ? enrollments.reduce(
                  (sum: number, e: any) => sum + e.progress,
                  0
                ) / enrollments.length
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
      })
    );

    return NextResponse.json(courseStats);
  },
  { roles: ["instructor"] }
);
