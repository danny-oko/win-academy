import mongoose from "mongoose"

/** Файл хадгалахгүй: Google Drive / Behance холбоос л хадгална. */
const classSubmissionSchema = new mongoose.Schema(
  {
    classId: { type: mongoose.Schema.Types.ObjectId, ref: "ClassGroup", required: true, index: true },
    assignmentId: { type: mongoose.Schema.Types.ObjectId, ref: "ClassAssignment", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    link: { type: String, required: true },
    note: { type: String, default: "" },
    submittedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ["submitted", "returned", "graded"], default: "submitted" },
    score: { type: Number, default: null },
    feedback: { type: String, default: "" },
  },
  { timestamps: true }
)
classSubmissionSchema.index({ assignmentId: 1, userId: 1 }, { unique: true })

export default mongoose.models.ClassSubmission || mongoose.model("ClassSubmission", classSubmissionSchema)
