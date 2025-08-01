import React from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface ChartProps {
  data: any[]
  title: string
  className?: string
}

interface MetricsOverviewProps {
  metrics: {
    totalCalls: number
    avgScore: number
    avgDuration: number
    completionRate: number
    sentimentDistribution: {
      positive: number
      neutral: number
      negative: number
    }
  }
  previousMetrics?: {
    totalCalls: number
    avgScore: number
    avgDuration: number
    completionRate: number
  }
}

interface TechniquesChartProps {
  techniques: Array<{
    technique: string
    count: number
    avgEffectiveness: number
  }>
}

interface ObjectionsChartProps {
  objections: Array<{
    type: string
    count: number
    resolutionRate: number
  }>
}

interface TrendsChartProps {
  data: Array<{
    date: string
    score: number
    calls: number
    duration: number
  }>
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D']
const SENTIMENT_COLORS = {
  positive: '#10B981',
  neutral: '#6B7280',
  negative: '#EF4444'
}

export function MetricsOverview({ metrics, previousMetrics }: MetricsOverviewProps) {
  const calculateChange = (current: number, previous?: number) => {
    if (!previous) return null
    const change = ((current - previous) / previous) * 100
    return {
      value: Math.abs(change),
      direction: change > 0 ? 'up' : change < 0 ? 'down' : 'neutral'
    }
  }

  const scoreChange = calculateChange(metrics.avgScore, previousMetrics?.avgScore)
  const callsChange = calculateChange(metrics.totalCalls, previousMetrics?.totalCalls)
  const durationChange = calculateChange(metrics.avgDuration, previousMetrics?.avgDuration)
  const completionChange = calculateChange(metrics.completionRate, previousMetrics?.completionRate)

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60)
    return `${minutes}m`
  }

  const getTrendIcon = (direction?: string) => {
    switch (direction) {
      case 'up': return <TrendingUp className="w-4 h-4 text-green-600" />
      case 'down': return <TrendingDown className="w-4 h-4 text-red-600" />
      default: return <Minus className="w-4 h-4 text-gray-400" />
    }
  }

  const getTrendColor = (direction?: string) => {
    switch (direction) {
      case 'up': return 'text-green-600'
      case 'down': return 'text-red-600'
      default: return 'text-gray-400'
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Calls</p>
              <p className="text-2xl font-bold">{metrics.totalCalls}</p>
              {callsChange && (
                <div className={`flex items-center text-sm ${getTrendColor(callsChange.direction)}`}>
                  {getTrendIcon(callsChange.direction)}
                  <span className="ml-1">{callsChange.value.toFixed(1)}%</span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Average Score</p>
              <p className="text-2xl font-bold">{metrics.avgScore.toFixed(1)}/10</p>
              {scoreChange && (
                <div className={`flex items-center text-sm ${getTrendColor(scoreChange.direction)}`}>
                  {getTrendIcon(scoreChange.direction)}
                  <span className="ml-1">{scoreChange.value.toFixed(1)}%</span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Avg Duration</p>
              <p className="text-2xl font-bold">{formatDuration(metrics.avgDuration)}</p>
              {durationChange && (
                <div className={`flex items-center text-sm ${getTrendColor(durationChange.direction)}`}>
                  {getTrendIcon(durationChange.direction)}
                  <span className="ml-1">{durationChange.value.toFixed(1)}%</span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Completion Rate</p>
              <p className="text-2xl font-bold">{(metrics.completionRate * 100).toFixed(1)}%</p>
              {completionChange && (
                <div className={`flex items-center text-sm ${getTrendColor(completionChange.direction)}`}>
                  {getTrendIcon(completionChange.direction)}
                  <span className="ml-1">{completionChange.value.toFixed(1)}%</span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export function SentimentDistributionChart({ metrics }: { metrics: MetricsOverviewProps['metrics'] }) {
  const data = [
    { name: 'Positive', value: metrics.sentimentDistribution.positive * 100, color: SENTIMENT_COLORS.positive },
    { name: 'Neutral', value: metrics.sentimentDistribution.neutral * 100, color: SENTIMENT_COLORS.neutral },
    { name: 'Negative', value: metrics.sentimentDistribution.negative * 100, color: SENTIMENT_COLORS.negative }
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>Customer Sentiment Distribution</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${name}: ${value.toFixed(1)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value: any) => [`${value.toFixed(1)}%`, 'Percentage']} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="flex justify-center space-x-4 mt-4">
          {data.map((item) => (
            <div key={item.name} className="flex items-center">
              <div
                className="w-3 h-3 rounded-full mr-2"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-sm">{item.name}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

export function TechniquesChart({ techniques }: TechniquesChartProps) {
  const data = techniques.slice(0, 8).map(technique => ({
    name: technique.technique.length > 15 
      ? technique.technique.substring(0, 15) + '...' 
      : technique.technique,
    fullName: technique.technique,
    count: technique.count,
    effectiveness: technique.avgEffectiveness
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Sales Techniques</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="name" 
                angle={-45}
                textAnchor="end"
                height={80}
                fontSize={12}
              />
              <YAxis />
              <Tooltip 
                labelFormatter={(label, payload) => {
                  const item = data.find(d => d.name === label)
                  return item?.fullName || label
                }}
                formatter={(value: any, name: string) => [
                  name === 'count' ? value : value.toFixed(1),
                  name === 'count' ? 'Usage Count' : 'Avg Effectiveness'
                ]}
              />
              <Legend />
              <Bar dataKey="count" fill="#3B82F6" name="Usage Count" />
              <Bar dataKey="effectiveness" fill="#10B981" name="Avg Effectiveness" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}

export function ObjectionsChart({ objections }: ObjectionsChartProps) {
  const data = objections.slice(0, 6).map(objection => ({
    name: objection.type.replace(' Objection', ''),
    count: objection.count,
    resolutionRate: objection.resolutionRate * 100
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Common Objections & Resolution Rates</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis yAxisId="left" />
              <YAxis yAxisId="right" orientation="right" />
              <Tooltip 
                formatter={(value: any, name: string) => [
                  name === 'count' ? value : `${value.toFixed(1)}%`,
                  name === 'count' ? 'Occurrences' : 'Resolution Rate'
                ]}
              />
              <Legend />
              <Bar yAxisId="left" dataKey="count" fill="#F59E0B" name="Occurrences" />
              <Bar yAxisId="right" dataKey="resolutionRate" fill="#EF4444" name="Resolution Rate %" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}

export function TrendsChart({ data }: TrendsChartProps) {
  const chartData = data.map(item => ({
    date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    score: item.score,
    calls: item.calls,
    duration: Math.round(item.duration / 60) // Convert to minutes
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Performance Trends</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis yAxisId="left" />
              <YAxis yAxisId="right" orientation="right" />
              <Tooltip 
                formatter={(value: any, name: string) => [
                  name === 'score' ? value.toFixed(1) : value,
                  name === 'score' ? 'Average Score' : 
                  name === 'calls' ? 'Number of Calls' : 'Avg Duration (min)'
                ]}
              />
              <Legend />
              <Line 
                yAxisId="left" 
                type="monotone" 
                dataKey="score" 
                stroke="#3B82F6" 
                strokeWidth={2}
                name="Average Score"
              />
              <Line 
                yAxisId="right" 
                type="monotone" 
                dataKey="calls" 
                stroke="#10B981" 
                strokeWidth={2}
                name="Number of Calls"
              />
              <Line 
                yAxisId="right" 
                type="monotone" 
                dataKey="duration" 
                stroke="#F59E0B" 
                strokeWidth={2}
                name="Avg Duration (min)"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}

export function TeamRankingsChart({ rankings }: { 
  rankings: Array<{
    salesperson: string
    rank: number
    score: number
    improvement: number
  }>
}) {
  const data = rankings.slice(0, 10).map(item => ({
    name: item.salesperson.length > 12 
      ? item.salesperson.substring(0, 12) + '...' 
      : item.salesperson,
    fullName: item.salesperson,
    score: item.score,
    improvement: item.improvement,
    rank: item.rank
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Team Performance Rankings</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="name" 
                angle={-45}
                textAnchor="end"
                height={80}
                fontSize={12}
              />
              <YAxis />
              <Tooltip 
                labelFormatter={(label, payload) => {
                  const item = data.find(d => d.name === label)
                  return item?.fullName || label
                }}
                formatter={(value: any, name: string) => [
                  value.toFixed(1),
                  name === 'score' ? 'Average Score' : 'Score Improvement'
                ]}
              />
              <Legend />
              <Bar dataKey="score" fill="#3B82F6" name="Average Score" />
              <Bar dataKey="improvement" fill="#10B981" name="Score Improvement" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        
        {/* Rankings List */}
        <div className="mt-4 space-y-2">
          {rankings.slice(0, 5).map((item, index) => (
            <div key={item.salesperson} className="flex items-center justify-between p-2 bg-gray-50 rounded">
              <div className="flex items-center space-x-3">
                <Badge variant={index < 3 ? "default" : "secondary"}>
                  #{item.rank}
                </Badge>
                <span className="font-medium">{item.salesperson}</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-sm font-semibold">{item.score.toFixed(1)}</span>
                <div className={`flex items-center text-xs ${
                  item.improvement > 0 ? 'text-green-600' : 
                  item.improvement < 0 ? 'text-red-600' : 'text-gray-500'
                }`}>
                  {item.improvement > 0 ? <TrendingUp className="w-3 h-3" /> :
                   item.improvement < 0 ? <TrendingDown className="w-3 h-3" /> :
                   <Minus className="w-3 h-3" />}
                  <span className="ml-1">{Math.abs(item.improvement).toFixed(1)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}