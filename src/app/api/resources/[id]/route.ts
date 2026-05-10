import { NextResponse } from "next/server";
import { connectDB } from "@/lib/server/db";
import Resource from "@/lib/server/models/Resource";
import {
  requireAuth,
  HttpErrors,
  assertObjectId,
} from "@/lib/server/api";
import { getImageKit } from "@/lib/server/imagekit";

type RouteCtx = { params: { id: string } };

export const DELETE = requireAuth<RouteCtx>(
  async (_req, { params }, { user }) => {
    assertObjectId(params.id, "resource id");
    await connectDB();

    const resource = await Resource.findById(params.id);
    if (!resource) throw HttpErrors.notFound("Resource not found");

    const isOwner = resource.author.toString() === user._id.toString();
    if (!isOwner && user.role !== "instructor") {
      throw HttpErrors.forbidden("You cannot delete this resource");
    }

    if (resource.fileId) {
      try {
        const imagekit = getImageKit();
        await imagekit.deleteFile(resource.fileId);
      } catch (deleteError) {
        console.error("Error deleting file from ImageKit:", deleteError);
      }
    }

    await Resource.findByIdAndDelete(params.id);
    return NextResponse.json({ message: "Resource deleted" });
  }
);
