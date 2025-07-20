import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface BackupOptions {
  includeSchema: boolean
  includeData: boolean
  includeTriggers: boolean
  includePrompts: boolean
  includeApiConfig: boolean
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Get the authorization header
    const authorization = req.headers.get('Authorization')
    if (!authorization) {
      throw new Error('Missing authorization header')
    }

    // Verify the user
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authorization.replace('Bearer ', '')
    )

    if (authError || !user) {
      throw new Error('Invalid authorization')
    }

    // Check if user is owner
    const { data: ownerConfig } = await supabase
      .from('owner_config')
      .select('owner_user_id')
      .eq('owner_user_id', user.id)
      .single()

    if (!ownerConfig) {
      throw new Error('Access denied: Owner permissions required')
    }

    console.log('Starting backup process for user:', user.id)

    const { options } = await req.json() as { options: BackupOptions }

    // Create backup record
    const backupName = `system-backup-${new Date().toISOString().split('T')[0]}-${Date.now()}`
    
    const { data: backup, error: backupError } = await supabase
      .from('backups')
      .insert({
        backup_name: backupName,
        created_by: user.id,
        includes_schema: options.includeSchema,
        includes_data: options.includeData,
        includes_triggers: options.includeTriggers,
        includes_prompts: options.includePrompts,
        includes_api_config: options.includeApiConfig,
        status: 'processing'
      })
      .select()
      .single()

    if (backupError) {
      console.error('Error creating backup record:', backupError)
      throw new Error('Failed to create backup record')
    }

    console.log('Created backup record:', backup.id)

    // Start background backup process
    const backgroundBackup = async () => {
      try {
        const backupData: any = {
          metadata: {
            created_at: new Date().toISOString(),
            backup_id: backup.id,
            created_by: user.id,
            options
          }
        }

        // Get schema information if requested
        if (options.includeSchema) {
          console.log('Fetching schema information...')
          
          // Get table schemas
          const { data: tables } = await supabase
            .from('information_schema.tables')
            .select('table_name, table_schema')
            .eq('table_schema', 'public')

          backupData.schema = {
            tables: tables || []
          }
        }

        // Get triggers and functions if requested
        if (options.includeTriggers) {
          console.log('Fetching triggers and functions...')
          
          // Note: In a real implementation, you'd use pg_dump or similar
          // For now, we'll get available function names
          const { data: functions } = await supabase.rpc('get_user_privileges', {
            p_user_id: user.id
          }).then(() => supabase.from('information_schema.routines')
            .select('routine_name, routine_schema')
            .eq('routine_schema', 'public')
          ).catch(() => ({ data: [] }))

          backupData.functions = functions || []
        }

        // Get table data if requested
        if (options.includeData) {
          console.log('Fetching table data...')
          
          const tableData: any = {}
          
          // Export key tables
          const tablesToExport = [
            'customers', 'articles', 'article_previews', 'article_banners',
            'platform_default_prompts', 'user_prompt_overrides', 'banner_generation_prompts',
            'notifications', 'youtube_channels', 'videos'
          ]

          for (const tableName of tablesToExport) {
            try {
              const { data, error } = await supabase
                .from(tableName)
                .select('*')
                .limit(1000) // Limit to prevent huge exports

              if (!error && data) {
                tableData[tableName] = data
                console.log(`Exported ${data.length} records from ${tableName}`)
              }
            } catch (error) {
              console.warn(`Could not export table ${tableName}:`, error)
            }
          }

          backupData.data = tableData
        }

        // Get prompt center data if requested
        if (options.includePrompts) {
          console.log('Fetching prompt data...')
          
          const { data: defaultPrompts } = await supabase
            .from('platform_default_prompts')
            .select('*')

          const { data: userPrompts } = await supabase
            .from('user_prompt_overrides')
            .select('*')

          const { data: bannerPrompts } = await supabase
            .from('banner_generation_prompts')
            .select('*')

          backupData.prompts = {
            default_prompts: defaultPrompts || [],
            user_prompts: userPrompts || [],
            banner_prompts: bannerPrompts || []
          }
        }

        // Get API configuration if requested
        if (options.includeApiConfig) {
          console.log('Fetching API configuration...')
          
          const { data: apiKeys } = await supabase
            .from('user_api_keys')
            .select('api_provider, is_active, created_at')

          backupData.api_config = {
            api_keys: apiKeys || []
          }
        }

        // Create backup file content
        const backupContent = JSON.stringify(backupData, null, 2)
        const backupBlob = new Blob([backupContent], { type: 'application/json' })
        const backupSize = backupBlob.size

        // Upload to storage
        const fileName = `${user.id}/${backupName}.json`
        
        const { error: uploadError } = await supabase.storage
          .from('system-backups')
          .upload(fileName, backupBlob, {
            contentType: 'application/json',
            cacheControl: '3600'
          })

        if (uploadError) {
          console.error('Upload error:', uploadError)
          throw uploadError
        }

        // Get signed URL for download
        const { data: signedUrl } = await supabase.storage
          .from('system-backups')
          .createSignedUrl(fileName, 60 * 60 * 24 * 14) // 14 days

        // Update backup record with completion
        await supabase
          .from('backups')
          .update({
            status: 'completed',
            backup_size: backupSize,
            file_url: signedUrl?.signedUrl,
            download_expires_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()
          })
          .eq('id', backup.id)

        console.log('Backup completed successfully:', backup.id)

      } catch (error) {
        console.error('Background backup failed:', error)
        
        // Update backup record with error
        await supabase
          .from('backups')
          .update({
            status: 'failed',
            error_message: error.message
          })
          .eq('id', backup.id)
      }
    }

    // Start background process
    backgroundBackup()

    return new Response(
      JSON.stringify({ 
        success: true, 
        backup_id: backup.id,
        message: 'Backup process started successfully' 
      }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    )

  } catch (error) {
    console.error('Error in backup function:', error)
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        },
        status: 400
      }
    )
  }
})