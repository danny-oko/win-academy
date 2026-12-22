import type { AttendanceStatus, WeeklySlot } from "@/lib/class-utils"

export type Session = {
  _id: string; date: string; start: string; end: string; topic: string; cancelled: boolean
  attendance: { userId: string; status: AttendanceStatus }[]
}
export type Assignment = { _id: string; title: string; description: string; link: string; dueAt: string; maxScore: number }
export type Submission = {
  _id: string; assignmentId: string; userId: string; link: string; note: string; submittedAt: string
  status: "submitted" | "returned" | "graded"; score: number | null; feedback: string
}
export type Student = { _id: string; name: string; email: string; phone: string }
export type ClassData = {
  role: "teacher" | "student"
  class: { _id: string; name: string; program: string; startDate: string; endDate: string; weekly: WeeklySlot[]; room: string; teachers: string[] }
  sessions: Session[]; assignments: Assignment[]; submissions: Submission[]; students: Student[]
  payment?: { price: number; paid: number }
}
export type ViewProps = { data: ClassData; reload: () => Promise<void> }
