export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          operationName?: string
          query?: string
          variables?: Json
          extensions?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      customers: {
        Row: {
          activepieces_workflow_id: string | null
          airtable_table_id: string | null
          audience_aspirations: string | null
          audience_challenges: string[] | null
          auto_enhance: boolean | null
          automation_status: string | null
          brand_settings: Json | null
          company: string | null
          created_at: string | null
          email: string
          full_name: string
          id: string
          plan: string | null
          publishing_mode: string | null
          strategy_settings: Json | null
          updated_at: string | null
          user_id: string | null
          website_analysis_data: Json | null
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
          auto_enhance?: boolean | null
          automation_status?: string | null
          brand_settings?: Json | null
          company?: string | null
          created_at?: string | null
          email: string
          full_name: string
          id?: string
          plan?: string | null
          publishing_mode?: string | null
          strategy_settings?: Json | null
          updated_at?: string | null
          user_id?: string | null
          website_analysis_data?: Json | null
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
          auto_enhance?: boolean | null
          automation_status?: string | null
          brand_settings?: Json | null
          company?: string | null
          created_at?: string | null
          email?: string
          full_name?: string
          id?: string
          plan?: string | null
          publishing_mode?: string | null
          strategy_settings?: Json | null
          updated_at?: string | null
          user_id?: string | null
          website_analysis_data?: Json | null
          wordpress_default_category?: string | null
          wordpress_password?: string | null
          wordpress_url?: string | null
          wordpress_username?: string | null
          youtube_api_key?: string | null
        }
        Relationships: []
      }
      owner_config: {
        Row: {
          activepieces_api_key: string | null
          activepieces_workspace_id: string | null
          claude_api_key: string | null
          created_at: string | null
          global_settings: Json | null
          id: string
          openai_api_key: string | null
          owner_user_id: string | null
          system_status: string | null
          updated_at: string | null
        }
        Insert: {
          activepieces_api_key?: string | null
          activepieces_workspace_id?: string | null
          claude_api_key?: string | null
          created_at?: string | null
          global_settings?: Json | null
          id?: string
          openai_api_key?: string | null
          owner_user_id?: string | null
          system_status?: string | null
          updated_at?: string | null
        }
        Update: {
          activepieces_api_key?: string | null
          activepieces_workspace_id?: string | null
          claude_api_key?: string | null
          created_at?: string | null
          global_settings?: Json | null
          id?: string
          openai_api_key?: string | null
          owner_user_id?: string | null
          system_status?: string | null
          updated_at?: string | null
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
          is_active: boolean | null
          last_used_at: string | null
          updated_at: string | null
        }
        Insert: {
          api_key: string
          created_at?: string | null
          daily_quota_limit?: number | null
          daily_quota_used?: number | null
          error_count?: number | null
          id?: string
          is_active?: boolean | null
          last_used_at?: string | null
          updated_at?: string | null
        }
        Update: {
          api_key?: string
          created_at?: string | null
          daily_quota_limit?: number | null
          daily_quota_used?: number | null
          error_count?: number | null
          id?: string
          is_active?: boolean | null
          last_used_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      youtube_channels: {
        Row: {
          active_status: boolean | null
          avatar_url: string | null
          channel_id: string
          channel_name: string
          channel_url: string | null
          created_at: string | null
          customer_id: string | null
          id: string
          last_checked_at: string | null
          last_video_processed: string | null
          min_views_threshold: number | null
          monitoring_enabled: boolean | null
          processing_priority: number | null
          subscriber_count: number | null
          updated_at: string | null
          video_count: number | null
          view_count: number | null
        }
        Insert: {
          active_status?: boolean | null
          avatar_url?: string | null
          channel_id: string
          channel_name: string
          channel_url?: string | null
          created_at?: string | null
          customer_id?: string | null
          id?: string
          last_checked_at?: string | null
          last_video_processed?: string | null
          min_views_threshold?: number | null
          monitoring_enabled?: boolean | null
          processing_priority?: number | null
          subscriber_count?: number | null
          updated_at?: string | null
          video_count?: number | null
          view_count?: number | null
        }
        Update: {
          active_status?: boolean | null
          avatar_url?: string | null
          channel_id?: string
          channel_name?: string
          channel_url?: string | null
          created_at?: string | null
          customer_id?: string | null
          id?: string
          last_checked_at?: string | null
          last_video_processed?: string | null
          min_views_threshold?: number | null
          monitoring_enabled?: boolean | null
          processing_priority?: number | null
          subscriber_count?: number | null
          updated_at?: string | null
          video_count?: number | null
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "youtube_channels_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const

