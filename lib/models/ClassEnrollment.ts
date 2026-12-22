import mongoose from "mongoose"

const classEnrollmentSchema = new mongoose.Schema(
  {
    classId: { type: mongoose.Schema.Types.ObjectId, ref: "ClassGroup", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    status: { type: String, enum: ["pending", "active", "rejected", "left"], default: "pending" },
    paidAmount: { type: Number, default: 0 }, // зөвхөн админ болон тухайн сурагчид харагдана
  },
  { timestamps: true }
)
classEnrollmentSchema.index({ classId: 1, userId: 1 }, { unique: true })

export default mongoose.models.ClassEnrollment || mongoose.model("ClassEnrollment", classEnrollmentSchema)
