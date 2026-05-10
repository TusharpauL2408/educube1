import mongoose from "mongoose";

const resourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    type: {
      type: String,
      required: true,
      enum: ["pdf", "word", "excel", "bibtex", "video", "link"],
    },
    url: { type: String, required: true },
    fileId: { type: String, required: true },
    fileName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    estimatedTime: { type: Number },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },
  },
  { timestamps: true }
);

export const Resource =
  (mongoose.models.Resource as mongoose.Model<any>) ||
  mongoose.model("Resource", resourceSchema);

export default Resource;
