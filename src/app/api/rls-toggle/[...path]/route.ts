import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  const path = params.path[0];
  
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    
    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        { success: false, error: 'Missing Supabase configuration' },
        { status: 500 }
      );
    }

    const { createClient } = await import('@supabase/supabase-js');
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    switch (path) {
      case 'status':
        // Get current RLS status
        const { data: rlsStatus, error: statusError } = await supabase
          .rpc('get_rls_status');

        if (statusError) {
          throw new Error(`Failed to get RLS status: ${statusError.message}`);
        }

        // Get global RLS setting
        const { data: globalSetting, error: settingError } = await supabase
          .from('global_rls_settings')
          .select('setting_value')
          .eq('setting_key', 'rls_enabled')
          .single();

        return NextResponse.json({
          success: true,
          global_rls_enabled: globalSetting?.setting_value?.enabled ?? true,
          table_status: rlsStatus,
          timestamp: new Date().toISOString()
        });

      case 'test':
        // Test database access with current RLS settings
        const testResults: any = {};
        
        // Test critical tables
        const criticalTables = [
          'processing_events',
          'articles', 
          'youtube_channels',
          'article_previews',
          'platform_api_keys',
          'youtube_api_keys'
        ];

        for (const table of criticalTables) {
          try {
            const { data, error } = await supabase
              .from(table)
              .select('*')
              .limit(1);
            
            testResults[table] = {
              accessible: !error,
              error: error?.message || null,
              count: data?.length || 0
            };
          } catch (err: any) {
            testResults[table] = {
              accessible: false,
              error: err.message,
              count: 0
            };
          }
        }

        return NextResponse.json({
          success: true,
          action: 'test',
          results: testResults,
          message: 'Database access test completed',
          timestamp: new Date().toISOString()
        });

      default:
        return NextResponse.json(
          { 
            success: false, 
            error: 'Invalid endpoint. Use /status or /test',
            available_endpoints: [
              'GET /status - Get current RLS status',
              'GET /test - Test database access'
            ]
          },
          { status: 400 }
        );
    }

  } catch (error: any) {
    console.error('❌ RLS toggle error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  const path = params.path[0];
  
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    
    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        { success: false, error: 'Missing Supabase configuration' },
        { status: 500 }
      );
    }

    const { createClient } = await import('@supabase/supabase-js');
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    switch (path) {
      case 'disable':
        // Disable RLS globally
        const { data: disableResult, error: disableError } = await supabase
          .rpc('toggle_rls_globally', { enable_rls: false });

        if (disableError) {
          throw new Error(`Failed to disable RLS: ${disableError.message}`);
        }

        return NextResponse.json({
          success: true,
          action: 'disabled',
          result: disableResult,
          message: 'RLS disabled globally across all tables',
          timestamp: new Date().toISOString()
        });

      case 'enable':
        // Enable RLS globally
        const { data: enableResult, error: enableError } = await supabase
          .rpc('toggle_rls_globally', { enable_rls: true });

        if (enableError) {
          throw new Error(`Failed to enable RLS: ${enableError.message}`);
        }

        return NextResponse.json({
          success: true,
          action: 'enabled',
          result: enableResult,
          message: 'RLS enabled globally across all tables',
          timestamp: new Date().toISOString()
        });

      default:
        return NextResponse.json(
          { 
            success: false, 
            error: 'Invalid endpoint. Use /disable or /enable',
            available_endpoints: [
              'POST /disable - Disable RLS globally',
              'POST /enable - Enable RLS globally'
            ]
          },
          { status: 400 }
        );
    }

  } catch (error: any) {
    console.error('❌ RLS toggle error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    );
  }
}
