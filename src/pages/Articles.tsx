import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import ArticleManager from '@/components/ArticleManager';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { RefreshCw, FileText, AlertTriangle } from 'lucide-react';

const Articles = () => {
  const { user } = useAuth();
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadCustomerData = async () => {
      if (!user) return;

      try {
        setLoading(true);
        
        // Get customer data
        const { data: customerData, error: customerError } = await supabase
          .from('customers')
          .select('id, publishing_mode')
          .eq('user_id', user.id)
          .single();

        if (customerError) {
          console.error('Error loading customer data:', customerError);
          setError('Failed to load customer data');
          return;
        }

        if (!customerData) {
          setError('Customer data not found');
          return;
        }

        setCustomerId(customerData.id);
      } catch (err) {
        console.error('Error in loadCustomerData:', err);
        setError('An unexpected error occurred');
      } finally {
        setLoading(false);
      }
    };

    loadCustomerData();
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 px-4 py-6 lg:px-6 xl:px-8">
        <div className="flex items-center justify-center h-64">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-6 w-6 animate-spin" />
            <span className="text-white">Loading articles...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 px-4 py-6 lg:px-6 xl:px-8">
        <div className="w-full">
          <div className="mb-8 lg:mb-10">
            <h1 className="text-2xl lg:text-3xl font-bold text-white flex items-center gap-2">
              <FileText className="h-8 w-8" />
              Articles
            </h1>
            <p className="text-base lg:text-lg text-gray-300">
              Manage your content and article generation
            </p>
          </div>
          
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  if (!customerId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 px-4 py-6 lg:px-6 xl:px-8">
        <div className="w-full">
          <div className="mb-8 lg:mb-10">
            <h1 className="text-2xl lg:text-3xl font-bold text-white flex items-center gap-2">
              <FileText className="h-8 w-8" />
              Articles
            </h1>
            <p className="text-base lg:text-lg text-gray-300">
              Manage your content and article generation
            </p>
          </div>
          
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Customer data not found. Please contact support if this issue persists.
            </AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 px-4 py-6 lg:px-6 xl:px-8">
      <div className="w-full">
        <div className="mb-8 lg:mb-10">
          <h1 className="text-2xl lg:text-3xl font-bold text-white flex items-center gap-2">
            <FileText className="h-8 w-8" />
            Articles
          </h1>
          <p className="text-base lg:text-lg text-gray-300">
            Manage your content and article generation
          </p>
        </div>

        <ArticleManager 
          customerId={customerId} 
          publishingMode="automatic"
        />
      </div>
    </div>
  );
};

export default Articles; 