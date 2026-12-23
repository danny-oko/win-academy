"use client"

import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"

interface AdminLayoutProps {
  children: React.ReactNode
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    // Add a small delay to ensure token is properly stored
    const timer = setTimeout(() => {
      checkAuth()
    }, 100)
    
    return () => clearTimeout(timer)
  }, [pathname])

  // Handle redirect when authentication fails
  useEffect(() => {
    if (!isLoading && !isAuthenticated && pathname !== "/admin/login") {
      console.log("Admin layout - redirecting to login")
      router.push("/admin/login")
    }
  }, [isLoading, isAuthenticated, pathname, router])

  // Add admin-page class to body when component mounts
  useEffect(() => {
    document.body.classList.add('admin-page')
    
    // Remove class when component unmounts
    return () => {
      document.body.classList.remove('admin-page')
    }
  }, [])

  const checkAuth = async () => {
    const adminToken = localStorage.getItem("adminToken")
    console.log("🔐 Admin layout - checking auth:", { 
      pathname, 
      hasToken: !!adminToken, 
      tokenLength: adminToken?.length,
      tokenStart: adminToken?.substring(0, 20) + "...",
      tokenEnd: "..." + adminToken?.substring(adminToken.length - 10)
    })
    
    if (!adminToken) {
      console.log("❌ Admin layout - no token, setting unauthenticated")
      setIsAuthenticated(false)
      setIsLoading(false)
      return
    }

    // If we have a token, assume we're authenticated initially
    setIsAuthenticated(true)
    setIsLoading(false)

    try {
      // Verify token in background (don't block UI)
      console.log("🔍 Admin layout - verifying token in background...")
      const response = await fetch("/api/admin/verify", {
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      })
      
      console.log("🔍 Token verification response:", {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok
      })
      
      if (!response.ok) {
        console.log("❌ Admin layout - token invalid, setting unauthenticated")
        localStorage.removeItem("adminToken")
        setIsAuthenticated(false)
      } else {
        console.log("✅ Admin layout - token is valid")
      }
    } catch (error) {
      console.error("❌ Token verification failed:", error)
      localStorage.removeItem("adminToken")
      setIsAuthenticated(false)
    }
  }

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-red-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">
            Шалгаж байна...
          </p>
        </div>
      </div>
    )
  }

  // If on login page, don't show layout
  if (pathname === "/admin/login") {
    return <>{children}</>
  }

  // If not authenticated, show loading or return null (redirect handled in useEffect)
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-red-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">
            Шилжүүлж байна...
          </p>
        </div>
      </div>
    )
  }

  // Show admin layout for authenticated users
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 admin-page">
      {/* Admin Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Left Side - Mongolian Title and Navigation */}
            <div className="flex min-w-0 items-center space-x-3 xl:space-x-4">
              {/* Admin Title */}
              <div className="flex-shrink-0">
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                  Админ удирдлага
                </h1>
              </div>
              
              {/* Admin Navigation */}
                                   <nav className="flex min-w-0 overflow-x-auto">
                       <a 
                         href="/admin" 
                         className={`px-2.5 py-2 rounded-md text-sm font-medium whitespace-nowrap ${
                           pathname === "/admin" 
                             ? "text-red-600 bg-red-50 dark:bg-red-900/20" 
                             : "text-gray-700 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400"
                         }`}
                       >
                         Удирдлага
                       </a>
                       <a 
                         href="/admin/courses" 
                         className={`px-2.5 py-2 rounded-md text-sm font-medium whitespace-nowrap ${
                           pathname === "/admin/courses" 
                             ? "text-red-600 bg-red-50 dark:bg-red-900/20" 
                             : "text-gray-700 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400"
                         }`}
                       >
                         Сургалтууд
                       </a>

                       <a 
                         href="/admin/users" 
                         className={`px-2.5 py-2 rounded-md text-sm font-medium whitespace-nowrap ${
                           pathname === "/admin/users" 
                             ? "text-red-600 bg-red-50 dark:bg-red-900/20" 
                             : "text-gray-700 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400"
                         }`}
                       >
                         Хэрэглэгчид
                       </a>
                       <a 
                         href="/admin/orders" 
                         className={`px-2.5 py-2 rounded-md text-sm font-medium whitespace-nowrap ${
                           pathname === "/admin/orders" 
                             ? "text-red-600 bg-red-50 dark:bg-red-900/20" 
                             : "text-gray-700 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400"
                         }`}
                       >
                         Захиалгууд
                       </a>
                       <a 
                         href="/admin/programs" 
                         className={`px-2.5 py-2 rounded-md text-sm font-medium whitespace-nowrap ${
                           pathname?.startsWith("/admin/programs") 
                             ? "text-red-600 bg-red-50 dark:bg-red-900/20" 
                             : "text-gray-700 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400"
                         }`}
                       >
                         Танхим
                       </a>
                       <a 
                         href="/admin/classes" 
                         className={`px-2.5 py-2 rounded-md text-sm font-medium whitespace-nowrap ${
                           pathname?.startsWith("/admin/classes") 
                             ? "text-red-600 bg-red-50 dark:bg-red-900/20" 
                             : "text-gray-700 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400"
                         }`}
                       >
                         Анги, элсэлт
                       </a>
                       <a 
                         href="/admin/contracts" 
                         className={`px-2.5 py-2 rounded-md text-sm font-medium whitespace-nowrap ${
                           pathname?.startsWith("/admin/contracts") 
                             ? "text-red-600 bg-red-50 dark:bg-red-900/20" 
                             : "text-gray-700 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400"
                         }`}
                       >
                         Гэрээ
                       </a>
                       <a 
                         href="/admin/posts" 
                         className={`px-2.5 py-2 rounded-md text-sm font-medium whitespace-nowrap ${
                           pathname?.startsWith("/admin/posts") 
                             ? "text-red-600 bg-red-50 dark:bg-red-900/20" 
                             : "text-gray-700 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400"
                         }`}
                       >
                         Diary
                       </a>
                       <a 
                         href="/admin/resources" 
                         className={`px-2.5 py-2 rounded-md text-sm font-medium whitespace-nowrap ${
                           pathname?.startsWith("/admin/resources") 
                             ? "text-red-600 bg-red-50 dark:bg-red-900/20" 
                             : "text-gray-700 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400"
                         }`}
                       >
                         Гарын авлага
                       </a>
                       <a 
                         href="/admin/chatbot" 
                         className={`px-2.5 py-2 rounded-md text-sm font-medium whitespace-nowrap ${
                           pathname?.startsWith("/admin/chatbot") 
                             ? "text-red-600 bg-red-50 dark:bg-red-900/20" 
                             : "text-gray-700 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400"
                         }`}
                       >
                         Чатбот
                       </a>

                     </nav>
            </div>
            
            {/* Right Side - Logout Button */}
            <div className="ml-3 flex shrink-0 items-center">
              <button
                onClick={() => {
                  localStorage.removeItem("adminToken")
                  router.push("/admin/login")
                }}
                className="px-4 py-2 text-sm font-medium text-red-600 bg-white border border-red-600 hover:bg-red-50 rounded-md transition-colors"
              >
                Гарах
              </button>
            </div>
          </div>
        </div>
      </header>
      
      {/* Admin Content */}
      <main className="flex-1">
        {children}
      </main>
    </div>
  )
}
