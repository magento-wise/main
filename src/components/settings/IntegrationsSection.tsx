
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Zap, Plus, Bot, Brain, Sparkles, Trash2, Phone } from 'lucide-react';
import ConnectIntegrationModal from './ConnectIntegrationModal';

interface Integration {
  id: string;
  name: string;
  type: 'openai' | 'anthropic' | 'gemini' | 'telephone';
  apiKey: string;
  createdAt: Date;
  telephoneCenter?: string;
}

const getIntegrationIcon = (type: string) => {
  switch (type) {
    case 'openai': return Bot;
    case 'anthropic': return Brain;
    case 'gemini': return Sparkles;
    case 'telephone': return Phone;
    default: return Bot;
  }
};

const telephoneCenters = [
  { value: 'orange', label: 'Orange Business' },
  { value: 'bezeq', label: 'Bezeq International' },
  { value: 'partner', label: 'Partner Communications' },
  { value: 'cellcom', label: 'Cellcom' },
  { value: 'hot', label: 'HOT Mobile' },
  { value: 'pelephone', label: 'Pelephone' },
  { value: 'golan', label: 'Golan Telecom' },
  { value: 'ituran', label: 'Ituran' },
  { value: 'autres', label: 'Autres Solutions' },
  { value: 'voicenter', label: 'VoiceCenter' }
];

const IntegrationsSection = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [showTelephoneForm, setShowTelephoneForm] = useState(false);
  const [telephoneFormData, setTelephoneFormData] = useState({
    name: '',
    telephoneCenter: '',
    apiKey: ''
  });

  const handleIntegrationAdded = (integration: Omit<Integration, 'id' | 'createdAt'>) => {
    const newIntegration: Integration = {
      ...integration,
      id: crypto.randomUUID(),
      createdAt: new Date()
    };
    setIntegrations(prev => [...prev, newIntegration]);
  };

  const handleDeleteIntegration = (id: string) => {
    setIntegrations(prev => prev.filter(integration => integration.id !== id));
  };

  const handleTelephoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (telephoneFormData.name && telephoneFormData.telephoneCenter && telephoneFormData.apiKey) {
      handleIntegrationAdded({
        name: telephoneFormData.name,
        type: 'telephone',
        apiKey: telephoneFormData.apiKey,
        telephoneCenter: telephoneFormData.telephoneCenter
      });
      setTelephoneFormData({ name: '', telephoneCenter: '', apiKey: '' });
      setShowTelephoneForm(false);
    }
  };

  return (
    <>
      <Card className="bg-white/5 backdrop-blur-md border-white/10 md:col-span-2">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Zap className="w-5 h-5 mr-2" />
            Integrations
          </CardTitle>
          <CardDescription className="text-gray-300">
            Connect AI services, telephone centers, and other integrations to enhance your experience
          </CardDescription>
        </CardHeader>
        <CardContent>
          {integrations.length === 0 && !showTelephoneForm ? (
            <div className="space-y-4">
              <div className="text-gray-400">
                No integrations connected yet. Add your first integration.
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => setIsModalOpen(true)}
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add AI Integration
                </Button>
                <Button
                  onClick={() => setShowTelephoneForm(true)}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Phone className="w-4 h-4 mr-2" />
                  Add Telephone Center
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <div className="text-sm text-gray-400">
                  {integrations.length} integration{integrations.length !== 1 ? 's' : ''} connected
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={() => setIsModalOpen(true)}
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add AI
                  </Button>
                  <Button
                    onClick={() => setShowTelephoneForm(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Phone className="w-4 h-4 mr-2" />
                    Add Telephone
                  </Button>
                </div>
              </div>
              
              <div className="space-y-3">
                {integrations.map((integration) => {
                  const IconComponent = getIntegrationIcon(integration.type);
                  return (
                    <div
                      key={integration.id}
                      className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10"
                    >
                      <div className="flex items-center gap-3">
                        <IconComponent className="w-5 h-5 text-gray-300" />
                        <div>
                          <div className="font-medium text-white">{integration.name}</div>
                          <div className="text-sm text-gray-400">
                            {integration.type === 'telephone' 
                              ? `Telephone Center: ${telephoneCenters.find(c => c.value === integration.telephoneCenter)?.label || integration.telephoneCenter}`
                              : integration.type.charAt(0).toUpperCase() + integration.type.slice(1)
                            }
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="px-2 py-1 bg-green-600/20 text-green-400 text-xs rounded">
                          Connected
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteIntegration(integration.id)}
                          className="text-red-400 hover:text-red-300 hover:bg-red-600/20"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {showTelephoneForm && (
            <div className="mt-6 p-4 bg-white/5 rounded-lg border border-white/10">
              <h3 className="text-white font-medium mb-4 flex items-center">
                <Phone className="w-4 h-4 mr-2" />
                Add Telephone Center Integration
              </h3>
              <form onSubmit={handleTelephoneSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="integration-name" className="text-gray-300">
                    Integration Name
                  </Label>
                  <Input
                    id="integration-name"
                    value={telephoneFormData.name}
                    onChange={(e) => setTelephoneFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="My Sales Calls"
                    className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="telephone-center" className="text-gray-300">
                    Telephone Center
                  </Label>
                  <Select
                    value={telephoneFormData.telephoneCenter}
                    onValueChange={(value) => setTelephoneFormData(prev => ({ ...prev, telephoneCenter: value }))}
                    required
                  >
                    <SelectTrigger className="bg-white/10 border-white/20 text-white">
                      <SelectValue placeholder="Select telephone center" />
                    </SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-700">
                      {telephoneCenters.map((center) => (
                        <SelectItem key={center.value} value={center.value} className="text-white hover:bg-gray-700">
                          {center.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="api-key" className="text-gray-300">
                    API Key
                  </Label>
                  <Input
                    id="api-key"
                    type="password"
                    value={telephoneFormData.apiKey}
                    onChange={(e) => setTelephoneFormData(prev => ({ ...prev, apiKey: e.target.value }))}
                    placeholder="Enter your API key"
                    className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
                    required
                  />
                  <p className="text-xs text-gray-400 mt-1">
                    This API key will be used to pull recorded sales calls from your telephone center
                  </p>
                </div>

                <div className="flex gap-2">
                  <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white">
                    Add Integration
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setShowTelephoneForm(false)}
                    className="border-white/20 text-white hover:bg-white/10"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </div>
          )}
        </CardContent>
      </Card>

      <ConnectIntegrationModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        onIntegrationAdded={handleIntegrationAdded}
      />
    </>
  );
};

export default IntegrationsSection;
