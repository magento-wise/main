import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

type Props = {
  orgId: string;
  onPick: (videoId: string) => void;
  limit?: number;
};

export default function OrgVideosList({ orgId, onPick, limit = 10 }: Props) {
  const [rows, setRows] = useState<any[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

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

  if (loading) return <div className="p-3 text-sm opacity-80">Loading org videos…</div>;
  if (err) return <div className="p-3 text-sm text-red-600">Error: {err}</div>;

  return (
    <div className="p-3 space-y-2">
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
  );
}
