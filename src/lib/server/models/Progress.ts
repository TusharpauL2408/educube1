import mongoose from "mongoose";

const progressSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Course",
    required: true,
  },
  completedResources: [{ resourceId: String, completedAt: Date }],
  lastAccessed: { type: Date, default: Date.now },
  progress: { type: Number, default: 0, min: 0, max: 100 },
  score: { type: Number, default: 0, min: 0, max: 100 },
});

progressSchema.index({ student: 1, course: 1 }, { unique: true });

export const Progress =
  (mongoose.models.Progress as mongoose.Model<any>) ||
  mongoose.model("Progress", progressSchema);

export default Progress;
