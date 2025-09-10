export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      bookings: {
        Row: {
          booking_date: string
          booking_group_id: string | null
          booking_ref: string | null
          booking_type: string
          court_id: number | null
          court_ids: number[] | null
          created_at: string | null
          discount_amount: number | null
          discount_code: string | null
          duration_hours: number | null
          external_booking_provider: string | null
          id: string
          is_multi_slot_booking: boolean | null
          is_reclub_booking: boolean | null
          original_amount: number | null
          payment_confirmed: boolean | null
          payment_method: string | null
          payment_slip_url: string | null
          player_count: number | null
          player_count_actual: number | null
          reclub_url: string | null
          refund_amount: number | null
          refund_date: string | null
          refund_reason: string | null
          refund_status: string | null
          special_notes: string | null
          status: string | null
          stripe_session_id: string | null
          time_slot: string | null
          time_slots: string[] | null
          total_amount: number
          updated_at: string | null
          user_id: string | null
          verification_response: Json | null
        }
        Insert: {
          booking_date: string
          booking_group_id?: string | null
          booking_ref?: string | null
          booking_type?: string
          court_id?: number | null
          court_ids?: number[] | null
          created_at?: string | null
          discount_amount?: number | null
          discount_code?: string | null
          duration_hours?: number | null
          external_booking_provider?: string | null
          id?: string
          is_multi_slot_booking?: boolean | null
          is_reclub_booking?: boolean | null
          original_amount?: number | null
          payment_confirmed?: boolean | null
          payment_method?: string | null
          payment_slip_url?: string | null
          player_count?: number | null
          player_count_actual?: number | null
          reclub_url?: string | null
          refund_amount?: number | null
          refund_date?: string | null
          refund_reason?: string | null
          refund_status?: string | null
          special_notes?: string | null
          status?: string | null
          stripe_session_id?: string | null
          time_slot?: string | null
          time_slots?: string[] | null
          total_amount: number
          updated_at?: string | null
          user_id?: string | null
          verification_response?: Json | null
        }
        Update: {
          booking_date?: string
          booking_group_id?: string | null
          booking_ref?: string | null
          booking_type?: string
          court_id?: number | null
          court_ids?: number[] | null
          created_at?: string | null
          discount_amount?: number | null
          discount_code?: string | null
          duration_hours?: number | null
          external_booking_provider?: string | null
          id?: string
          is_multi_slot_booking?: boolean | null
          is_reclub_booking?: boolean | null
          original_amount?: number | null
          payment_confirmed?: boolean | null
          payment_method?: string | null
          payment_slip_url?: string | null
          player_count?: number | null
          player_count_actual?: number | null
          reclub_url?: string | null
          refund_amount?: number | null
          refund_date?: string | null
          refund_reason?: string | null
          refund_status?: string | null
          special_notes?: string | null
          status?: string | null
          stripe_session_id?: string | null
          time_slot?: string | null
          time_slots?: string[] | null
          total_amount?: number
          updated_at?: string | null
          user_id?: string | null
          verification_response?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_court_id_fkey"
            columns: ["court_id"]
            isOneToOne: false
            referencedRelation: "courts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_bookings_user_profiles"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      court_pricing_rules: {
        Row: {
          active: boolean
          court_id: number
          created_at: string
          days_of_week: number[] | null
          end_time: string
          id: string
          price_per_hour: number
          start_time: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          court_id: number
          created_at?: string
          days_of_week?: number[] | null
          end_time: string
          id?: string
          price_per_hour: number
          start_time: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          court_id?: number
          created_at?: string
          days_of_week?: number[] | null
          end_time?: string
          id?: string
          price_per_hour?: number
          start_time?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "court_pricing_rules_court_id_fkey"
            columns: ["court_id"]
            isOneToOne: false
            referencedRelation: "courts"
            referencedColumns: ["id"]
          },
        ]
      }
      courts: {
        Row: {
          available: boolean | null
          created_at: string | null
          features: string[] | null
          id: number
          name: string
          price_per_hour: number
          type: string
        }
        Insert: {
          available?: boolean | null
          created_at?: string | null
          features?: string[] | null
          id?: number
          name: string
          price_per_hour: number
          type: string
        }
        Update: {
          available?: boolean | null
          created_at?: string | null
          features?: string[] | null
          id?: number
          name?: string
          price_per_hour?: number
          type?: string
        }
        Relationships: []
      }
      discount_codes: {
        Row: {
          active: boolean | null
          code: string
          created_at: string
          current_uses: number | null
          description: string | null
          discount_type: string
          discount_value: number
          id: string
          max_uses: number | null
          min_amount: number | null
          updated_at: string
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          active?: boolean | null
          code: string
          created_at?: string
          current_uses?: number | null
          description?: string | null
          discount_type: string
          discount_value: number
          id?: string
          max_uses?: number | null
          min_amount?: number | null
          updated_at?: string
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          active?: boolean | null
          code?: string
          created_at?: string
          current_uses?: number | null
          description?: string | null
          discount_type?: string
          discount_value?: number
          id?: string
          max_uses?: number | null
          min_amount?: number | null
          updated_at?: string
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: []
      }
      notification_emails: {
        Row: {
          active: boolean
          created_at: string
          email: string
          id: string
          name: string | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          email: string
          id?: string
          name?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          email?: string
          id?: string
          name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string | null
          email: string
          full_name: string | null
          id: string
          phone: string | null
          role: Database["public"]["Enums"]["app_role"] | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          email: string
          full_name?: string | null
          id: string
          phone?: string | null
          role?: Database["public"]["Enums"]["app_role"] | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["app_role"] | null
          updated_at?: string | null
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          created_at: string
          description: string | null
          id: string
          setting_key: string
          setting_type: string
          setting_value: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          setting_key: string
          setting_type?: string
          setting_value: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          setting_key?: string
          setting_type?: string
          setting_value?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      booking_availability: {
        Row: {
          booking_date: string | null
          court_id: number | null
          court_ids: number[] | null
          duration_hours: number | null
          is_multi_slot_booking: boolean | null
          status: string | null
          time_slot: string | null
          time_slots: string[] | null
        }
        Insert: {
          booking_date?: string | null
          court_id?: number | null
          court_ids?: number[] | null
          duration_hours?: number | null
          is_multi_slot_booking?: boolean | null
          status?: string | null
          time_slot?: string | null
          time_slots?: string[] | null
        }
        Update: {
          booking_date?: string | null
          court_id?: number | null
          court_ids?: number[] | null
          duration_hours?: number | null
          is_multi_slot_booking?: boolean | null
          status?: string | null
          time_slot?: string | null
          time_slots?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_court_id_fkey"
            columns: ["court_id"]
            isOneToOne: false
            referencedRelation: "courts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      generate_booking_ref: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_court_price: {
        Args: { _court_id: number; _day_of_week?: number; _time: string }
        Returns: number
      }
      get_current_user_context: {
        Args: Record<PropertyKey, never>
        Returns: {
          is_admin: boolean
          user_id: string
        }[]
      }
      get_current_user_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      trigger_cleanup_expired_bookings: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      update_booking_status_to_completed: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
