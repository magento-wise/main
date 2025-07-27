import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Phone,
  TrendingUp,
  TrendingDown,
  Users,
  Clock,
  Target,
  Award,
  AlertCircle,
  CheckCircle,
  BarChart3,
  Calendar,
  Filter,
  Download,
  Plus,
  Zap
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { CallCard } from '@/components/calls/CallCard'
import { ScoreDisplay, CircularScore } from '@/components/analysis/ScoreDisplay'
import { ProcessingStatus } from '@/components/processing/ProcessingStatus'
import { QueueMonitor } from '@/components/queue/QueueMonitor'
import { ResponsiveGrid, ResponsiveCard, ResponsiveStack } from '@/components/accessibility/ResponsiveLayout'
import { useResponsive } from '@/hooks/useAccessibility'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface DashboardStats {
  totalCalls: number
  avgScore: number
  completedCalls: number
  processingCalls: number
  scoreImprovement: number
  topMethodology: string
  weeklyTrend: 'up' | 'down' | 'stable'
}

interface RecentCall {
  id: string
  customerInfo: {
    caller_number: string
    callee_number: string
    call_direction: 'inbound' | 'outbound'
  }
  duration_seconds: number
  created_at: string
  status: string
  sales_person_id: string
  analysis?: {
    overall_score: number
    customer_sentiment: {
      overall_sentiment: 'positive' | 'neutral' | 'negative'
    }
  }
}

interface QuickInsight {
  id: string
  type: 'success' | 'warning' | 'info'
  title: string
  description: string
  action?: string
  actionLink?: string
}

