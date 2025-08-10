import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RefreshCw, TrendingUp, Clock, CheckCircle, AlertCircle } from 'lucide-react';

interface CustomerSummary {
  user_id: string;
  email: string;
  full_name: string;
  total_articles: number;
  workflow_breakdown: {
    queued_for_generation: number;
    generating_banner: number;
    published: number;
    awaiting_final_approval: number;
    publishing: number;
    queued_for_publishing: number;
  };
  recent_activity: string;
  status: 'active' | 'inactive' | 'warning';
}

export const CustomerArticleSummary: React.FC = () => {
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadCustomerSummaries = async () => {
    setLoading(true);
    
    try {
      // Target customer IDs from the user's data - FIXED to use correct IDs
      const targetCustomerIds = [
        '543ee13b-2aee-46c0-bfde-c3ec127f6af0',  // Keep this one if it exists
        // Remove the non-existent ID: 'a8bb1e5c-617e-4850-94cd-2b31174ca482'
      ];

      // Get the current user's customer ID instead of hardcoded IDs
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: currentCustomer } = await supabase
          .from('customers')
          .select('id')
          .eq('user_id', user.id)
          .single();
        
        if (currentCustomer) {
          // Add the current user's customer ID to the list
          if (!targetCustomerIds.includes(currentCustomer.id)) {
            targetCustomerIds.push(currentCustomer.id);
          }
        }
      }

      const customerSummaries: CustomerSummary[] = [];

      for (const customerId of targetCustomerIds) {
        // Get customer info
        const { data: customer, error: customerError } = await supabase
          .from('customers')
          .select('id, email, full_name, created_at')
          .eq('id', customerId)
          .single();

        if (customerError || !customer) {
          console.error(`Error fetching customer ${customerId}:`, customerError);
          continue;
        }

        // Get articles for this customer
        const { data: articles, error: articlesError } = await supabase
          .from('articles')
          .select('id, workflow_stage, created_at, published_at')
          .eq('user_id', customerId)
          .order('created_at', { ascending: false });

        if (articlesError) {
          console.error(`Error fetching articles for ${customerId}:`, articlesError);
          continue;
        }

        // Calculate workflow breakdown
        const workflowBreakdown = {
          queued_for_generation: 0,
          generating_banner: 0,
          published: 0,
          awaiting_final_approval: 0,
          publishing: 0,
          queued_for_publishing: 0
        };

        articles?.forEach(article => {
          const stage = article.workflow_stage;
          if (workflowBreakdown.hasOwnProperty(stage)) {
            workflowBreakdown[stage as keyof typeof workflowBreakdown]++;
          }
        });

        // Determine recent activity
        const latestArticle = articles?.[0];
        const recentActivity = latestArticle 
          ? `Last article: ${new Date(latestArticle.created_at).toLocaleDateString()}`
          : 'No recent activity';

        // Determine status
        let status: 'active' | 'inactive' | 'warning' = 'inactive';
        if (articles && articles.length > 0) {
          const hasPublished = workflowBreakdown.published > 0;
          const hasProcessing = workflowBreakdown.queued_for_generation > 0 || 
                              workflowBreakdown.generating_banner > 0 ||
                              workflowBreakdown.publishing > 0;
          
          if (hasPublished) status = 'active';
          else if (hasProcessing) status = 'warning';
          else status = 'inactive';
        }

        customerSummaries.push({
          user_id: customer.id,
          email: customer.email,
          full_name: customer.full_name,
          total_articles: articles?.length || 0,
          workflow_breakdown: workflowBreakdown,
          recent_activity: recentActivity,
          status
        });
      }

      setCustomers(customerSummaries);
    } catch (error) {
      console.error('Error loading customer summaries:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshData = async () => {
    setRefreshing(true);
    await loadCustomerSummaries();
    setRefreshing(false);
  };

  useEffect(() => {
    loadCustomerSummaries();
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'warning': return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      case 'inactive': return <Clock className="h-4 w-4 text-gray-500" />;
      default: return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'warning': return 'bg-yellow-100 text-yellow-800';
      case 'inactive': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Customer Article Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-gray-400" />
            <p className="text-gray-500">Loading customer data...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Customer Article Summary
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={refreshData}
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {customers.map((customer) => (
            <div key={customer.user_id} className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-lg">{customer.full_name}</h3>
                  <p className="text-sm text-gray-600">{customer.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  {getStatusIcon(customer.status)}
                  <Badge className={getStatusColor(customer.status)}>
                    {customer.status}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-3">
                <div>
                  <p className="text-sm font-medium text-gray-700">Total Articles</p>
                  <p className="text-2xl font-bold text-blue-600">{customer.total_articles}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-700">Recent Activity</p>
                  <p className="text-sm text-gray-600">{customer.recent_activity}</p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-700">Workflow Breakdown:</p>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="flex justify-between">
                    <span>Queued:</span>
                    <span className="font-medium">{customer.workflow_breakdown.queued_for_generation}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Generating:</span>
                    <span className="font-medium">{customer.workflow_breakdown.generating_banner}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Published:</span>
                    <span className="font-medium text-green-600">{customer.workflow_breakdown.published}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Awaiting Approval:</span>
                    <span className="font-medium">{customer.workflow_breakdown.awaiting_final_approval}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Publishing:</span>
                    <span className="font-medium">{customer.workflow_breakdown.publishing}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Queued for Pub:</span>
                    <span className="font-medium">{customer.workflow_breakdown.queued_for_publishing}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {customers.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-500">No customer data found</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default CustomerArticleSummary; 