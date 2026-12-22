import mongoose from "mongoose"

const paymentSchema = new mongoose.Schema(
  {
    n: { type: Number, required: true },
    dueDate: { type: String, required: true }, // YYYY-MM-DD, Улаанбаатар
    base: { type: Number, required: true },
    vat: { type: Number, default: 0 },
    total: { type: Number, required: true },
    status: { type: String, enum: ["unpaid", "paid"], default: "unpaid" },
    paidAt: Date,
    claimedAt: Date, // суралцагч «дансаар шилжүүлсэн» гэж мэдэгдсэн
    method: { type: String, enum: ["qpay", "manual"] },
    invoice: { id: String, qrText: String, qrImage: String, urls: [{ _id: false, name: String, description: String, link: String }], createdAt: Date },
  },
  { _id: false }
)

/** Цахим гэрээ. Регистрийн дугаар зөвхөн шифрлэгдсэн хэлбэрээр хадгалагдана. */
const contractSchema = new mongoose.Schema(
  {
    number: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    programId: { type: mongoose.Schema.Types.ObjectId, ref: "InPersonProgram", required: true },
    classId: { type: mongoose.Schema.Types.ObjectId, ref: "ClassGroup", default: null },
    programTitle: { type: String, required: true },
    lastName: { type: String, required: true },
    firstName: { type: String, required: true },
    phone: { type: String, required: true },
    registerEnc: { type: String, required: true },
    guardian: { name: String, phone: String, relation: String },
    plan: { type: String, enum: ["full", "installments"], required: true },
    payments: [paymentSchema],
    // Гарын үсэг зурах үеийн гэрээний яг тэр текст (регистрийн оронд тэмдэглэгээтэй)
    body: { type: String, required: true },
    signature: { type: String, required: true },
    hash: { type: String, required: true },
    consent: { terms: Boolean, privacy: Boolean, at: Date, ip: String, userAgent: String },
    status: { type: String, enum: ["signed", "active", "cancelled"], default: "signed", index: true },
    // Нэг хүн нэг хөтөлбөрт нэг л хүчинтэй гэрээтэй. Цуцлахад хасагдана.
    openKey: { type: String, unique: true, sparse: true },
    enrollNote: { type: String, default: "" },
  },
  { timestamps: true }
)

export default mongoose.models.Contract || mongoose.model("Contract", contractSchema)
