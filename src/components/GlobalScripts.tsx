import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { createSafeHTML, sanitizeScriptContent } from '@/utils/htmlSanitizer';

interface GlobalScript {
  id: string;
  name: string;
  script_content: string;
  is_active: boolean;
  position: 'head_end' | 'body_end';
  priority: number;
}

interface GlobalScriptsProps {
  position: 'head_end' | 'body_end';
}

const GlobalScripts: React.FC<GlobalScriptsProps> = ({ position }) => {
  const [scripts, setScripts] = useState<GlobalScript[]>([]);

  useEffect(() => {
    const fetchScripts = async () => {
      try {
        const { data, error } = await supabase
          .from('global_scripts')
          .select('*')
          .eq('is_active', true)
          .eq('position', position)
          .order('priority', { ascending: false });

        if (error) {
          console.error('Error fetching global scripts:', error);
          return;
        }

        setScripts((data || []) as GlobalScript[]);
      } catch (error) {
        console.error('Error fetching global scripts:', error);
      }
    };

    fetchScripts();

    // Set up real-time subscription for global scripts
    const channel = supabase
      .channel('global-scripts-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'global_scripts'
        },
        () => {
          // Refetch scripts when any change occurs
          fetchScripts();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [position]);

  if (scripts.length === 0) {
    return null;
  }

  return (
    <>
      {scripts.map((script) => (
        <div
          key={script.id}
          dangerouslySetInnerHTML={createSafeHTML(script.script_content, sanitizeScriptContent)}
        />
      ))}
    </>
  );
};

export default GlobalScripts;