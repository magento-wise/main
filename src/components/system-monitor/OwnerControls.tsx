
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface OwnerControlsProps {
  isOwner: boolean;
}

export const OwnerControls = ({ isOwner }: OwnerControlsProps) => {
  const [resettingWordPress, setResettingWordPress] = useState(false);

  const resetAllWordPressConnections = async () => {
    if (!isOwner) return;

    setResettingWordPress(true);
    try {
      // Reset all WordPress connections for all customers
      const { error } = await supabase
        .from('customers')
        .update({
          wordpress_url: null,
          wordpress_username: null,
          wordpress_password: null,
          wordpress_default_category: null,
          publishing_mode: 'manual',
          automation_status: 'inactive',
          updated_at: new Date().toISOString()
        })
        .neq('id', '00000000-0000-0000-0000-000000000000'); // Update all customers

      if (error) throw error;

      toast({
        title: "All WordPress Connections Reset",
        description: "All customer WordPress connections have been cleared system-wide.",
      });

    } catch (error: any) {
      console.error('Error resetting all WordPress connections:', error);
      toast({
        title: "Error resetting connections",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setResettingWordPress(false);
    }
  };

  if (!isOwner) return null;

  return (
    <Card className="bg-red-500/10 backdrop-blur-md border-red-500/20">
      <CardHeader>
        <CardTitle className="text-red-400 flex items-center">
          <AlertTriangle className="w-5 h-5 mr-2" />
          🔧 Owner Controls - WordPress Reset
        </CardTitle>
        <CardDescription className="text-red-300">
          System-wide WordPress connection management (Owner Only)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Alert className="bg-red-500/10 border-red-500/20 mb-4">
          <AlertTriangle className="h-4 w-4 text-red-400" />
          <AlertDescription className="text-red-300">
            <div className="font-semibold">⚠️ Warning: System-wide Action</div>
            <div className="text-sm mt-1">
              This will reset ALL customer WordPress connections across the entire system. 
              All customers will need to reconfigure their WordPress settings.
            </div>
          </AlertDescription>
        </Alert>
        
        <Button
          onClick={resetAllWordPressConnections}
          disabled={resettingWordPress}
          variant="destructive"
          className="bg-red-600 hover:bg-red-700"
        >
          {resettingWordPress ? 'Resetting All Connections...' : 'Reset All WordPress Connections'}
        </Button>
      </CardContent>
    </Card>
  );
};
