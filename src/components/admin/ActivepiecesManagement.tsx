
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Play, Pause, Settings, Download, Upload, RefreshCw, AlertTriangle, CheckCircle } from 'lucide-react';

const ActivepiecesManagement = () => {
  const { toast } = useToast();
  const [selectedTemplate, setSelectedTemplate] = useState('master');

  // Mock data - replace with actual queries
  const { data: flowsData, isLoading } = useQuery({
    queryKey: ['activepiecesFlows'],
    queryFn: async () => {
      return {
        templates: [
          { id: 'master', name: 'Master Template', version: 'v2.3', category: 'baseline' },
          { id: 'b2b', name: 'B2B Template', version: 'v1.8', category: 'industry' },
          { id: 'ecommerce', name: 'E-commerce Template', version: 'v2.1', category: 'industry' },
        ],
        flows: [
          { 
            id: 1, 
            clientName: 'Company A', 
            status: 'running', 
            lastRun: '2h ago', 
            nextRun: '4h',
            success: true 
          },
          { 
            id: 2, 
            clientName: 'Company B', 
            status: 'ok', 
            lastRun: '1h ago', 
            nextRun: '6h',
            success: true 
          },
          { 
            id: 3, 
            clientName: 'Company C', 
            status: 'failed', 
            lastRun: '1d ago', 
            nextRun: 'Paused',
            success: false 
          },
          { 
            id: 4, 
            clientName: 'Company D', 
            status: 'paused', 
            lastRun: '-', 
            nextRun: '-',
            success: null 
          },
        ]
      };
    }
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'running':
        return <RefreshCw className="w-4 h-4 text-blue-400 animate-spin" />;
      case 'ok':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'failed':
        return <AlertTriangle className="w-4 h-4 text-red-400" />;
      case 'paused':
        return <Pause className="w-4 h-4 text-yellow-400" />;
      default:
        return <AlertTriangle className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      'running': 'bg-blue-500/20 text-blue-400',
      'ok': 'bg-green-500/20 text-green-400',
      'failed': 'bg-red-500/20 text-red-400',
      'paused': 'bg-yellow-500/20 text-yellow-400'
    };
    return variants[status] || 'bg-gray-500/20 text-gray-400';
  };

  const handleFlowAction = (action: string, flowId?: number) => {
    toast({
      title: `Flow ${action}`,
      description: flowId ? `Action applied to flow ${flowId}` : 'Action applied to all flows',
    });
  };

  if (isLoading) {
    return <div className="text-white">Loading flows...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">🔧 Activepieces Management</h2>
          <p className="text-gray-300">Flow templates, monitoring, and bulk operations</p>
        </div>
        <div className="flex space-x-2">
          <Button
            onClick={() => handleFlowAction('Emergency Stop')}
            className="bg-red-600 hover:bg-red-700"
          >
            ⏹️ Emergency Stop
          </Button>
          <Button
            onClick={() => handleFlowAction('Restart All')}
            className="bg-blue-600 hover:bg-blue-700"
          >
            🔄 Restart All
          </Button>
        </div>
      </div>

      {/* Templates Library */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">📁 Flow Templates Library</CardTitle>
          <CardDescription className="text-gray-300">
            Manage and version control your flow templates
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            {flowsData?.templates.map((template) => (
              <div
                key={template.id}
                className={`p-4 rounded-lg border-2 cursor-pointer transition-colors ${
                  selectedTemplate === template.id
                    ? 'border-blue-500 bg-blue-500/20'
                    : 'border-white/20 bg-white/5 hover:bg-white/10'
                }`}
                onClick={() => setSelectedTemplate(template.id)}
              >
                <h3 className="text-white font-medium">{template.name}</h3>
                <p className="text-gray-400 text-sm">Version: {template.version}</p>
                <Badge className="mt-2 bg-purple-500/20 text-purple-400">
                  {template.category}
                </Badge>
              </div>
            ))}
          </div>
          
          <div className="flex space-x-2">
            <Button variant="outline" className="bg-white/10 border-white/20 text-white">
              <Upload className="w-4 h-4 mr-2" />
              Import Template
            </Button>
            <Button variant="outline" className="bg-white/10 border-white/20 text-white">
              <Download className="w-4 h-4 mr-2" />
              Export Template
            </Button>
            <Button variant="outline" className="bg-white/10 border-white/20 text-white">
              🔄 Update All Flows
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Live Flow Monitoring */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">🔴 Real-time Flow Status</CardTitle>
          <CardDescription className="text-gray-300">
            Monitor all client flows in real-time
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Client Name</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Status</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Last Run</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Next Run</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {flowsData?.flows.map((flow) => (
                  <tr key={flow.id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="py-3 px-4">
                      <div className="text-white font-medium">{flow.clientName}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(flow.status)}
                        <Badge className={getStatusBadge(flow.status)}>
                          {flow.status}
                        </Badge>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-gray-400">{flow.lastRun}</td>
                    <td className="py-3 px-4 text-gray-400">{flow.nextRun}</td>
                    <td className="py-3 px-4">
                      <div className="flex space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="bg-green-500/20 border-green-500/20 text-green-400 hover:bg-green-500/30"
                          onClick={() => handleFlowAction('trigger', flow.id)}
                        >
                          <Play className="w-3 h-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="bg-yellow-500/20 border-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30"
                          onClick={() => handleFlowAction('pause', flow.id)}
                        >
                          <Pause className="w-3 h-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="bg-blue-500/20 border-blue-500/20 text-blue-400 hover:bg-blue-500/30"
                          onClick={() => handleFlowAction('edit', flow.id)}
                        >
                          <Settings className="w-3 h-3" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Performance Analytics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">Success Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-400">94.8%</div>
            <p className="text-gray-400 text-sm">End-to-end success rate</p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">Avg Response Time</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-400">2.3s</div>
            <p className="text-gray-400 text-sm">Average API response time</p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">Failed Flows</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-400">3</div>
            <p className="text-gray-400 text-sm">Flows requiring attention</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ActivepiecesManagement;
