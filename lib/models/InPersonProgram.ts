import mongoose from "mongoose"

const programSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    title: { type: String, required: true, trim: true },
    tagline: { type: String, trim: true, default: "" },
    description: { type: String, default: "" },
    image: { type: String, default: "" },
    duration: { type: String, default: "" },
    startDate: { type: String, required: true }, // YYYY-MM-DD
    endDate: { type: String, required: true },
    schedule: [{ _id: false, day: String, time: String }],
    sessionFormat: { type: String, default: "" },
    lessonCount: { type: String, default: "" },
    price: { type: Number, default: 0 }, // 3 хувааж төлөх нийт дүн
    fullPrice: { type: Number, default: 0 }, // 100% урьдчилж төлөх дүн (0 = price)
    classId: { type: mongoose.Schema.Types.ObjectId, ref: "ClassGroup", default: null }, // онлайн элсэлтийн анги
    installment: {
      type: new mongoose.Schema({ amount: Number, months: Number }, { _id: false }),
      default: undefined,
    },
    tools: [String],
    outcomes: [String],
    roadmap: [
      {
        _id: false,
        label: String,
        title: String,
        topics: [String],
        deliverables: [String],
      },
    ],
    instructor: {
      type: new mongoose.Schema(
        {
          name: String,
          role: String,
          bio: String,
          highlights: [{ _id: false, value: String, label: String }],
        },
        { _id: false }
      ),
      default: undefined,
    },
    benefits: [{ _id: false, title: String, description: String }],
    published: { type: Boolean, default: true, index: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
)

export default mongoose.models.InPersonProgram || mongoose.model("InPersonProgram", programSchema)
