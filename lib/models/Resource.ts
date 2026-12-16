import mongoose from "mongoose"

/**
 * Үнэгүй татах материал (PDF). Зөвхөн нэвтэрсэн хэрэглэгч татна.
 * storage = "cloudinary": файл Cloudinary-д private байдлаар хадгалагдаж,
 *   татах бүрт 10 минут хүчинтэй гарын үсэгтэй холбоос үүснэ.
 * storage = "url": гадны холбоос (ж: Google Drive). Холбоос нь хуудсан дээр ил харагдахгүй,
 *   зөвхөн нэвтэрсний дараа шилжүүлнэ.
 */
const resourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    category: { type: String, trim: true, default: "" },
    coverImage: { type: String, default: "" },
    storage: { type: String, enum: ["cloudinary", "url"], required: true },
    publicId: { type: String, default: "" },
    externalUrl: { type: String, default: "" },
    fileName: { type: String, default: "" },
    fileSize: { type: Number, default: 0 },
    pageCount: { type: Number, default: 0 },
    published: { type: Boolean, default: true, index: true },
    order: { type: Number, default: 0 },
    downloadCount: { type: Number, default: 0 },
  },
  { timestamps: true }
)

export default mongoose.models.Resource || mongoose.model("Resource", resourceSchema)
