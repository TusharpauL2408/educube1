import { NextResponse } from "next/server";
import { requireAuth, HttpErrors } from "@/lib/server/api";
import { getCloudinary } from "@/lib/server/cloudinary";
import { getImageKit } from "@/lib/server/imagekit";

const ALLOWED_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/x-bibtex",
  "image/jpeg",
  "image/png",
  "image/gif",
  "video/mp4",
  "video/quicktime",
]);

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_MB = MAX_BYTES / (1024 * 1024);

export const POST = requireAuth(async (req) => {
  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const image = formData.get("image") as File | null;
  const upload = file || image;

  if (!upload || typeof upload === "string") {
    throw HttpErrors.badRequest(
      "Please attach a file under the 'file' or 'image' field"
    );
  }
  if (upload.size > MAX_BYTES) {
    throw HttpErrors.badRequest(`File too large (max ${MAX_MB}MB)`);
  }
  if (!ALLOWED_TYPES.has(upload.type)) {
    throw HttpErrors.badRequest(
      "Invalid file type. Allowed: PDF, Word, Excel, BibTeX, images (jpeg/png/gif), and videos (mp4/mov)."
    );
  }

  const buffer = Buffer.from(await upload.arrayBuffer());
  const fileName = upload.name.replace(/[^a-zA-Z0-9.-]/g, "_");

  if (upload.type.startsWith("image/")) {
    const cloudinary = getCloudinary();
    const result: any = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          { folder: "course-resources", resource_type: "image" },
          (err, res) => (err ? reject(err) : resolve(res))
        )
        .end(buffer);
    });

    return NextResponse.json({
      url: result.secure_url,
      publicId: result.public_id,
      fileName: upload.name,
      mimeType: upload.type,
      provider: "cloudinary",
    });
  }

  const imagekit = getImageKit();
  const result = await imagekit.upload({
    file: buffer,
    fileName,
    folder: "/course-resources",
    useUniqueFileName: true,
  });

  const fileUrl =
    upload.type === "application/pdf"
      ? `${result.url}?tr=orig-true`
      : result.url;

  return NextResponse.json({
    url: fileUrl,
    publicId: result.fileId,
    fileName: upload.name,
    mimeType: upload.type,
    provider: "imagekit",
  });
});
