import mongoose from "mongoose"

/** Нэг удаагийн хичээл. Ирц хичээл дотроо хадгалагдана. */
const classSessionSchema = new mongoose.Schema(
  {
    classId: { type: mongoose.Schema.Types.ObjectId, ref: "ClassGroup", required: true },
    date: { type: String, required: true },
    start: { type: String, required: true },
    end: { type: String, default: "" },
    topic: { type: String, trim: true, default: "" },
    cancelled: { type: Boolean, default: false },
    // Багш гараар нэмсэн хичээлийг хуваарь өөрчлөгдөхөд устгахгүй
    extra: { type: Boolean, default: false },
    attendance: [
      {
        _id: false,
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        status: { type: String, enum: ["present", "late", "absent", "excused"] },
      },
    ],
  },
  { timestamps: true }
)
classSessionSchema.index({ classId: 1, date: 1, start: 1 }, { unique: true })

export default mongoose.models.ClassSession || mongoose.model("ClassSession", classSessionSchema)
