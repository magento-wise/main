import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Eye, RefreshCw, AlertCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import ArticlePreviewManager from '@/components/articles/ArticlePreviewManager';

const ArticlePreview = () => {
  const { user } = useAuth();
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCustomerData = async () => {
      if (!user) return;

      try {
        const { data: customer, error } = await supabase
          .from('customers')
          .select('id')
          .eq('user_id', user.id)
          .single();

        if (error) {
          console.error('Error fetching customer:', error);
          throw error;
        }

        if (customer) {
          setCustomerId(customer.id);
        }
      } catch (error) {
        console.error('Error loading customer data:', error);
        toast({
          title: "Error",
          description: "Failed to load customer data",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    fetchCustomerData();
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
        <div className="container mx-auto p-6">
          <div className="flex items-center justify-center py-12">
            <RefreshCw className="w-6 h-6 animate-spin text-blue-400 mr-2" />
            <span className="text-gray-300">Loading article preview system...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!customerId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
        <div className="container mx-auto p-6">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-400" />
                Customer Data Required
              </CardTitle>
              <CardDescription className="text-gray-300">
                Unable to load customer information. Please ensure you're properly authenticated.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                variant="outline"
                onClick={() => window.location.reload()}
                className="border-white/20 text-white hover:bg-white/10"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Retry
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
      <div className="container mx-auto p-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-600/20 rounded-lg">
                <Eye className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white">Article Management Preview</h1>
                <p className="text-gray-300 mt-1">
                  Review and approve article previews before full generation
                </p>
              </div>
            </div>
            <Badge variant="outline" className="text-blue-400 border-blue-400">
              Smart Preview System
            </Badge>
          </div>
        </div>

        {/* Description Card */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10 mb-6">
          <CardHeader>
            <CardTitle className="text-white text-lg">How Article Previews Work</CardTitle>
          </CardHeader>
          <CardContent className="text-gray-300">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-4">
                <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center mx-auto mb-2 text-sm font-bold">1</div>
                <h3 className="font-semibold text-white mb-1">Generate Previews</h3>
                <p className="text-sm">Create strategic summaries from YouTube content</p>
              </div>
              <div className="text-center p-4">
                <div className="w-8 h-8 bg-green-600 text-white rounded-full flex items-center justify-center mx-auto mb-2 text-sm font-bold">2</div>
                <h3 className="font-semibold text-white mb-1">Review & Approve</h3>
                <p className="text-sm">Evaluate strategic fit and content value</p>
              </div>
              <div className="text-center p-4">
                <div className="w-8 h-8 bg-purple-600 text-white rounded-full flex items-center justify-center mx-auto mb-2 text-sm font-bold">3</div>
                <h3 className="font-semibold text-white mb-1">Generate Articles</h3>
                <p className="text-sm">Create full articles only for approved content</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Article Preview Manager */}
        <ArticlePreviewManager customerId={customerId} />
      </div>
    </div>
  );
};

export default ArticlePreview;