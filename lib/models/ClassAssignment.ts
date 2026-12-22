import mongoose from "mongoose"

const classAssignmentSchema = new mongoose.Schema(
  {
    classId: { type: mongoose.Schema.Types.ObjectId, ref: "ClassGroup", required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    link: { type: String, default: "" },
    dueAt: { type: Date, required: true },
    maxScore: { type: Number, default: 100 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
)

export default mongoose.models.ClassAssignment || mongoose.model("ClassAssignment", classAssignmentSchema)
