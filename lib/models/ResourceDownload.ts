import mongoose from "mongoose"

/** Хэн, хэзээ, ямар материал татсныг бүртгэнэ (сонирхогч хэрэглэгчдийн жагсаалт болно). */
const resourceDownloadSchema = new mongoose.Schema(
  {
    resourceId: { type: mongoose.Schema.Types.ObjectId, ref: "Resource", required: true, index: true },
    userId: { type: String, default: "" },
    email: { type: String, default: "", index: true },
    name: { type: String, default: "" },
  },
  { timestamps: true }
)

export default mongoose.models.ResourceDownload ||
  mongoose.model("ResourceDownload", resourceDownloadSchema)
