import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, Calendar, BarChart3, AlertCircle, Search, Grid3X3, Upload, Settings, Target } from 'lucide-react';

interface Change {
  id: string;
  title: string;
  description: string;
  type: 'feature' | 'enhancement' | 'warning' | 'integration';
  status: 'completed' | 'in-progress' | 'planned';
  date: string;
  component: string;
  icon: React.ReactNode;
}

const ChangelogStatus: React.FC = () => {
  const changes: Change[] = [
    {
      id: '1',
      title: 'Publishing Queue Tab Enhanced',
      description: 'Added bulk selection, search functionality, and comprehensive article management',
      type: 'feature',
      status: 'completed',
      date: '2024-01-23',
      component: 'PublishingQueueTab.tsx',
      icon: <Upload className="w-4 h-4" />
    },
    {
      id: '2',
      title: 'Bulk Selection System',
      description: 'Implemented bulk selection for multiple articles with publish/remove actions',
      type: 'feature',
      status: 'completed',
      date: '2024-01-23',
      component: 'PublishingQueueTab.tsx',
      icon: <CheckCircle className="w-4 h-4" />
    },
    {
      id: '3',
      title: 'Search & Filter Controls',
      description: 'Added search bar with real-time filtering and sorting options',
      type: 'enhancement',
      status: 'completed',
      date: '2024-01-23',
      component: 'PublishingQueueTab.tsx',
      icon: <Search className="w-4 h-4" />
    },
    {
      id: '4',
      title: 'Calendar Tab with Drag & Drop',
      description: 'Enhanced calendar interface with drag-and-drop scheduling, monthly/weekly views',
      type: 'feature',
      status: 'completed',
      date: '2024-01-23',
      component: 'CalendarTab.tsx',
      icon: <Calendar className="w-4 h-4" />
    },
    {
      id: '5',
      title: 'Unscheduled Articles Section',
      description: 'Added dedicated section for easy dragging of unscheduled articles',
      type: 'feature',
      status: 'completed',
      date: '2024-01-23',
      component: 'CalendarTab.tsx',
      icon: <Grid3X3 className="w-4 h-4" />
    },
    {
      id: '6',
      title: 'Status Legend & Navigation',
      description: 'Implemented visual status legend and improved navigation controls',
      type: 'enhancement',
      status: 'completed',
      date: '2024-01-23',
      component: 'CalendarTab.tsx',
      icon: <Settings className="w-4 h-4" />
    },
    {
      id: '7',
      title: 'Analytics Tab Functionality',
      description: 'Made analytics tab functional with publishing metrics and performance charts',
      type: 'feature',
      status: 'completed',
      date: '2024-01-23',
      component: 'AnalyticsTab.tsx',
      icon: <BarChart3 className="w-4 h-4" />
    },
    {
      id: '8',
      title: 'Publishing Performance Metrics',
      description: 'Added comprehensive metrics: total published, weekly stats, success rate',
      type: 'feature',
      status: 'completed',
      date: '2024-01-23',
      component: 'AnalyticsTab.tsx',
      icon: <BarChart3 className="w-4 h-4" />
    },
    {
      id: '9',
      title: '14-Day Activity Chart',
      description: 'Implemented daily publishing activity visualization with responsive charts',
      type: 'feature',
      status: 'completed',
      date: '2024-01-23',
      component: 'AnalyticsTab.tsx',
      icon: <BarChart3 className="w-4 h-4" />
    },
    {
      id: '10',
      title: 'WordPress Publishing Edge Function',
      description: 'Created Supabase edge function for secure WordPress publishing integration',
      type: 'integration',
      status: 'completed',
      date: '2024-01-23',
      component: 'supabase/functions/publish-to-wordpress',
      icon: <Upload className="w-4 h-4" />
    },
    {
      id: '11',
      title: 'WordPress Integration Warnings',
      description: 'Added comprehensive warning system for WordPress connection issues',
      type: 'warning',
      status: 'completed',
      date: '2024-01-23',
      component: 'PublishingQueueTab.tsx',
      icon: <AlertCircle className="w-4 h-4" />
    },
    {
      id: '12',
      title: 'Setup Requirements Display',
      description: 'Added detailed WordPress setup requirements and configuration checklist',
      type: 'enhancement',
      status: 'completed',
      date: '2024-01-23',
      component: 'PublishingQueueTab.tsx',
      icon: <Settings className="w-4 h-4" />
    }
  ];

  const getStatusBadge = (status: string) => {
    const config = {
      completed: { label: 'Completed', variant: 'default' as const, color: 'bg-green-500' },
      'in-progress': { label: 'In Progress', variant: 'secondary' as const, color: 'bg-yellow-500' },
      planned: { label: 'Planned', variant: 'outline' as const, color: 'bg-blue-500' }
    };
    return config[status] || config.completed;
  };

  const getTypeBadge = (type: string) => {
    const config = {
      feature: { label: 'Feature', color: 'bg-blue-500/20 text-blue-300 border-blue-500/50' },
      enhancement: { label: 'Enhancement', color: 'bg-green-500/20 text-green-300 border-green-500/50' },
      warning: { label: 'Warning System', color: 'bg-orange-500/20 text-orange-300 border-orange-500/50' },
      integration: { label: 'Integration', color: 'bg-purple-500/20 text-purple-300 border-purple-500/50' }
    };
    return config[type] || config.feature;
  };

  const completedChanges = changes.filter(c => c.status === 'completed');
  const totalChanges = changes.length;

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-br from-[#10182F] to-[#1C2A4A] border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-400" />
            Publishing Control Center - Recent Changes
          </CardTitle>
          <div className="flex gap-4 text-sm">
            <span className="text-green-400">✅ {completedChanges.length} Completed</span>
            <span className="text-white/70">📊 {totalChanges} Total Updates</span>
            <span className="text-white/70">📅 Updated: {new Date().toLocaleDateString()}</span>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Summary Stats */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-500/10 p-3 rounded-lg border border-blue-500/30">
              <div className="text-blue-300 text-sm">New Features</div>
              <div className="text-white text-xl font-bold">
                {changes.filter(c => c.type === 'feature').length}
              </div>
            </div>
            <div className="bg-green-500/10 p-3 rounded-lg border border-green-500/30">
              <div className="text-green-300 text-sm">Enhancements</div>
              <div className="text-white text-xl font-bold">
                {changes.filter(c => c.type === 'enhancement').length}
              </div>
            </div>
            <div className="bg-orange-500/10 p-3 rounded-lg border border-orange-500/30">
              <div className="text-orange-300 text-sm">Warning Systems</div>
              <div className="text-white text-xl font-bold">
                {changes.filter(c => c.type === 'warning').length}
              </div>
            </div>
            <div className="bg-purple-500/10 p-3 rounded-lg border border-purple-500/30">
              <div className="text-purple-300 text-sm">Integrations</div>
              <div className="text-white text-xl font-bold">
                {changes.filter(c => c.type === 'integration').length}
              </div>
            </div>
          </div>

          {/* Changes List */}
          <div className="space-y-3">
            {changes.map((change) => {
              const statusConfig = getStatusBadge(change.status);
              const typeConfig = getTypeBadge(change.type);
              
              return (
                <div key={change.id} className="flex items-start gap-4 p-4 bg-white/5 rounded-lg border border-white/10 hover:border-white/20 transition">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-white/10 rounded-full flex items-center justify-center">
                      {change.icon}
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h4 className="text-white font-medium">{change.title}</h4>
                        <p className="text-white/70 text-sm mt-1">{change.description}</p>
                      </div>
                      <div className="flex gap-2">
                        <Badge className={typeConfig.color}>
                          {typeConfig.label}
                        </Badge>
                        <Badge variant={statusConfig.variant} className="flex items-center gap-1">
                          <div className={`w-2 h-2 rounded-full ${statusConfig.color}`} />
                          {statusConfig.label}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-white/50">
                      <span>📁 {change.component}</span>
                      <span>📅 {change.date}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Key Features Summary */}
          <div className="mt-6 p-4 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-lg border border-white/20">
            <h3 className="text-white font-medium mb-3">
              <Target className="h-4 w-4 inline mr-1" />
              Key Features Implemented:
            </h3>
            <div className="grid grid-cols-2 gap-3 text-sm text-white/80">
              <div>✅ Bulk article selection and actions</div>
              <div>✅ Real-time search and filtering</div>
              <div>✅ Drag-and-drop calendar scheduling</div>
              <div>✅ Monthly/weekly calendar views</div>
              <div>✅ Publishing performance analytics</div>
              <div>✅ WordPress integration warnings</div>
              <div>✅ Unscheduled articles management</div>
              <div>✅ Status legend and navigation</div>
            </div>
          </div>

          {/* Data Integration Note */}
          <div className="mt-4 p-4 bg-green-500/10 rounded-lg border border-green-500/30">
            <h3 className="text-green-300 font-medium mb-2">📊 Data Integration Status:</h3>
            <p className="text-green-200/80 text-sm">
              All components integrate seamlessly with existing pipeline data structure and provide real-time updates and status tracking.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ChangelogStatus;