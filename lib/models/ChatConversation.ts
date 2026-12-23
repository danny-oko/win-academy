import mongoose from "mongoose"

const schema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true }, // зочны хөтчид хадгалагдах санамсаргүй түлхүүр
    messages: [{ _id: false, role: { type: String, enum: ["user", "assistant"] }, text: String, at: Date }],
    needsHuman: { type: Boolean, default: false, index: true }, // чатбот хариулж чадаагүй асуулттай
    page: { type: String, default: "" },
  },
  { timestamps: true }
)
schema.index({ updatedAt: 1 }, { expireAfterSeconds: 90 * 24 * 3600 }) // 90 хоногийн дараа автоматаар устана

export default mongoose.models.ChatConversation || mongoose.model("ChatConversation", schema)
