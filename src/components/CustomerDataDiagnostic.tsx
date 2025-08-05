
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle, CheckCircle, XCircle } from 'lucide-react';

interface CustomerData {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  created_at: string;
  channels_count: number;
  articles_count: number;
}

const CustomerDataDiagnostic = () => {
  const { user } = useAuth();
  const [customerData, setCustomerData] = useState<CustomerData[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentCustomerId, setCurrentCustomerId] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      loadCustomerDiagnostics();
    }
  }, [user]);

  const loadCustomerDiagnostics = async () => {
    if (!user) return;

    try {
      // Get all customers for this user
      const { data: customers, error: customersError } = await supabase
        .from('customers')
        .select('id, user_id, email, full_name, created_at')
        .eq('user_id', user.id);

      if (customersError) throw customersError;

      // For each customer, get channel and article counts
      const customerDataWithCounts: CustomerData[] = [];
      
      for (const customer of customers || []) {
        const [channelsResult, articlesResult] = await Promise.all([
          supabase
            .from('youtube_channels')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', customer.user_id),
          supabase
            .from('articles')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', customer.user_id)
        ]);

        customerDataWithCounts.push({
          ...customer,
          channels_count: channelsResult.count || 0,
          articles_count: articlesResult.count || 0
        });
      }

      setCustomerData(customerDataWithCounts);

      // Check current customer context
      const { data: currentCustomer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      setCurrentCustomerId(currentCustomer?.id || null);
    } catch (error) {
      console.error('Error loading customer diagnostics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>Loading diagnostics...</div>;

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-yellow-400" />
          Customer Data Diagnostic
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-sm text-gray-300">
          <p><strong>User Email:</strong> {user?.email}</p>
          <p><strong>User ID:</strong> {user?.id}</p>
          <p><strong>Current Customer ID:</strong> {currentCustomerId || 'None'}</p>
        </div>

        <div className="space-y-3">
          <h4 className="text-white font-medium">Customer Records Found:</h4>
          {customerData.length === 0 ? (
            <div className="flex items-center gap-2 text-red-400">
              <XCircle className="w-4 h-4" />
              No customer records found for this user
            </div>
          ) : (
            customerData.map((customer) => (
              <div key={customer.id} className="bg-white/5 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  {customer.id === currentCustomerId ? (
                    <CheckCircle className="w-4 h-4 text-green-400" />
                  ) : (
                    <XCircle className="w-4 h-4 text-gray-400" />
                  )}
                  <span className="text-white font-medium">
                    {customer.full_name || customer.email}
                  </span>
                </div>
                <div className="text-sm text-gray-300 space-y-1">
                  <p><strong>Customer ID:</strong> {customer.id}</p>
                  <p><strong>Email:</strong> {customer.email}</p>
                  <p><strong>Channels:</strong> {customer.channels_count}</p>
                  <p><strong>Articles:</strong> {customer.articles_count}</p>
                  <p><strong>Created:</strong> {new Date(customer.created_at).toLocaleDateString()}</p>
                </div>
              </div>
            ))
          )}
        </div>

        <Button 
          onClick={loadCustomerDiagnostics}
          className="w-full"
          variant="outline"
        >
          Refresh Diagnostic
        </Button>
      </CardContent>
    </Card>
  );
};

export default CustomerDataDiagnostic;
