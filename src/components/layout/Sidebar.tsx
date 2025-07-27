import React, { useState, useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { useAccessibility } from '@/hooks/useAccessibility'
import {
  BarChart3,
  Phone,
  Users,
  Settings,
  FileText,
  TrendingUp,
  MessageSquare,
  ChevronRight,
  Home,
  Menu,
  X,
  Accessibility
} from 'lucide-react'
import { ThemeToggle } from '@/components/theme/ThemeToggle'

interface SidebarProps {
  className?: string
}

interface NavItem {
  title: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string
}

const navItems: NavItem[] = [
  {
    title: 'Dashboard',
    href: '/',
    icon: Home
  },
  {
    title: 'Calls',
    href: '/calls',
    icon: Phone
  },
  {
    title: 'Analytics',
    href: '/analytics',
    icon: BarChart3
  },
  {
    title: 'Team Performance',
    href: '/team',
    icon: Users
  },
  {
    title: 'Reports',
    href: '/reports',
    icon: FileText
  },
  {
    title: 'Insights',
    href: '/insights',
    icon: TrendingUp
  },
  {
    title: 'Feedback',
    href: '/feedback',
    icon: MessageSquare
  },
  {
    title: 'Admin Panel',
    href: '/admin',
    icon: Settings,
    badge: 'Admin'
  },
  {
    title: 'Settings',
    href: '/settings',
    icon: Settings
  },
  {
    title: 'Accessibility',
    href: '/accessibility',
    icon: Accessibility
  }
]

export function Sidebar({ className }: SidebarProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const location = useLocation()
  const { breakpoint, announce, focusManagement } = useAccessibility()
  const sidebarRef = useRef<HTMLDivElement>(null)
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null)

  const isMobile = breakpoint === 'mobile'

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isMobileMenuOpen) {
        setIsMobileMenuOpen(false)
        mobileMenuButtonRef.current?.focus()
        announce('תפריט ניווט נסגר')
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isMobileMenuOpen, announce])

  // Handle mobile menu toggle
  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen)
    announce(isMobileMenuOpen ? 'תפריט ניווט נסגר' : 'תפריט ניווט נפתח')
  }

  // Handle desktop hover
  const handleMouseEnter = () => {
    if (!isMobile) {
      setIsExpanded(true)
    }
  }

  const handleMouseLeave = () => {
    if (!isMobile) {
      setIsExpanded(false)
    }
  }

  // Mobile menu overlay
  if (isMobile) {
    return (
      <>
        {/* Mobile menu button */}
        <button
          ref={mobileMenuButtonRef}
          onClick={toggleMobileMenu}
          className="fixed top-4 left-4 z-50 p-2 bg-white border border-gray-200 rounded-lg shadow-lg md:hidden"
          aria-label={isMobileMenuOpen ? 'סגור תפריט ניווט' : 'פתח תפריט ניווט'}
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-navigation"
        >
          {isMobileMenuOpen ? (
            <X className="h-6 w-6 text-gray-600" />
          ) : (
            <Menu className="h-6 w-6 text-gray-600" />
          )}
        </button>

        {/* Mobile menu overlay */}
        {isMobileMenuOpen && (
          <div
            className="fixed inset-0 z-40 bg-black bg-opacity-50"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Mobile sidebar */}
        <nav
          id="mobile-navigation"
          ref={sidebarRef}
          className={cn(
            "fixed left-0 top-0 z-50 h-screen w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out",
            isMobileMenuOpen ? "translate-x-0" : "-translate-x-full",
            className
          )}
          role="navigation"
          aria-label="תפריט ניווט ראשי"
        >
          {renderSidebarContent(true)}
        </nav>
      </>
    )
  }

  // Desktop sidebar
  return (
    <nav
      ref={sidebarRef}
      className={cn(
        "fixed left-0 top-0 z-40 h-screen bg-white dark:sidebar-dark border-r border-gray-200 dark:border-gray-700 transition-all duration-300 ease-in-out group",
        isExpanded ? "w-64" : "w-16",
        className
      )}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      role="navigation"
      aria-label="תפריט ניווט ראשי"
    >
      {renderSidebarContent(isExpanded)}
    </nav>
  )

  function renderSidebarContent(expanded: boolean) {
    return (
      <div>
        {/* Logo Section */}
        <header className="flex items-center justify-between h-16 px-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div 
              className="w-8 h-8 bg-blue-600 dark:bg-blue-500 rounded-lg flex items-center justify-center dark-glow"
              role="img"
              aria-label="לוגו SalesTrick"
            >
              <Phone className="w-5 h-5 text-white" />
            </div>
            <div
              className={cn(
                "transition-all duration-300 ease-in-out overflow-hidden",
                expanded ? "opacity-100 w-auto" : "opacity-0 w-0"
              )}
            >
              <h1 className="text-lg font-semibold text-gray-900 dark:text-white whitespace-nowrap">
                DEVELOPER-2708-5 - YouTube Key Detection Issue - Fix API Key Detection System
              </h1>
            </div>
          </div>
          
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            {/* Accessibility Panel Toggle */}
            <button
              className={cn(
                "p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors",
                expanded ? "opacity-100" : "opacity-0"
              )}
              aria-label="פתח פאנל נגישות"
              title="פתח פאנל נגישות"
            >
              <Accessibility className="w-4 h-4" />
            </button>
            
            {/* Theme Toggle */}
            <div
              className={cn(
                "transition-all duration-300 ease-in-out",
                expanded ? "opacity-100 scale-100" : "opacity-0 scale-0"
              )}
            >
              <ThemeToggle />
            </div>

            {/* Close button for mobile */}
            {isMobile && (
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                aria-label="סגור תפריט ניווט"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </header>

        {/* Navigation */}
        <div className="mt-6 px-3 flex-1 overflow-y-auto">
          <ul className="space-y-2" role="list">
            {navItems.map((item, index) => {
              const isActive = location.pathname === item.href
              const Icon = item.icon

              return (
                <li key={item.href} role="none">
                  <Link
                    to={item.href}
                    className={cn(
                      "flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 group/item relative focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2",
                      isActive
                        ? "bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-r-2 border-blue-600 dark:border-blue-400 dark-glow"
                        : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50 hover:text-gray-900 dark:hover:text-white"
                    )}
                    role="menuitem"
                    aria-current={isActive ? 'page' : undefined}
                    tabIndex={0}
                    onClick={() => {
                      if (isMobile) {
                        setIsMobileMenuOpen(false)
                        announce(`נווט ל-${item.title}`)
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        e.currentTarget.click()
                      }
                    }}
                  >
                    <Icon
                      className={cn(
                        "w-5 h-5 flex-shrink-0 transition-colors duration-200",
                        isActive ? "text-blue-600 dark:text-blue-400" : "text-gray-400 dark:text-gray-500 group-hover/item:text-gray-600 dark:group-hover/item:text-gray-300"
                      )}
                      aria-hidden="true"
                    />
                    
                    <span
                      className={cn(
                        "ml-3 rtl:mr-3 rtl:ml-0 transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap",
                        expanded ? "opacity-100 w-auto" : "opacity-0 w-0"
                      )}
                    >
                      {item.title}
                    </span>

                    {item.badge && (
                      <span
                        className={cn(
                          "ml-auto rtl:mr-auto rtl:ml-0 px-2 py-0.5 text-xs font-medium rounded-full transition-all duration-300 ease-in-out",
                          item.badge === 'Admin' 
                            ? "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-300" 
                            : "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-300",
                          expanded ? "opacity-100 scale-100" : "opacity-0 scale-0"
                        )}
                        aria-label={`תג: ${item.badge}`}
                      >
                        {item.badge}
                      </span>
                    )}

                    {/* Tooltip for collapsed state */}
                    {!expanded && !isMobile && (
                      <div 
                        className="absolute left-full ml-2 px-2 py-1 bg-gray-900 dark:bg-gray-800 text-white text-xs rounded opacity-0 group-hover/item:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50 dark-glow"
                        role="tooltip"
                        aria-hidden="true"
                      >
                        {item.title}
                        <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1 w-2 h-2 bg-gray-900 dark:bg-gray-800 rotate-45"></div>
                      </div>
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>

      {/* Expand/Collapse Indicator */}
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2">
        <div
          className={cn(
            "w-8 h-8 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center transition-all duration-300 dark-glow",
            isExpanded ? "rotate-180" : "rotate-0"
          )}
        >
          <ChevronRight className="w-4 h-4 text-gray-400 dark:text-gray-500" />
        </div>
      </div>

      {/* User Profile Section (when expanded) */}
      <div
        className={cn(
          "absolute bottom-16 left-0 right-0 px-3 transition-all duration-300 ease-in-out",
          isExpanded ? "opacity-100" : "opacity-0"
        )}
      >
        <div className="flex items-center p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg dark-glow">
          <div className="w-8 h-8 bg-blue-600 dark:bg-blue-500 rounded-full flex items-center justify-center dark-glow">
            <span className="text-white text-sm font-medium">JD</span>
          </div>
          <div className="ml-3 flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
              John Doe
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
              Sales Manager
            </p>
          </div>
        </div>
      </div>
    </div>
  )
  }
}