import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { RefreshCw, Trash2, AlertTriangle, CheckCircle } from "lucide-react";
import { toast } from "sonner";

type Props = {
  orgId: string;
  onPick: (videoId: string) => void;
  limit?: number;
};

export default function OrgVideosList({ orgId, onPick, limit = 10 }: Props) {
  const [rows, setRows] = useState<any[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cleaning, setCleaning] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setErr(null);

    const fetchOrgVideos = async () => {
      try {
        console.log('🔍 Fetching org videos for user:', orgId);
        console.log('🔍 Query parameters:', { orgId, limit });
        
        // First, get the customer/organization ID for this user
        console.log('🔍 Getting customer ID for user...');
        const { data: customer, error: customerError } = await supabase
          .from('customers')
          .select('id')
          .eq('user_id', orgId)
          .single();

        if (customerError || !customer) {
          console.error('❌ Error getting customer:', customerError);
          throw new Error('Customer not found for this user');
        }

        console.log('✅ Found customer ID:', customer.id);

        // Now query videos using organization_id
        console.log('🔍 Executing query with organization_id filter...');
        const { data, error } = await (supabase as any)
          .from('youtube_org_videos')
          .select(`
            id,
            video_id,
            status,
            metadata,
            created_at,
            last_processed_at,
            organization_id,
            created_by_user_id
          `)
          .eq('organization_id', customer.id)
          .order('created_at', { ascending: false })
          .limit(limit);

        if (error) {
          console.error('❌ Error fetching org videos:', error);
          console.error('❌ Error details:', JSON.stringify(error, null, 2));
          throw error;
        }

        console.log('✅ Found org videos:', data?.length || 0);
        console.log('✅ Sample data:', data?.[0]);
        
        if (mounted) {
          setRows(data || []);
        }
      } catch (error: any) {
        console.error('❌ Error in fetchOrgVideos:', error);
        console.error('❌ Full error object:', JSON.stringify(error, null, 2));
        if (mounted) {
          setErr(error?.message || String(error));
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchOrgVideos();
    
    return () => { mounted = false; };
  }, [orgId, limit]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      // Trigger YouTube monitoring to get fresh data
      const { data, error } = await supabase.functions.invoke('youtube-monitor', {
        body: {
          trigger: 'manual',
          automated: false
        }
      });

      if (error) {
        throw error;
      }

      toast.success('Refresh triggered', {
        description: 'YouTube monitoring has been triggered to fetch latest videos.'
      });

      // Reload the video list
      await fetchOrgVideos();
    } catch (error: any) {
      console.error('Error refreshing:', error);
      toast.error('Refresh failed', {
        description: error.message || 'Failed to refresh video data'
      });
    } finally {
      setRefreshing(false);
    }
  };

  const handleCleanOldVideos = async () => {
    setCleaning(true);
    try {
      // Get customer ID
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', orgId)
        .single();

      if (customerError || !customer) {
        throw new Error('Customer not found');
      }

      // Find videos without transcripts that are older than 7 days
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const { data: oldVideos, error: oldVideosError } = await (supabase as any)
        .from('youtube_org_videos')
        .select('id, video_id, created_at')
        .eq('organization_id', customer.id)
        .lt('created_at', sevenDaysAgo.toISOString())
        .eq('status', 'pending');

      if (oldVideosError) {
        throw oldVideosError;
      }

      if (oldVideos && oldVideos.length > 0) {
        // Check which videos don't have transcripts
        const videoIds = oldVideos.map((v: any) => v.video_id);
        const { data: transcripts } = await (supabase as any)
          .from('youtube_transcript_master')
          .select('video_id')
          .in('video_id', videoIds);

        const videosWithTranscripts = new Set(transcripts?.map((t: any) => t.video_id) || []);
        const videosToDelete = oldVideos.filter((v: any) => !videosWithTranscripts.has(v.video_id));

        if (videosToDelete.length > 0) {
          // Delete old videos without transcripts
          const { error: deleteError } = await (supabase as any)
            .from('youtube_org_videos')
            .delete()
            .in('id', videosToDelete.map((v: any) => v.id));

          if (deleteError) {
            throw deleteError;
          }

          toast.success('Cleanup completed', {
            description: `Removed ${videosToDelete.length} old videos without transcripts.`
          });

          // Reload the video list
          await fetchOrgVideos();
        } else {
          toast.info('No cleanup needed', {
            description: 'All old videos have transcripts or are still recent.'
          });
        }
      } else {
        toast.info('No cleanup needed', {
          description: 'No old videos found to clean up.'
        });
      }
    } catch (error: any) {
      console.error('Error cleaning old videos:', error);
      toast.error('Cleanup failed', {
        description: error.message || 'Failed to clean old videos'
      });
    } finally {
      setCleaning(false);
    }
  };

  const fetchOrgVideos = async () => {
    try {
      console.log('🔍 Fetching org videos for user:', orgId);
      console.log('🔍 Query parameters:', { orgId, limit });
      
      // First, get the customer/organization ID for this user
      console.log('🔍 Getting customer ID for user...');
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', orgId)
        .single();

      if (customerError || !customer) {
        console.error('❌ Error getting customer:', customerError);
        throw new Error('Customer not found for this user');
      }

      console.log('✅ Found customer ID:', customer.id);

      // Now query videos using organization_id
      console.log('🔍 Executing query with organization_id filter...');
      const { data, error } = await (supabase as any)
        .from('youtube_org_videos')
        .select(`
          id,
          video_id,
          status,
          metadata,
          created_at,
          last_processed_at,
          organization_id,
          created_by_user_id
        `)
        .eq('organization_id', customer.id)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('❌ Error fetching org videos:', error);
        console.error('❌ Error details:', JSON.stringify(error, null, 2));
        throw error;
      }

      console.log('✅ Found org videos:', data?.length || 0);
      console.log('✅ Sample data:', data?.[0]);
      
      setRows(data || []);
    } catch (error: any) {
      console.error('❌ Error in fetchOrgVideos:', error);
      console.error('❌ Full error object:', JSON.stringify(error, null, 2));
      setErr(error?.message || String(error));
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="p-3 text-sm opacity-80">Loading org videos…</div>;
  if (err) return <div className="p-3 text-sm text-red-600">Error: {err}</div>;

  return (
    <div className="p-3 space-y-3">
      {/* Action Buttons */}
      <div className="flex gap-2">
        <Button
          onClick={handleRefresh}
          disabled={refreshing}
          size="sm"
          variant="outline"
          className="flex-1"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </Button>
        <Button
          onClick={handleCleanOldVideos}
          disabled={cleaning}
          size="sm"
          variant="outline"
          className="flex-1"
        >
          <Trash2 className={`w-4 h-4 mr-2 ${cleaning ? 'animate-spin' : ''}`} />
          {cleaning ? 'Cleaning...' : 'Clean Old'}
        </Button>
      </div>

      {/* Video Count Info */}
      <div className="text-xs text-gray-500 border-t pt-2">
        Showing {rows.length} videos • Last updated: {new Date().toLocaleTimeString()}
      </div>

      {/* Videos List */}
      <div className="space-y-2">
        {rows.length === 0 && (
          <div className="text-sm opacity-70">
            No videos found for this organization. 
            <br />
            <span className="text-xs">Videos will appear here once they are processed by the monitoring system.</span>
          </div>
        )}
              {rows.map((r) => {
          const title = r.metadata?.title || r.video_id || 'Untitled Video';
          const status = r.status || 'unknown';
          return (
            <button
              key={r.id}
              onClick={() => onPick(r.video_id)}
              className="block w-full text-left border rounded p-2 hover:bg-gray-50 transition-colors"
            >
              <div className="text-sm font-medium truncate">{title}</div>
              <div className="text-xs opacity-70">ID: {r.video_id}</div>
              <div className="text-xs opacity-50">Status: {status}</div>
              {r.created_at && (
                <div className="text-xs opacity-50">
                  {new Date(r.created_at).toLocaleDateString()}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
