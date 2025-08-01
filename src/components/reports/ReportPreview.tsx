import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  FileText,
  Download,
  Eye,
  Calendar,
  Clock,
  User,
  BarChart3,
  TrendingUp
} from 'lucide-react'
import {
  MetricsOverview,
  SentimentDistributionChart,
  TechniquesChart,
  ObjectionsChart,
  TrendsChart,
  TeamRankingsChart
} from './ReportCharts'
import type { SalespersonReport, TeamReport } from '@/services/reportsService'

interface ReportPreviewProps {
  report: SalespersonReport | TeamReport
  reportType: 'salesperson' | 'team'
  onExport?: (format: string) => void
  className?: string
}

export function ReportPreview({ report, reportType, onExport, className }: ReportPreviewProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60
    
    if (hours > 0) {
      return `${hours}h ${remainingMinutes}m`
    }
    return `${minutes}m`
  }

  const isTeamReport = (report: any): report is TeamReport => {
    return 'individualReports' in report
  }

  const isSalespersonReport = (report: any): report is SalespersonReport => {
    return 'salesperson' in report
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Report Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <FileText className="w-6 h-6 text-blue-600" />
              <div>
                <CardTitle className="text-xl">
                  {reportType === 'team' ? 'Team Performance Report' : 'Individual Performance Report'}
                </CardTitle>
                <p className="text-sm text-gray-600 mt-1">
                  {isTeamReport(report) && (
                    <>Generated for {report.individualReports.length} team members</>
                  )}
                  {isSalespersonReport(report) && (
                    <>Generated for {report.salesperson.name}</>
                  )}
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <Badge variant="outline" className="flex items-center">
                <Calendar className="w-3 h-3 mr-1" />
                {isTeamReport(report) && report.period.from && (
                  `${formatDate(report.period.from)} - ${formatDate(report.period.to)}`
                )}
                {isSalespersonReport(report) && (
                  'Last 30 days'
                )}
              </Badge>
              
              {onExport && (
                <div className="flex space-x-1">
                  <Button variant="outline" size="sm" onClick={() => onExport('pdf')}>
                    <Download className="w-4 h-4 mr-1" />
                    PDF
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => onExport('excel')}>
                    <Download className="w-4 h-4 mr-1" />
                    Excel
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => onExport('csv')}>
                    <Download className="w-4 h-4 mr-1" />
                    CSV
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Executive Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <BarChart3 className="w-5 h-5 mr-2" />
            Executive Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isTeamReport(report) && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {report.teamMetrics.totalCalls}
                </div>
                <div className="text-sm text-gray-600">Total Calls</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {report.teamMetrics.avgScore.toFixed(1)}
                </div>
                <div className="text-sm text-gray-600">Average Score</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {formatDuration(report.teamMetrics.avgDuration)}
                </div>
                <div className="text-sm text-gray-600">Avg Duration</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">
                  {(report.teamMetrics.completionRate * 100).toFixed(1)}%
                </div>
                <div className="text-sm text-gray-600">Completion Rate</div>
              </div>
            </div>
          )}
          
          {isSalespersonReport(report) && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {report.metrics.totalCalls}
                </div>
                <div className="text-sm text-gray-600">Total Calls</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {report.metrics.avgScore.toFixed(1)}
                </div>
                <div className="text-sm text-gray-600">Average Score</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {formatDuration(report.metrics.avgDuration)}
                </div>
                <div className="text-sm text-gray-600">Avg Duration</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">
                  {(report.metrics.completionRate * 100).toFixed(1)}%
                </div>
                <div className="text-sm text-gray-600">Completion Rate</div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Key Insights */}
      {isTeamReport(report) && report.insights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendingUp className="w-5 h-5 mr-2" />
              Key Insights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {report.insights.map((insight, index) => (
                <div key={index} className="flex items-start space-x-3 p-3 bg-blue-50 rounded-lg">
                  <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-medium text-blue-600">{index + 1}</span>
                  </div>
                  <p className="text-sm text-blue-900">{insight}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sentiment Distribution */}
        <SentimentDistributionChart 
          metrics={isTeamReport(report) ? report.teamMetrics : report.metrics} 
        />

        {/* Top Techniques */}
        <TechniquesChart 
          techniques={isTeamReport(report) ? report.teamMetrics.topTechniques : report.metrics.topTechniques} 
        />

        {/* Common Objections */}
        <ObjectionsChart 
          objections={isTeamReport(report) ? report.teamMetrics.commonObjections : report.metrics.commonObjections} 
        />

        {/* Team Rankings (Team Report Only) */}
        {isTeamReport(report) && (
          <TeamRankingsChart rankings={report.rankings} />
        )}
      </div>

      {/* Individual Performance (Team Report) */}
      {isTeamReport(report) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <User className="w-5 h-5 mr-2" />
              Individual Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {report.individualReports.slice(0, 10).map((individual) => (
                <div key={individual.salesperson.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                      <User className="w-5 h-5 text-gray-600" />
                    </div>
                    <div>
                      <h4 className="font-medium">{individual.salesperson.name}</h4>
                      <p className="text-sm text-gray-600">{individual.salesperson.email}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-6 text-sm">
                    <div className="text-center">
                      <div className="font-semibold">{individual.metrics.totalCalls}</div>
                      <div className="text-gray-600">Calls</div>
                    </div>
                    <div className="text-center">
                      <div className="font-semibold">{individual.metrics.avgScore.toFixed(1)}</div>
                      <div className="text-gray-600">Avg Score</div>
                    </div>
                    <div className="text-center">
                      <div className="font-semibold">{formatDuration(individual.metrics.avgDuration)}</div>
                      <div className="text-gray-600">Avg Duration</div>
                    </div>
                    <div className="text-center">
                      <div className={`font-semibold ${
                        individual.trends.scoreImprovement > 0 ? 'text-green-600' :
                        individual.trends.scoreImprovement < 0 ? 'text-red-600' : 'text-gray-600'
                      }`}>
                        {individual.trends.scoreImprovement > 0 ? '+' : ''}
                        {individual.trends.scoreImprovement.toFixed(1)}
                      </div>
                      <div className="text-gray-600">Trend</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Calls (Individual Report) */}
      {isSalespersonReport(report) && report.calls.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Clock className="w-5 h-5 mr-2" />
              Recent Calls
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {report.calls.slice(0, 10).map((call) => (
                <div key={call.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="text-sm">
                      <div className="font-medium">
                        {call.customer_info?.caller_number || 'Unknown Customer'}
                      </div>
                      <div className="text-gray-600">
                        {formatDate(call.created_at)}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-4 text-sm">
                    <div className="text-center">
                      <div className="font-semibold">{formatDuration(call.duration_seconds)}</div>
                      <div className="text-gray-600">Duration</div>
                    </div>
                    
                    {call.overall_score && (
                      <div className="text-center">
                        <div className={`font-semibold ${
                          call.overall_score >= 8 ? 'text-green-600' :
                          call.overall_score >= 6 ? 'text-yellow-600' : 'text-red-600'
                        }`}>
                          {call.overall_score}/10
                        </div>
                        <div className="text-gray-600">Score</div>
                      </div>
                    )}
                    
                    {call.customer_sentiment && (
                      <Badge variant={
                        call.customer_sentiment === 'positive' ? 'default' :
                        call.customer_sentiment === 'negative' ? 'destructive' : 'secondary'
                      }>
                        {call.customer_sentiment}
                      </Badge>
                    )}
                    
                    <Badge variant="outline">
                      {call.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Report Footer */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <div>
              Report generated on {new Date().toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </div>
            <div className="flex items-center space-x-4">
              <span>
                {isTeamReport(report) 
                  ? `${report.individualReports.length} team members`
                  : `${report.calls.length} calls analyzed`
                }
              </span>
              <Badge variant="outline">
                Sales Call Analysis System
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}