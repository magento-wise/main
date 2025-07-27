import React from 'react'
import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { cn } from '@/lib/utils'

interface LayoutProps {
  className?: string
}

export function Layout({ className }: LayoutProps) {
  return (
    <div className={cn("min-h-screen bg-gray-50", className)}>
      <Sidebar />
      
      {/* Main Content */}
      <div className="pl-16 transition-all duration-300">
        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}