export function Dashboard() {
  const [timeFilter, setTimeFilter] = useState('7d')
  const [stats, setStats] = useState<DashboardStats>({
    totalCalls: 24,
    avgScore: 7.2,
    completedCalls: 20,
    processingCalls: 4,
    scoreImprovement: 0.8,
    topMethodology: 'SPIN Selling',
    weeklyTrend: 'up'
  })
  
  const [recentCalls, setRecentCalls] = useState<RecentCall[]>([
    {
      id: '1',
      customerInfo: {
        caller_number: '+1-555-0123',
        callee_number: '+1-555-0456',
        call_direction: 'outbound'
      },
      duration_seconds: 1847,
      created_at: '2024-01-15T14:30:00Z',
      status: 'completed',
      sales_person_id: 'user1',
      analysis: {
        overall_score: 8.5,
        customer_sentiment: { overall_sentiment: 'positive' }
      }
    },
    {
      id: '2',
      customerInfo: {
        caller_number: '+1-555-0789',
        callee_number: '+1-555-0456',
        call_direction: 'inbound'
      },
      duration_seconds: 1203,
      created_at: '2024-01-15T11:15:00Z',
      status: 'processing',
      sales_person_id: 'user1'
    }
  ])

  const [quickInsights, setQuickInsights] = useState<QuickInsight[]>([
    {
      id: '1',
      type: 'success',
      title: 'Great Progress!',
      description: 'Your average score improved by 12% this week',
      action: 'View Trends',
      actionLink: '/analytics'
    },
    {
      id: '2',
      type: 'warning',
      title: 'Objection Handling',
      description: '3 calls had unresolved price objections',
      action: 'Get Training',
      actionLink: '/training'
    },
    {
      id: '3',
      type: 'info',
      title: 'New Methodology',
      description: 'Try Challenger Sale techniques for better results',
      action: 'Learn More',
      actionLink: '/methodologies'
    }
  ])

  const processingCalls = recentCalls.filter(call => call.status === 'processing')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Sales Dashboard</h1>
          <p className="text-gray-600 mt-1">
            Track your performance and improve your sales skills
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          <Select value={timeFilter} onValueChange={setTimeFilter}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
          
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Upload Call
          </Button>
        </div>
      </div>

      {/* Key Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Calls */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Calls</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalCalls}</p>
                <div className="flex items-center mt-2">
                  {stats.weeklyTrend === 'up' ? (
                    <TrendingUp className="w-4 h-4 text-green-600 mr-1" />
                  ) : (
                    <TrendingDown className="w-4 h-4 text-red-600 mr-1" />
                  )}
                  <span className={`text-sm ${stats.weeklyTrend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                    +15% from last week
                  </span>
                </div>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Phone className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Average Score */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Average Score</p>
                <p className="text-3xl font-bold text-gray-900">{stats.avgScore}/10</p>
                <div className="flex items-center mt-2">
                  <TrendingUp className="w-4 h-4 text-green-600 mr-1" />
                  <span className="text-sm text-green-600">
                    +{stats.scoreImprovement} from last week
                  </span>
                </div>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <Target className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Completed Analysis */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Completed</p>
                <p className="text-3xl font-bold text-gray-900">{stats.completedCalls}</p>
                <p className="text-sm text-gray-500 mt-2">
                  {stats.processingCalls} processing
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Top Methodology */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Top Method</p>
                <p className="text-lg font-bold text-gray-900">{stats.topMethodology}</p>
                <Badge className="mt-2 bg-orange-100 text-orange-800">
                  85% adherence
                </Badge>
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <Award className="w-6 h-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Recent Calls */}
        <div className="lg:col-span-2 space-y-6">
          {/* Processing Status */}
          {processingCalls.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Clock className="w-5 h-5 text-blue-600" />
                  <span>Currently Processing</span>
                  <Badge variant="outline">{processingCalls.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {processingCalls.map((call) => (
                    <ProcessingStatus
                      key={call.id}
                      callId={call.id}
                      compact={true}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recent Calls */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center space-x-2">
                  <Phone className="w-5 h-5 text-blue-600" />
                  <span>Recent Calls</span>
                </CardTitle>
                <Button variant="outline" size="sm" asChild>
                  <Link to="/calls">View All</Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentCalls.slice(0, 5).map((call) => (
                  <CallCard
                    key={call.id}
                    call={call}
                    salesPersonName="You"
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Insights & Performance */}
        <div className="space-y-6">
          {/* Performance Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <BarChart3 className="w-5 h-5 text-green-600" />
                <span>Performance</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="text-center">
                  <CircularScore
                    score={stats.avgScore}
                    maxScore={10}
                    label="Overall Score"
                    size={120}
                  />
                </div>
                
                <div className="space-y-4">
                  <ScoreDisplay
                    score={8.2}
                    label="Sales Techniques"
                    size="sm"
                    showTrend={true}
                    previousScore={7.8}
                  />
                  
                  <ScoreDisplay
                    score={6.8}
                    label="Objection Handling"
                    size="sm"
                    showTrend={true}
                    previousScore={7.2}
                  />
                  
                  <ScoreDisplay
                    score={7.5}
                    label="Customer Engagement"
                    size="sm"
                    showTrend={true}
                    previousScore={7.1}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Insights */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Zap className="w-5 h-5 text-yellow-600" />
                <span>Quick Insights</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {quickInsights.map((insight) => (
                  <div
                    key={insight.id}
                    className={`p-4 rounded-lg border ${
                      insight.type === 'success'
                        ? 'bg-green-50 border-green-200'
                        : insight.type === 'warning'
                        ? 'bg-yellow-50 border-yellow-200'
                        : 'bg-blue-50 border-blue-200'
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <div className="flex-shrink-0 mt-0.5">
                        {insight.type === 'success' ? (
                          <CheckCircle className="w-5 h-5 text-green-600" />
                        ) : insight.type === 'warning' ? (
                          <AlertCircle className="w-5 h-5 text-yellow-600" />
                        ) : (
                          <Zap className="w-5 h-5 text-blue-600" />
                        )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <h4 className={`font-medium ${
                          insight.type === 'success'
                            ? 'text-green-900'
                            : insight.type === 'warning'
                            ? 'text-yellow-900'
                            : 'text-blue-900'
                        }`}>
                          {insight.title}
                        </h4>
                        <p className={`text-sm mt-1 ${
                          insight.type === 'success'
                            ? 'text-green-700'
                            : insight.type === 'warning'
                            ? 'text-yellow-700'
                            : 'text-blue-700'
                        }`}>
                          {insight.description}
                        </p>
                        
                        {insight.action && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className={`mt-2 p-0 h-auto ${
                              insight.type === 'success'
                                ? 'text-green-700 hover:text-green-800'
                                : insight.type === 'warning'
                                ? 'text-yellow-700 hover:text-yellow-800'
                                : 'text-blue-700 hover:text-blue-800'
                            }`}
                            asChild
                          >
                            <Link to={insight.actionLink || '#'}>
                              {insight.action} →
                            </Link>
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <Button className="w-full justify-start" variant="outline" asChild>
                  <Link to="/upload">
                    <Plus className="w-4 h-4 mr-2" />
                    Upload New Call
                  </Link>
                </Button>
                
                <Button className="w-full justify-start" variant="outline" asChild>
                  <Link to="/analytics">
                    <BarChart3 className="w-4 h-4 mr-2" />
                    View Analytics
                  </Link>
                </Button>
                
                <Button className="w-full justify-start" variant="outline" asChild>
                  <Link to="/team">
                    <Users className="w-4 h-4 mr-2" />
                    Team Performance
                  </Link>
                </Button>
                
                <Button className="w-full justify-start" variant="outline" asChild>
                  <Link to="/training">
                    <Award className="w-4 h-4 mr-2" />
                    Training Center
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Bottom Section - Weekly Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Calendar className="w-5 h-5 text-purple-600" />
            <span>This Week's Summary</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600 mb-1">24</div>
              <div className="text-sm text-gray-600">Total Calls</div>
              <div className="text-xs text-green-600 mt-1">+15% vs last week</div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600 mb-1">7.2</div>
              <div className="text-sm text-gray-600">Avg Score</div>
              <div className="text-xs text-green-600 mt-1">+0.8 improvement</div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600 mb-1">18</div>
              <div className="text-sm text-gray-600">Successful Calls</div>
              <div className="text-xs text-green-600 mt-1">75% success rate</div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600 mb-1">SPIN</div>
              <div className="text-sm text-gray-600">Top Method</div>
              <div className="text-xs text-blue-600 mt-1">85% adherence</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}