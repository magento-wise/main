
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Share2, 
  Users, 
  MessageSquare, 
  Camera, 
  Video, 
  FileText,
  Hash,
  ExternalLink
} from 'lucide-react';
import { isDeveloperAccount } from './DeveloperOnlyFeature';
import { useAuth } from '@/hooks/useAuth';

interface SocialPlatform {
  id: string;
  name: string;
  description: string;
  status: 'connected' | 'available' | 'coming_soon';
  icon: React.ComponentType<{ className?: string }>;
  authType?: 'oauth' | 'api_key';
  color: string;
  features?: string[];
}

const SocialMediaIntegrations = () => {
  const { user } = useAuth();
  const isDeveloper = user ? isDeveloperAccount(user.email || '') : false;
  const [connectedPlatforms, setConnectedPlatforms] = useState<string[]>([]);

  const socialPlatforms: SocialPlatform[] = [
    // Active platforms (developer only)
    ...(isDeveloper ? [
      {
        id: 'linkedin',
        name: 'LinkedIn',
        description: 'Professional networking and business content',
        status: 'available' as const,
        icon: Users,
        authType: 'oauth' as const,
        color: 'bg-blue-600',
        features: ['3000 characters', 'Rich media', 'Professional audience']
      },
      {
        id: 'twitter',
        name: 'Twitter/X',
        description: 'Real-time updates and engagement',
        status: 'available' as const,
        icon: MessageSquare,
        authType: 'oauth' as const,
        color: 'bg-black',
        features: ['280 characters', 'Thread support', 'Real-time engagement']
      }
    ] : []),
    
    // Coming soon platforms (visible to all users)
    {
      id: 'facebook',
      name: 'Facebook',
      description: 'Social networking and community engagement',
      status: 'coming_soon',
      icon: Users,
      color: 'bg-blue-700',
      features: ['Community building', 'Rich media', 'Event promotion']
    },
    {
      id: 'instagram',
      name: 'Instagram',
      description: 'Visual content and stories',
      status: 'coming_soon',
      icon: Camera,
      color: 'bg-pink-600',
      features: ['Visual storytelling', 'Stories', 'Reels']
    },
    {
      id: 'youtube_community',
      name: 'YouTube Community',
      description: 'Community posts and engagement',
      status: 'coming_soon',
      icon: Video,
      color: 'bg-red-600',
      features: ['Community posts', 'Video promotion', 'Audience engagement']
    },
    {
      id: 'tiktok',
      name: 'TikTok',
      description: 'Short-form video content',
      status: 'coming_soon',
      icon: Video,
      color: 'bg-black',
      features: ['Short videos', 'Trending content', 'Creative tools']
    },
    {
      id: 'medium',
      name: 'Medium',
      description: 'Publishing platform for articles',
      status: 'coming_soon',
      icon: FileText,
      color: 'bg-green-700',
      features: ['Long-form content', 'Professional writing', 'Publication network']
    },
    {
      id: 'reddit',
      name: 'Reddit',
      description: 'Community-driven discussions',
      status: 'coming_soon',
      icon: Hash,
      color: 'bg-orange-600',
      features: ['Community discussions', 'Subreddit targeting', 'Viral potential']
    }
  ];

  const handleConnect = (platformId: string) => {
    // TODO: Implement OAuth flow
    console.log('Connecting to platform:', platformId);
    setConnectedPlatforms([...connectedPlatforms, platformId]);
  };

  const handleDisconnect = (platformId: string) => {
    setConnectedPlatforms(connectedPlatforms.filter(id => id !== platformId));
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'connected':
        return <Badge className="bg-green-100 text-green-800">Connected</Badge>;
      case 'available':
        return <Badge className="bg-blue-100 text-blue-800">Available</Badge>;
      case 'coming_soon':
        return <Badge variant="secondary" className="bg-gray-100 text-gray-600">Coming Soon</Badge>;
      default:
        return null;
    }
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Share2 className="w-5 h-5" />
          Social Media Platforms
        </CardTitle>
        <CardDescription className="text-gray-300">
          Connect your social media accounts to distribute content automatically
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {socialPlatforms.map((platform) => {
            const isConnected = connectedPlatforms.includes(platform.id);
            const isComingSoon = platform.status === 'coming_soon';
            const PlatformIcon = platform.icon;
            
            return (
              <div 
                key={platform.id} 
                className={`border border-white/10 rounded-lg p-4 ${
                  isComingSoon ? 'opacity-60' : 'hover:bg-white/5'
                } transition-all`}
              >
                <div className="flex items-start gap-3 mb-3">
                  <div className={`w-12 h-12 ${platform.color} rounded-lg flex items-center justify-center`}>
                    <PlatformIcon className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold text-white">{platform.name}</h4>
                      {getStatusBadge(isConnected ? 'connected' : platform.status)}
                    </div>
                    <p className="text-sm text-gray-300 mb-2">{platform.description}</p>
                  </div>
                </div>
                
                {platform.features && (
                  <div className="mb-3">
                    <div className="flex flex-wrap gap-1">
                      {platform.features.map((feature, index) => (
                        <span 
                          key={index}
                          className="text-xs bg-white/10 text-gray-300 px-2 py-1 rounded"
                        >
                          {feature}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                
                <div className="flex justify-between items-center">
                  {isComingSoon ? (
                    <div className="w-full text-center py-2">
                      <span className="text-gray-400 text-sm">Coming Soon</span>
                    </div>
                  ) : (
                    <div className="flex gap-2 w-full">
                      {isConnected ? (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDisconnect(platform.id)}
                            className="flex-1 bg-white/5 border-white/20 text-white hover:bg-white/10"
                          >
                            Disconnect
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="bg-white/5 border-white/20 text-white hover:bg-white/10"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Button>
                        </>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => handleConnect(platform.id)}
                          className={`flex-1 ${platform.color} hover:opacity-90 text-white`}
                        >
                          Connect {platform.name}
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        
        {isDeveloper && (
          <div className="mt-6 p-4 bg-purple-500/10 border border-purple-400/20 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Badge className="bg-purple-100 text-purple-800">Developer Mode</Badge>
            </div>
            <p className="text-sm text-gray-300">
              You have access to beta social media features. Connected platforms will allow automatic content distribution.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default SocialMediaIntegrations;
