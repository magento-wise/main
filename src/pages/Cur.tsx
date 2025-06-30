import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface YouTubeChannel {
  id: string;
  channel_url: string;
  channel_name: string;
  channel_id: string;
  subscriber_count: number;
  active_status: boolean;
  articles_generated: number;
  created_at: string;
  last_checked_at?: string;
  last_video_processed?: string;
}

export default function Cur() {
  console.log('Cur page mounted');
  const [channels, setChannels] = useState<YouTubeChannel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchChannels = async () => {
      setLoading(true);
      setError(null);
      const { data, error } = await supabase
        .from('youtube_channels')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) setError(error.message);
      console.log('Fetched channels:', data);
      setChannels(data || []);
      setLoading(false);
    };
    fetchChannels();
  }, []);

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">YouTube Channel Status (Cur)</h1>
      {loading && <div>Loading...</div>}
      {error && <div className="text-red-500">Error: {error}</div>}
      {!loading && !error && (
        <table className="min-w-full bg-white/5 text-white border border-white/10 rounded-lg">
          <thead>
            <tr>
              <th className="p-2 border-b">Name</th>
              <th className="p-2 border-b">Channel ID</th>
              <th className="p-2 border-b">Active</th>
              <th className="p-2 border-b">Subscribers</th>
              <th className="p-2 border-b">Last Checked</th>
              <th className="p-2 border-b">Last Video Processed</th>
            </tr>
          </thead>
          <tbody>
            {channels.map((ch) => (
              <tr key={ch.id} className="border-b border-white/10">
                <td className="p-2">{ch.channel_name}</td>
                <td className="p-2">{ch.channel_id}</td>
                <td className="p-2">{ch.active_status ? 'Yes' : 'No'}</td>
                <td className="p-2">{ch.subscriber_count}</td>
                <td className="p-2">{ch.last_checked_at || '-'}</td>
                <td className="p-2">{ch.last_video_processed || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
} 