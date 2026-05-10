import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/server/db";
import Course from "@/lib/server/models/Course";
import Enrollment from "@/lib/server/models/Enrollment";
import { requireAuth } from "@/lib/server/api";
import { CreateCourseSchema } from "@/lib/server/validators";

export const GET = requireAuth(async (_req: NextRequest, _ctx: unknown, { user }) => {
  await connectDB();
  const courses = await Course.find({ isDraft: false })
    .populate("instructor", "username email")
    .select(
      "title description thumbnail category difficulty estimatedTotalTime enrolledStudents"
    );

  const courseEnrollmentCounts = await Promise.all(
    courses.map(async (course: any) => {
      const enrollmentCount = await Enrollment.countDocuments({
        course: course._id,
      });
      return { courseId: course._id.toString(), count: enrollmentCount };
    })
  );

  const enrollmentCountMap = new Map<string, number>();
  courseEnrollmentCounts.forEach((item) => {
    enrollmentCountMap.set(item.courseId, item.count);
  });

  const coursesWithEnrollmentData = courses.map((course: any) => {
    const courseObj = course.toObject();
    courseObj.actualEnrollmentCount =
      enrollmentCountMap.get(course._id.toString()) || 0;
    courseObj.isEnrolled = course.enrolledStudents.some(
      (studentId: any) => studentId.toString() === user._id.toString()
    );
    return courseObj;
  });

  return NextResponse.json(coursesWithEnrollmentData);
});

export const POST = requireAuth(
  async (req: NextRequest, _ctx: unknown, { user }) => {
    await connectDB();
    const body = await req.json().catch(() => null);
    const data = CreateCourseSchema.parse(body);

    const course = new Course({
      ...data,
      instructor: user._id,
    });

    await course.save();
    return NextResponse.json(course, { status: 201 });
  },
  { roles: ["instructor"] }
);
