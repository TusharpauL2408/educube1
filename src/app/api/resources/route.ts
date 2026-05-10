import { NextResponse } from "next/server";
import { connectDB } from "@/lib/server/db";
import Resource from "@/lib/server/models/Resource";
import Course from "@/lib/server/models/Course";
import {
  requireAuth,
  HttpErrors,
  assertObjectId,
} from "@/lib/server/api";
import { getImageKit } from "@/lib/server/imagekit";
import { ResourceCreateSchema } from "@/lib/server/validators";

const MAX_BYTES = 10 * 1024 * 1024;

export const GET = requireAuth(async () => {
  await connectDB();
  const resources = await Resource.find()
    .populate("author", "username")
    .populate("course", "title");
  return NextResponse.json(resources);
});

export const POST = requireAuth(async (req, _ctx: unknown, { user }) => {
  await connectDB();

  const formData = await req.formData();
  const file = formData.get("file") as File | null;

  if (!file || typeof file === "string") {
    throw HttpErrors.badRequest("Please attach a file under the 'file' field");
  }

  if (file.size > MAX_BYTES) {
    throw HttpErrors.badRequest(
      `File too large (max ${MAX_BYTES / (1024 * 1024)}MB)`
    );
  }

  const meta = ResourceCreateSchema.parse({
    title: formData.get("title"),
    description: formData.get("description"),
    type: formData.get("type"),
    courseId: formData.get("courseId"),
    estimatedTime: formData.get("estimatedTime")
      ? Number(formData.get("estimatedTime"))
      : undefined,
  });

  assertObjectId(meta.courseId, "course id");

  const course = await Course.findById(meta.courseId);
  if (!course) throw HttpErrors.notFound("Course not found");

  // Only the course's instructor can attach resources to it
  if (course.instructor.toString() !== user._id.toString()) {
    throw HttpErrors.forbidden(
      "Only the course owner can add resources to it"
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const imagekit = getImageKit();
  const result = await imagekit.upload({
    file: buffer,
    fileName: file.name,
    folder: "resources",
  });

  const resource = new Resource({
    ...meta,
    url: result.url,
    fileId: result.fileId,
    fileName: file.name,
    mimeType: file.type,
    size: file.size,
    author: user._id,
    course: meta.courseId,
  });

  const newResource = await resource.save();
  await newResource.populate("author", "username");
  await newResource.populate("course", "title");

  return NextResponse.json(newResource, { status: 201 });
});
