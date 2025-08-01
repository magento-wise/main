import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Webhook, 
  Plus, 
  Edit, 
  Trash2, 
  Copy, 
  TestTube,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert';

interface WebhookEndpoint {
  id: string;
  name: string;
  url: string;
  description: string;
  status: 'active' | 'inactive' | 'error';
  lastTriggered: string;
  successRate: number;
  totalCalls: number;
  createdAt: string;
  events: string[];
}

const mockWebhooks: WebhookEndpoint[] = [
  {
    id: '1',
    name: 'Sales Call Webhook',
    url: 'https://your-domain.com/api/webhooks/sales-calls',
    description: 'קבלת שיחות מכירה מ-PBX',
    status: 'active',
    lastTriggered: '2024-01-15T10:30:00Z',
    successRate: 98.5,
    totalCalls: 1250,
    createdAt: '2024-01-01T00:00:00Z',
    events: ['call.completed', 'call.failed']
  },
  {
    id: '2',
    name: 'Analysis Complete Webhook',
    url: 'https://your-domain.com/api/webhooks/analysis-complete',
    description: 'התראה על השלמת ניתוח שיחה',
    status: 'active',
    lastTriggered: '2024-01-15T09:15:00Z',
    successRate: 99.2,
    totalCalls: 890,
    createdAt: '2024-01-01T00:00:00Z',
    events: ['analysis.completed']
  },
  {
    id: '3',
    name: 'Error Notifications',
    url: 'https://your-domain.com/api/webhooks/errors',
    description: 'התראות על שגיאות במערכת',
    status: 'error',
    lastTriggered: '2024-01-10T14:20:00Z',
    successRate: 45.2,
    totalCalls: 45,
    createdAt: '2024-01-05T00:00:00Z',
    events: ['system.error', 'processing.failed']
  }
];

export const WebhookSettings: React.FC = () => {
  const [webhooks, setWebhooks] = useState<WebhookEndpoint[]>(mockWebhooks);
  const [editingWebhook, setEditingWebhook] = useState<WebhookEndpoint | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newWebhook, setNewWebhook] = useState({
    name: '',
    url: '',
    description: '',
    events: [] as string[]
  });

  const availableEvents = [
    'call.received',
    'call.completed',
    'call.failed',
    'analysis.started',
    'analysis.completed',
    'analysis.failed',
    'system.error',
    'processing.failed'
  ];

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    // TODO: Add toast notification
  };

  const testWebhook = async (webhookId: string) => {
    // TODO: Implement webhook testing
    console.log('Testing webhook:', webhookId);
  };

  const handleAddWebhook = () => {
    const newWebhookEndpoint: WebhookEndpoint = {
      id: Date.now().toString(),
      name: newWebhook.name,
      url: newWebhook.url,
      description: newWebhook.description,
      status: 'active',
      lastTriggered: new Date().toISOString(),
      successRate: 100,
      totalCalls: 0,
      createdAt: new Date().toISOString(),
      events: newWebhook.events
    };
    
    setWebhooks(prev => [...prev, newWebhookEndpoint]);
    setNewWebhook({ name: '', url: '', description: '', events: [] });
    setIsAddDialogOpen(false);
  };

  const handleDeleteWebhook = (webhookId: string) => {
    setWebhooks(prev => prev.filter(webhook => webhook.id !== webhookId));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      case 'inactive':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
      case 'error':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'inactive':
        return <Clock className="h-4 w-4 text-gray-600" />;
      case 'error':
        return <XCircle className="h-4 w-4 text-red-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Webhook Settings
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Manage all system webhooks and endpoints
          </p>
        </div>
        
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="dark-glow">
              <Plus className="h-4 w-4 mr-2" />
              Add Webhook
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Add New Webhook</DialogTitle>
              <DialogDescription>
                Add a new endpoint to receive notifications and events
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Webhook Name</label>
                <Input
                  placeholder="e.g., Sales Call Webhook"
                  value={newWebhook.name}
                  onChange={(e) => setNewWebhook(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">URL</label>
                <Input
                  placeholder="https://your-domain.com/api/webhooks/endpoint"
                  value={newWebhook.url}
                  onChange={(e) => setNewWebhook(prev => ({ ...prev, url: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Description</label>
                <Input
                  placeholder="Brief description of the webhook purpose"
                  value={newWebhook.description}
                  onChange={(e) => setNewWebhook(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Events</label>
                <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                  {availableEvents.map(event => (
                    <label key={event} className="flex items-center space-x-2 rtl:space-x-reverse">
                      <input
                        type="checkbox"
                        checked={newWebhook.events.includes(event)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setNewWebhook(prev => ({ ...prev, events: [...prev.events, event] }));
                          } else {
                            setNewWebhook(prev => ({ ...prev, events: prev.events.filter(e => e !== event) }));
                          }
                        }}
                        className="rounded"
                      />
                      <span className="text-sm">{event}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddWebhook} disabled={!newWebhook.name || !newWebhook.url}>
                Add
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Alert>
        <Webhook className="h-4 w-4" />
        <AlertTitle>Webhook Configuration</AlertTitle>
        <AlertDescription>
          Webhooks allow the system to send real-time notifications for various events. 
          Make sure your endpoints are ready to receive POST requests.
        </AlertDescription>
      </Alert>

      <div className="grid gap-4">
        {webhooks.map((webhook) => (
          <Card key={webhook.id} className="dark-glow">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3 rtl:space-x-reverse">
                  <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                    <Webhook className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <CardTitle className="text-lg flex items-center space-x-2 rtl:space-x-reverse">
                      <span>{webhook.name}</span>
                      {getStatusIcon(webhook.status)}
                    </CardTitle>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {webhook.description}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <Badge className={getStatusColor(webhook.status)}>
                    {webhook.status === 'active' ? 'פעיל' : 
                     webhook.status === 'inactive' ? 'לא פעיל' : 'שגיאה'}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => testWebhook(webhook.id)}
                  >
                    <TestTube className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingWebhook(webhook)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteWebhook(webhook.id)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <span className="text-sm text-gray-600 dark:text-gray-400">URL:</span>
                  <code className="flex-1 p-2 bg-gray-100 dark:bg-gray-800 rounded text-sm font-mono">
                    {webhook.url}
                  </code>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(webhook.url)}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                
                <div className="flex flex-wrap gap-1">
                  <span className="text-sm text-gray-600 dark:text-gray-400 mr-2">אירועים:</span>
                  {webhook.events.map(event => (
                    <Badge key={event} variant="outline" className="text-xs">
                      {event}
                    </Badge>
                  ))}
                </div>
                
                <div className="grid grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">שימוש אחרון:</span>
                    <p className="font-medium">
                      {new Date(webhook.lastTriggered).toLocaleDateString('he-IL')}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">סה"כ קריאות:</span>
                    <p className="font-medium">{webhook.totalCalls.toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">שיעור הצלחה:</span>
                    <p className="font-medium text-green-600">{webhook.successRate}%</p>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">נוצר:</span>
                    <p className="font-medium">
                      {new Date(webhook.createdAt).toLocaleDateString('he-IL')}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};