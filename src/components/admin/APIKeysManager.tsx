import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Key, 
  Eye, 
  EyeOff, 
  Edit, 
  Trash2, 
  Plus, 
  Save,
  AlertTriangle,
  CheckCircle,
  Copy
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

interface APIKey {
  id: string;
  name: string;
  service: string;
  key: string;
  status: 'active' | 'inactive' | 'expired';
  lastUsed: string;
  usageCount: number;
  createdAt: string;
}

const mockAPIKeys: APIKey[] = [
  {
    id: '1',
    name: 'OpenAI GPT-4',
    service: 'openai',
    key: 'sk-proj-1234567890abcdef...',
    status: 'active',
    lastUsed: '2024-01-15T10:30:00Z',
    usageCount: 1250,
    createdAt: '2024-01-01T00:00:00Z'
  },
  {
    id: '2',
    name: 'OpenAI Whisper',
    service: 'openai-whisper',
    key: 'sk-proj-abcdef1234567890...',
    status: 'active',
    lastUsed: '2024-01-15T09:15:00Z',
    usageCount: 890,
    createdAt: '2024-01-01T00:00:00Z'
  },
  {
    id: '3',
    name: 'Google Cloud Speech',
    service: 'google-speech',
    key: 'AIzaSyD1234567890abcdef...',
    status: 'inactive',
    lastUsed: '2024-01-10T14:20:00Z',
    usageCount: 45,
    createdAt: '2024-01-05T00:00:00Z'
  },
  {
    id: '4',
    name: 'Azure Cognitive Services',
    service: 'azure-cognitive',
    key: '1234567890abcdef1234567890abcdef',
    status: 'active',
    lastUsed: '2024-01-15T11:45:00Z',
    usageCount: 320,
    createdAt: '2024-01-03T00:00:00Z'
  }
];

const serviceIcons = {
  'openai': '🤖',
  'openai-whisper': '🎤',
  'google-speech': '🗣️',
  'azure-cognitive': '🧠',
  'anthropic': '🔮',
  'cohere': '💫'
};

