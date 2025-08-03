import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Trash2, AlertTriangle, CheckCircle, Clock } from 'lucide-react';

const AccountCleanupManager = () => {
  const [isCleaningUp, setIsCleaningUp] = useState(false);
  const [lastCleanup, setLastCleanup] = useState<string | null>(null);

  const handleCleanupAccount = async () => {
    const confirmed = confirm(
      `⚠️ DESTRUCTIVE ACTION ⚠️\n\nThis will permanently delete ALL articles, previews, and banners for Yacov's account (yacov@ygl.co.il).\n\nThis action CANNOT be undone.\n\nAre you sure you want to proceed?`
    );

    if (!confirmed) return;

    setIsCleaningUp(true);
    
    try {
      console.log('🧹 Starting account cleanup...');
      
      const { data, error } = await supabase.functions.invoke('cleanup-customer-account', {
        body: {
          customerId: '543ee13b-2aee-46c0-bfde-c3ec127f6af0' // Yacov's customer ID
        }
      });

      if (error) {
        console.error('Cleanup error:', error);
        toast.error(`Failed to cleanup account: ${error.message}`);
        return;
      }

      console.log('✅ Cleanup completed:', data);
      setLastCleanup(new Date().toLocaleString());
      
      if (data.summary) {
        toast.success(
          `Account cleanup completed! 
           🗑️ ${data.summary.articles_deleted} articles deleted
           📋 ${data.summary.previews_deleted} previews removed
           🖼️ ${data.summary.banners_deleted} banners cleared
           🔄 YouTube channels reset`
        );
      } else {
        toast.success('Account cleanup completed successfully!');
      }

    } catch (error) {
      console.error('Unexpected error:', error);
      toast.error('Unexpected error occurred during cleanup');
    } finally {
      setIsCleaningUp(false);
    }
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Trash2 className="w-5 h-5 mr-2" />
          Account Cleanup Manager
        </CardTitle>
        <CardDescription className="text-gray-300">
          Completely reset Yacov's account by removing all articles, previews, and banners
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="w-5 h-5 text-red-400" />
            <div>
              <p className="text-red-200 font-medium">Destructive Action</p>
              <p className="text-red-300 text-sm">This will permanently delete all account data</p>
            </div>
          </div>
          <Badge className="bg-red-500/20 text-red-400">
            Irreversible
          </Badge>
        </div>

        {lastCleanup && (
          <div className="flex items-center justify-between p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
            <div className="flex items-center space-x-3">
              <CheckCircle className="w-5 h-5 text-green-400" />
              <div>
                <p className="text-green-200 font-medium">Last Cleanup</p>
                <p className="text-green-300 text-sm">{lastCleanup}</p>
              </div>
            </div>
            <Badge className="bg-green-500/20 text-green-400">
              Completed
            </Badge>
          </div>
        )}

        <div className="space-y-3">
          <h4 className="text-white font-medium">Target Account:</h4>
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
            <p className="text-blue-200 font-medium">yacov@ygl.co.il</p>
            <p className="text-blue-300 text-sm">Customer ID: 543ee13b-2aee-46c0-bfde-c3ec127f6af0</p>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="text-white font-medium">What will be deleted:</h4>
          <ul className="text-gray-300 text-sm space-y-1 ml-4">
            <li>• All articles (42 found)</li>
            <li>• All article previews (72 found)</li>
            <li>• All article banners (26 found)</li>
            <li>• Content queue items</li>
            <li>• Article-related notifications</li>
            <li>• YouTube channel processing history</li>
          </ul>
        </div>

        <Button
          onClick={handleCleanupAccount}
          disabled={isCleaningUp}
          className="w-full bg-red-600 hover:bg-red-700 text-white"
        >
          {isCleaningUp ? (
            <>
              <Clock className="w-4 h-4 mr-2 animate-spin" />
              Cleaning Up Account...
            </>
          ) : (
            <>
              <Trash2 className="w-4 h-4 mr-2" />
              ⚠️ Permanently Delete All Account Data
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};

export default AccountCleanupManager;