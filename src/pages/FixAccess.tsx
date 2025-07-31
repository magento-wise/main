import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Shield, CheckCircle, AlertTriangle, Database, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

const FixAccess = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const fixOwnerAccessDirect = async () => {
    if (!user) {
      toast.error('No authenticated user found');
      return;
    }

    setLoading(true);
    setResult(null);

    try {
              console.log('Fixing owner access directly for user:', user.id, user.email);

      // Step 1: Add user to owner_config table
      // First check if user already exists
      const { data: existingOwner, error: checkError } = await supabase
        .from('owner_config')
        .select('*')
        .eq('owner_user_id', user.id)
        .single();

      if (checkError && checkError.code !== 'PGRST116') {
        console.error('Error checking existing owner:', checkError);
        throw new Error('Failed to check existing owner: ' + checkError.message);
      }

      let ownerData;
      if (existingOwner) {
        // Update existing record
        const { data: updateData, error: updateError } = await supabase
          .from('owner_config')
          .update({
            system_status: 'active',
            updated_at: new Date().toISOString()
          })
          .eq('owner_user_id', user.id);

        if (updateError) {
          console.error('Error updating owner_config:', updateError);
          throw new Error('Failed to update owner_config: ' + updateError.message);
        }
        ownerData = updateData;
      } else {
        // Insert new record
        const { data: insertData, error: insertError } = await supabase
          .from('owner_config')
          .insert({
            owner_user_id: user.id,
            system_status: 'active',
            global_settings: {},
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          });

        if (insertError) {
          console.error('Error inserting into owner_config:', insertError);
          throw new Error('Failed to insert into owner_config: ' + insertError.message);
        }
        ownerData = insertData;
      }

              console.log('Successfully added user to owner_config');

      // Step 2: Update platform_api_keys to be owned by this user
      const { data: apiKeysData, error: apiKeysError } = await supabase
        .from('platform_api_keys')
        .update({ user_id: user.id })
        .is('user_id', null);

      if (apiKeysError) {
        console.error('Error updating platform_api_keys:', apiKeysError);
        throw new Error('Failed to update platform_api_keys: ' + apiKeysError.message);
      }

              console.log('Successfully updated platform_api_keys');

      // Step 3: Verify the fix
      const { data: verifyData, error: verifyError } = await supabase
        .from('owner_config')
        .select('*')
        .eq('owner_user_id', user.id);

      if (verifyError) {
        console.error('Error verifying owner access:', verifyError);
        throw new Error('Failed to verify owner access: ' + verifyError.message);
      }

      if (!verifyData || verifyData.length === 0) {
        console.error('No owner_config record found for user');
        throw new Error('Failed to verify owner access: No record found');
      }

      const ownerRecord = verifyData[0]; // Get the first record

              console.log('Owner access verified successfully');

      const successResult = {
        success: true,
        message: 'Owner access fixed successfully',
        user: {
          id: user.id,
          email: user.email
        },
        ownerConfig: ownerRecord,
        apiKeysUpdated: 0
      };

      setResult(successResult);
      toast.success('Owner access fixed successfully!');
      
    } catch (error: any) {
              console.error('Error fixing owner access:', error);
      setResult({ success: false, error: error.message });
      toast.error('Failed to fix owner access: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const checkOwnerStatus = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('owner_config')
        .select('*')
        .eq('owner_user_id', user.id);

      if (error) {
        console.error('Error checking owner status:', error);
        setResult({ success: false, error: error.message });
      } else if (!data || data.length === 0) {
        console.log('No owner_config record found for user');
        setResult({ success: false, error: 'No owner_config record found' });
      } else {
        console.log('Owner status check:', data[0]);
        setResult({ success: true, ownerConfig: data[0] });
      }
    } catch (error: any) {
              console.error('Error checking owner status:', error);
      setResult({ success: false, error: error.message });
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2 text-yellow-400" />
              Not Authenticated
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-300">Please log in to fix owner access.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Fix Owner Access</h1>
            <p className="text-gray-300">Resolve RLS issues to access YouTube API keys</p>
          </div>
          <Button
            onClick={() => navigate('/dashboard')}
            variant="outline"
            className="border-white/20 text-white hover:bg-white/10"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>

        {/* Main Fix Component */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Database className="w-5 h-5 mr-2 text-blue-400" />
              Direct Owner Access Fix
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <p className="text-gray-300 text-sm">
                User: <span className="text-white font-medium">{user.email}</span>
              </p>
              <p className="text-gray-300 text-sm">
                ID: <span className="text-white font-mono text-xs">{user.id}</span>
              </p>
            </div>

            <div className="flex space-x-2">
              <Button
                onClick={fixOwnerAccessDirect}
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Fixing...
                  </>
                ) : (
                  <>
                    <Database className="w-4 h-4 mr-2" />
                    Fix Owner Access (Direct)
                  </>
                )}
              </Button>

              <Button
                onClick={checkOwnerStatus}
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
              >
                Check Status
              </Button>
            </div>

            {result && (
              <div className={`p-3 rounded-lg ${
                result.success 
                  ? 'bg-green-500/10 border border-green-500/20' 
                  : 'bg-red-500/10 border border-red-500/20'
              }`}>
                <div className="flex items-center mb-2">
                  {result.success ? (
                    <CheckCircle className="w-4 h-4 mr-2 text-green-400" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 mr-2 text-red-400" />
                  )}
                  <span className={`font-medium ${
                    result.success ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {result.success ? 'Success' : 'Error'}
                  </span>
                </div>
                <pre className="text-xs text-gray-300 overflow-auto">
                  {JSON.stringify(result, null, 2)}
                </pre>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default FixAccess; 