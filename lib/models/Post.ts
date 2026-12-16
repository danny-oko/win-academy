import mongoose from "mongoose"

/**
 * «Бүтээл ба мэдээ» булангийн нийтлэл.
 * category: "work" — суралцагчдын бүтээл, "news" — сургалтын явц, мэдээ
 */
const postSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    category: { type: String, enum: ["work", "news"], default: "news", index: true },
    excerpt: { type: String, trim: true, default: "" },
    // Энгийн текст. Хоосон мөрөөр тусгаарласан хэсэг бүр тусдаа догол мөр болно.
    content: { type: String, default: "" },
    coverImage: { type: String, default: "" },
    gallery: [{ type: String }],
    // Бүтээлийн зохиогч (суралцагчийн нэр) — заавал биш
    author: { type: String, trim: true, default: "" },
    // Холбогдох анги/хөтөлбөр — заавал биш
    program: { type: String, trim: true, default: "" },
    published: { type: Boolean, default: true, index: true },
    publishedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
)

export default mongoose.models.Post || mongoose.model("Post", postSchema)
