
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, AlertCircle, XCircle, Globe, ExternalLink } from 'lucide-react';
import { Customer } from '@/types/customer';

interface ConnectionStatusIndicatorProps {
  customer: Customer | null;
  wpSettings: {
    wordpress_url: string;
    wordpress_username: string;
    wordpress_password: string;
  };
}

const ConnectionStatusIndicator: React.FC<ConnectionStatusIndicatorProps> = ({
  customer,
  wpSettings
}) => {
  const isConnected = Boolean(customer?.wordpress_url);
  const hasCredentials = Boolean(wpSettings.wordpress_username && wpSettings.wordpress_password);
  
  const getConnectionStatus = () => {
    if (isConnected && hasCredentials) {
      return {
        status: 'connected',
        icon: <CheckCircle className="w-4 h-4" />,
        text: 'Connected & Ready',
        color: 'bg-green-500/20 text-green-400 border-green-500/20',
        description: 'WordPress connection is established and ready for publishing'
      };
    } else if (isConnected && !hasCredentials) {
      return {
        status: 'partial',
        icon: <AlertCircle className="w-4 h-4" />,
        text: 'Connected - Credentials Needed',
        color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/20',
        description: 'Site connected but credentials incomplete'
      };
    } else {
      return {
        status: 'disconnected',
        icon: <XCircle className="w-4 h-4" />,
        text: 'Not Connected',
        color: 'bg-red-500/20 text-red-400 border-red-500/20',
        description: 'WordPress site not connected'
      };
    }
  };

  const connectionInfo = getConnectionStatus();

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10 mb-6">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <div className="flex items-center">
            <Globe className="w-5 h-5 mr-2" />
            WordPress Connection Status
          </div>
          <Badge className={`${connectionInfo.color} flex items-center`}>
            {connectionInfo.icon}
            <span className="ml-1">{connectionInfo.text}</span>
          </Badge>
        </CardTitle>
        <CardDescription className="text-gray-300">
          {connectionInfo.description}
        </CardDescription>
      </CardHeader>
      
      {isConnected && (
        <CardContent>
          <div className="space-y-3">
            {/* Connected Site Info */}
            <div className="bg-white/5 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-white">Connected Website</div>
                  <div className="text-lg text-green-400 font-mono">
                    {customer?.wordpress_url}
                  </div>
                </div>
                <a 
                  href={customer?.wordpress_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:text-blue-300 transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Connection Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white/5 rounded-lg p-3">
                <div className="flex items-center mb-2">
                  {hasCredentials ? (
                    <CheckCircle className="w-4 h-4 text-green-400 mr-2" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-yellow-400 mr-2" />
                  )}
                  <span className="text-sm font-medium text-white">Credentials</span>
                </div>
                <div className="text-sm text-gray-300">
                  {hasCredentials ? 'Username & Password Set' : 'Credentials Missing'}
                </div>
              </div>

              <div className="bg-white/5 rounded-lg p-3">
                <div className="flex items-center mb-2">
                  <CheckCircle className="w-4 h-4 text-green-400 mr-2" />
                  <span className="text-sm font-medium text-white">Site URL</span>
                </div>
                <div className="text-sm text-gray-300">
                  URL Configured
                </div>
              </div>
            </div>

            {/* Publishing Status */}
            {connectionInfo.status === 'connected' && (
              <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4">
                <div className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-400 mr-3" />
                  <div>
                    <div className="font-medium text-green-300">
                      ✅ Ready for Publishing
                    </div>
                    <div className="text-sm text-green-200 mt-1">
                      Your WordPress site is connected and ready to receive automated articles.
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      )}
    </Card>
  );
};

export default ConnectionStatusIndicator;
