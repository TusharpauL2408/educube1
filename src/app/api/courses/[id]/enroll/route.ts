import { NextResponse } from "next/server";
import { connectDB } from "@/lib/server/db";
import Course from "@/lib/server/models/Course";
import {
  requireAuth,
  HttpErrors,
  assertObjectId,
} from "@/lib/server/api";

type RouteCtx = { params: { id: string } };

export const POST = requireAuth<RouteCtx>(async (_req, { params }, { user }) => {
  assertObjectId(params.id, "course id");
  await connectDB();

  const course = await Course.findById(params.id);
  if (!course) throw HttpErrors.notFound("Course not found");

  if (course.enrolledStudents.includes(user._id)) {
    throw HttpErrors.conflict("You are already enrolled in this course");
  }

  course.enrolledStudents.push(user._id);
  await course.save();
  return NextResponse.json({ message: "Successfully enrolled in course" });
});
