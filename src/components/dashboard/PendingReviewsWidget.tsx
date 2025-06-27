
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Eye, Clock, AlertCircle } from 'lucide-react';
import { usePendingPreviews } from '@/hooks/usePendingPreviews';
import { useNavigate } from 'react-router-dom';

interface PendingReviewsWidgetProps {
  customerId: string;
}

const PendingReviewsWidget: React.FC<PendingReviewsWidgetProps> = ({ customerId }) => {
  const { pendingCount, newSinceLastVisit, loading } = usePendingPreviews(customerId);
  const navigate = useNavigate();

  const handleViewPreviews = () => {
    navigate('/articles/new?tab=preview');
  };

  if (loading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-pulse text-gray-400">Loading...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all duration-300">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Eye className="w-5 h-5 text-blue-400" />
            <CardTitle className="text-white text-lg">Article Previews</CardTitle>
          </div>
          {newSinceLastVisit > 0 && (
            <Badge variant="destructive" className="bg-red-500 text-white">
              {newSinceLastVisit} New
            </Badge>
          )}
        </div>
        <CardDescription className="text-gray-300">
          Previews waiting for your review
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-yellow-400" />
              <span className="text-gray-300">Pending Review</span>
            </div>
            <span className="text-3xl font-bold text-white">{pendingCount}</span>
          </div>
          
          {pendingCount > 0 && (
            <div className="pt-2">
              <Button 
                onClick={handleViewPreviews}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                size="sm"
              >
                <Eye className="w-4 h-4 mr-2" />
                Review Previews
              </Button>
            </div>
          )}

          {pendingCount === 0 && (
            <div className="text-center py-4">
              <AlertCircle className="w-8 h-8 mx-auto mb-2 text-gray-400" />
              <p className="text-gray-400 text-sm">No previews pending review</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default PendingReviewsWidget;
