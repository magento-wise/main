import React, { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'
import { FileText, Download, Calendar, Settings, BarChart3 } from 'lucide-react'
import { Button } from '@/components/ui/button'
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
import { toast } from '@/components/ui/use-toast'
import { ReportBuilder } from '@/components/reports/ReportBuilder'
import { ReportViewer } from '@/components/reports/ReportViewer'
import { reportsService, type ReportData, type ReportTemplate, type ReportFilters } from '@/services/reportsService'

export default function Reports() {
  const [reportData, setReportData] = useState<ReportData | null>(null)
  const [currentTemplate, setCurrentTemplate] = useState<ReportTemplate | null>(null)
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('builder')

  const handleGenerateReport = async (template: ReportTemplate, filters: ReportFilters) => {
    try {
      setLoading(true)
      setCurrentTemplate(template)
      
      const data = await reportsService.generateReportData(filters)
      setReportData(data)
      setActiveTab('preview')
      
      toast({
        title: "Success",
        description: "Report generated successfully"
      })
    } catch (error) {
      console.error('Error generating report:', error)
      toast({
        title: "Error",
        description: "Failed to generate report",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const handleExportReport = async (format: 'pdf' | 'excel' | 'csv') => {
    if (!reportData || !currentTemplate) {
      toast({
        title: "Error",
        description: "No report data to export",
        variant: "destructive"
      })
      return
    }

    try {
      let blob: Blob
      let filename: string

      switch (format) {
        case 'pdf':
          blob = await reportsService.exportToPDF(reportData, currentTemplate)
          filename = `sales-report-${new Date().toISOString().split('T')[0]}.pdf`
          break
        case 'excel':
          blob = await reportsService.exportToExcel(reportData, currentTemplate)
          filename = `sales-report-${new Date().toISOString().split('T')[0]}.xlsx`
          break
        case 'csv':
          blob = await reportsService.exportToCSV(reportData)
          filename = `sales-report-${new Date().toISOString().split('T')[0]}.csv`
          break
        default:
          throw new Error('Unsupported export format')
      }

      // Create download link
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

    } catch (error) {
      console.error('Export error:', error)
      throw error
    }
  }

  const handleRefreshReport = () => {
    if (currentTemplate) {
      handleGenerateReport(currentTemplate, currentTemplate.filters)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <BarChart3 className="w-8 h-8 text-blue-600" />
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
                  <p className="text-sm text-gray-600">Generate and export sales call analysis reports</p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-sm text-gray-500">
                {reportData && (
                  <span>Last generated: {new Date(reportData.metadata.generatedAt).toLocaleString()}</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="builder" className="flex items-center space-x-2">
              <Settings className="w-4 h-4" />
              <span>Report Builder</span>
            </TabsTrigger>
            <TabsTrigger value="preview" className="flex items-center space-x-2">
              <FileText className="w-4 h-4" />
              <span>Report Preview</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="builder">
            <ReportBuilder
              onGenerate={handleGenerateReport}
              className="bg-white rounded-lg shadow-sm"
            />
          </TabsContent>

          <TabsContent value="preview">
            <div className="bg-white rounded-lg shadow-sm">
              <ReportViewer
                reportData={reportData}
                template={currentTemplate}
                loading={loading}
                onExport={handleExportReport}
                onRefresh={handleRefreshReport}
                className="p-6"
              />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}