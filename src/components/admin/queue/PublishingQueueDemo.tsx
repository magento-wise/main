import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Send, Clock, User } from 'lucide-react';
import { useArticlePublishing } from '@/hooks/useArticlePublishing';

// Mock data for testing
const mockQueueData = [
  {
    id: '1',
    video_title: 'How to Build a Successful SaaS Business',
    customer_name: 'John Doe',
    customer_plan: 'pro',
    customer_lifetime_value: 5000,
    business_priority_score: 85,
    urgency_level: 'high',
    estimated_wait_time: 3600,
    status: 'pending',
    metadata: {
      featured_image_url: 'https://via.placeholder.com/120x80'
    }
  },
  {
    id: '2',
    video_title: 'Marketing Strategies for 2024',
    customer_name: 'Jane Smith',
    customer_plan: 'enterprise',
    customer_lifetime_value: 15000,
    business_priority_score: 95,
    urgency_level: 'urgent',
    estimated_wait_time: 1800,
    status: 'pending',
    metadata: {
      featured_image_url: 'https://via.placeholder.com/120x80'
    }
  }
];

export const PublishingQueueDemo = () => {
  const { publishArticle, isArticlePublishing } = useArticlePublishing();

  const handlePublish = async (itemId: string) => {
    console.log(`Publishing article ${itemId}`);
    await publishArticle(itemId);
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4">
      <h2 className="text-xl font-semibold text-white mb-6">Publishing Queue Demo</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {mockQueueData.map((item) => (
          <Card 
            key={item.id} 
            className="bg-zinc-900 rounded-xl p-4 min-h-[120px] flex flex-col justify-between shadow-md hover:ring-2 hover:ring-purple-400 transition"
          >
            <CardContent className="p-0">
              {/* Top Row - Title + Status */}
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-semibold text-white truncate flex-1 mr-2">
                  {item.video_title}
                </h3>
                <Badge className="text-xs bg-purple-600 text-white px-2 py-1 rounded-full">
                  {item.status}
                </Badge>
              </div>

              {/* Metadata Row */}
              <div className="text-xs text-gray-400 mt-1 space-y-1 mb-3">
                <div className="flex items-center space-x-2">
                  <User className="w-3 h-3" />
                  <span>{item.customer_name}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge className="bg-blue-500/20 text-blue-400">
                    {item.customer_plan}
                  </Badge>
                  <span>LTV: ${item.customer_lifetime_value}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Clock className="w-3 h-3" />
                  <span>{Math.floor(item.estimated_wait_time / 60)}m</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span>Priority: </span>
                  <Badge className="bg-orange-500/20 text-orange-400">
                    {item.business_priority_score}
                  </Badge>
                </div>
              </div>

              {/* Bottom Action Row */}
              <div className="flex items-center justify-between mt-3">
                <div className="flex items-center space-x-1">
                  {/* Publish Button */}
                  <Button
                    variant="default"
                    size="sm"
                    className="text-sm px-3"
                    onClick={() => handlePublish(item.id)}
                    disabled={isArticlePublishing(item.id)}
                  >
                    {isArticlePublishing(item.id) ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-1" />
                    ) : (
                      <Send className="w-3 h-3 mr-1" />
                    )}
                    Publish
                  </Button>
                </div>

                {/* Image Thumbnail */}
                <div className="flex-shrink-0">
                  {item.metadata?.featured_image_url && (
                    <img
                      src={item.metadata.featured_image_url}
                      alt="Article thumbnail"
                      className="w-12 h-8 object-cover rounded"
                    />
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}; 