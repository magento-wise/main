export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instanciate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      abuse_logs: {
        Row: {
          abuse_type: string
          created_at: string
          details: Json
          id: string
          ip_address: unknown | null
          resolved: boolean
          resolved_at: string | null
          resolved_by: string | null
          severity: string
          user_id: string | null
        }
        Insert: {
          abuse_type: string
          created_at?: string
          details?: Json
          id?: string
          ip_address?: unknown | null
          resolved?: boolean
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          user_id?: string | null
        }
        Update: {
          abuse_type?: string
          created_at?: string
          details?: Json
          id?: string
          ip_address?: unknown | null
          resolved?: boolean
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          user_id?: string | null
        }
        Relationships: []
      }
      admin_action_logs: {
        Row: {
          action_details: Json | null
          action_type: string
          admin_user_id: string
          created_at: string | null
          id: string
          target_resource: string | null
          target_user_id: string | null
        }
        Insert: {
          action_details?: Json | null
          action_type: string
          admin_user_id: string
          created_at?: string | null
          id?: string
          target_resource?: string | null
          target_user_id?: string | null
        }
        Update: {
          action_details?: Json | null
          action_type?: string
          admin_user_id?: string
          created_at?: string | null
          id?: string
          target_resource?: string | null
          target_user_id?: string | null
        }
        Relationships: []
      }
      agent_hooks: {
        Row: {
          config: Json
          created_at: string
          customer_id: string | null
          description: string | null
          display_name: string
          hook_name: string
          hook_type: string
          id: string
          is_enabled: boolean
          last_triggered_at: string | null
          trigger_count: number
          updated_at: string
          user_id: string
        }
        Insert: {
          config?: Json
          created_at?: string
          customer_id?: string | null
          description?: string | null
          display_name: string
          hook_name: string
          hook_type: string
          id?: string
          is_enabled?: boolean
          last_triggered_at?: string | null
          trigger_count?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          config?: Json
          created_at?: string
          customer_id?: string | null
          description?: string | null
          display_name?: string
          hook_name?: string
          hook_type?: string
          id?: string
          is_enabled?: boolean
          last_triggered_at?: string | null
          trigger_count?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_service_pricing: {
        Row: {
          currency: string | null
          id: string
          image_cost_per_generation: number | null
          input_cost_per_token: number | null
          last_updated: string | null
          metadata: Json | null
          model_name: string | null
          output_cost_per_token: number | null
          provider: string
          service_name: string
          status: string | null
        }
        Insert: {
          currency?: string | null
          id?: string
          image_cost_per_generation?: number | null
          input_cost_per_token?: number | null
          last_updated?: string | null
          metadata?: Json | null
          model_name?: string | null
          output_cost_per_token?: number | null
          provider: string
          service_name: string
          status?: string | null
        }
        Update: {
          currency?: string | null
          id?: string
          image_cost_per_generation?: number | null
          input_cost_per_token?: number | null
          last_updated?: string | null
          metadata?: Json | null
          model_name?: string | null
          output_cost_per_token?: number | null
          provider?: string
          service_name?: string
          status?: string | null
        }
        Relationships: []
      }
      ai_service_usage: {
        Row: {
          content_id: string | null
          content_type: string | null
          cost_usd: number | null
          created_at: string | null
          customer_id: string | null
          id: string
          metadata: Json | null
          service_name: string
          tokens_consumed: number | null
          usage_type: string
          user_id: string
        }
        Insert: {
          content_id?: string | null
          content_type?: string | null
          cost_usd?: number | null
          created_at?: string | null
          customer_id?: string | null
          id?: string
          metadata?: Json | null
          service_name: string
          tokens_consumed?: number | null
          usage_type: string
          user_id: string
        }
        Update: {
          content_id?: string | null
          content_type?: string | null
          cost_usd?: number | null
          created_at?: string | null
          customer_id?: string | null
          id?: string
          metadata?: Json | null
          service_name?: string
          tokens_consumed?: number | null
          usage_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_service_usage_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_tools_sync_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          success: boolean | null
          sync_completed_at: string | null
          sync_started_at: string
          sync_type: string | null
          tools_added: number | null
          tools_processed: number | null
          tools_updated: number | null
          user_id: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          success?: boolean | null
          sync_completed_at?: string | null
          sync_started_at?: string
          sync_type?: string | null
          tools_added?: number | null
          tools_processed?: number | null
          tools_updated?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          success?: boolean | null
          sync_completed_at?: string | null
          sync_started_at?: string
          sync_type?: string | null
          tools_added?: number | null
          tools_processed?: number | null
          tools_updated?: number | null
          user_id?: string
        }
        Relationships: []
      }
      anthropic_api_keys: {
        Row: {
          api_key: string
          created_at: string | null
          daily_quota_limit: number | null
          daily_quota_used: number | null
          error_count: number | null
          id: string
          is_active: boolean | null
          last_checked_at: string | null
          last_used_at: string | null
          max_tokens: number | null
          model_preference: string | null
          notes: string | null
          project_id: string | null
          status: string | null
          temperature: number | null
          updated_at: string | null
          usage_count: number | null
          user_id: string | null
        }
        Insert: {
          api_key: string
          created_at?: string | null
          daily_quota_limit?: number | null
          daily_quota_used?: number | null
          error_count?: number | null
          id?: string
          is_active?: boolean | null
          last_checked_at?: string | null
          last_used_at?: string | null
          max_tokens?: number | null
          model_preference?: string | null
          notes?: string | null
          project_id?: string | null
          status?: string | null
          temperature?: number | null
          updated_at?: string | null
          usage_count?: number | null
          user_id?: string | null
        }
        Update: {
          api_key?: string
          created_at?: string | null
          daily_quota_limit?: number | null
          daily_quota_used?: number | null
          error_count?: number | null
          id?: string
          is_active?: boolean | null
          last_checked_at?: string | null
          last_used_at?: string | null
          max_tokens?: number | null
          model_preference?: string | null
          notes?: string | null
          project_id?: string | null
          status?: string | null
          temperature?: number | null
          updated_at?: string | null
          usage_count?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      api_key_rotation_log: {
        Row: {
          from_key_id: string | null
          id: string
          metadata: Json | null
          reason: string | null
          rotation_completed_at: string | null
          rotation_triggered_at: string | null
          rotation_type: string
          success: boolean | null
          to_key_id: string | null
        }
        Insert: {
          from_key_id?: string | null
          id?: string
          metadata?: Json | null
          reason?: string | null
          rotation_completed_at?: string | null
          rotation_triggered_at?: string | null
          rotation_type: string
          success?: boolean | null
          to_key_id?: string | null
        }
        Update: {
          from_key_id?: string | null
          id?: string
          metadata?: Json | null
          reason?: string | null
          rotation_completed_at?: string | null
          rotation_triggered_at?: string | null
          rotation_type?: string
          success?: boolean | null
          to_key_id?: string | null
        }
        Relationships: []
      }
      api_key_validations: {
        Row: {
          api_key_id: string
          api_provider: string
          created_at: string
          error_message: string | null
          failure_count: number
          id: string
          last_validated_at: string
          metadata: Json | null
          next_retry_at: string | null
          response_time_ms: number | null
          updated_at: string
          user_id: string
          validation_status: string
        }
        Insert: {
          api_key_id: string
          api_provider: string
          created_at?: string
          error_message?: string | null
          failure_count?: number
          id?: string
          last_validated_at?: string
          metadata?: Json | null
          next_retry_at?: string | null
          response_time_ms?: number | null
          updated_at?: string
          user_id: string
          validation_status?: string
        }
        Update: {
          api_key_id?: string
          api_provider?: string
          created_at?: string
          error_message?: string | null
          failure_count?: number
          id?: string
          last_validated_at?: string
          metadata?: Json | null
          next_retry_at?: string | null
          response_time_ms?: number | null
          updated_at?: string
          user_id?: string
          validation_status?: string
        }
        Relationships: []
      }
      approval_audit_log: {
        Row: {
          approval_method: string | null
          article_id: string | null
          created_at: string | null
          customer_id: string | null
          error_message: string | null
          id: string
          preview_id: string | null
          priority: string | null
          processing_completed_at: string | null
          processing_started_at: string | null
          processing_time_ms: number | null
          success: boolean | null
          user_id: string | null
        }
        Insert: {
          approval_method?: string | null
          article_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          error_message?: string | null
          id?: string
          preview_id?: string | null
          priority?: string | null
          processing_completed_at?: string | null
          processing_started_at?: string | null
          processing_time_ms?: number | null
          success?: boolean | null
          user_id?: string | null
        }
        Update: {
          approval_method?: string | null
          article_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          error_message?: string | null
          id?: string
          preview_id?: string | null
          priority?: string | null
          processing_completed_at?: string | null
          processing_started_at?: string | null
          processing_time_ms?: number | null
          success?: boolean | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "approval_audit_log_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_audit_log_preview_id_fkey"
            columns: ["preview_id"]
            isOneToOne: false
            referencedRelation: "article_previews"
            referencedColumns: ["id"]
          },
        ]
      }
      article_banners: {
        Row: {
          actual_image_size: string | null
          ai_service_used: string | null
          article_id: string
          banner_height: number | null
          banner_prompt: string | null
          banner_url: string | null
          banner_width: number | null
          created_at: string | null
          customer_id: string
          dalle_model_used: string | null
          error_message: string | null
          file_format: string | null
          file_size_bytes: number | null
          generation_completed_at: string | null
          generation_duration_ms: number | null
          generation_settings: Json | null
          generation_started_at: string | null
          generation_status:
            | Database["public"]["Enums"]["content_status"]
            | null
          id: string
          is_featured: boolean | null
          preview_id: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          actual_image_size?: string | null
          ai_service_used?: string | null
          article_id: string
          banner_height?: number | null
          banner_prompt?: string | null
          banner_url?: string | null
          banner_width?: number | null
          created_at?: string | null
          customer_id: string
          dalle_model_used?: string | null
          error_message?: string | null
          file_format?: string | null
          file_size_bytes?: number | null
          generation_completed_at?: string | null
          generation_duration_ms?: number | null
          generation_settings?: Json | null
          generation_started_at?: string | null
          generation_status?:
            | Database["public"]["Enums"]["content_status"]
            | null
          id?: string
          is_featured?: boolean | null
          preview_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          actual_image_size?: string | null
          ai_service_used?: string | null
          article_id?: string
          banner_height?: number | null
          banner_prompt?: string | null
          banner_url?: string | null
          banner_width?: number | null
          created_at?: string | null
          customer_id?: string
          dalle_model_used?: string | null
          error_message?: string | null
          file_format?: string | null
          file_size_bytes?: number | null
          generation_completed_at?: string | null
          generation_duration_ms?: number | null
          generation_settings?: Json | null
          generation_started_at?: string | null
          generation_status?:
            | Database["public"]["Enums"]["content_status"]
            | null
          id?: string
          is_featured?: boolean | null
          preview_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "article_banners_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_banners_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_banners_preview_id_fkey"
            columns: ["preview_id"]
            isOneToOne: false
            referencedRelation: "article_previews"
            referencedColumns: ["id"]
          },
        ]
      }
      article_previews: {
        Row: {
          approved_at: string | null
          channel_name: string | null
          client_feedback: string | null
          created_at: string
          customer_id: string
          generation_article_id: string | null
          id: string
          last_processing_error: string | null
          moved_to_generation_at: string | null
          processing_lock_id: string | null
          processing_started_at: string | null
          rejected_at: string | null
          status: Database["public"]["Enums"]["content_status"]
          strategic_fit: string | null
          strategic_value: string
          suggested_title: string
          summary: string
          updated_at: string
          user_id: string
          video_duration: string | null
          video_id: string
          video_title: string | null
          video_url: string | null
          video_uuid: string | null
          youtube_channel_id: string | null
          youtube_comment_count: number | null
          youtube_data_fetched_at: string | null
          youtube_description: string | null
          youtube_like_count: number | null
          youtube_thumbnail_url: string | null
          youtube_upload_date: string | null
          youtube_view_count: number | null
        }
        Insert: {
          approved_at?: string | null
          channel_name?: string | null
          client_feedback?: string | null
          created_at?: string
          customer_id: string
          generation_article_id?: string | null
          id?: string
          last_processing_error?: string | null
          moved_to_generation_at?: string | null
          processing_lock_id?: string | null
          processing_started_at?: string | null
          rejected_at?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          strategic_fit?: string | null
          strategic_value: string
          suggested_title: string
          summary: string
          updated_at?: string
          user_id: string
          video_duration?: string | null
          video_id: string
          video_title?: string | null
          video_url?: string | null
          video_uuid?: string | null
          youtube_channel_id?: string | null
          youtube_comment_count?: number | null
          youtube_data_fetched_at?: string | null
          youtube_description?: string | null
          youtube_like_count?: number | null
          youtube_thumbnail_url?: string | null
          youtube_upload_date?: string | null
          youtube_view_count?: number | null
        }
        Update: {
          approved_at?: string | null
          channel_name?: string | null
          client_feedback?: string | null
          created_at?: string
          customer_id?: string
          generation_article_id?: string | null
          id?: string
          last_processing_error?: string | null
          moved_to_generation_at?: string | null
          processing_lock_id?: string | null
          processing_started_at?: string | null
          rejected_at?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          strategic_fit?: string | null
          strategic_value?: string
          suggested_title?: string
          summary?: string
          updated_at?: string
          user_id?: string
          video_duration?: string | null
          video_id?: string
          video_title?: string | null
          video_url?: string | null
          video_uuid?: string | null
          youtube_channel_id?: string | null
          youtube_comment_count?: number | null
          youtube_data_fetched_at?: string | null
          youtube_description?: string | null
          youtube_like_count?: number | null
          youtube_thumbnail_url?: string | null
          youtube_upload_date?: string | null
          youtube_view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "article_previews_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_previews_generation_article_id_fkey"
            columns: ["generation_article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      articles: {
        Row: {
          analytics_data: Json | null
          approved_at: string | null
          auto_publish_enabled: boolean | null
          banner_id: string | null
          content: string | null
          created_at: string | null
          customer_id: string
          enhanced_at: string | null
          enhanced_by: string | null
          excerpt: string | null
          featured_image_url: string | null
          final_approval_at: string | null
          full_article_generated_at: string | null
          id: string
          preview_id: string | null
          publish_frequency: string | null
          published_at: string | null
          queued_for_generation_at: string | null
          rejected_at: string | null
          rejected_from_stage: string | null
          scheduled_publish_at: string | null
          scheduled_publish_date: string | null
          source_channel_id: string | null
          source_video_id: string | null
          status: Database["public"]["Enums"]["content_status"] | null
          title: string
          user_id: string | null
          video_id: string | null
          video_uuid: string | null
          wordpress_post_id: number | null
          workflow_stage: string | null
        }
        Insert: {
          analytics_data?: Json | null
          approved_at?: string | null
          auto_publish_enabled?: boolean | null
          banner_id?: string | null
          content?: string | null
          created_at?: string | null
          customer_id: string
          enhanced_at?: string | null
          enhanced_by?: string | null
          excerpt?: string | null
          featured_image_url?: string | null
          final_approval_at?: string | null
          full_article_generated_at?: string | null
          id?: string
          preview_id?: string | null
          publish_frequency?: string | null
          published_at?: string | null
          queued_for_generation_at?: string | null
          rejected_at?: string | null
          rejected_from_stage?: string | null
          scheduled_publish_at?: string | null
          scheduled_publish_date?: string | null
          source_channel_id?: string | null
          source_video_id?: string | null
          status?: Database["public"]["Enums"]["content_status"] | null
          title: string
          user_id?: string | null
          video_id?: string | null
          video_uuid?: string | null
          wordpress_post_id?: number | null
          workflow_stage?: string | null
        }
        Update: {
          analytics_data?: Json | null
          approved_at?: string | null
          auto_publish_enabled?: boolean | null
          banner_id?: string | null
          content?: string | null
          created_at?: string | null
          customer_id?: string
          enhanced_at?: string | null
          enhanced_by?: string | null
          excerpt?: string | null
          featured_image_url?: string | null
          final_approval_at?: string | null
          full_article_generated_at?: string | null
          id?: string
          preview_id?: string | null
          publish_frequency?: string | null
          published_at?: string | null
          queued_for_generation_at?: string | null
          rejected_at?: string | null
          rejected_from_stage?: string | null
          scheduled_publish_at?: string | null
          scheduled_publish_date?: string | null
          source_channel_id?: string | null
          source_video_id?: string | null
          status?: Database["public"]["Enums"]["content_status"] | null
          title?: string
          user_id?: string | null
          video_id?: string | null
          video_uuid?: string | null
          wordpress_post_id?: number | null
          workflow_stage?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "articles_banner_id_fkey"
            columns: ["banner_id"]
            isOneToOne: false
            referencedRelation: "article_banners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_preview_id_fkey"
            columns: ["preview_id"]
            isOneToOne: false
            referencedRelation: "article_previews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_source_channel_id_fkey"
            columns: ["source_channel_id"]
            isOneToOne: false
            referencedRelation: "youtube_channels"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          created_at: string
          id: string
          new_values: Json | null
          old_values: Json | null
          record_id: string | null
          table_name: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          record_id?: string | null
          table_name?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          record_id?: string | null
          table_name?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      backups: {
        Row: {
          backup_name: string
          backup_size: number | null
          created_at: string
          created_by: string
          download_expires_at: string | null
          error_message: string | null
          file_url: string | null
          id: string
          includes_api_config: boolean
          includes_data: boolean
          includes_prompts: boolean
          includes_schema: boolean
          includes_triggers: boolean
          metadata: Json | null
          status: string
          updated_at: string
        }
        Insert: {
          backup_name: string
          backup_size?: number | null
          created_at?: string
          created_by: string
          download_expires_at?: string | null
          error_message?: string | null
          file_url?: string | null
          id?: string
          includes_api_config?: boolean
          includes_data?: boolean
          includes_prompts?: boolean
          includes_schema?: boolean
          includes_triggers?: boolean
          metadata?: Json | null
          status?: string
          updated_at?: string
        }
        Update: {
          backup_name?: string
          backup_size?: number | null
          created_at?: string
          created_by?: string
          download_expires_at?: string | null
          error_message?: string | null
          file_url?: string | null
          id?: string
          includes_api_config?: boolean
          includes_data?: boolean
          includes_prompts?: boolean
          includes_schema?: boolean
          includes_triggers?: boolean
          metadata?: Json | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      banner_analytics: {
        Row: {
          ai_service_used: string | null
          article_title: string | null
          banner_id: string | null
          cost_usd: number | null
          created_at: string
          customer_id: string
          error_message: string | null
          generation_type: string
          id: string
          processing_time_seconds: number | null
          quality_score: number | null
          settings_used: Json | null
          success: boolean
          user_id: string
          user_rating: number | null
        }
        Insert: {
          ai_service_used?: string | null
          article_title?: string | null
          banner_id?: string | null
          cost_usd?: number | null
          created_at?: string
          customer_id: string
          error_message?: string | null
          generation_type?: string
          id?: string
          processing_time_seconds?: number | null
          quality_score?: number | null
          settings_used?: Json | null
          success?: boolean
          user_id: string
          user_rating?: number | null
        }
        Update: {
          ai_service_used?: string | null
          article_title?: string | null
          banner_id?: string | null
          cost_usd?: number | null
          created_at?: string
          customer_id?: string
          error_message?: string | null
          generation_type?: string
          id?: string
          processing_time_seconds?: number | null
          quality_score?: number | null
          settings_used?: Json | null
          success?: boolean
          user_id?: string
          user_rating?: number | null
        }
        Relationships: []
      }
      banner_generation_prompts: {
        Row: {
          base_prompt_template: string
          created_at: string
          custom_instructions: string | null
          customer_id: string
          id: string
          is_active: boolean
          prompt_name: string
          style_preferences: Json | null
          technical_specifications: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          base_prompt_template: string
          created_at?: string
          custom_instructions?: string | null
          customer_id: string
          id?: string
          is_active?: boolean
          prompt_name?: string
          style_preferences?: Json | null
          technical_specifications?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          base_prompt_template?: string
          created_at?: string
          custom_instructions?: string | null
          customer_id?: string
          id?: string
          is_active?: boolean
          prompt_name?: string
          style_preferences?: Json | null
          technical_specifications?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      banner_test_results: {
        Row: {
          approved: boolean | null
          banner_prompt: string | null
          banner_url: string | null
          created_at: string
          customer_id: string
          id: string
          settings_snapshot: Json
          test_title: string
          user_feedback: string | null
          user_id: string
        }
        Insert: {
          approved?: boolean | null
          banner_prompt?: string | null
          banner_url?: string | null
          created_at?: string
          customer_id: string
          id?: string
          settings_snapshot?: Json
          test_title: string
          user_feedback?: string | null
          user_id: string
        }
        Update: {
          approved?: boolean | null
          banner_prompt?: string | null
          banner_url?: string | null
          created_at?: string
          customer_id?: string
          id?: string
          settings_snapshot?: Json
          test_title?: string
          user_feedback?: string | null
          user_id?: string
        }
        Relationships: []
      }
      billing_plans: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          id: string
          max_articles_per_month: number
          max_channels: number
          max_users: number
          name: string
          price_usd: number
          scan_frequency_minutes: number
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          max_articles_per_month?: number
          max_channels?: number
          max_users?: number
          name: string
          price_usd: number
          scan_frequency_minutes?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          max_articles_per_month?: number
          max_channels?: number
          max_users?: number
          name?: string
          price_usd?: number
          scan_frequency_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      channel_preferences: {
        Row: {
          channel_id: string
          created_at: string
          historical_processing_time_range: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          channel_id: string
          created_at?: string
          historical_processing_time_range?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          channel_id?: string
          created_at?: string
          historical_processing_time_range?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      content_queue: {
        Row: {
          business_priority_score: number | null
          channel: string | null
          channel_id: string | null
          client_id: string | null
          content_length_target: string | null
          created_at: string | null
          customer_lifetime_value: number | null
          customer_plan: string | null
          error_details: Json | null
          estimated_processing_time: number | null
          id: string
          last_error: string | null
          priority: number | null
          processed_at: string | null
          processing_started_at: string | null
          queue_position: number | null
          retry_count: number | null
          scheduled_for: string | null
          status: string | null
          topic: string | null
          transcript: string
          transcript_quality_score: number | null
          urgency_level: string | null
          video_duration: number | null
          video_id: string | null
          video_title: string | null
          video_url: string | null
          video_views: number | null
        }
        Insert: {
          business_priority_score?: number | null
          channel?: string | null
          channel_id?: string | null
          client_id?: string | null
          content_length_target?: string | null
          created_at?: string | null
          customer_lifetime_value?: number | null
          customer_plan?: string | null
          error_details?: Json | null
          estimated_processing_time?: number | null
          id?: string
          last_error?: string | null
          priority?: number | null
          processed_at?: string | null
          processing_started_at?: string | null
          queue_position?: number | null
          retry_count?: number | null
          scheduled_for?: string | null
          status?: string | null
          topic?: string | null
          transcript: string
          transcript_quality_score?: number | null
          urgency_level?: string | null
          video_duration?: number | null
          video_id?: string | null
          video_title?: string | null
          video_url?: string | null
          video_views?: number | null
        }
        Update: {
          business_priority_score?: number | null
          channel?: string | null
          channel_id?: string | null
          client_id?: string | null
          content_length_target?: string | null
          created_at?: string | null
          customer_lifetime_value?: number | null
          customer_plan?: string | null
          error_details?: Json | null
          estimated_processing_time?: number | null
          id?: string
          last_error?: string | null
          priority?: number | null
          processed_at?: string | null
          processing_started_at?: string | null
          queue_position?: number | null
          retry_count?: number | null
          scheduled_for?: string | null
          status?: string | null
          topic?: string | null
          transcript?: string
          transcript_quality_score?: number | null
          urgency_level?: string | null
          video_duration?: number | null
          video_id?: string | null
          video_title?: string | null
          video_url?: string | null
          video_views?: number | null
        }
        Relationships: []
      }
      customers: {
        Row: {
          activepieces_workflow_id: string | null
          airtable_table_id: string | null
          audience_aspirations: string | null
          audience_challenges: string[] | null
          auto_enhance: boolean
          automation_status: string | null
          brand_settings: Json | null
          company: string | null
          created_at: string | null
          email: string
          full_name: string
          id: string
          next_publish_date: string | null
          plan: Database["public"]["Enums"]["customer_plan"]
          plan_id: string | null
          publishing_interval_days: number | null
          publishing_mode: string | null
          publishing_time: string | null
          strategy_settings: Json | null
          updated_at: string | null
          user_id: string
          website_analysis_data: Json | null
          welcome_popup_seen: boolean
          wordpress_default_category: string | null
          wordpress_password: string | null
          wordpress_url: string | null
          wordpress_username: string | null
          youtube_api_key: string | null
        }
        Insert: {
          activepieces_workflow_id?: string | null
          airtable_table_id?: string | null
          audience_aspirations?: string | null
          audience_challenges?: string[] | null
          auto_enhance?: boolean
          automation_status?: string | null
          brand_settings?: Json | null
          company?: string | null
          created_at?: string | null
          email: string
          full_name: string
          id?: string
          next_publish_date?: string | null
          plan?: Database["public"]["Enums"]["customer_plan"]
          plan_id?: string | null
          publishing_interval_days?: number | null
          publishing_mode?: string | null
          publishing_time?: string | null
          strategy_settings?: Json | null
          updated_at?: string | null
          user_id: string
          website_analysis_data?: Json | null
          welcome_popup_seen?: boolean
          wordpress_default_category?: string | null
          wordpress_password?: string | null
          wordpress_url?: string | null
          wordpress_username?: string | null
          youtube_api_key?: string | null
        }
        Update: {
          activepieces_workflow_id?: string | null
          airtable_table_id?: string | null
          audience_aspirations?: string | null
          audience_challenges?: string[] | null
          auto_enhance?: boolean
          automation_status?: string | null
          brand_settings?: Json | null
          company?: string | null
          created_at?: string | null
          email?: string
          full_name?: string
          id?: string
          next_publish_date?: string | null
          plan?: Database["public"]["Enums"]["customer_plan"]
          plan_id?: string | null
          publishing_interval_days?: number | null
          publishing_mode?: string | null
          publishing_time?: string | null
          strategy_settings?: Json | null
          updated_at?: string | null
          user_id?: string
          website_analysis_data?: Json | null
          welcome_popup_seen?: boolean
          wordpress_default_category?: string | null
          wordpress_password?: string | null
          wordpress_url?: string | null
          wordpress_username?: string | null
          youtube_api_key?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customers_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "billing_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_banner_previews: {
        Row: {
          created_at: string
          customer_id: string
          date: string
          id: string
          last_preview_at: string | null
          previews_used: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          customer_id: string
          date?: string
          id?: string
          last_preview_at?: string | null
          previews_used?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          date?: string
          id?: string
          last_preview_at?: string | null
          previews_used?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      developer_accounts: {
        Row: {
          added_by: string | null
          created_at: string
          email: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          added_by?: string | null
          created_at?: string
          email: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          email?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      domain_ownership: {
        Row: {
          created_at: string
          domain_url: string
          id: string
          primary_user_id: string
          updated_at: string
          verification_status: string
          verified_at: string | null
        }
        Insert: {
          created_at?: string
          domain_url: string
          id?: string
          primary_user_id: string
          updated_at?: string
          verification_status?: string
          verified_at?: string | null
        }
        Update: {
          created_at?: string
          domain_url?: string
          id?: string
          primary_user_id?: string
          updated_at?: string
          verification_status?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      email_activity_log: {
        Row: {
          created_at: string
          event_type: string
          id: string
          metadata: Json | null
          recipient_email: string
          status: string
          subject_line: string | null
          template_id: string | null
        }
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          metadata?: Json | null
          recipient_email: string
          status?: string
          subject_line?: string | null
          template_id?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          metadata?: Json | null
          recipient_email?: string
          status?: string
          subject_line?: string | null
          template_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_activity_log_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "email_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      email_configuration: {
        Row: {
          created_at: string
          description: string | null
          id: string
          setting_key: string
          setting_value: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          setting_key: string
          setting_value: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          setting_key?: string
          setting_value?: string
          updated_at?: string
        }
        Relationships: []
      }
      email_statistics: {
        Row: {
          bounce_rate: number | null
          click_rate: number | null
          created_at: string
          id: string
          open_rate: number | null
          stat_date: string
          total_bounced: number | null
          total_clicked: number | null
          total_delivered: number | null
          total_opened: number | null
          total_sent: number | null
          updated_at: string
        }
        Insert: {
          bounce_rate?: number | null
          click_rate?: number | null
          created_at?: string
          id?: string
          open_rate?: number | null
          stat_date?: string
          total_bounced?: number | null
          total_clicked?: number | null
          total_delivered?: number | null
          total_opened?: number | null
          total_sent?: number | null
          updated_at?: string
        }
        Update: {
          bounce_rate?: number | null
          click_rate?: number | null
          created_at?: string
          id?: string
          open_rate?: number | null
          stat_date?: string
          total_bounced?: number | null
          total_clicked?: number | null
          total_delivered?: number | null
          total_opened?: number | null
          total_sent?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      email_templates: {
        Row: {
          body_content: string
          created_at: string
          created_by: string | null
          id: string
          last_used_at: string | null
          metadata: Json | null
          status: string
          subject_line: string
          template_name: string
          template_type: string
          updated_at: string
        }
        Insert: {
          body_content: string
          created_at?: string
          created_by?: string | null
          id?: string
          last_used_at?: string | null
          metadata?: Json | null
          status?: string
          subject_line: string
          template_name: string
          template_type: string
          updated_at?: string
        }
        Update: {
          body_content?: string
          created_at?: string
          created_by?: string | null
          id?: string
          last_used_at?: string | null
          metadata?: Json | null
          status?: string
          subject_line?: string
          template_name?: string
          template_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      external_api_keys: {
        Row: {
          api_key: string
          created_at: string
          daily_limit: number | null
          daily_usage: number
          error_count: number
          id: string
          last_used_at: string | null
          metadata: Json | null
          monthly_limit: number | null
          monthly_usage: number
          provider: Database["public"]["Enums"]["api_provider_type"]
          quota_reset_at: string | null
          status: Database["public"]["Enums"]["api_key_status"]
          updated_at: string
          user_id: string | null
        }
        Insert: {
          api_key: string
          created_at?: string
          daily_limit?: number | null
          daily_usage?: number
          error_count?: number
          id?: string
          last_used_at?: string | null
          metadata?: Json | null
          monthly_limit?: number | null
          monthly_usage?: number
          provider: Database["public"]["Enums"]["api_provider_type"]
          quota_reset_at?: string | null
          status?: Database["public"]["Enums"]["api_key_status"]
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          api_key?: string
          created_at?: string
          daily_limit?: number | null
          daily_usage?: number
          error_count?: number
          id?: string
          last_used_at?: string | null
          metadata?: Json | null
          monthly_limit?: number | null
          monthly_usage?: number
          provider?: Database["public"]["Enums"]["api_provider_type"]
          quota_reset_at?: string | null
          status?: Database["public"]["Enums"]["api_key_status"]
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      global_scripts: {
        Row: {
          created_at: string
          created_by: string
          id: string
          is_active: boolean
          name: string
          position: string
          priority: number
          script_content: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          is_active?: boolean
          name: string
          position?: string
          priority?: number
          script_content: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          is_active?: boolean
          name?: string
          position?: string
          priority?: number
          script_content?: string
          updated_at?: string
        }
        Relationships: []
      }
      google_api_keys: {
        Row: {
          api_key: string
          created_at: string
          daily_quota_limit: number
          daily_quota_used: number
          error_count: number
          id: string
          last_checked_at: string | null
          last_used_at: string | null
          model_preference: string | null
          notes: string | null
          project_id: string | null
          status: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          api_key: string
          created_at?: string
          daily_quota_limit?: number
          daily_quota_used?: number
          error_count?: number
          id?: string
          last_checked_at?: string | null
          last_used_at?: string | null
          model_preference?: string | null
          notes?: string | null
          project_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          api_key?: string
          created_at?: string
          daily_quota_limit?: number
          daily_quota_used?: number
          error_count?: number
          id?: string
          last_checked_at?: string | null
          last_used_at?: string | null
          model_preference?: string | null
          notes?: string | null
          project_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      historical_processing_log: {
        Row: {
          channel_id: string
          channel_name: string
          created_at: string
          customer_id: string
          error_message: string | null
          id: string
          processing_completed_at: string | null
          processing_started_at: string
          status: string
          time_range: string
          time_range_label: string
          updated_at: string
          user_id: string
          videos_processed: number
        }
        Insert: {
          channel_id: string
          channel_name: string
          created_at?: string
          customer_id: string
          error_message?: string | null
          id?: string
          processing_completed_at?: string | null
          processing_started_at?: string
          status?: string
          time_range: string
          time_range_label: string
          updated_at?: string
          user_id: string
          videos_processed?: number
        }
        Update: {
          channel_id?: string
          channel_name?: string
          created_at?: string
          customer_id?: string
          error_message?: string | null
          id?: string
          processing_completed_at?: string | null
          processing_started_at?: string
          status?: string
          time_range?: string
          time_range_label?: string
          updated_at?: string
          user_id?: string
          videos_processed?: number
        }
        Relationships: []
      }
      job_history: {
        Row: {
          completed_at: string | null
          created_at: string
          customer_id: string | null
          duration_ms: number | null
          error_message: string | null
          id: string
          job_id: string | null
          job_type: string
          result_data: Json | null
          started_at: string
          status: Database["public"]["Enums"]["job_status"]
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          customer_id?: string | null
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          job_id?: string | null
          job_type: string
          result_data?: Json | null
          started_at: string
          status: Database["public"]["Enums"]["job_status"]
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          customer_id?: string | null
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          job_id?: string | null
          job_type?: string
          result_data?: Json | null
          started_at?: string
          status?: Database["public"]["Enums"]["job_status"]
          user_id?: string
        }
        Relationships: []
      }
      limit_templates: {
        Row: {
          cooldown_minutes: number | null
          cost_threshold_usd: number | null
          created_at: string | null
          daily_preview_limit: number
          description: string | null
          hourly_preview_limit: number
          id: string
          is_active: boolean | null
          is_default: boolean | null
          monthly_preview_limit: number
          name: string
          updated_at: string | null
        }
        Insert: {
          cooldown_minutes?: number | null
          cost_threshold_usd?: number | null
          created_at?: string | null
          daily_preview_limit?: number
          description?: string | null
          hourly_preview_limit?: number
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          monthly_preview_limit?: number
          name: string
          updated_at?: string | null
        }
        Update: {
          cooldown_minutes?: number | null
          cost_threshold_usd?: number | null
          created_at?: string | null
          daily_preview_limit?: number
          description?: string | null
          hourly_preview_limit?: number
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          monthly_preview_limit?: number
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          customer_id: string | null
          data: Json | null
          expires_at: string | null
          id: string
          message: string | null
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          customer_id?: string | null
          data?: Json | null
          expires_at?: string | null
          id?: string
          message?: string | null
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          data?: Json | null
          expires_at?: string | null
          id?: string
          message?: string | null
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      openai_api_keys: {
        Row: {
          api_key: string
          created_at: string | null
          daily_quota_limit: number | null
          daily_quota_used: number | null
          error_count: number | null
          id: string
          is_active: boolean | null
          last_checked_at: string | null
          last_used_at: string | null
          max_tokens: number | null
          model_preference: string | null
          monthly_quota_limit: number | null
          monthly_quota_used: number | null
          notes: string | null
          organization_id: string | null
          status: string | null
          temperature: number | null
          updated_at: string | null
          usage_count: number | null
          user_id: string | null
        }
        Insert: {
          api_key: string
          created_at?: string | null
          daily_quota_limit?: number | null
          daily_quota_used?: number | null
          error_count?: number | null
          id?: string
          is_active?: boolean | null
          last_checked_at?: string | null
          last_used_at?: string | null
          max_tokens?: number | null
          model_preference?: string | null
          monthly_quota_limit?: number | null
          monthly_quota_used?: number | null
          notes?: string | null
          organization_id?: string | null
          status?: string | null
          temperature?: number | null
          updated_at?: string | null
          usage_count?: number | null
          user_id?: string | null
        }
        Update: {
          api_key?: string
          created_at?: string | null
          daily_quota_limit?: number | null
          daily_quota_used?: number | null
          error_count?: number | null
          id?: string
          is_active?: boolean | null
          last_checked_at?: string | null
          last_used_at?: string | null
          max_tokens?: number | null
          model_preference?: string | null
          monthly_quota_limit?: number | null
          monthly_quota_used?: number | null
          notes?: string | null
          organization_id?: string | null
          status?: string | null
          temperature?: number | null
          updated_at?: string | null
          usage_count?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      owner_config: {
        Row: {
          claude_api_key: string | null
          created_at: string | null
          global_settings: Json | null
          id: string
          openai_api_key: string | null
          owner_user_id: string
          system_status: string | null
          updated_at: string | null
        }
        Insert: {
          claude_api_key?: string | null
          created_at?: string | null
          global_settings?: Json | null
          id?: string
          openai_api_key?: string | null
          owner_user_id: string
          system_status?: string | null
          updated_at?: string | null
        }
        Update: {
          claude_api_key?: string | null
          created_at?: string | null
          global_settings?: Json | null
          id?: string
          openai_api_key?: string | null
          owner_user_id?: string
          system_status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      platform_api_keys: {
        Row: {
          api_key: string
          created_at: string | null
          daily_quota_limit: number | null
          daily_quota_used: number | null
          error_count: number | null
          id: string
          is_fallback: boolean | null
          last_checked_at: string | null
          last_error: string | null
          last_error_at: string | null
          last_rotation_at: string | null
          last_used_at: string | null
          notes: string | null
          priority: number | null
          provider: string
          quota_exceeded: boolean | null
          request_count: number | null
          rotation_position: number | null
          rotation_status: string | null
          source_module: string | null
          status: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          api_key: string
          created_at?: string | null
          daily_quota_limit?: number | null
          daily_quota_used?: number | null
          error_count?: number | null
          id?: string
          is_fallback?: boolean | null
          last_checked_at?: string | null
          last_error?: string | null
          last_error_at?: string | null
          last_rotation_at?: string | null
          last_used_at?: string | null
          notes?: string | null
          priority?: number | null
          provider: string
          quota_exceeded?: boolean | null
          request_count?: number | null
          rotation_position?: number | null
          rotation_status?: string | null
          source_module?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          api_key?: string
          created_at?: string | null
          daily_quota_limit?: number | null
          daily_quota_used?: number | null
          error_count?: number | null
          id?: string
          is_fallback?: boolean | null
          last_checked_at?: string | null
          last_error?: string | null
          last_error_at?: string | null
          last_rotation_at?: string | null
          last_used_at?: string | null
          notes?: string | null
          priority?: number | null
          provider?: string
          quota_exceeded?: boolean | null
          request_count?: number | null
          rotation_position?: number | null
          rotation_status?: string | null
          source_module?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      platform_connections: {
        Row: {
          auth_data: Json | null
          business_name: string | null
          created_at: string
          customer_id: string
          id: string
          platform: Database["public"]["Enums"]["platform_type"]
          platform_business_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          auth_data?: Json | null
          business_name?: string | null
          created_at?: string
          customer_id: string
          id?: string
          platform: Database["public"]["Enums"]["platform_type"]
          platform_business_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          auth_data?: Json | null
          business_name?: string | null
          created_at?: string
          customer_id?: string
          id?: string
          platform?: Database["public"]["Enums"]["platform_type"]
          platform_business_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_connections_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_default_prompts: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          metadata: Json | null
          prompt_content: string
          prompt_name: string
          prompt_type: string
          updated_at: string
          version: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          metadata?: Json | null
          prompt_content: string
          prompt_name: string
          prompt_type: string
          updated_at?: string
          version?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          metadata?: Json | null
          prompt_content?: string
          prompt_name?: string
          prompt_type?: string
          updated_at?: string
          version?: string
        }
        Relationships: []
      }
      processing_events: {
        Row: {
          article_id: string | null
          created_at: string | null
          customer_id: string
          estimated_completion: string | null
          event_data: Json | null
          event_type: string
          id: string
          progress_percentage: number | null
          user_id: string | null
        }
        Insert: {
          article_id?: string | null
          created_at?: string | null
          customer_id: string
          estimated_completion?: string | null
          event_data?: Json | null
          event_type: string
          id?: string
          progress_percentage?: number | null
          user_id?: string | null
        }
        Update: {
          article_id?: string | null
          created_at?: string | null
          customer_id?: string
          estimated_completion?: string | null
          event_data?: Json | null
          event_type?: string
          id?: string
          progress_percentage?: number | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "processing_events_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          last_login: string | null
          monthly_token_limit: number | null
          subscription_tier: string | null
          token_balance: number | null
          total_tokens_purchased: number | null
          total_tokens_used: number | null
          updated_at: string
          username: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          last_login?: string | null
          monthly_token_limit?: number | null
          subscription_tier?: string | null
          token_balance?: number | null
          total_tokens_purchased?: number | null
          total_tokens_used?: number | null
          updated_at?: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          last_login?: string | null
          monthly_token_limit?: number | null
          subscription_tier?: string | null
          token_balance?: number | null
          total_tokens_purchased?: number | null
          total_tokens_used?: number | null
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      prompt_templates: {
        Row: {
          created_at: string | null
          id: string
          label: string | null
          prompt: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          label?: string | null
          prompt?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          label?: string | null
          prompt?: string | null
        }
        Relationships: []
      }
      protection_rules: {
        Row: {
          created_at: string
          description: string | null
          enforcement: string
          id: string
          parameters: Json
          priority: string
          rule_name: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          enforcement: string
          id?: string
          parameters?: Json
          priority?: string
          rule_name: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          enforcement?: string
          id?: string
          parameters?: Json
          priority?: string
          rule_name?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      publishing_logs: {
        Row: {
          article_id: string | null
          attempts: number | null
          created_at: string | null
          customer_id: string | null
          error_message: string | null
          id: string
          published_url: string | null
          status: string
          updated_at: string | null
          user_id: string | null
          wordpress_post_id: number | null
        }
        Insert: {
          article_id?: string | null
          attempts?: number | null
          created_at?: string | null
          customer_id?: string | null
          error_message?: string | null
          id?: string
          published_url?: string | null
          status?: string
          updated_at?: string | null
          user_id?: string | null
          wordpress_post_id?: number | null
        }
        Update: {
          article_id?: string | null
          attempts?: number | null
          created_at?: string | null
          customer_id?: string | null
          error_message?: string | null
          id?: string
          published_url?: string | null
          status?: string
          updated_at?: string | null
          user_id?: string | null
          wordpress_post_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "publishing_logs_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publishing_logs_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      publishing_queue: {
        Row: {
          article_id: string
          created_at: string | null
          customer_id: string
          error_message: string | null
          id: string
          priority: number | null
          publish_method: string
          published_at: string | null
          retry_count: number | null
          scheduled_date: string
          status: string | null
          updated_at: string | null
          user_id: string
          wordpress_settings: Json | null
        }
        Insert: {
          article_id: string
          created_at?: string | null
          customer_id: string
          error_message?: string | null
          id?: string
          priority?: number | null
          publish_method?: string
          published_at?: string | null
          retry_count?: number | null
          scheduled_date: string
          status?: string | null
          updated_at?: string | null
          user_id: string
          wordpress_settings?: Json | null
        }
        Update: {
          article_id?: string
          created_at?: string | null
          customer_id?: string
          error_message?: string | null
          id?: string
          priority?: number | null
          publish_method?: string
          published_at?: string | null
          retry_count?: number | null
          scheduled_date?: string
          status?: string | null
          updated_at?: string | null
          user_id?: string
          wordpress_settings?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "publishing_queue_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publishing_queue_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limit_log: {
        Row: {
          created_at: string | null
          id: string
          ip_address: unknown | null
          operation: string
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          ip_address?: unknown | null
          operation: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          ip_address?: unknown | null
          operation?: string
          user_id?: string | null
        }
        Relationships: []
      }
      rate_limit_tracking: {
        Row: {
          created_at: string | null
          id: string
          ip_address: unknown | null
          operation_type: string
          request_count: number
          updated_at: string | null
          user_id: string | null
          window_start: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          ip_address?: unknown | null
          operation_type: string
          request_count?: number
          updated_at?: string | null
          user_id?: string | null
          window_start: string
        }
        Update: {
          created_at?: string | null
          id?: string
          ip_address?: unknown | null
          operation_type?: string
          request_count?: number
          updated_at?: string | null
          user_id?: string | null
          window_start?: string
        }
        Relationships: []
      }
      recurring_jobs: {
        Row: {
          created_at: string
          cron_schedule: string
          customer_id: string | null
          id: string
          is_active: boolean
          job_data: Json
          job_type: string
          last_run_at: string | null
          next_run_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          cron_schedule: string
          customer_id?: string | null
          id?: string
          is_active?: boolean
          job_data?: Json
          job_type: string
          last_run_at?: string | null
          next_run_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          cron_schedule?: string
          customer_id?: string | null
          id?: string
          is_active?: boolean
          job_data?: Json
          job_type?: string
          last_run_at?: string | null
          next_run_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          comment: string | null
          created_at: string
          customer_id: string
          id: string
          platform_connection_id: string
          platform_created_at: string | null
          platform_review_id: string
          platform_updated_at: string | null
          rating: Database["public"]["Enums"]["review_rating"]
          reply_comment: string | null
          reply_platform_updated_at: string | null
          reviewer_name: string | null
          reviewer_photo_url: string | null
          updated_at: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          customer_id: string
          id?: string
          platform_connection_id: string
          platform_created_at?: string | null
          platform_review_id: string
          platform_updated_at?: string | null
          rating: Database["public"]["Enums"]["review_rating"]
          reply_comment?: string | null
          reply_platform_updated_at?: string | null
          reviewer_name?: string | null
          reviewer_photo_url?: string | null
          updated_at?: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          customer_id?: string
          id?: string
          platform_connection_id?: string
          platform_created_at?: string | null
          platform_review_id?: string
          platform_updated_at?: string | null
          rating?: Database["public"]["Enums"]["review_rating"]
          reply_comment?: string | null
          reply_platform_updated_at?: string | null
          reviewer_name?: string | null
          reviewer_photo_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_platform_connection_id_fkey"
            columns: ["platform_connection_id"]
            isOneToOne: false
            referencedRelation: "platform_connections"
            referencedColumns: ["id"]
          },
        ]
      }
      rotation_config: {
        Row: {
          config_key: string
          config_value: Json
          created_at: string | null
          description: string | null
          id: string
          updated_at: string | null
        }
        Insert: {
          config_key: string
          config_value?: Json
          created_at?: string | null
          description?: string | null
          id?: string
          updated_at?: string | null
        }
        Update: {
          config_key?: string
          config_value?: Json
          created_at?: string | null
          description?: string | null
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      scheduled_jobs: {
        Row: {
          completed_at: string | null
          created_at: string
          customer_id: string | null
          error_message: string | null
          id: string
          job_data: Json
          job_type: string
          max_retries: number
          priority: Database["public"]["Enums"]["job_priority"]
          retry_count: number
          scheduled_for: string
          started_at: string | null
          status: Database["public"]["Enums"]["job_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          customer_id?: string | null
          error_message?: string | null
          id?: string
          job_data?: Json
          job_type: string
          max_retries?: number
          priority?: Database["public"]["Enums"]["job_priority"]
          retry_count?: number
          scheduled_for: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          customer_id?: string | null
          error_message?: string | null
          id?: string
          job_data?: Json
          job_type?: string
          max_retries?: number
          priority?: Database["public"]["Enums"]["job_priority"]
          retry_count?: number
          scheduled_for?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      security_config: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_sensitive: boolean | null
          setting_key: string
          setting_value: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_sensitive?: boolean | null
          setting_key: string
          setting_value: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_sensitive?: boolean | null
          setting_key?: string
          setting_value?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      security_events: {
        Row: {
          created_at: string | null
          event_data: Json | null
          event_type: string
          id: string
          ip_address: unknown | null
          resolved: boolean | null
          resolved_at: string | null
          resolved_by: string | null
          severity: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          event_data?: Json | null
          event_type: string
          id?: string
          ip_address?: unknown | null
          resolved?: boolean | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          event_data?: Json | null
          event_type?: string
          id?: string
          ip_address?: unknown | null
          resolved?: boolean | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      seo_keywords: {
        Row: {
          created_at: string
          customer_id: string
          estimated_difficulty: string | null
          id: string
          is_primary: boolean
          keyword_text: string
          keyword_type: string | null
          priority_order: number
          search_intent: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          customer_id: string
          estimated_difficulty?: string | null
          id?: string
          is_primary?: boolean
          keyword_text: string
          keyword_type?: string | null
          priority_order?: number
          search_intent?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          estimated_difficulty?: string | null
          id?: string
          is_primary?: boolean
          keyword_text?: string
          keyword_type?: string | null
          priority_order?: number
          search_intent?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "seo_keywords_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          account_type: string | null
          admin_notes: string | null
          assigned_to: string | null
          attachments: Json | null
          created_at: string
          customer_id: string | null
          email: string
          full_name: string | null
          id: string
          message: string
          priority: string
          related_feature: string | null
          resolved_at: string | null
          status: string
          subject: string
          ticket_number: string
          updated_at: string
        }
        Insert: {
          account_type?: string | null
          admin_notes?: string | null
          assigned_to?: string | null
          attachments?: Json | null
          created_at?: string
          customer_id?: string | null
          email: string
          full_name?: string | null
          id?: string
          message: string
          priority?: string
          related_feature?: string | null
          resolved_at?: string | null
          status?: string
          subject: string
          ticket_number: string
          updated_at?: string
        }
        Update: {
          account_type?: string | null
          admin_notes?: string | null
          assigned_to?: string | null
          attachments?: Json | null
          created_at?: string
          customer_id?: string | null
          email?: string
          full_name?: string | null
          id?: string
          message?: string
          priority?: string
          related_feature?: string | null
          resolved_at?: string | null
          status?: string
          subject?: string
          ticket_number?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      system_alerts: {
        Row: {
          alert_type: string
          created_at: string
          id: string
          message: string
          metadata: Json
          read: boolean
          resolved: boolean
          resolved_at: string | null
          severity: string
          title: string
        }
        Insert: {
          alert_type: string
          created_at?: string
          id?: string
          message: string
          metadata?: Json
          read?: boolean
          resolved?: boolean
          resolved_at?: string | null
          severity?: string
          title: string
        }
        Update: {
          alert_type?: string
          created_at?: string
          id?: string
          message?: string
          metadata?: Json
          read?: boolean
          resolved?: boolean
          resolved_at?: string | null
          severity?: string
          title?: string
        }
        Relationships: []
      }
      system_config: {
        Row: {
          base_batch_delay_ms: number | null
          base_video_delay_ms: number | null
          created_at: string | null
          default_content_priority: number | null
          enable_auto_monitoring: boolean | null
          enable_manual_delay_override: boolean | null
          extra_delay_per_5_videos_ms: number | null
          id: string
          last_global_check: string | null
          load_based_delay_cap_ms: number | null
          max_concurrent_processing: number | null
          monitoring_interval_hours: number | null
          progressive_batch_delay_ms: number | null
          updated_at: string | null
        }
        Insert: {
          base_batch_delay_ms?: number | null
          base_video_delay_ms?: number | null
          created_at?: string | null
          default_content_priority?: number | null
          enable_auto_monitoring?: boolean | null
          enable_manual_delay_override?: boolean | null
          extra_delay_per_5_videos_ms?: number | null
          id?: string
          last_global_check?: string | null
          load_based_delay_cap_ms?: number | null
          max_concurrent_processing?: number | null
          monitoring_interval_hours?: number | null
          progressive_batch_delay_ms?: number | null
          updated_at?: string | null
        }
        Update: {
          base_batch_delay_ms?: number | null
          base_video_delay_ms?: number | null
          created_at?: string | null
          default_content_priority?: number | null
          enable_auto_monitoring?: boolean | null
          enable_manual_delay_override?: boolean | null
          extra_delay_per_5_videos_ms?: number | null
          id?: string
          last_global_check?: string | null
          load_based_delay_cap_ms?: number | null
          max_concurrent_processing?: number | null
          monitoring_interval_hours?: number | null
          progressive_batch_delay_ms?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      system_controls: {
        Row: {
          description: string | null
          id: string
          setting_key: string
          setting_value: Json
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          description?: string | null
          id?: string
          setting_key: string
          setting_value: Json
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          description?: string | null
          id?: string
          setting_key?: string
          setting_value?: Json
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      system_health_checks: {
        Row: {
          check_type: string
          created_at: string | null
          details: Json | null
          error_message: string | null
          id: string
          next_check_at: string | null
          status: string
        }
        Insert: {
          check_type: string
          created_at?: string | null
          details?: Json | null
          error_message?: string | null
          id?: string
          next_check_at?: string | null
          status?: string
        }
        Update: {
          check_type?: string
          created_at?: string | null
          details?: Json | null
          error_message?: string | null
          id?: string
          next_check_at?: string | null
          status?: string
        }
        Relationships: []
      }
      system_logs: {
        Row: {
          action: string
          client_id: string | null
          created_at: string | null
          id: string
          message: string | null
          metadata: Json | null
          status: string
        }
        Insert: {
          action: string
          client_id?: string | null
          created_at?: string | null
          id?: string
          message?: string | null
          metadata?: Json | null
          status: string
        }
        Update: {
          action?: string
          client_id?: string | null
          created_at?: string | null
          id?: string
          message?: string | null
          metadata?: Json | null
          status?: string
        }
        Relationships: []
      }
      token_transactions: {
        Row: {
          admin_note: string | null
          admin_user_id: string | null
          amount: number
          balance_after: number
          created_at: string | null
          customer_id: string | null
          description: string | null
          id: string
          metadata: Json | null
          reason: string | null
          transaction_type: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          admin_note?: string | null
          admin_user_id?: string | null
          amount: number
          balance_after: number
          created_at?: string | null
          customer_id?: string | null
          description?: string | null
          id?: string
          metadata?: Json | null
          reason?: string | null
          transaction_type: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          admin_note?: string | null
          admin_user_id?: string | null
          amount?: number
          balance_after?: number
          created_at?: string | null
          customer_id?: string | null
          description?: string | null
          id?: string
          metadata?: Json | null
          reason?: string | null
          transaction_type?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "token_transactions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount: number
          apple_pay_transaction_id: string | null
          created_at: string | null
          currency: string
          id: number
          payment_method: string | null
          plan_name: string | null
          status: string
          stripe_payment_intent_id: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          amount: number
          apple_pay_transaction_id?: string | null
          created_at?: string | null
          currency?: string
          id?: never
          payment_method?: string | null
          plan_name?: string | null
          status?: string
          stripe_payment_intent_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          amount?: number
          apple_pay_transaction_id?: string | null
          created_at?: string | null
          currency?: string
          id?: never
          payment_method?: string | null
          plan_name?: string | null
          status?: string
          stripe_payment_intent_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_api_keys_backup: {
        Row: {
          api_key: string | null
          api_name: string | null
          api_provider: string | null
          created_at: string | null
          daily_limit: number | null
          daily_usage: number | null
          error_count: number | null
          id: string | null
          is_active: boolean | null
          last_error: string | null
          last_used_at: string | null
          metadata: Json | null
          monthly_limit: number | null
          monthly_usage: number | null
          quota_reset_at: string | null
          response_time_ms: number | null
          status: string | null
          updated_at: string | null
          usage_count: number | null
          user_id: string | null
        }
        Insert: {
          api_key?: string | null
          api_name?: string | null
          api_provider?: string | null
          created_at?: string | null
          daily_limit?: number | null
          daily_usage?: number | null
          error_count?: number | null
          id?: string | null
          is_active?: boolean | null
          last_error?: string | null
          last_used_at?: string | null
          metadata?: Json | null
          monthly_limit?: number | null
          monthly_usage?: number | null
          quota_reset_at?: string | null
          response_time_ms?: number | null
          status?: string | null
          updated_at?: string | null
          usage_count?: number | null
          user_id?: string | null
        }
        Update: {
          api_key?: string | null
          api_name?: string | null
          api_provider?: string | null
          created_at?: string | null
          daily_limit?: number | null
          daily_usage?: number | null
          error_count?: number | null
          id?: string | null
          is_active?: boolean | null
          last_error?: string | null
          last_used_at?: string | null
          metadata?: Json | null
          monthly_limit?: number | null
          monthly_usage?: number | null
          quota_reset_at?: string | null
          response_time_ms?: number | null
          status?: string | null
          updated_at?: string | null
          usage_count?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_banner_settings: {
        Row: {
          accent_color: string | null
          accent_color_custom: boolean | null
          ai_service_settings: Json | null
          avoid_elements: string[] | null
          banner_style: string | null
          brand_color_usage: string | null
          business_industry: string | null
          business_industry_custom: boolean | null
          color_intensity: string | null
          complexity_level: string | null
          created_at: string | null
          customer_id: string
          default_ai_service: string | null
          design_style: string | null
          design_style_custom: boolean | null
          id: string
          image_quality_level: string | null
          inspiration_keywords: string[] | null
          preferred_elements: string[] | null
          primary_brand_color: string | null
          primary_color_custom: boolean | null
          secondary_brand_color: string | null
          secondary_color_custom: boolean | null
          updated_at: string | null
          user_id: string
          visual_elements: string[] | null
          visual_mood: string | null
          visual_mood_custom: boolean | null
        }
        Insert: {
          accent_color?: string | null
          accent_color_custom?: boolean | null
          ai_service_settings?: Json | null
          avoid_elements?: string[] | null
          banner_style?: string | null
          brand_color_usage?: string | null
          business_industry?: string | null
          business_industry_custom?: boolean | null
          color_intensity?: string | null
          complexity_level?: string | null
          created_at?: string | null
          customer_id: string
          default_ai_service?: string | null
          design_style?: string | null
          design_style_custom?: boolean | null
          id?: string
          image_quality_level?: string | null
          inspiration_keywords?: string[] | null
          preferred_elements?: string[] | null
          primary_brand_color?: string | null
          primary_color_custom?: boolean | null
          secondary_brand_color?: string | null
          secondary_color_custom?: boolean | null
          updated_at?: string | null
          user_id: string
          visual_elements?: string[] | null
          visual_mood?: string | null
          visual_mood_custom?: boolean | null
        }
        Update: {
          accent_color?: string | null
          accent_color_custom?: boolean | null
          ai_service_settings?: Json | null
          avoid_elements?: string[] | null
          banner_style?: string | null
          brand_color_usage?: string | null
          business_industry?: string | null
          business_industry_custom?: boolean | null
          color_intensity?: string | null
          complexity_level?: string | null
          created_at?: string | null
          customer_id?: string
          default_ai_service?: string | null
          design_style?: string | null
          design_style_custom?: boolean | null
          id?: string
          image_quality_level?: string | null
          inspiration_keywords?: string[] | null
          preferred_elements?: string[] | null
          primary_brand_color?: string | null
          primary_color_custom?: boolean | null
          secondary_brand_color?: string | null
          secondary_color_custom?: boolean | null
          updated_at?: string | null
          user_id?: string
          visual_elements?: string[] | null
          visual_mood?: string | null
          visual_mood_custom?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "user_banner_settings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      user_fingerprints: {
        Row: {
          created_at: string
          fingerprint_hash: string
          id: string
          ip_address: unknown | null
          language: string | null
          screen_resolution: string | null
          timezone: string | null
          user_agent: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          fingerprint_hash: string
          id?: string
          ip_address?: unknown | null
          language?: string | null
          screen_resolution?: string | null
          timezone?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          fingerprint_hash?: string
          id?: string
          ip_address?: unknown | null
          language?: string | null
          screen_resolution?: string | null
          timezone?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_generation_stats: {
        Row: {
          cost_incurred_usd: number | null
          created_at: string | null
          generation_date: string
          generation_hour: number
          id: string
          last_generation_at: string | null
          previews_generated: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          cost_incurred_usd?: number | null
          created_at?: string | null
          generation_date?: string
          generation_hour?: number
          id?: string
          last_generation_at?: string | null
          previews_generated?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          cost_incurred_usd?: number | null
          created_at?: string | null
          generation_date?: string
          generation_hour?: number
          id?: string
          last_generation_at?: string | null
          previews_generated?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_limit_overrides: {
        Row: {
          block_reason: string | null
          cooldown_minutes: number | null
          cost_threshold_usd: number | null
          created_at: string | null
          created_by: string | null
          daily_preview_limit: number | null
          expires_at: string | null
          hourly_preview_limit: number | null
          id: string
          is_blocked: boolean | null
          monthly_preview_limit: number | null
          template_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          block_reason?: string | null
          cooldown_minutes?: number | null
          cost_threshold_usd?: number | null
          created_at?: string | null
          created_by?: string | null
          daily_preview_limit?: number | null
          expires_at?: string | null
          hourly_preview_limit?: number | null
          id?: string
          is_blocked?: boolean | null
          monthly_preview_limit?: number | null
          template_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          block_reason?: string | null
          cooldown_minutes?: number | null
          cost_threshold_usd?: number | null
          created_at?: string | null
          created_by?: string | null
          daily_preview_limit?: number | null
          expires_at?: string | null
          hourly_preview_limit?: number | null
          id?: string
          is_blocked?: boolean | null
          monthly_preview_limit?: number | null
          template_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_limit_overrides_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "limit_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      user_plan_overrides: {
        Row: {
          articles_per_month_override: number | null
          created_at: string
          id: string
          max_channels_override: number | null
          plan_id: string
          scan_frequency_override: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          articles_per_month_override?: number | null
          created_at?: string
          id?: string
          max_channels_override?: number | null
          plan_id: string
          scan_frequency_override?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          articles_per_month_override?: number | null
          created_at?: string
          id?: string
          max_channels_override?: number | null
          plan_id?: string
          scan_frequency_override?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_plan_overrides_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "billing_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      user_privileges: {
        Row: {
          created_at: string | null
          expires_at: string | null
          granted_at: string | null
          granted_by: string | null
          id: string
          is_active: boolean | null
          notes: string | null
          privilege: Database["public"]["Enums"]["user_privilege"]
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          expires_at?: string | null
          granted_at?: string | null
          granted_by?: string | null
          id?: string
          is_active?: boolean | null
          notes?: string | null
          privilege: Database["public"]["Enums"]["user_privilege"]
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          expires_at?: string | null
          granted_at?: string | null
          granted_by?: string | null
          id?: string
          is_active?: boolean | null
          notes?: string | null
          privilege?: Database["public"]["Enums"]["user_privilege"]
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_prompt_overrides: {
        Row: {
          created_at: string
          custom_prompt_content: string
          customer_id: string
          id: string
          is_active: boolean
          metadata: Json | null
          prompt_name: string
          prompt_type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          custom_prompt_content: string
          customer_id: string
          id?: string
          is_active?: boolean
          metadata?: Json | null
          prompt_name: string
          prompt_type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          custom_prompt_content?: string
          customer_id?: string
          id?: string
          is_active?: boolean
          metadata?: Json | null
          prompt_name?: string
          prompt_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_prompts: {
        Row: {
          custom_prompt: string | null
          strategy_settings: Json | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          custom_prompt?: string | null
          strategy_settings?: Json | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          custom_prompt?: string | null
          strategy_settings?: Json | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      websites: {
        Row: {
          created_at: string
          id: string
          url: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          url: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          url?: string
          user_id?: string
        }
        Relationships: []
      }
      youtube_api_keys: {
        Row: {
          api_key: string
          created_at: string | null
          daily_quota_limit: number | null
          daily_quota_used: number | null
          error_count: number | null
          id: string
          is_fallback: boolean | null
          last_checked_at: string | null
          last_error: string | null
          last_error_at: string | null
          last_rotation_at: string | null
          last_used_at: string | null
          notes: string | null
          priority: number | null
          provider: string
          quota_exceeded: boolean | null
          request_count: number | null
          rotation_position: number | null
          rotation_status: string | null
          source_module: string | null
          status: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          api_key: string
          created_at?: string | null
          daily_quota_limit?: number | null
          daily_quota_used?: number | null
          error_count?: number | null
          id?: string
          is_fallback?: boolean | null
          last_checked_at?: string | null
          last_error?: string | null
          last_error_at?: string | null
          last_rotation_at?: string | null
          last_used_at?: string | null
          notes?: string | null
          priority?: number | null
          provider: string
          quota_exceeded?: boolean | null
          request_count?: number | null
          rotation_position?: number | null
          rotation_status?: string | null
          source_module?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          api_key?: string
          created_at?: string | null
          daily_quota_limit?: number | null
          daily_quota_used?: number | null
          error_count?: number | null
          id?: string
          is_fallback?: boolean | null
          last_checked_at?: string | null
          last_error?: string | null
          last_error_at?: string | null
          last_rotation_at?: string | null
          last_used_at?: string | null
          notes?: string | null
          priority?: number | null
          provider?: string
          quota_exceeded?: boolean | null
          request_count?: number | null
          rotation_position?: number | null
          rotation_status?: string | null
          source_module?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      youtube_channels: {
        Row: {
          active_status: boolean | null
          airtable_record_id: string | null
          articles_generated: number | null
          avatar_extracted_at: string | null
          avatar_url: string | null
          channel_description: string | null
          channel_id: string
          channel_name: string
          channel_title: string | null
          channel_url: string
          created_at: string | null
          customer_id: string
          id: string
          is_active: boolean | null
          last_checked_at: string | null
          last_error_alert_sent_at: string | null
          last_monitoring_error: string | null
          last_scan_at: string | null
          last_video_processed: string | null
          min_views_threshold: number | null
          monitoring_enabled: boolean | null
          monitoring_status: string | null
          next_retry_at: string | null
          next_scan_at: string | null
          processing_priority: number | null
          retry_attempts: number | null
          subscriber_count: number | null
          updated_at: string | null
          user_id: string | null
          video_count: number | null
        }
        Insert: {
          active_status?: boolean | null
          airtable_record_id?: string | null
          articles_generated?: number | null
          avatar_extracted_at?: string | null
          avatar_url?: string | null
          channel_description?: string | null
          channel_id: string
          channel_name: string
          channel_title?: string | null
          channel_url: string
          created_at?: string | null
          customer_id: string
          id?: string
          is_active?: boolean | null
          last_checked_at?: string | null
          last_error_alert_sent_at?: string | null
          last_monitoring_error?: string | null
          last_scan_at?: string | null
          last_video_processed?: string | null
          min_views_threshold?: number | null
          monitoring_enabled?: boolean | null
          monitoring_status?: string | null
          next_retry_at?: string | null
          next_scan_at?: string | null
          processing_priority?: number | null
          retry_attempts?: number | null
          subscriber_count?: number | null
          updated_at?: string | null
          user_id?: string | null
          video_count?: number | null
        }
        Update: {
          active_status?: boolean | null
          airtable_record_id?: string | null
          articles_generated?: number | null
          avatar_extracted_at?: string | null
          avatar_url?: string | null
          channel_description?: string | null
          channel_id?: string
          channel_name?: string
          channel_title?: string | null
          channel_url?: string
          created_at?: string | null
          customer_id?: string
          id?: string
          is_active?: boolean | null
          last_checked_at?: string | null
          last_error_alert_sent_at?: string | null
          last_monitoring_error?: string | null
          last_scan_at?: string | null
          last_video_processed?: string | null
          min_views_threshold?: number | null
          monitoring_enabled?: boolean | null
          monitoring_status?: string | null
          next_retry_at?: string | null
          next_scan_at?: string | null
          processing_priority?: number | null
          retry_attempts?: number | null
          subscriber_count?: number | null
          updated_at?: string | null
          user_id?: string | null
          video_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_youtube_channels_customer"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "youtube_channels_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      youtube_duration_settings: {
        Row: {
          created_at: string
          exclude_shorts: boolean
          id: string
          max_duration_seconds: number
          min_duration_seconds: number
          shorts_max_duration_seconds: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          exclude_shorts?: boolean
          id?: string
          max_duration_seconds?: number
          min_duration_seconds?: number
          shorts_max_duration_seconds?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          exclude_shorts?: boolean
          id?: string
          max_duration_seconds?: number
          min_duration_seconds?: number
          shorts_max_duration_seconds?: number
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_api_key_safely: {
        Args: { p_api_key: string; p_provider: string; p_daily_limit?: number }
        Returns: string
      }
      approve_and_generate_article: {
        Args: { preview_id: string }
        Returns: Json
      }
      approve_and_generate_article_safe: {
        Args: { preview_id: string }
        Returns: Json
      }
      approve_preview_directly: {
        Args: { p_preview_id: string }
        Returns: Json
      }
      approve_preview_directly_v2: {
        Args: { p_preview_id: string }
        Returns: Json
      }
      approve_preview_safely: {
        Args:
          | { p_preview_id: string; p_user_id?: string; p_customer_id?: string }
          | { preview_id: string }
        Returns: Json
      }
      approve_preview_standalone: {
        Args: { p_preview_id: string }
        Returns: Json
      }
      approve_preview_unified: {
        Args: {
          p_preview_id: string
          p_customer_id: string
          p_user_id: string
          p_force_regenerate?: boolean
          p_priority?: string
        }
        Returns: Json
      }
      auto_fix_stuck_processing: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      bypass_approve_preview: {
        Args: { preview_id: string }
        Returns: Json
      }
      bytea_to_text: {
        Args: { data: string }
        Returns: string
      }
      calculate_business_priority_score: {
        Args: {
          p_customer_plan: string
          p_customer_ltv: number
          p_urgency_level: string
          p_created_at: string
          p_customer_id?: string
        }
        Returns: number
      }
      calculate_next_publish_date: {
        Args: { customer_id: string; reference_date?: string }
        Returns: string
      }
      calculate_next_retry_time: {
        Args: { attempt_count: number }
        Returns: unknown
      }
      check_daily_preview_limit: {
        Args: { p_user_id: string }
        Returns: {
          can_preview: boolean
          previews_used: number
          previews_limit: number
          reset_time: string
        }[]
      }
      check_queue_health: {
        Args: Record<PropertyKey, never>
        Returns: {
          total_queued: number
          pending_count: number
          generating_count: number
          failed_count: number
          oldest_queued: string
          newest_queued: string
        }[]
      }
      check_rate_limit: {
        Args: {
          p_user_id: string
          p_ip_address: unknown
          p_operation: string
          p_limit: number
          p_window_minutes: number
        }
        Returns: boolean
      }
      check_security_health: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      check_user_generation_limits: {
        Args: { p_user_id: string }
        Returns: Record<string, unknown>
      }
      cleanup_old_processing_events: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      cleanup_old_rejected_content: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      cleanup_old_transcripts: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      debug_approve_preview: {
        Args: { preview_id: string }
        Returns: Json
      }
      debug_channel_video_data: {
        Args: { p_channel_id: string; p_user_id: string; p_days?: number }
        Returns: Json
      }
      decrypt_sensitive_data: {
        Args: { encrypted_data: string }
        Returns: string
      }
      emergency_fix_stuck_articles: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      emergency_trigger_processing: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      encrypt_existing_wordpress_passwords: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      encrypt_sensitive_data: {
        Args: { data_to_encrypt: string }
        Returns: string
      }
      encrypt_wordpress_credentials: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      explicit_approve_preview: {
        Args: { preview_id: string }
        Returns: Json
      }
      extract_youtube_transcript_at_preview: {
        Args: { p_video_id: string; p_user_id?: string }
        Returns: Json
      }
      fix_article_workflow_progression: {
        Args: Record<PropertyKey, never>
        Returns: {
          action_taken: string
          article_count: number
          details: Json
        }[]
      }
      generate_ticket_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_accurate_video_count: {
        Args: { p_channel_id: string; p_user_id: string; p_days?: number }
        Returns: Json
      }
      get_active_cron_jobs: {
        Args: Record<PropertyKey, never>
        Returns: {
          jobid: number
          schedule: string
          command: string
          jobname: string
          active: boolean
        }[]
      }
      get_article_featured_image: {
        Args: { article_uuid: string }
        Returns: string
      }
      get_article_with_video_data: {
        Args: { p_article_id: string }
        Returns: Json
      }
      get_channel_video_stats: {
        Args: { p_channel_id: string; p_user_id: string; p_days?: number }
        Returns: Json
      }
      get_processing_events_by_user_id: {
        Args: { p_user_id: string }
        Returns: {
          id: string
          article_id: string
          user_id: string
          customer_id: string
          event_type: string
          status: string
          created_at: string
          updated_at: string
        }[]
      }
      get_simple_video_count: {
        Args: { p_channel_id: string; p_user_id: string; p_days?: number }
        Returns: Json
      }
      get_stuck_article_cron_jobs: {
        Args: Record<PropertyKey, never>
        Returns: {
          job_name: string
          schedule: string
          description: string
          is_active: boolean
        }[]
      }
      get_transcript_for_article_generation: {
        Args: { p_video_id: string; p_user_id?: string }
        Returns: string
      }
      get_user_effective_limits: {
        Args: { p_user_id: string }
        Returns: {
          max_channels: number
          max_articles_per_month: number
          scan_frequency_minutes: number
          plan_name: string
        }[]
      }
      get_user_privileges: {
        Args: { p_user_id: string }
        Returns: {
          privilege_name: string
          granted_at: string
          expires_at: string
        }[]
      }
      get_user_token_stats: {
        Args: { p_user_id: string }
        Returns: {
          current_balance: number
          monthly_usage: number
          monthly_limit: number
          total_purchased: number
          total_used: number
          banners_generated: number
          articles_generated: number
        }[]
      }
      get_video_count_with_fallback: {
        Args: { p_channel_id: string; p_user_id: string; p_days?: number }
        Returns: Json
      }
      get_video_info_for_banner: {
        Args: { p_banner_id: string }
        Returns: {
          video_id: string
          video_title: string
          video_url: string
          article_title: string
        }[]
      }
      get_video_transcript: {
        Args: { p_video_id: string; p_user_id?: string }
        Returns: string
      }
      get_wordpress_credentials: {
        Args: { p_customer_id: string; p_user_id: string }
        Returns: {
          wordpress_url: string
          wordpress_username: string
          wordpress_password: string
        }[]
      }
      handle_monitoring_failure: {
        Args: {
          p_channel_id: string
          p_customer_id: string
          p_error_message: string
        }
        Returns: undefined
      }
      handle_monitoring_success: {
        Args: { p_channel_id: string; p_customer_id: string }
        Returns: undefined
      }
      http: {
        Args: { request: Database["public"]["CompositeTypes"]["http_request"] }
        Returns: Database["public"]["CompositeTypes"]["http_response"]
      }
      http_delete: {
        Args:
          | { uri: string }
          | { uri: string; content: string; content_type: string }
        Returns: Database["public"]["CompositeTypes"]["http_response"]
      }
      http_get: {
        Args: { uri: string } | { uri: string; data: Json }
        Returns: Database["public"]["CompositeTypes"]["http_response"]
      }
      http_head: {
        Args: { uri: string }
        Returns: Database["public"]["CompositeTypes"]["http_response"]
      }
      http_header: {
        Args: { field: string; value: string }
        Returns: Database["public"]["CompositeTypes"]["http_header"]
      }
      http_list_curlopt: {
        Args: Record<PropertyKey, never>
        Returns: {
          curlopt: string
          value: string
        }[]
      }
      http_patch: {
        Args: { uri: string; content: string; content_type: string }
        Returns: Database["public"]["CompositeTypes"]["http_response"]
      }
      http_post: {
        Args:
          | { uri: string; content: string; content_type: string }
          | { uri: string; data: Json }
        Returns: Database["public"]["CompositeTypes"]["http_response"]
      }
      http_put: {
        Args: { uri: string; content: string; content_type: string }
        Returns: Database["public"]["CompositeTypes"]["http_response"]
      }
      http_reset_curlopt: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      http_set_curlopt: {
        Args: { curlopt: string; value: string }
        Returns: boolean
      }
      increment_api_request_count: {
        Args: { key_id: string; increment_amount?: number }
        Returns: undefined
      }
      increment_error_count: {
        Args: { key_id: string; error_msg: string }
        Returns: undefined
      }
      increment_preview_usage: {
        Args: { p_user_id: string; p_customer_id: string }
        Returns: boolean
      }
      increment_quota_used: {
        Args: { key_id: string; quota_amount: number }
        Returns: undefined
      }
      insert_processing_event_safe: {
        Args: {
          p_article_id: string
          p_customer_id: string
          p_event_type: string
          p_progress_percentage?: number
        }
        Returns: Json
      }
      is_owner: {
        Args: { user_id?: string }
        Returns: boolean
      }
      log_audit_action: {
        Args: {
          p_action: string
          p_table_name?: string
          p_record_id?: string
          p_old_values?: Json
          p_new_values?: Json
        }
        Returns: undefined
      }
      log_security_event: {
        Args: {
          p_event_type: string
          p_severity?: string
          p_event_data?: Json
          p_user_id?: string
          p_ip_address?: unknown
        }
        Returns: undefined
      }
      manual_approve_preview: {
        Args: { preview_id: string }
        Returns: Json
      }
      mark_transcript_as_used: {
        Args: { p_video_id: string; p_user_id?: string }
        Returns: boolean
      }
      move_completed_articles_to_final_approval: {
        Args: Record<PropertyKey, never>
        Returns: {
          moved_count: number
          article_ids: string[]
        }[]
      }
      process_payment: {
        Args: { user_id: string; amount: number }
        Returns: undefined
      }
      process_stuck_articles_batch: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      remove_channel_complete: {
        Args: {
          p_channel_id: string
          p_channel_name: string
          p_channel_url: string
          p_user_id: string
        }
        Returns: Json
      }
      reset_daily_api_usage: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      reset_monthly_api_usage: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      reset_stuck_articles: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      rotate_api_key_safely: {
        Args: { p_key_id: string; p_new_key: string }
        Returns: boolean
      }
      run_security_audit: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      run_security_health_check: {
        Args: Record<PropertyKey, never>
        Returns: {
          check_name: string
          status: string
          details: Json
          severity: string
        }[]
      }
      schedule_transcript_cleanup: {
        Args: { p_video_id: string; p_cleanup_delay_hours?: number }
        Returns: boolean
      }
      set_featured_banner: {
        Args: { article_uuid: string; banner_uuid: string }
        Returns: boolean
      }
      should_send_error_alert: {
        Args: { p_channel_id: string; p_customer_id: string }
        Returns: boolean
      }
      test_customers_access: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      test_edge_function_health: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      test_http_call: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      text_to_bytea: {
        Args: { data: string }
        Returns: string
      }
      trigger_article_generation_directly: {
        Args: { p_article_id: string }
        Returns: Json
      }
      trigger_article_generation_dual: {
        Args: {
          p_article_id: string
          p_user_id?: string
          p_customer_id?: string
        }
        Returns: Json
      }
      trigger_awaiting_approval: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      trigger_generating_full_article: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      trigger_new_suggestions: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      trigger_new_suggestions_processing: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      trigger_queue_processing: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      trigger_queued_generation: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      update_queue_positions: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      update_system_health_check: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      update_video_transcript: {
        Args: { p_video_id: string; p_transcript: string; p_user_id: string }
        Returns: boolean
      }
      urlencode: {
        Args: { data: Json } | { string: string } | { string: string }
        Returns: string
      }
      user_has_privilege: {
        Args: {
          p_user_id: string
          p_privilege: Database["public"]["Enums"]["user_privilege"]
        }
        Returns: boolean
      }
      validate_api_key_format: {
        Args: { p_api_key: string; p_provider: string }
        Returns: boolean
      }
      validate_article_preview_consistency: {
        Args: Record<PropertyKey, never>
        Returns: {
          preview_id: string
          article_id: string
          video_id_match: boolean
          channel_match: boolean
          status_issue: string
        }[]
      }
      validate_owner_access: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
    }
    Enums: {
      api_key_status: "active" | "rate_limited" | "invalid" | "disabled"
      api_provider_type:
        | "openai"
        | "youtube"
        | "anthropic"
        | "claude"
        | "dalle"
        | "resend"
        | "gemini"
        | "deepseek"
        | "xai"
        | "eleven_labs"
        | "huggingface"
        | "perplexity"
        | "youtube_premium"
        | "youtube_personal"
        | "youtube_business"
      content_status:
        | "draft"
        | "pending"
        | "approved"
        | "rejected"
        | "generating"
        | "completed"
        | "published"
        | "failed"
      customer_plan: "free" | "premium" | "ltd"
      job_priority: "low" | "normal" | "high" | "critical"
      job_status:
        | "pending"
        | "running"
        | "completed"
        | "failed"
        | "cancelled"
        | "scheduled"
      platform_type: "google_business_profile" | "facebook" | "yelp"
      review_rating: "ONE" | "TWO" | "THREE" | "FOUR" | "FIVE"
      user_privilege:
        | "admin_full_access"
        | "view_all_users"
        | "manage_users"
        | "delete_users"
        | "view_content"
        | "manage_content"
        | "delete_content"
        | "view_analytics"
        | "manage_system_settings"
        | "manage_api_keys"
        | "view_audit_logs"
        | "manage_developers"
        | "view_financial_data"
        | "manage_notifications"
    }
    CompositeTypes: {
      http_header: {
        field: string | null
        value: string | null
      }
      http_request: {
        method: unknown | null
        uri: string | null
        headers: Database["public"]["CompositeTypes"]["http_header"][] | null
        content_type: string | null
        content: string | null
      }
      http_response: {
        status: number | null
        content_type: string | null
        headers: Database["public"]["CompositeTypes"]["http_header"][] | null
        content: string | null
      }
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      api_key_status: ["active", "rate_limited", "invalid", "disabled"],
      api_provider_type: [
        "openai",
        "youtube",
        "anthropic",
        "claude",
        "dalle",
        "resend",
        "gemini",
        "deepseek",
        "xai",
        "eleven_labs",
        "huggingface",
        "perplexity",
        "youtube_premium",
        "youtube_personal",
        "youtube_business",
      ],
      content_status: [
        "draft",
        "pending",
        "approved",
        "rejected",
        "generating",
        "completed",
        "published",
        "failed",
      ],
      customer_plan: ["free", "premium", "ltd"],
      job_priority: ["low", "normal", "high", "critical"],
      job_status: [
        "pending",
        "running",
        "completed",
        "failed",
        "cancelled",
        "scheduled",
      ],
      platform_type: ["google_business_profile", "facebook", "yelp"],
      review_rating: ["ONE", "TWO", "THREE", "FOUR", "FIVE"],
      user_privilege: [
        "admin_full_access",
        "view_all_users",
        "manage_users",
        "delete_users",
        "view_content",
        "manage_content",
        "delete_content",
        "view_analytics",
        "manage_system_settings",
        "manage_api_keys",
        "view_audit_logs",
        "manage_developers",
        "view_financial_data",
        "manage_notifications",
      ],
    },
  },
} as const
