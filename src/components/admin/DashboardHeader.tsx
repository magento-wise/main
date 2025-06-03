
import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';

const DashboardHeader = () => {
  return (
    <div className="flex justify-between items-center mb-8">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">
          Owner <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">Dashboard</span>
        </h1>
        <p className="text-gray-300">Manage your automated content system</p>
      </div>
      <div className="flex items-center space-x-4">
        <Badge variant="secondary" className="bg-green-500/20 text-green-400">
          System Active
        </Badge>
        <Button
          onClick={() => supabase.auth.signOut()}
          variant="outline"
          className="bg-white/10 border-white/20 text-white hover:bg-white/20"
        >
          Sign Out
        </Button>
      </div>
    </div>
  );
};

export default DashboardHeader;
