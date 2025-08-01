import React, { useState, useRef } from 'react'
import { cn } from '@/lib/utils'
import {
  Download,
  FileText,
  Table,
  BarChart3,
  PieChart,
  TrendingUp,
  Users,
  Clock,
  Star,
  Calendar,
  Target,
  Award,
  AlertCircle,
  CheckCircle,
  Printer,
  Share2,
  RefreshCw
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Progress } from '@/components/ui/progress'
import { toast } from '@/components/ui/use-toast'
import { reportsService, type ReportData, type ReportTemplate } from '@/services/reportsService'
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart as RechartsPieChart,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts'

interface ReportViewerProps {
  reportData: ReportData | null
  template: ReportTemplate | null
  loading: boolean
  onExport: (format: 'pdf' | 'excel' | 'csv') => void
  onRefresh: () => void
  className?: string
}

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#84CC16', '#F97316']

export function ReportViewer({
  reportData,
  template,
  loading,
  onExport,
  onRefresh,
  className
}: ReportViewerProps) {
  const [exportFormat, setExportFormat] = useState<'pdf' | 'excel' | 'csv'>('pdf')
  const [exporting, setExporting] = useState(false)
  const printRef = useRef<HTMLDivElement>(null)

  const handleExport = async () => {
    try {
      setExporting(true)
      await onExport(exportFormat)
      toast({
        title: "Success",
        description: `Report exported as ${exportFormat.toUpperCase()}`
      })
    } catch (error) {
      console.error('Export error:', error)
      toast({
        title: "Error",
        description: "Failed to export report",
        variant: "destructive"
      })
    } finally {
      setExporting(false)
    }
  }

  const handlePrint = () => {
    if (printRef.current) {
      const printContent = printRef.current.innerHTML
      const printWindow = window.open('', '_blank')
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>Sales Call Analysis Report</title>
              <style>
                body { font-family: Arial, sans-serif; margin: 20px; }
                .no-print { display: none !important; }
                @media print {
                  .page-break { page-break-before: always; }
                }
              </style>
            </head>
            <body>${printContent}</body>
          </html>
        `)
        printWindow.document.close()
        printWindow.print()
      }
    }
  }

  if (loading) {
    return (
      <div className={cn("flex items-center justify-center py-12", className)}>
        <div className="text-center">
          <RefreshCw className="w-8 h-8 text-blue-500 mx-auto mb-4 animate-spin" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Generating Report</h3>
          <p className="text-gray-600">Please wait while we compile your data...</p>
        </div>
      </div>
    )
  }

  if (!reportData || !template) {
    return (
      <div className={cn("text-center py-12", className)}>
        <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">No Report Data</h3>
        <p className="text-gray-600">Configure your report settings and click "Preview Report" to see the results.</p>
      </div>
    )
  }

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`
  }

  const formatPercentage = (value: number) => `${(value * 100).toFixed(1)}%`

  return (
    <div className={cn("space-y-6", className)}>
      {/* Header */}
      <div className="flex items-center justify-between no-print">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Report Preview</h2>
          <p className="text-gray-600">
            Generated on {new Date(reportData.metadata.generatedAt).toLocaleString()}
          </p>
        </div>
        
        <div className="flex items-center space-x-2">
          <Select value={exportFormat} onValueChange={(value: any) => setExportFormat(value)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pdf">PDF</SelectItem>
              <SelectItem value="excel">Excel</SelectItem>
              <SelectItem value="csv">CSV</SelectItem>
            </SelectContent>
          </Select>
          
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="w-4 h-4 mr-2" />
            Print
          </Button>
          
          <Button variant="outline" onClick={onRefresh}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          
          <Button onClick={handleExport} disabled={exporting}>
            <Download className="w-4 h-4 mr-2" />
            {exporting ? 'Exporting...' : 'Export'}
          </Button>
        </div>
      </div>

      {/* Report Content */}
      <div ref={printRef} className="space-y-6">
        {/* Report Header */}
        <div className="border-b border-gray-200 pb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Sales Call Analysis Report
          </h1>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4" />
              <span>Period: {reportData.metadata.reportPeriod}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Users className="w-4 h-4" />
              <span>Generated by: {reportData.metadata.generatedBy}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4" />
              <span>Generated: {new Date(reportData.metadata.generatedAt).toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Render sections based on template */}
        {template.sections
          .filter(section => section.enabled)
          .sort((a, b) => a.order - b.order)
          .map((section) => (
            <div key={section.id} className="space-y-4">
              {section.type === 'summary' && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <BarChart3 className="w-5 h-5" />
                      <span>{section.title}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      <div className="text-center">
                        <div className="text-3xl font-bold text-blue-600 mb-2">
                          {reportData.summary.totalCalls}
                        </div>
                        <div className="text-sm text-gray-600">Total Calls</div>
                      </div>
                      
                      <div className="text-center">
                        <div className="text-3xl font-bold text-green-600 mb-2">
                          {reportData.summary.avgScore.toFixed(1)}/10
                        </div>
                        <div className="text-sm text-gray-600">Average Score</div>
                      </div>
                      
                      <div className="text-center">
                        <div className="text-3xl font-bold text-purple-600 mb-2">
                          {formatDuration(reportData.summary.avgDuration)}
                        </div>
                        <div className="text-sm text-gray-600">Average Duration</div>
                      </div>
                      
                      <div className="text-center">
                        <div className="text-3xl font-bold text-orange-600 mb-2">
                          {formatDuration(reportData.summary.totalDuration)}
                        </div>
                        <div className="text-sm text-gray-600">Total Duration</div>
                      </div>
                      
                      <div className="text-center">
                        <div className="text-3xl font-bold text-teal-600 mb-2">
                          {formatPercentage(reportData.summary.completionRate)}
                        </div>
                        <div className="text-sm text-gray-600">Completion Rate</div>
                      </div>
                      
                      <div className="text-center">
                        <div className={cn(
                          "text-3xl font-bold mb-2",
                          reportData.summary.improvementRate >= 0 ? "text-green-600" : "text-red-600"
                        )}>
                          {reportData.summary.improvementRate >= 0 ? '+' : ''}
                          {formatPercentage(reportData.summary.improvementRate)}
                        </div>
                        <div className="text-sm text-gray-600">Improvement Rate</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {section.type === 'chart' && template.format_options.include_charts && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <TrendingUp className="w-5 h-5" />
                      <span>{section.title}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Score Distribution */}
                      <div>
                        <h4 className="font-medium text-gray-900 mb-3">Score Distribution</h4>
                        <ResponsiveContainer width="100%" height={200}>
                          <BarChart data={reportData.analytics.scoreDistribution}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="range" />
                            <YAxis />
                            <Tooltip />
                            <Bar dataKey="count" fill="#3B82F6" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>

                      {/* Performance Trends */}
                      <div>
                        <h4 className="font-medium text-gray-900 mb-3">Performance Trends</h4>
                        <ResponsiveContainer width="100%" height={200}>
                          <LineChart data={reportData.analytics.performanceTrends}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="date" />
                            <YAxis />
                            <Tooltip />
                            <Line type="monotone" dataKey="avgScore" stroke="#10B981" strokeWidth={2} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>

                      {/* Sentiment Trends */}
                      <div>
                        <h4 className="font-medium text-gray-900 mb-3">Sentiment Trends</h4>
                        <ResponsiveContainer width="100%" height={200}>
                          <AreaChart data={reportData.analytics.sentimentTrends}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="date" />
                            <YAxis />
                            <Tooltip />
                            <Area type="monotone" dataKey="positive" stackId="1" stroke="#10B981" fill="#10B981" />
                            <Area type="monotone" dataKey="neutral" stackId="1" stroke="#F59E0B" fill="#F59E0B" />
                            <Area type="monotone" dataKey="negative" stackId="1" stroke="#EF4444" fill="#EF4444" />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>

                      {/* Technique Usage */}
                      <div>
                        <h4 className="font-medium text-gray-900 mb-3">Top Sales Techniques</h4>
                        <ResponsiveContainer width="100%" height={200}>
                          <BarChart data={reportData.analytics.techniqueUsage.slice(0, 5)}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="technique" />
                            <YAxis />
                            <Tooltip />
                            <Bar dataKey="count" fill="#8B5CF6" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {section.type === 'table' && template.format_options.include_raw_data && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Table className="w-5 h-5" />
                      <span>{section.title}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left p-2">Call ID</th>
                            <th className="text-left p-2">Date</th>
                            <th className="text-left p-2">Duration</th>
                            <th className="text-left p-2">Score</th>
                            <th className="text-left p-2">Status</th>
                            <th className="text-left p-2">Sentiment</th>
                          </tr>
                        </thead>
                        <tbody>
                          {reportData.calls.slice(0, 10).map((call) => (
                            <tr key={call.id} className="border-b">
                              <td className="p-2 font-mono text-xs">{call.id.slice(0, 8)}...</td>
                              <td className="p-2">{new Date(call.created_at).toLocaleDateString()}</td>
                              <td className="p-2">{formatDuration(call.duration_seconds)}</td>
                              <td className="p-2">
                                <Badge variant={
                                  (call.call_analyses?.[0]?.overall_score || 0) >= 8 ? 'default' :
                                  (call.call_analyses?.[0]?.overall_score || 0) >= 6 ? 'secondary' : 'destructive'
                                }>
                                  {call.call_analyses?.[0]?.overall_score?.toFixed(1) || 'N/A'}
                                </Badge>
                              </td>
                              <td className="p-2">
                                <Badge variant={call.status === 'completed' ? 'default' : 'secondary'}>
                                  {call.status}
                                </Badge>
                              </td>
                              <td className="p-2">
                                <Badge variant={
                                  call.call_analyses?.[0]?.customer_sentiment?.overall_sentiment === 'positive' ? 'default' :
                                  call.call_analyses?.[0]?.customer_sentiment?.overall_sentiment === 'negative' ? 'destructive' : 'secondary'
                                }>
                                  {call.call_analyses?.[0]?.customer_sentiment?.overall_sentiment || 'N/A'}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              )}

              {section.type === 'recommendations' && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Star className="w-5 h-5" />
                      <span>{section.title}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div>
                        <h4 className="font-medium text-gray-900 mb-3">Top Recommendations</h4>
                        <div className="space-y-2">
                          {reportData.recommendations.topRecommendations.slice(0, 5).map((rec, index) => (
                            <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                              <span className="text-sm">{rec.title}</span>
                              <Badge variant="outline">{rec.frequency}x</Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                      
                      <div>
                        <h4 className="font-medium text-gray-900 mb-3">Improvement Areas</h4>
                        <div className="space-y-2">
                          {reportData.recommendations.improvementAreas.slice(0, 5).map((area, index) => (
                            <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                              <span className="text-sm">{area.area}</span>
                              <Badge variant="outline">{area.frequency}x</Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    
                    <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                      <div className="flex items-center space-x-2 mb-2">
                        <Target className="w-5 h-5 text-blue-600" />
                        <span className="font-medium text-blue-900">Recommendation Completion Rate</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Progress 
                          value={reportData.recommendations.completionRate * 100} 
                          className="flex-1"
                        />
                        <span className="text-sm font-medium text-blue-900">
                          {formatPercentage(reportData.recommendations.completionRate)}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {section.type === 'text' && section.config.content && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <FileText className="w-5 h-5" />
                      <span>{section.title}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="prose max-w-none">
                      <p className="text-gray-700 whitespace-pre-wrap">{section.config.content}</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          ))}
      </div>
    </div>
  )
}