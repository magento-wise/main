import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { RefreshCw, Search } from 'lucide-react';

interface UserData {
  customer_id: string;
  user_id: string;
  email: string;
  full_name: string;
  total_articles: number;
  processing: number;
  awaiting_final_approval: number;
  publishing_queue: number;
  published: number;
  last_activity: string;
}

export default function UserInvestigationTable() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchUserData = async () => {
    setLoading(true);
    try {
      console.log('🔍 Fetching comprehensive user data...');

      // Try to get data using manual query since RPC was removed
      const { data: rawData, error } = { data: null, error: { message: 'RPC removed, using manual fallback' } };
      
      if (error) {
        console.error('RPC Error:', error);
        // Fallback to manual query
        await fetchUserDataManual();
        return;
      }

      console.log('📊 Manual fallback triggered');
      // Always fallback to manual query since RPC was removed
      setLastUpdated(new Date());

    } catch (error) {
      console.error('❌ Error fetching user data:', error);
      // Fallback to manual query
      await fetchUserDataManual();
    } finally {
      setLoading(false);
    }
  };

  const fetchUserDataManual = async () => {
    try {
      console.log('🔍 Fetching user data manually...');

      // Get all customers
      const { data: customers, error: customersError } = await supabase
        .from('customers')
        .select('id, user_id, email, full_name, updated_at')
        .order('updated_at', { ascending: false });

      if (customersError) throw customersError;

      const userData: UserData[] = [];

      // For each customer, get their article breakdown
      for (const customer of customers || []) {
        console.log(`📊 Processing customer: ${customer.email}`);

        // Get article counts by workflow_stage
        const { data: articles, error: articlesError } = await supabase
          .from('articles')
          .select('workflow_stage, created_at')
          .eq('customer_id', customer.id);

        if (articlesError) {
          console.error(`Error for customer ${customer.id}:`, articlesError);
          continue;
        }

        // Count articles by determined stage (using same logic as dashboard)
        const stageCounts = {
          processing: 0,
          awaiting_final_approval: 0,
          publishing_queue: 0,
          published: 0
        };

        articles?.forEach(article => {
          const stage = determineStage(article.workflow_stage);
          if (stageCounts.hasOwnProperty(stage)) {
            stageCounts[stage as keyof typeof stageCounts]++;
          }
        });

        userData.push({
          customer_id: customer.id,
          user_id: customer.user_id,
          email: customer.email,
          full_name: customer.full_name,
          total_articles: articles?.length || 0,
          processing: stageCounts.processing,
          awaiting_final_approval: stageCounts.awaiting_final_approval,
          publishing_queue: stageCounts.publishing_queue,
          published: stageCounts.published,
          last_activity: customer.updated_at
        });
      }

      console.log('📊 Final user data:', userData);
      setUsers(userData);
      setLastUpdated(new Date());

    } catch (error) {
      console.error('❌ Manual fetch error:', error);
    }
  };

  // Same stage determination logic as in useContentWorkflowData
  const determineStage = (workflow_stage: string): string => {
    if (!workflow_stage) return 'processing';

    switch (workflow_stage) {
      case 'queued_for_generation':
      case 'generating_full_article':
        return 'processing';
      
      case 'awaiting_final_approval':
      // case 'awaiting_banner_approval': // Stage removed - consolidated into awaiting_final_approval
      case 'generating_banner':
        return 'awaiting_final_approval';
      
      case 'publishing':
      case 'queued_for_publishing':
        return 'publishing_queue';
      
      case 'published':
        return 'published';
      
      default:
        return 'processing';
    }
  };

  useEffect(() => {
    fetchUserData();
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-white">User Article Investigation</h2>
          <p className="text-gray-400 text-sm">
            Real-time breakdown of articles by stage for each user
          </p>
        </div>
        <div className="flex items-center gap-4">
          {lastUpdated && (
            <span className="text-xs text-gray-400">
              Last updated: {lastUpdated.toLocaleTimeString()}
            </span>
          )}
          <Button 
            onClick={fetchUserData} 
            disabled={loading}
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Loading...' : 'Refresh'}
          </Button>
        </div>
      </div>

      <div className="bg-gray-900/50 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-800/50">
            <tr className="text-left">
              <th className="p-3 text-gray-300 font-medium">User</th>
              <th className="p-3 text-gray-300 font-medium text-center">Total</th>
              <th className="p-3 text-blue-300 font-medium text-center">Processing</th>
              <th className="p-3 text-yellow-300 font-medium text-center">Final Approval</th>
              <th className="p-3 text-purple-300 font-medium text-center">Publishing</th>
              <th className="p-3 text-green-300 font-medium text-center">Published</th>
              <th className="p-3 text-gray-300 font-medium">Last Activity</th>
              <th className="p-3 text-gray-300 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user, index) => (
              <tr 
                key={user.customer_id} 
                className={`border-t border-gray-700/50 hover:bg-gray-800/30 ${
                  index % 2 === 0 ? 'bg-gray-900/20' : 'bg-gray-800/20'
                }`}
              >
                <td className="p-3">
                  <div>
                    <div className="text-white font-medium">{user.full_name}</div>
                    <div className="text-gray-400 text-xs">{user.email}</div>
                    <div className="text-gray-500 text-xs font-mono">
                      {user.customer_id.substring(0, 8)}...
                    </div>
                  </div>
                </td>
                <td className="p-3 text-center">
                  <span className="text-white font-bold text-lg">
                    {user.total_articles}
                  </span>
                </td>
                <td className="p-3 text-center">
                  <span className={`font-medium ${
                    user.processing > 0 ? 'text-blue-300' : 'text-gray-500'
                  }`}>
                    {user.processing}
                  </span>
                </td>
                <td className="p-3 text-center">
                  <span className={`font-medium ${
                    user.awaiting_final_approval > 0 ? 'text-yellow-300' : 'text-gray-500'
                  }`}>
                    {user.awaiting_final_approval}
                  </span>
                </td>
                <td className="p-3 text-center">
                  <span className={`font-medium ${
                    user.publishing_queue > 0 ? 'text-purple-300' : 'text-gray-500'
                  }`}>
                    {user.publishing_queue}
                  </span>
                </td>
                <td className="p-3 text-center">
                  <span className={`font-medium ${
                    user.published > 0 ? 'text-green-300' : 'text-gray-500'
                  }`}>
                    {user.published}
                  </span>
                </td>
                <td className="p-3">
                  <span className="text-gray-400 text-xs">
                    {new Date(user.last_activity).toLocaleDateString()}
                  </span>
                </td>
                <td className="p-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-blue-400 hover:text-blue-300"
                    onClick={() => {
                      console.log('🔍 Investigating user:', user.customer_id);
                      // Could open detailed investigation modal
                    }}
                  >
                    <Search className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {users.length === 0 && !loading && (
          <div className="p-8 text-center text-gray-400">
            <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No user data found</p>
            <Button 
              onClick={fetchUserData} 
              variant="outline" 
              size="sm" 
              className="mt-2"
            >
              Try Again
            </Button>
          </div>
        )}

        {loading && (
          <div className="p-8 text-center text-gray-400">
            <RefreshCw className="h-8 w-8 mx-auto mb-4 animate-spin" />
            <p>Loading user investigation data...</p>
          </div>
        )}
      </div>

      <div className="text-xs text-gray-500 space-y-1">
        <div><strong>Processing:</strong> Articles being generated or in queue</div>
        <div><strong>Final Approval:</strong> Articles ready for user review (awaiting_final_approval, generating_banner)</div>
        <div><strong>Publishing:</strong> Articles approved and being published</div>
        <div><strong>Published:</strong> Articles successfully published</div>
      </div>
    </div>
  );
}