export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      articles: {
        Row: {
          analytics_data: Json | null
          channel_name: string | null
          content: string | null
          created_at: string | null
          customer_id: string
          excerpt: string | null
          featured_image_url: string | null
          id: string
          published_at: string | null
          source_channel_id: string | null
          status: string | null
          title: string
          video_id: string | null
          wordpress_post_id: number | null
        }
        Insert: {
          analytics_data?: Json | null
          channel_name?: string | null
          content?: string | null
          created_at?: string | null
          customer_id: string
          excerpt?: string | null
          featured_image_url?: string | null
          id?: string
          published_at?: string | null
          source_channel_id?: string | null
          status?: string | null
          title: string
          video_id?: string | null
          wordpress_post_id?: number | null
        }
        Update: {
          analytics_data?: Json | null
          channel_name?: string | null
          content?: string | null
          created_at?: string | null
          customer_id?: string
          excerpt?: string | null
          featured_image_url?: string | null
          id?: string
          published_at?: string | null
          source_channel_id?: string | null
          status?: string | null
          title?: string
          video_id?: string | null
          wordpress_post_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "articles_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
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
      customers: {
        Row: {
          activepieces_workflow_id: string | null
          airtable_table_id: string | null
          automation_status: string | null
          brand_settings: Json | null
          company: string | null
          created_at: string | null
          email: string
          full_name: string
          id: string
          publishing_mode: string | null
          strategy_settings: Json | null
          updated_at: string | null
          user_id: string
          wordpress_default_category: string | null
          wordpress_password: string | null
          wordpress_url: string | null
          wordpress_username: string | null
        }
        Insert: {
          activepieces_workflow_id?: string | null
          airtable_table_id?: string | null
          automation_status?: string | null
          brand_settings?: Json | null
          company?: string | null
          created_at?: string | null
          email: string
          full_name: string
          id?: string
          publishing_mode?: string | null
          strategy_settings?: Json | null
          updated_at?: string | null
          user_id: string
          wordpress_default_category?: string | null
          wordpress_password?: string | null
          wordpress_url?: string | null
          wordpress_username?: string | null
        }
        Update: {
          activepieces_workflow_id?: string | null
          airtable_table_id?: string | null
          automation_status?: string | null
          brand_settings?: Json | null
          company?: string | null
          created_at?: string | null
          email?: string
          full_name?: string
          id?: string
          publishing_mode?: string | null
          strategy_settings?: Json | null
          updated_at?: string | null
          user_id?: string
          wordpress_default_category?: string | null
          wordpress_password?: string | null
          wordpress_url?: string | null
          wordpress_username?: string | null
        }
        Relationships: []
      }
      youtube_channels: {
        Row: {
          active_status: boolean | null
          airtable_record_id: string | null
          articles_generated: number | null
          channel_id: string
          channel_name: string
          channel_url: string
          created_at: string | null
          customer_id: string
          id: string
          subscriber_count: number | null
        }
        Insert: {
          active_status?: boolean | null
          airtable_record_id?: string | null
          articles_generated?: number | null
          channel_id: string
          channel_name: string
          channel_url: string
          created_at?: string | null
          customer_id: string
          id?: string
          subscriber_count?: number | null
        }
        Update: {
          active_status?: boolean | null
          airtable_record_id?: string | null
          articles_generated?: number | null
          channel_id?: string
          channel_name?: string
          channel_url?: string
          created_at?: string | null
          customer_id?: string
          id?: string
          subscriber_count?: number | null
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

type DefaultSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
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
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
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
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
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
    | { schema: keyof Database },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof Database },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
