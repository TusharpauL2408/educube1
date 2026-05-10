import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/server/db";
import Course from "@/lib/server/models/Course";
import Enrollment from "@/lib/server/models/Enrollment";
import {
  apiHandler,
  requireAuth,
  HttpErrors,
  assertObjectId,
} from "@/lib/server/api";
import { getCloudinary } from "@/lib/server/cloudinary";

type RouteCtx = { params: { id: string } };

export const GET = apiHandler<RouteCtx>(async (_req, { params }) => {
  assertObjectId(params.id, "course id");
  await connectDB();
  const course = await Course.findById(params.id)
    .populate("instructor", "username email")
    .populate("enrolledStudents", "username email");
  if (!course) throw HttpErrors.notFound("Course not found");
  return NextResponse.json(course);
});

export const PUT = requireAuth<RouteCtx>(
  async (req, { params }, { user }) => {
    assertObjectId(params.id, "course id");
    await connectDB();

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      throw HttpErrors.badRequest("Request body must be JSON");
    }

    const course = await Course.findById(params.id);
    if (!course) throw HttpErrors.notFound("Course not found");
    if (course.instructor.toString() !== user._id.toString()) {
      throw HttpErrors.forbidden("You can only edit your own courses");
    }

    const cloudinary = getCloudinary();

    if (body.thumbnail && course.thumbnail && course.thumbnail.publicId) {
      try {
        await cloudinary.uploader.destroy(course.thumbnail.publicId);
      } catch {
        // ignore — thumbnail may already be gone
      }
    }

    if (body.resources) {
      const removedResources = (course.resources || []).filter(
        (oldResource: any) =>
          oldResource.publicId &&
          !body.resources.some(
            (newResource: any) =>
              newResource.publicId === oldResource.publicId
          )
      );
      for (const resource of removedResources) {
        if (resource.publicId) {
          try {
            await cloudinary.uploader.destroy(resource.publicId);
          } catch {
            // ignore
          }
        }
      }
    }

    const updatedCourse = await Course.findByIdAndUpdate(
      params.id,
      { ...body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );

    return NextResponse.json(updatedCourse);
  },
  { roles: ["instructor"] }
);

export const DELETE = requireAuth<RouteCtx>(
  async (_req, { params }, { user }) => {
    assertObjectId(params.id, "course id");
    await connectDB();

    const course = await Course.findById(params.id);
    if (!course) throw HttpErrors.notFound("Course not found");
    if (course.instructor.toString() !== user._id.toString()) {
      throw HttpErrors.forbidden("You can only delete your own courses");
    }

    await Enrollment.deleteMany({ course: course._id });
    await Course.findByIdAndDelete(params.id);

    const cloudinary = getCloudinary();
    if (course.thumbnail && course.thumbnail.publicId) {
      try {
        await cloudinary.uploader.destroy(course.thumbnail.publicId);
      } catch {
        // ignore
      }
    }
    if (course.resources && course.resources.length > 0) {
      for (const resource of course.resources) {
        if (
          resource.publicId &&
          (resource.publicId.startsWith("educube/") ||
            (resource as any).provider === "cloudinary")
        ) {
          try {
            await cloudinary.uploader.destroy(resource.publicId);
          } catch {
            // ignore
          }
        }
      }
    }

    return NextResponse.json({ message: "Course deleted successfully" });
  },
  { roles: ["instructor"] }
);
