/**
 * Танхимын сургалтын хөтөлбөрийн төрөл, туслах функцууд.
 *
 * Хөтөлбөрүүдийг админ хэсгээс (/admin/programs) удирдана — өгөгдөл MongoDB-д хадгалагдана.
 * Доорх `defaultInPersonPrograms` нь зөвхөн анх өгөгдлийн сан хоосон үед автоматаар
 * оруулах эхний өгөгдөл (seed).
 */

export interface ScheduleSlot {
  day: string
  time: string
}

export interface RoadmapMonth {
  label: string
  title: string
  topics: string[]
  deliverables: string[]
}

export interface Instructor {
  name: string
  role: string
  bio: string
  highlights: { value: string; label: string }[]
}

export interface InPersonProgram {
  _id?: string
  published?: boolean
  order?: number
  slug: string
  title: string
  tagline: string
  description: string
  image: string
  duration: string
  /** ISO огноо (YYYY-MM-DD) */
  startDate: string
  endDate: string
  schedule: ScheduleSlot[]
  sessionFormat: string
  lessonCount: string
  price: number
  fullPrice?: number
  classId?: string | null
  installment?: { amount: number; months: number }
  tools: string[]
  outcomes: string[]
  roadmap: RoadmapMonth[]
  instructor?: Instructor
  benefits: { title: string; description: string }[]
}

export const academyContact = {
  address: "Чингэлтэй дүүрэг, 2-р хороо, Урт цагааны уулзвар, Pearl Tower Б корпус, 11 давхар, 1101 тоот",
  addressShort: "Pearl Tower Б корпус, 1101 тоот",
  phones: ["9098-6060", "9016-6060", "8811-8029"],
  email: "info@winacademy.mn",
  mapUrl: "https://maps.app.goo.gl/pKBVKQnzWyDaPTaC9",
  mapEmbed:
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2673.878725907889!2d106.9034160764108!3d47.919383971220334!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x5d9693a886ad7cad%3A0x124c9120b5666cdc!2sWin%20academy!5e1!3m2!1sen!2smn!4v1756355104950!5m2!1sen!2smn",
}

export const defaultInPersonPrograms: InPersonProgram[] = [
  {
    slug: "graphic-design-ai-master",
    title: "График дизайн + AI мастер",
    tagline: "3 сарын дотор дизайнер, видео эдитор, AI контент бүтээгч болно",
    description:
      "Photoshop, Premiere Pro болон Gemini, VEO 3, Claude, Higgsfield зэрэг AI хэрэгслүүдийг бодит ажлын урсгалаар эзэмшиж, сошиал медиа дизайн, рийл бичлэг, AI контент, маркетингийн ур чадвартай болох танхимын сургалт. Хичээл бүр 1 цаг онол, 1 цаг практик даалгавраас бүрдэнэ.",
    image: "/images/graphic-design-ai.jpeg",
    duration: "3 сар",
    startDate: "2026-12-23",
    endDate: "2027-03-30",
    schedule: [
      { day: "Лхагва", time: "18:30 – 20:30" },
      { day: "Баасан", time: "18:30 – 20:30" },
      { day: "Бямба", time: "11:30 – 13:00" },
    ],
    sessionFormat: "1 цаг онол + 1 цаг практик даалгавар",
    lessonCount: "40 гаруй удаагийн хичээл",
    price: 2400000,
    installment: { amount: 800000, months: 3 },
    tools: ["Photoshop", "Premiere Pro", "Gemini", "VEO 3", "Claude", "Higgsfield", "Маркетинг"],
    outcomes: [
      "Сошиал медиа постер, зар сурталчилгааны дизайн хийх",
      "Лого, брошур, брендийн материал бүтээх",
      "Видео эвлүүлж, рийл бэлтгэх",
      "AI ашиглан контент санаа, зураг, бичлэг гаргах",
      "AI-аар судалгаа хийж, маркетингийн шийдэл гаргах",
      "Ажилд орох, захиалга авахад бэлэн портфолиотой болох",
    ],
    roadmap: [
      {
        label: "1-р сар",
        title: "Дизайны суурь ба Photoshop",
        topics: [
          "Дизайны зарчим, өнгө, типографи",
          "Photoshop: давхарга, маск, сонголт, ретуш",
          "Сошиал медиа постер, зар сурталчилгаа",
        ],
        deliverables: ["Сошиал постерын багц", "Бүтээгдэхүүний зар"],
      },
      {
        label: "2-р сар",
        title: "Брэнд, видео ба Premiere Pro",
        topics: [
          "Лого, брошур, брендийн материал",
          "Premiere Pro: эвлүүлэг, өнгө, дуу, хадмал",
          "Рийл, богино бичлэгийн бүтэц",
        ],
        deliverables: ["Лого ба брошур", "3 рийл бичлэг"],
      },
      {
        label: "3-р сар",
        title: "AI контент ба маркетинг",
        topics: [
          "Gemini, Claude-аар судалгаа, контент төлөвлөлт",
          "VEO 3, Higgsfield-ээр AI бичлэг",
          "Маркетингийн ур чадвар, контент стратеги",
        ],
        deliverables: ["AI кампанит ажил", "Төгсөлтийн портфолио"],
      },
    ],
    instructor: {
      name: "Н. Эрхэмбаяр",
      role: "График дизайнер, сургагч багш",
      bio: "2007 оноос хойш дизайны салбарт ажиллаж байгаа. MGL design, Online Mongolia, SRB, Стимо, Бишрэлт групп зэрэг байгууллагад дизайнер, веб дизайнер, сошиал менежерээр ажилласан бөгөөд ЛэндМН ББСБ ХК-д ахлах дизайнер.",
      highlights: [
        { value: "1000+", label: "бүтээгдэхүүн, үйлчилгээн дээр ажилласан" },
        { value: "4", label: "анги төгсгөсөн" },
        { value: "50+", label: "сурагч бэлтгэсэн" },
      ],
    },
    benefits: [
      { title: "Бодит бүтээл", description: "Сургалтын турш хийсэн ажлууд тань портфолио болж үлдэнэ." },
      { title: "3 ур чадвар нэг дор", description: "Дизайнер, видео эдитор, AI контент бүтээгч." },
      { title: "Ажилтайгаа зэрэгцэн", description: "Орой болон Бямба гарагт хичээллэнэ." },
      { title: "Багштай шууд", description: "Танхимд асуулт, шүүмж, зөвлөгөөг шууд авна." },
    ],
  },
]

export type ProgramStatus = "upcoming" | "running" | "finished"

export function getProgramStatus(p: InPersonProgram, now = new Date()): ProgramStatus {
  // Улаанбаатарын цагаар (UTC+8) өдрийн эхлэл/төгсгөл
  const start = new Date(`${p.startDate}T00:00:00+08:00`)
  const end = new Date(`${p.endDate}T23:59:59+08:00`)
  if (now < start) return "upcoming"
  if (now <= end) return "running"
  return "finished"
}

export const programStatusLabel: Record<ProgramStatus, string> = {
  upcoming: "Бүртгэл нээлттэй",
  running: "Хичээллэж байна",
  finished: "Дууссан",
}

export function formatMnDate(iso: string) {
  const [y, m, d] = iso.split("-")
  return `${y}.${m}.${d}`
}

export function formatPrice(n: number) {
  return `${n.toLocaleString("en-US")}₮`
}