export const APIKeysManager: React.FC = () => {
  const [apiKeys, setApiKeys] = useState<APIKey[]>(mockAPIKeys);
  const [showKeys, setShowKeys] = useState<{ [key: string]: boolean }>({});
  const [editingKey, setEditingKey] = useState<APIKey | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newKey, setNewKey] = useState({
    name: '',
    service: '',
    key: ''
  });

  const toggleKeyVisibility = (keyId: string) => {
    setShowKeys(prev => ({
      ...prev,
      [keyId]: !prev[keyId]
    }));
  };

  const maskKey = (key: string) => {
    if (key.length <= 8) return key;
    return key.substring(0, 8) + '...' + key.substring(key.length - 4);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    // TODO: Add toast notification
  };

  const handleSaveKey = () => {
    if (editingKey) {
      setApiKeys(prev => prev.map(key => 
        key.id === editingKey.id ? editingKey : key
      ));
      setEditingKey(null);
    }
  };

  const handleAddKey = () => {
    const newApiKey: APIKey = {
      id: Date.now().toString(),
      name: newKey.name,
      service: newKey.service,
      key: newKey.key,
      status: 'active',
      lastUsed: new Date().toISOString(),
      usageCount: 0,
      createdAt: new Date().toISOString()
    };
    
    setApiKeys(prev => [...prev, newApiKey]);
    setNewKey({ name: '', service: '', key: '' });
    setIsAddDialogOpen(false);
  };

  const handleDeleteKey = (keyId: string) => {
    setApiKeys(prev => prev.filter(key => key.id !== keyId));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      case 'inactive':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
      case 'expired':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            ניהול API Keys
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            נהל את כל המפתחות לשירותי AI והאינטגרציות
          </p>
        </div>
        
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="dark-glow">
              <Plus className="h-4 w-4 mr-2" />
              הוסף API Key
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>הוסף API Key חדש</DialogTitle>
              <DialogDescription>
                הוסף מפתח API חדש לשירות AI או אינטגרציה
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">שם השירות</label>
                <Input
                  placeholder="לדוגמה: OpenAI GPT-4"
                  value={newKey.name}
                  onChange={(e) => setNewKey(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">סוג השירות</label>
                <select 
                  className="w-full p-2 border rounded-md dark:bg-gray-800 dark:border-gray-600"
                  value={newKey.service}
                  onChange={(e) => setNewKey(prev => ({ ...prev, service: e.target.value }))}
                >
                  <option value="">בחר שירות</option>
                  <option value="openai">OpenAI</option>
                  <option value="openai-whisper">OpenAI Whisper</option>
                  <option value="google-speech">Google Cloud Speech</option>
                  <option value="azure-cognitive">Azure Cognitive Services</option>
                  <option value="anthropic">Anthropic Claude</option>
                  <option value="cohere">Cohere</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">API Key</label>
                <Input
                  type="password"
                  placeholder="הכנס את ה-API Key"
                  value={newKey.key}
                  onChange={(e) => setNewKey(prev => ({ ...prev, key: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                ביטול
              </Button>
              <Button onClick={handleAddKey} disabled={!newKey.name || !newKey.service || !newKey.key}>
                הוסף
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Important Security</AlertTitle>
        <AlertDescription>
                      API Keys are highly sensitive. Do not share them with anyone and keep them in a secure location.
        </AlertDescription>
      </Alert>

      <div className="grid gap-4">
        {apiKeys.map((apiKey) => (
          <Card key={apiKey.id} className="dark-glow">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3 rtl:space-x-reverse">
                  <div className="text-2xl">
                    {serviceIcons[apiKey.service as keyof typeof serviceIcons] || '🔑'}
                  </div>
                  <div>
                    <CardTitle className="text-lg">{apiKey.name}</CardTitle>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {apiKey.service}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <Badge className={getStatusColor(apiKey.status)}>
                    {apiKey.status === 'active' ? 'פעיל' : 
                     apiKey.status === 'inactive' ? 'לא פעיל' : 'פג תוקף'}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingKey(apiKey)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteKey(apiKey.id)}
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
                  <Key className="h-4 w-4 text-gray-400" />
                  <code className="flex-1 p-2 bg-gray-100 dark:bg-gray-800 rounded text-sm font-mono">
                    {showKeys[apiKey.id] ? apiKey.key : maskKey(apiKey.key)}
                  </code>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleKeyVisibility(apiKey.id)}
                  >
                    {showKeys[apiKey.id] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(apiKey.key)}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">שימוש אחרון:</span>
                    <p className="font-medium">
                      {new Date(apiKey.lastUsed).toLocaleDateString('he-IL')}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">סה"כ שימושים:</span>
                    <p className="font-medium">{apiKey.usageCount.toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">נוצר:</span>
                    <p className="font-medium">
                      {new Date(apiKey.createdAt).toLocaleDateString('he-IL')}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Edit Dialog */}
      {editingKey && (
        <Dialog open={!!editingKey} onOpenChange={() => setEditingKey(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>עריכת API Key</DialogTitle>
              <DialogDescription>
                ערוך את פרטי ה-API Key
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">שם השירות</label>
                <Input
                  value={editingKey.name}
                  onChange={(e) => setEditingKey(prev => prev ? { ...prev, name: e.target.value } : null)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">API Key</label>
                <Input
                  type="password"
                  value={editingKey.key}
                  onChange={(e) => setEditingKey(prev => prev ? { ...prev, key: e.target.value } : null)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">סטטוס</label>
                <select 
                  className="w-full p-2 border rounded-md dark:bg-gray-800 dark:border-gray-600"
                  value={editingKey.status}
                  onChange={(e) => setEditingKey(prev => prev ? { ...prev, status: e.target.value as 'active' | 'inactive' | 'expired' } : null)}
                >
                  <option value="active">פעיל</option>
                  <option value="inactive">לא פעיל</option>
                  <option value="expired">פג תוקף</option>
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingKey(null)}>
                ביטול
              </Button>
              <Button onClick={handleSaveKey}>
                <Save className="h-4 w-4 mr-2" />
                שמור
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};