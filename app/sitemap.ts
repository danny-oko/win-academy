import { MetadataRoute } from 'next'
import dbConnect from '@/lib/mongoose'
import CourseModel from '@/lib/models/Course'
import PostModel from '@/lib/models/Post'
import { getPublishedPrograms } from '@/lib/in-person'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await dbConnect()
  
  // Get all published courses
  const courses = await CourseModel.find({ 
    status: { $ne: 'archived' } 
  }).select('_id updatedAt').lean()

  const courseUrls = courses.map((course) => ({
    url: `https://winacademy.mn/courses/${course._id}`,
    lastModified: course.updatedAt || new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }))

  const posts = await PostModel.find({ published: true, publishedAt: { $lte: new Date() } })
    .select('slug updatedAt').lean().catch(() => [] as any[])

  const postUrls = (posts as any[]).map((p) => ({
    url: `https://winacademy.mn/news/${p.slug}`,
    lastModified: p.updatedAt || new Date(),
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }))

  const programUrls = (await getPublishedPrograms()).map((p) => ({
    url: `https://winacademy.mn/in-person/${p.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }))

  const staticPages = ['/in-person', '/consulting', '/news', '/resources', '/about'].map((path) => ({
    url: `https://winacademy.mn${path}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }))

  return [
    ...staticPages,
    ...programUrls,
    ...postUrls,
    {
      url: 'https://winacademy.mn',
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: 'https://winacademy.mn/courses',
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: 'https://winacademy.mn/login',
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: 'https://winacademy.mn/register',
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: 'https://winacademy.mn/dashboard',
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.6,
    },
    ...courseUrls,
  ]
}
