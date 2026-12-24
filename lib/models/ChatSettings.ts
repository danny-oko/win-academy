import mongoose from "mongoose"
import { defaultFaq } from "@/lib/chat-faq"

const schema = new mongoose.Schema(
  {
    key: { type: String, default: "main", unique: true },
    enabled: { type: Boolean, default: false }, // зочдод харагдах эсэх
    faq: { type: String, default: defaultFaq },
    apiKeyEnc: { type: String, default: "" }, // Claude API түлхүүр, AES-256-GCM шифрлэсэн
    apiKeyHint: { type: String, default: "" }, // админд таниулах сүүлийн 4 тэмдэгт
    monthlyLimit: { type: Number, default: 3000 }, // сард AI-аар хариулах мессежийн дээд тоо
  },
  { timestamps: true }
)

export default mongoose.models.ChatSettings || mongoose.model("ChatSettings", schema)
