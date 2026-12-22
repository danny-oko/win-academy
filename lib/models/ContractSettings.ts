import mongoose from "mongoose"
import { defaultContractTemplate } from "@/lib/contract-template"

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "main", unique: true },
    enabled: { type: Boolean, default: false }, // онлайн элсэлт нээлттэй эсэх
    vat: { type: Boolean, default: true }, // академи НӨАТ суутган төлөгч эсэх → үнэ дээр 10% нэмнэ
    bankInfo: { type: String, default: "" }, // байгууллагын данс
    template: { type: String, default: defaultContractTemplate },
  },
  { timestamps: true }
)

export default mongoose.models.ContractSettings || mongoose.model("ContractSettings", settingsSchema)
