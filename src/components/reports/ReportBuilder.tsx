import React, { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'
import {
  Calendar,
  FileText,
  Download,
  Settings,
  Plus,
  Trash2,
  Copy,
  Save,
  Eye,
  BarChart3,
  Table,
  Type,
  Users,
  TrendingUp,
  Clock,
  Star
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { Slider } from '@/components/ui/slider'
import { toast } from '@/components/ui/use-toast'
import { supabase } from '@/lib/supabase'
import { reportsService, type ReportTemplate, type ReportSection, type ReportFilters } from '@/services/reportsService'

interface ReportBuilderProps {
  onGenerate: (template: ReportTemplate, filters: ReportFilters) => void
  className?: string
}

const SECTION_TYPES = [
  { value: 'summary', label: 'Summary Statistics', icon: BarChart3, description: 'Key metrics and KPIs' },
  { value: 'chart', label: 'Charts & Graphs', icon: TrendingUp, description: 'Visual data representations' },
  { value: 'table', label: 'Data Tables', icon: Table, description: 'Detailed tabular data' },
  { value: 'text', label: 'Text Content', icon: Type, description: 'Custom text and descriptions' },
  { value: 'recommendations', label: 'Recommendations', icon: Star, description: 'AI-generated recommendations' },
  { value: 'transcriptions', label: 'Transcriptions', icon: FileText, description: 'Call transcriptions' }
]

const TEMPLATE_TYPES = [
  { value: 'individual', label: 'Individual Report', description: 'Single salesperson performance' },
  { value: 'team', label: 'Team Report', description: 'Team or department overview' },
  { value: 'summary', label: 'Executive Summary', description: 'High-level overview for management' },
  { value: 'detailed', label: 'Detailed Analysis', description: 'Comprehensive analysis with all data' },
  { value: 'custom', label: 'Custom Report', description: 'Fully customizable report' }
]

export function ReportBuilder({ onGenerate, className }: ReportBuilderProps) {
  const [templates, setTemplates] = useState<ReportTemplate[]>([])
  const [currentTemplate, setCurrentTemplate] = useState<Partial<ReportTemplate>>({
    name: '',
    description: '',
    template_type: 'individual',
    sections: [],
    filters: {
      dateFrom: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      dateTo: new Date().toISOString().split('T')[0]
    },
    format_options: {
      include_charts: true,
      include_raw_data: false,
      page_orientation: 'portrait',
      font_size: 'medium'
    },
    is_public: false
  })
  const [showSaveDialog, setShowSaveDialog] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadTemplates()
  }, [])

  const loadTemplates = async () => {
    try {
      const templateList = await reportsService.getTemplates()
      setTemplates(templateList)
    } catch (error) {
      console.error('Error loading templates:', error)
      toast({
        title: "Error",
        description: "Failed to load report templates",
        variant: "destructive"
      })
    }
  }

  const handleSaveTemplate = async () => {
    if (!currentTemplate.name?.trim()) {
      toast({
        title: "Error",
        description: "Please enter a template name",
        variant: "destructive"
      })
      return
    }

    try {
      setLoading(true)
      const { data: userData } = await supabase.auth.getUser()
      if (!userData.user) {
        throw new Error('User not authenticated')
      }

      const templateData = {
        ...currentTemplate,
        user_id: userData.user.id
      } as Omit<ReportTemplate, 'id' | 'created_at' | 'updated_at'>

      await reportsService.saveTemplate(templateData)
      await loadTemplates()
      setShowSaveDialog(false)
      
      toast({
        title: "Success",
        description: "Report template saved successfully"
      })
    } catch (error) {
      console.error('Error saving template:', error)
      toast({
        title: "Error",
        description: "Failed to save report template",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const handleLoadTemplate = (template: ReportTemplate) => {
    setCurrentTemplate(template)
  }

  const handleDeleteTemplate = async (templateId: string) => {
    try {
      await reportsService.deleteTemplate(templateId)
      await loadTemplates()
      toast({
        title: "Success",
        description: "Template deleted successfully"
      })
    } catch (error) {
      console.error('Error deleting template:', error)
      toast({
        title: "Error",
        description: "Failed to delete template",
        variant: "destructive"
      })
    }
  }

  const addSection = (type: string) => {
    const newSection: ReportSection = {
      id: `section_${Date.now()}`,
      title: `New ${type.charAt(0).toUpperCase() + type.slice(1)} Section`,
      type: type as any,
      config: {},
      order: (currentTemplate.sections?.length || 0) + 1,
      enabled: true
    }

    setCurrentTemplate(prev => ({
      ...prev,
      sections: [...(prev.sections || []), newSection]
    }))
  }

  const updateSection = (sectionId: string, updates: Partial<ReportSection>) => {
    setCurrentTemplate(prev => ({
      ...prev,
      sections: prev.sections?.map(section => 
        section.id === sectionId ? { ...section, ...updates } : section
      )
    }))
  }

  const removeSection = (sectionId: string) => {
    setCurrentTemplate(prev => ({
      ...prev,
      sections: prev.sections?.filter(section => section.id !== sectionId)
    }))
  }

  const handleGenerate = () => {
    if (!currentTemplate.sections || currentTemplate.sections.length === 0) {
      toast({
        title: "Error",
        description: "Please add at least one section to the report",
        variant: "destructive"
      })
      return
    }

    if (!currentTemplate.filters?.dateFrom || !currentTemplate.filters?.dateTo) {
      toast({
        title: "Error",
        description: "Please select a date range for the report",
        variant: "destructive"
      })
      return
    }

    onGenerate(currentTemplate as ReportTemplate, currentTemplate.filters)
  }

  return (
    <div className={cn("space-y-6", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Report Builder</h2>
          <p className="text-gray-600">Create custom reports with flexible templates and filters</p>
        </div>
        
        <div className="flex space-x-2">
          <Dialog open={showSaveDialog} onOpenChange={setShowSaveDialog}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Save className="w-4 h-4 mr-2" />
                Save Template
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Save Report Template</DialogTitle>
                <DialogDescription>
                  Save this configuration as a reusable template
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="template-name">Template Name</Label>
                  <Input
                    id="template-name"
                    value={currentTemplate.name || ''}
                    onChange={(e) => setCurrentTemplate(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter template name"
                  />
                </div>
                <div>
                  <Label htmlFor="template-description">Description (optional)</Label>
                  <Textarea
                    id="template-description"
                    value={currentTemplate.description || ''}
                    onChange={(e) => setCurrentTemplate(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe what this template is for"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="is-public"
                    checked={currentTemplate.is_public || false}
                    onCheckedChange={(checked) => setCurrentTemplate(prev => ({ ...prev, is_public: !!checked }))}
                  />
                  <Label htmlFor="is-public">Make this template public (visible to all users)</Label>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowSaveDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSaveTemplate} disabled={loading}>
                  Save Template
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          
          <Button onClick={handleGenerate}>
            <Eye className="w-4 h-4 mr-2" />
            Preview Report
          </Button>
        </div>
      </div>

      <Tabs defaultValue="builder" className="space-y-4">
        <TabsList>
          <TabsTrigger value="builder">Report Builder</TabsTrigger>
          <TabsTrigger value="templates">Saved Templates</TabsTrigger>
        </TabsList>

        <TabsContent value="builder" className="space-y-6">
          {/* Basic Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Basic Settings</CardTitle>
              <CardDescription>Configure the basic report parameters</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="report-type">Report Type</Label>
                  <Select
                    value={currentTemplate.template_type || 'individual'}
                    onValueChange={(value) => setCurrentTemplate(prev => ({ ...prev, template_type: value as any }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TEMPLATE_TYPES.map(type => (
                        <SelectItem key={type.value} value={type.value}>
                          <div>
                            <div className="font-medium">{type.label}</div>
                            <div className="text-xs text-gray-500">{type.description}</div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="page-orientation">Page Orientation</Label>
                  <Select
                    value={currentTemplate.format_options?.page_orientation || 'portrait'}
                    onValueChange={(value) => setCurrentTemplate(prev => ({
                      ...prev,
                      format_options: { ...prev.format_options!, page_orientation: value as any }
                    }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="portrait">Portrait</SelectItem>
                      <SelectItem value="landscape">Landscape</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="date-from">From Date</Label>
                  <Input
                    id="date-from"
                    type="date"
                    value={currentTemplate.filters?.dateFrom || ''}
                    onChange={(e) => setCurrentTemplate(prev => ({
                      ...prev,
                      filters: { ...prev.filters!, dateFrom: e.target.value }
                    }))}
                  />
                </div>
                
                <div>
                  <Label htmlFor="date-to">To Date</Label>
                  <Input
                    id="date-to"
                    type="date"
                    value={currentTemplate.filters?.dateTo || ''}
                    onChange={(e) => setCurrentTemplate(prev => ({
                      ...prev,
                      filters: { ...prev.filters!, dateTo: e.target.value }
                    }))}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <Label>Format Options</Label>
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center space-x-2">
                    <Checkbox
                      checked={currentTemplate.format_options?.include_charts || false}
                      onCheckedChange={(checked) => setCurrentTemplate(prev => ({
                        ...prev,
                        format_options: { ...prev.format_options!, include_charts: !!checked }
                      }))}
                    />
                    <span className="text-sm">Include Charts</span>
                  </label>
                  
                  <label className="flex items-center space-x-2">
                    <Checkbox
                      checked={currentTemplate.format_options?.include_raw_data || false}
                      onCheckedChange={(checked) => setCurrentTemplate(prev => ({
                        ...prev,
                        format_options: { ...prev.format_options!, include_raw_data: !!checked }
                      }))}
                    />
                    <span className="text-sm">Include Raw Data</span>
                  </label>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Report Sections */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Report Sections
                <div className="flex space-x-2">
                  {SECTION_TYPES.map(sectionType => (
                    <Button
                      key={sectionType.value}
                      variant="outline"
                      size="sm"
                      onClick={() => addSection(sectionType.value)}
                    >
                      <sectionType.icon className="w-4 h-4 mr-1" />
                      {sectionType.label}
                    </Button>
                  ))}
                </div>
              </CardTitle>
              <CardDescription>
                Add and configure sections for your report
              </CardDescription>
            </CardHeader>
            <CardContent>
              {currentTemplate.sections && currentTemplate.sections.length > 0 ? (
                <div className="space-y-4">
                  {currentTemplate.sections
                    .sort((a, b) => a.order - b.order)
                    .map((section) => (
                      <div key={section.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <Checkbox
                              checked={section.enabled}
                              onCheckedChange={(checked) => updateSection(section.id, { enabled: !!checked })}
                            />
                            <div>
                              <Input
                                value={section.title}
                                onChange={(e) => updateSection(section.id, { title: e.target.value })}
                                className="font-medium"
                              />
                              <Badge variant="outline" className="mt-1">
                                {section.type}
                              </Badge>
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeSection(section.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                        
                        {/* Section-specific configuration would go here */}
                        {section.type === 'text' && (
                          <Textarea
                            placeholder="Enter text content for this section"
                            value={section.config.content || ''}
                            onChange={(e) => updateSection(section.id, {
                              config: { ...section.config, content: e.target.value }
                            })}
                          />
                        )}
                      </div>
                    ))
                  }
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                  <p>No sections added yet. Click the buttons above to add sections to your report.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="templates">
          <Card>
            <CardHeader>
              <CardTitle>Saved Templates</CardTitle>
              <CardDescription>Load and manage your saved report templates</CardDescription>
            </CardHeader>
            <CardContent>
              {templates.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {templates.map((template) => (
                    <div key={template.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h4 className="font-medium text-gray-900">{template.name}</h4>
                          <p className="text-sm text-gray-500">{template.description}</p>
                        </div>
                        {template.is_public && (
                          <Badge variant="outline">Public</Badge>
                        )}
                      </div>
                      
                      <div className="flex items-center justify-between mt-3">
                        <div className="text-xs text-gray-500">
                          {template.sections.length} sections
                        </div>
                        
                        <div className="flex space-x-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleLoadTemplate(template)}
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteTemplate(template.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Settings className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                  <p>No saved templates yet. Create and save a template to see it here.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}