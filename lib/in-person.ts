import mongoose from "mongoose"
import dbConnect from "@/lib/mongoose"
import ClassGroup from "@/lib/models/ClassGroup"
import ContractSettings from "@/lib/models/ContractSettings"
import { todayUB } from "@/lib/class-utils"
import InPersonProgramModel from "@/lib/models/InPersonProgram"
import { defaultInPersonPrograms, type InPersonProgram } from "@/lib/data/in-person-programs"

let seedChecked = false

/**
 * Анх удаа (нэг л удаа) өгөгдлийн сан хоосон бол эхний хөтөлбөрийг оруулна.
 * Дараа нь админ бүх хөтөлбөрийг устгасан ч дахин оруулахгүй (app_flags тэмдэглэгээ).
 */
async function ensureSeeded() {
  if (seedChecked) return
  const flags = mongoose.connection.db!.collection<{ _id: string }>("app_flags")
  if (!(await flags.findOne({ _id: "inPersonProgramsSeeded" }))) {
    const count = await InPersonProgramModel.estimatedDocumentCount()
    if (count === 0) {
      try {
        await InPersonProgramModel.insertMany(defaultInPersonPrograms, { ordered: false })
      } catch {
        // Зэрэг ачаалсан үед давхардлын алдаа гарч болно — үл тооно
      }
    }
    await flags.updateOne({ _id: "inPersonProgramsSeeded" }, { $set: { at: new Date() } }, { upsert: true })
  }
  seedChecked = true
}

function serialize(doc: any): InPersonProgram {
  return JSON.parse(JSON.stringify(doc))
}

/** Сайтад харагдах (published) хөтөлбөрүүд, эхлэх огноогоор эрэмбэлсэн. */
export async function getPublishedPrograms(): Promise<InPersonProgram[]> {
  try {
    await dbConnect()
    await ensureSeeded()
    const docs = await InPersonProgramModel.find({ published: true }).sort({ order: 1, startDate: 1 }).lean()
    return docs.map(serialize)
  } catch (error) {
    console.error("In-person programs load error:", error)
    return []
  }
}

export async function getPublishedProgram(slug: string): Promise<InPersonProgram | null> {
  try {
    await dbConnect()
    await ensureSeeded()
    const doc = await InPersonProgramModel.findOne({ slug: slug.toLowerCase(), published: true }).lean()
    return doc ? serialize(doc) : null
  } catch (error) {
    console.error("In-person program load error:", error)
    return null
  }
}

export async function getAllProgramsForAdmin(): Promise<InPersonProgram[]> {
  await dbConnect()
  await ensureSeeded()
  const docs = await InPersonProgramModel.find({}).sort({ order: 1, startDate: -1 }).lean()
  return docs.map(serialize)
}

/** Онлайн элсэлт нээлттэй эсэх, үнэ дээр НӨАТ нэмэгдэх эсэх */
export async function getEnrollmentState(p: InPersonProgram) {
  const closed = { open: false, vat: false }
  if (!p.classId) return closed
  try {
    await dbConnect()
    const s: any = await ContractSettings.findOne({ key: "main" }).select("enabled vat").lean()
    const open = s?.enabled === true && !!(await ClassGroup.exists({ _id: p.classId, archived: false, enrollmentOpen: true, endDate: { $gte: todayUB() } }))
    return { open, vat: open && s.vat !== false }
  } catch {
    return closed
  }
}
