import React, { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { SidebarProvider } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import SecurityGuard from '@/components/security/SecurityGuard';
import ContentWorkflowDashboard from '@/components/content-dashboard/ContentWorkflowDashboard';
import { SystemHealthIndicator } from '@/components/dashboard/SystemHealthIndicator';
import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

const ContentPipelineDashboard = () => {
  const { user, loading } = useAuth();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteAllContent = async () => {
    if (!user) return;
    
    const confirmed = window.confirm(
      'Are you sure you want to delete ALL articles and previews from your pipeline? This action cannot be undone.'
    );
    
    if (!confirmed) return;

    setIsDeleting(true);
    
    try {
      // Get customer ID
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (customer) {
        // Delete all articles for this customer
        const { error: articlesError } = await supabase
          .from('articles')
          .delete()
          .eq('customer_id', customer.id);

        if (articlesError) throw articlesError;
      }

      // Delete all article previews for this user
      const { error: previewsError } = await supabase
        .from('article_previews')
        .delete()
        .eq('user_id', user.id);

      if (previewsError) throw previewsError;

      toast({
        title: "Pipeline Cleared",
        description: "All articles and previews have been deleted from your pipeline.",
      });

      // Refresh the page to update the dashboard
      window.location.reload();
      
    } catch (error) {
      console.error('Error deleting content:', error);
      toast({
        title: "Error",
        description: "Failed to delete content. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-800 to-blue-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-800 to-blue-900 flex items-center justify-center">
        <div className="text-white text-xl">Please log in to access the pipeline dashboard.</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-800 to-blue-900">
      <div className="flex-1 flex flex-col">
        {/* Header with glass effect */}
        <header className="h-16 border-b border-white/20 bg-white/10 backdrop-blur-md flex items-center justify-between px-6">
          <div>
            <h1 className="text-2xl font-bold text-white">📊 Content Dashboard</h1>
            <p className="text-sm text-white/80">Real-time view of all pipeline stages</p>
          </div>
          <div className="flex items-center gap-4">
            <Button
              onClick={handleDeleteAllContent}
              disabled={isDeleting}
              variant="destructive"
              size="sm"
              className="bg-red-500/20 hover:bg-red-500/30 text-red-100 border-red-400/20"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              {isDeleting ? 'Deleting...' : 'Clear All Pipeline'}
            </Button>
            <SystemHealthIndicator />
          </div>
        </header>

        {/* Main content area */}
        <main className="flex-1 overflow-auto p-6">
          <ContentWorkflowDashboard />
        </main>
      </div>
    </div>
  );
};

export default ContentPipelineDashboard;