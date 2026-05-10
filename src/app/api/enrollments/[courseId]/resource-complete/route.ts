import { NextResponse } from "next/server";
import { connectDB } from "@/lib/server/db";
import Enrollment from "@/lib/server/models/Enrollment";
import {
  requireAuth,
  HttpErrors,
  assertObjectId,
} from "@/lib/server/api";
import { ResourceCompleteSchema } from "@/lib/server/validators";

type RouteCtx = { params: { courseId: string } };

export const POST = requireAuth<RouteCtx>(async (req, { params }, { user }) => {
  assertObjectId(params.courseId, "course id");
  await connectDB();

  const body = await req.json().catch(() => null);
  const data = ResourceCompleteSchema.parse(body);

  const enrollment = await Enrollment.findOne({
    user: user._id,
    course: params.courseId,
  });
  if (!enrollment) throw HttpErrors.notFound("Enrollment not found");

  let resourceTracked = false;

  if (data.moduleId && data.lessonId) {
    const moduleIndex = enrollment.modules.findIndex(
      (m: any) => m.moduleId.toString() === data.moduleId
    );
    if (moduleIndex === -1) throw HttpErrors.notFound("Module not found");

    const lessonIndex = enrollment.modules[moduleIndex].lessons.findIndex(
      (l: any) => l.lessonId.toString() === data.lessonId
    );
    if (lessonIndex === -1) throw HttpErrors.notFound("Lesson not found");

    if (!enrollment.modules[moduleIndex].lessons[lessonIndex].resources) {
      enrollment.modules[moduleIndex].lessons[lessonIndex].resources = [];
    }

    const resourceIndex = enrollment.modules[moduleIndex].lessons[
      lessonIndex
    ].resources.findIndex(
      (r: any) => r.resourceId.toString() === data.resourceId
    );

    if (resourceIndex === -1) {
      enrollment.modules[moduleIndex].lessons[lessonIndex].resources.push({
        resourceId: data.resourceId,
        timeSpent: data.timeSpent || 0,
        completed: true,
        completedAt: Date.now(),
      });
    } else {
      const resource =
        enrollment.modules[moduleIndex].lessons[lessonIndex].resources[
          resourceIndex
        ];
      resource.timeSpent =
        (resource.timeSpent || 0) + (data.timeSpent || 0);
      resource.completed = true;
      resource.completedAt = Date.now();
    }

    resourceTracked = true;
  }

  if (!resourceTracked) {
    if (!enrollment.completedResources) {
      enrollment.completedResources = [];
    }
    const existingResourceIndex = enrollment.completedResources.findIndex(
      (r: any) => r.resourceId.toString() === data.resourceId
    );
    if (existingResourceIndex === -1) {
      enrollment.completedResources.push({
        resourceId: data.resourceId,
        completedAt: Date.now(),
      });
    }
  }

  enrollment.resourcesCompleted = (enrollment.resourcesCompleted || 0) + 1;
  enrollment.resourceTimeSpent =
    (enrollment.resourceTimeSpent || 0) + (data.timeSpent || 0);
  enrollment.totalTimeSpent =
    (enrollment.totalTimeSpent || 0) + (data.timeSpent || 0);

  await enrollment.save();
  return NextResponse.json(enrollment);
});
