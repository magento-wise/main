import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from '@/components/ui/sonner'
import { Layout } from '@/components/layout/Layout'
import { Dashboard } from '@/pages/Dashboard'
import { UploadCall } from '@/pages/UploadCall'
import { CallAnalysis } from '@/pages/CallAnalysis'
import { SearchCalls } from '@/pages/SearchCalls'
import { AdminDashboard } from '@/pages/AdminDashboard'
import { Reports } from '@/pages/Reports'
import { TeamComparison } from '@/pages/TeamComparison'
import { ThemeProvider } from '@/components/theme/ThemeProvider'
import { AccessibleNavigation } from '@/components/accessibility/AccessibleNavigation'
import { ResponsiveLayout } from '@/components/accessibility/ResponsiveLayout'
import { AccessibilitySettingsPage } from '@/pages/AccessibilitySettings'
import { Channels } from '@/pages/Channels'
import { ProcessingDemoPage } from '@/pages/ProcessingDemo'
import { ProxyTest } from '@/pages/ProxyTest'

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      cacheTime: 1000 * 60 * 10, // 10 minutes
    },
  },
})

function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <Router>
          <AccessibleNavigation>
            <ResponsiveLayout>
              <div className="min-h-screen bg-gray-50 dark:dark-gradient-bg transition-all duration-500">
                <main id="main-content" role="main" tabIndex={-1}>
                  <Routes>
                    <Route path="/" element={<Layout />}>
                      <Route index element={<Dashboard />} />
                      <Route path="upload" element={<UploadCall />} />
                      <Route path="calls" element={<SearchCalls />} />
                      <Route path="calls/:callId" element={<CallAnalysis />} />
                      <Route path="analytics" element={<div>Analytics Page</div>} />
                      <Route path="team" element={<TeamComparison />} />
                      <Route path="reports" element={<Reports />} />
                      <Route path="insights" element={<div>Insights Page</div>} />
                      <Route path="feedback" element={<div>Feedback Page</div>} />
                      <Route path="admin" element={<AdminDashboard />} />
                      <Route path="settings" element={<div>Settings Page</div>} />
                      <Route path="accessibility" element={<AccessibilitySettingsPage />} />
                      <Route path="channels" element={<Channels />} />
                      <Route path="demo" element={<ProcessingDemoPage />} />
                      <Route path="proxy-test" element={<ProxyTest />} />
                    </Route>
                  </Routes>
                </main>
              </div>
              <Toaster />
            </ResponsiveLayout>
          </AccessibleNavigation>
        </Router>
      </QueryClientProvider>
    </ThemeProvider>
  )
}

export default App