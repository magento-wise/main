
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Zap, Plus, Bot, Brain, Sparkles, Trash2 } from 'lucide-react';
import ConnectIntegrationModal from './ConnectIntegrationModal';

interface Integration {
  id: string;
  name: string;
  type: 'openai' | 'anthropic' | 'gemini';
  apiKey: string;
  createdAt: Date;
}

const getIntegrationIcon = (type: string) => {
  switch (type) {
    case 'openai': return Bot;
    case 'anthropic': return Brain;
    case 'gemini': return Sparkles;
    default: return Bot;
  }
};

const IntegrationsSection = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [integrations, setIntegrations] = useState<Integration[]>([]);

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

  return (
    <>
      <Card className="bg-white/5 backdrop-blur-md border-white/10 md:col-span-2">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Zap className="w-5 h-5 mr-2" />
            Integrations
          </CardTitle>
          <CardDescription className="text-gray-300">
            Connect AI services and other integrations to enhance your experience
          </CardDescription>
        </CardHeader>
        <CardContent>
          {integrations.length === 0 ? (
            <div className="space-y-4">
              <div className="text-gray-400">
                No integrations connected yet. Add your first integration.
              </div>
              <Button
                onClick={() => setIsModalOpen(true)}
                className="bg-purple-600 hover:bg-purple-700 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add AI Integration
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <div className="text-sm text-gray-400">
                  {integrations.length} integration{integrations.length !== 1 ? 's' : ''} connected
                </div>
                <Button
                  onClick={() => setIsModalOpen(true)}
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add AI Integration
                </Button>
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
                            {integration.type.charAt(0).toUpperCase() + integration.type.slice(1)}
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
