import mongoose from "mongoose"

/** Танхимын нэг анги (элсэлт). Огноо бүгд Улаанбаатарын YYYY-MM-DD текст. */
const classGroupSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    program: { type: String, trim: true, default: "" },
    // Багшийн эрх зөвхөн энэ жагсаалтаас үүснэ
    teacherIds: { type: [mongoose.Schema.Types.ObjectId], ref: "User", default: [], index: true },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    // weekday: 0 = Ням ... 6 = Бямба
    weekly: [{ _id: false, weekday: Number, start: String, end: String }],
    skipDates: { type: [String], default: [] },
    room: { type: String, trim: true, default: "" },
    capacity: { type: Number, default: 0 }, // 0 = хязгааргүй
    price: { type: Number, default: 0 },
    enrollmentOpen: { type: Boolean, default: true },
    archived: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
)

export default mongoose.models.ClassGroup || mongoose.model("ClassGroup", classGroupSchema)
