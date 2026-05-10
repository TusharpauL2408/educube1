import { NextResponse } from "next/server";
import { requireAuth, HttpErrors } from "@/lib/server/api";
import { getImageKit } from "@/lib/server/imagekit";

export const POST = requireAuth(async (req) => {
  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const folder = (formData.get("folder") as string) || "educube";
  const isVideo = formData.get("isVideo") === "true";

  if (!file || typeof file === "string") {
    throw HttpErrors.badRequest("Please attach a file under the 'file' field");
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  const options: any = {
    file: buffer,
    fileName: file.name,
    folder,
    useUniqueFileName: true,
  };
  if (isVideo) {
    options.tags = ["video", "course"];
  }

  const imagekit = getImageKit();
  const result = await imagekit.upload(options);

  return NextResponse.json({
    url: result.url,
    publicId: result.fileId,
    fileName: result.name,
    mimeType: file.type,
  });
});
