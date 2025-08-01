import React, { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'
import {
  Users,
  Trophy,
  TrendingUp,
  TrendingDown,
  Calendar,
  Filter,
  Download,
  RefreshCw,
  Star,
  Target,
  Clock,
  BarChart3,
  Award,
  Zap,
  Activity
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Progress } from '@/components/ui/progress'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { toast } from '@/components/ui/use-toast'
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts'
import { teamComparisonService, type SalespersonMetrics, type TeamMetrics, type TeamComparisonFilters } from '@/services/teamComparisonService'

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#84CC16', '#F97316']

export default function TeamComparison() {
  const [salespeople, setSalespeople] = useState<SalespersonMetrics[]>([])
  const [teamMetrics, setTeamMetrics] = useState<TeamMetrics | null>(null)
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState<TeamComparisonFilters>({
    dateFrom: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    dateTo: new Date().toISOString().split('T')[0],
    minCalls: 1,
    includeInactive: false
  })
  const [sortBy, setSortBy] = useState<'overall' | 'score' | 'calls' | 'improvement'>('overall')
  const [selectedSalespeople, setSelectedSalespeople] = useState<string[]>([])

  useEffect(() => {
    loadTeamData()
  }, [filters])

  const loadTeamData = async () => {
    try {
      setLoading(true)
      const data = await teamComparisonService.getTeamComparison(filters)
      setSalespeople(data.salespeople)
      setTeamMetrics(data.teamMetrics)
    } catch (error) {
      console.error('Error loading team data:', error)
      toast({
        title: "Error",
        description: "Failed to load team comparison data",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const handleFilterChange = (key: keyof TeamComparisonFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const getSortedSalespeople = () => {
    return [...salespeople].sort((a, b) => {
      switch (sortBy) {
        case 'score':
          return b.metrics.averageScore - a.metrics.averageScore
        case 'calls':
          return b.metrics.totalCalls - a.metrics.totalCalls
        case 'improvement':
          return b.metrics.improvementRate - a.metrics.improvementRate
        default:
          return a.ranking.overall - b.ranking.overall
      }
    })
  }

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`
  }

  const formatPercentage = (value: number) => `${(value * 100).toFixed(1)}%`

  const getRankingBadgeColor = (rank: number, total: number) => {
    const percentile = rank / total
    if (percentile <= 0.2) return 'default' // Top 20%
    if (percentile <= 0.5) return 'secondary' // Top 50%
    return 'outline' // Bottom 50%
  }

  const getScoreColor = (score: number) => {
    if (score >= 8) return 'text-green-600'
    if (score >= 6) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getImprovementColor = (rate: number) => {
    if (rate > 0.1) return 'text-green-600'
    if (rate > -0.1) return 'text-gray-600'
    return 'text-red-600'
  }

  if (loading && salespeople.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 text-blue-500 mx-auto mb-4 animate-spin" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Loading Team Data</h3>
          <p className="text-gray-600">Please wait while we analyze team performance...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Users className="w-8 h-8 text-blue-600" />
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">Team Performance</h1>
                  <p className="text-sm text-gray-600">Compare and analyze team member performance</p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <Button variant="outline" onClick={loadTeamData} disabled={loading}>
                <RefreshCw className={cn("w-4 h-4 mr-2", loading && "animate-spin")} />
                Refresh
              </Button>
              <Button variant="outline">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Filter className="w-5 h-5" />
              <span>Filters</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="date-from">From Date</Label>
                <Input
                  id="date-from"
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
                />
              </div>
              
              <div>
                <Label htmlFor="date-to">To Date</Label>
                <Input
                  id="date-to"
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => handleFilterChange('dateTo', e.target.value)}
                />
              </div>
              
              <div>
                <Label htmlFor="min-calls">Minimum Calls</Label>
                <Input
                  id="min-calls"
                  type="number"
                  min="1"
                  value={filters.minCalls || 1}
                  onChange={(e) => handleFilterChange('minCalls', parseInt(e.target.value))}
                />
              </div>
              
              <div>
                <Label htmlFor="sort-by">Sort By</Label>
                <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="overall">Overall Ranking</SelectItem>
                    <SelectItem value="score">Average Score</SelectItem>
                    <SelectItem value="calls">Call Volume</SelectItem>
                    <SelectItem value="improvement">Improvement Rate</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Team Overview */}
        {teamMetrics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center space-x-2">
                  <Users className="w-8 h-8 text-blue-600" />
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{teamMetrics.totalSalespeople}</p>
                    <p className="text-sm text-gray-600">Team Members</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center space-x-2">
                  <Activity className="w-8 h-8 text-green-600" />
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{teamMetrics.totalCalls}</p>
                    <p className="text-sm text-gray-600">Total Calls</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center space-x-2">
                  <Star className="w-8 h-8 text-yellow-600" />
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{teamMetrics.averageScore.toFixed(1)}</p>
                    <p className="text-sm text-gray-600">Team Average Score</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center space-x-2">
                  <Clock className="w-8 h-8 text-purple-600" />
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{formatDuration(teamMetrics.averageDuration)}</p>
                    <p className="text-sm text-gray-600">Avg Call Duration</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <Tabs defaultValue="leaderboard" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="leaderboard">Leaderboard</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="techniques">Techniques</TabsTrigger>
            <TabsTrigger value="trends">Trends</TabsTrigger>
          </TabsList>

          <TabsContent value="leaderboard">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Trophy className="w-5 h-5" />
                  <span>Team Leaderboard</span>
                </CardTitle>
                <CardDescription>
                  Performance ranking of all team members
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">Rank</TableHead>
                        <TableHead>Salesperson</TableHead>
                        <TableHead className="text-center">Score</TableHead>
                        <TableHead className="text-center">Calls</TableHead>
                        <TableHead className="text-center">Success Rate</TableHead>
                        <TableHead className="text-center">Improvement</TableHead>
                        <TableHead className="text-center">Avg Duration</TableHead>
                        <TableHead className="text-center">Last Call</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {getSortedSalespeople().map((person, index) => (
                        <TableRow key={person.id} className="hover:bg-gray-50">
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <Badge variant={getRankingBadgeColor(person.ranking.overall, salespeople.length)}>
                                #{person.ranking.overall}
                              </Badge>
                              {index < 3 && (
                                <Trophy className={cn(
                                  "w-4 h-4",
                                  index === 0 && "text-yellow-500",
                                  index === 1 && "text-gray-400",
                                  index === 2 && "text-amber-600"
                                )} />
                              )}
                            </div>
                          </TableCell>
                          
                          <TableCell>
                            <div className="flex items-center space-x-3">
                              <Avatar className="w-8 h-8">
                                <AvatarImage src={person.avatar_url} />
                                <AvatarFallback>
                                  {person.name.split(' ').map(n => n[0]).join('')}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium text-gray-900">{person.name}</p>
                                <p className="text-sm text-gray-500">{person.email}</p>
                              </div>
                            </div>
                          </TableCell>
                          
                          <TableCell className="text-center">
                            <div className={cn("font-bold", getScoreColor(person.metrics.averageScore))}>
                              {person.metrics.averageScore.toFixed(1)}/10
                            </div>
                          </TableCell>
                          
                          <TableCell className="text-center">
                            <Badge variant="outline">{person.metrics.totalCalls}</Badge>
                          </TableCell>
                          
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center space-x-2">
                              <Progress 
                                value={person.metrics.successRate * 100} 
                                className="w-16 h-2"
                              />
                              <span className="text-sm font-medium">
                                {formatPercentage(person.metrics.successRate)}
                              </span>
                            </div>
                          </TableCell>
                          
                          <TableCell className="text-center">
                            <div className={cn("flex items-center justify-center space-x-1", getImprovementColor(person.metrics.improvementRate))}>
                              {person.metrics.improvementRate > 0 ? (
                                <TrendingUp className="w-4 h-4" />
                              ) : person.metrics.improvementRate < 0 ? (
                                <TrendingDown className="w-4 h-4" />
                              ) : null}
                              <span className="font-medium">
                                {person.metrics.improvementRate >= 0 ? '+' : ''}
                                {formatPercentage(person.metrics.improvementRate)}
                              </span>
                            </div>
                          </TableCell>
                          
                          <TableCell className="text-center">
                            {formatDuration(person.metrics.averageDuration)}
                          </TableCell>
                          
                          <TableCell className="text-center text-sm text-gray-500">
                            {person.lastCallDate ? new Date(person.lastCallDate).toLocaleDateString() : 'N/A'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Performance Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle>Performance Distribution</CardTitle>
                  <CardDescription>Distribution of team members by performance level</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={teamMetrics?.performanceDistribution}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ range, percentage }) => `${range}: ${(percentage * 100).toFixed(1)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="count"
                      >
                        {teamMetrics?.performanceDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Top Performers */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Award className="w-5 h-5" />
                    <span>Top Performers</span>
                  </CardTitle>
                  <CardDescription>Highest performing team members</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {teamMetrics?.topPerformers.slice(0, 5).map((person, index) => (
                      <div key={person.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <Badge variant="default">#{index + 1}</Badge>
                          <Avatar className="w-8 h-8">
                            <AvatarImage src={person.avatar_url} />
                            <AvatarFallback>
                              {person.name.split(' ').map(n => n[0]).join('')}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-gray-900">{person.name}</p>
                            <p className="text-sm text-gray-500">{person.metrics.totalCalls} calls</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-green-600">{person.metrics.averageScore.toFixed(1)}/10</p>
                          <p className="text-sm text-gray-500">{formatPercentage(person.metrics.successRate)} success</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Improvement Leaders */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Zap className="w-5 h-5" />
                    <span>Improvement Leaders</span>
                  </CardTitle>
                  <CardDescription>Team members showing the most improvement</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {teamMetrics?.improvementLeaders.slice(0, 5).map((person, index) => (
                      <div key={person.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <Badge variant="secondary">#{index + 1}</Badge>
                          <Avatar className="w-8 h-8">
                            <AvatarImage src={person.avatar_url} />
                            <AvatarFallback>
                              {person.name.split(' ').map(n => n[0]).join('')}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-gray-900">{person.name}</p>
                            <p className="text-sm text-gray-500">Current: {person.metrics.averageScore.toFixed(1)}/10</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="flex items-center space-x-1 text-green-600">
                            <TrendingUp className="w-4 h-4" />
                            <span className="font-bold">+{formatPercentage(person.metrics.improvementRate)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Team Trends */}
              <Card>
                <CardHeader>
                  <CardTitle>Team Performance Trends</CardTitle>
                  <CardDescription>Overall team performance over time</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={teamMetrics?.teamTrends}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="avgScore" 
                        stroke="#3B82F6" 
                        strokeWidth={2}
                        name="Average Score"
                      />
                      <Line 
                        type="monotone" 
                        dataKey="totalCalls" 
                        stroke="#10B981" 
                        strokeWidth={2}
                        name="Total Calls"
                        yAxisId="right"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="techniques">
            <Card>
              <CardHeader>
                <CardTitle>Sales Techniques Comparison</CardTitle>
                <CardDescription>Compare technique usage and effectiveness across the team</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {teamMetrics?.techniqueComparison.slice(0, 5).map((technique, index) => (
                    <div key={technique.technique} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-medium text-gray-900">{technique.technique}</h4>
                        <Badge variant="outline">
                          Avg Effectiveness: {technique.averageEffectiveness.toFixed(1)}/10
                        </Badge>
                      </div>
                      
                      <div className="space-y-2">
                        {technique.usage.slice(0, 3).map((usage, idx) => (
                          <div key={idx} className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">{usage.salesperson}</span>
                            <div className="flex items-center space-x-2">
                              <Progress value={(usage.count / Math.max(...technique.usage.map(u => u.count))) * 100} className="w-20 h-2" />
                              <span className="text-sm font-medium">{usage.count} uses</span>
                              <Badge variant={usage.effectiveness >= 7 ? 'default' : usage.effectiveness >= 5 ? 'secondary' : 'destructive'}>
                                {usage.effectiveness.toFixed(1)}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="trends">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Individual Performance Trends */}
              {getSortedSalespeople().slice(0, 4).map((person) => (
                <Card key={person.id}>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Avatar className="w-6 h-6">
                        <AvatarImage src={person.avatar_url} />
                        <AvatarFallback>
                          {person.name.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <span>{person.name}</span>
                    </CardTitle>
                    <CardDescription>Weekly performance trend</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                      <LineChart data={person.metrics.weeklyTrends}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="week" />
                        <YAxis />
                        <Tooltip />
                        <Line 
                          type="monotone" 
                          dataKey="avgScore" 
                          stroke="#3B82F6" 
                          strokeWidth={2}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}