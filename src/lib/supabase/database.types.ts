// Generado desde el proyecto Supabase (generate_typescript_types). No editar a mano.
// Regenerar con: npx supabase gen types typescript --project-id <ref> > src/lib/supabase/database.types.ts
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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      booking_events: {
        Row: {
          actor: string
          booking_id: string
          created_at: string
          id: string
          payload: NonNullable<Json>
          type: string
        }
        ComputedFields: never
        Insert: {
          actor?: string
          booking_id: string
          created_at?: string
          id?: string
          payload?: NonNullable<Json>
          type: string
        }
        Update: {
          actor?: string
          booking_id?: string
          created_at?: string
          id?: string
          payload?: NonNullable<Json>
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_events_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          cancelled_at: string | null
          code: string
          commission_cents: number
          commission_pct: number
          confirmed_at: string | null
          created_at: string
          currency: string
          customer_email: string
          customer_locale: string
          customer_name: string
          customer_whatsapp: string
          date: string
          declined_at: string | null
          experience_id: string
          expires_at: string | null
          id: string
          internal_notes: string | null
          notes: string | null
          overdue_alert_sent_at: string | null
          paid_at: string | null
          payout_id: string | null
          people: number
          provider_amount_cents: number
          provider_id: string
          provider_notified_at: string | null
          refunded_at: string | null
          reminder_sent_at: string | null
          source_ref: string | null
          start_time: string
          status: string
          staying_at: string | null
          stripe_checkout_session_id: string | null
          stripe_payment_intent_id: string | null
          total_cents: number
          unit_price_cents: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          code: string
          commission_cents: number
          commission_pct: number
          confirmed_at?: string | null
          created_at?: string
          currency?: string
          customer_email: string
          customer_locale?: string
          customer_name: string
          customer_whatsapp: string
          date: string
          declined_at?: string | null
          experience_id: string
          expires_at?: string | null
          id?: string
          internal_notes?: string | null
          notes?: string | null
          overdue_alert_sent_at?: string | null
          paid_at?: string | null
          payout_id?: string | null
          people: number
          provider_amount_cents: number
          provider_id: string
          provider_notified_at?: string | null
          refunded_at?: string | null
          reminder_sent_at?: string | null
          source_ref?: string | null
          start_time: string
          status?: string
          staying_at?: string | null
          stripe_checkout_session_id?: string | null
          stripe_payment_intent_id?: string | null
          total_cents: number
          unit_price_cents: number
          updated_at?: string
        }
        Update: {
          cancelled_at?: string | null
          code?: string
          commission_cents?: number
          commission_pct?: number
          confirmed_at?: string | null
          created_at?: string
          currency?: string
          customer_email?: string
          customer_locale?: string
          customer_name?: string
          customer_whatsapp?: string
          date?: string
          declined_at?: string | null
          experience_id?: string
          expires_at?: string | null
          id?: string
          internal_notes?: string | null
          notes?: string | null
          overdue_alert_sent_at?: string | null
          paid_at?: string | null
          payout_id?: string | null
          people?: number
          provider_amount_cents?: number
          provider_id?: string
          provider_notified_at?: string | null
          refunded_at?: string | null
          reminder_sent_at?: string | null
          source_ref?: string | null
          start_time?: string
          status?: string
          staying_at?: string | null
          stripe_checkout_session_id?: string | null
          stripe_payment_intent_id?: string | null
          total_cents?: number
          unit_price_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_payout_id_fkey"
            columns: ["payout_id"]
            isOneToOne: false
            referencedRelation: "payouts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          id: string
          name_en: string
          name_es: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name_en: string
          name_es: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name_en?: string
          name_es?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      experience_blackouts: {
        Row: {
          created_at: string
          date: string
          experience_id: string
          id: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          experience_id: string
          id?: string
          reason?: string | null
        }
        Update: {
          created_at?: string
          date?: string
          experience_id?: string
          id?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "experience_blackouts_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      experience_schedules: {
        Row: {
          created_at: string
          experience_id: string
          id: string
          start_time: string
          updated_at: string
          valid_from: string
          valid_to: string | null
          weekdays: number[]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          experience_id: string
          id?: string
          start_time: string
          updated_at?: string
          valid_from?: string
          valid_to?: string | null
          weekdays: number[]
        }
        Update: {
          created_at?: string
          experience_id?: string
          id?: string
          start_time?: string
          updated_at?: string
          valid_from?: string
          valid_to?: string | null
          weekdays?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "experience_schedules_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      experiences: {
        Row: {
          cancellation_policy_en: string
          cancellation_policy_es: string
          capacity_per_departure: number
          category_id: string | null
          cover_image_url: string | null
          created_at: string
          description_en: string
          description_es: string
          duration_minutes: number
          featured: boolean
          gallery: NonNullable<Json>
          id: string
          includes_en: string[]
          includes_es: string[]
          languages: string[]
          max_people: number
          meeting_point_en: string
          meeting_point_es: string
          meeting_point_map_url: string | null
          min_notice_hours: number
          min_people: number
          not_included_en: string[]
          not_included_es: string[]
          price_cents: number
          pricing_mode: string
          provider_id: string
          seo_description_en: string | null
          seo_description_es: string | null
          seo_title_en: string | null
          seo_title_es: string | null
          slug: string
          sort_order: number
          status: string
          summary_en: string
          summary_es: string
          title_en: string
          title_es: string
          type: string
          updated_at: string
          video_url: string | null
          what_to_bring_en: string[]
          what_to_bring_es: string[]
        }
        ComputedFields: never
        Insert: {
          cancellation_policy_en?: string
          cancellation_policy_es?: string
          capacity_per_departure: number
          category_id?: string | null
          cover_image_url?: string | null
          created_at?: string
          description_en?: string
          description_es?: string
          duration_minutes: number
          featured?: boolean
          gallery?: NonNullable<Json>
          id?: string
          includes_en?: string[]
          includes_es?: string[]
          languages?: string[]
          max_people: number
          meeting_point_en?: string
          meeting_point_es?: string
          meeting_point_map_url?: string | null
          min_notice_hours?: number
          min_people?: number
          not_included_en?: string[]
          not_included_es?: string[]
          price_cents: number
          pricing_mode?: string
          provider_id: string
          seo_description_en?: string | null
          seo_description_es?: string | null
          seo_title_en?: string | null
          seo_title_es?: string | null
          slug: string
          sort_order?: number
          status?: string
          summary_en?: string
          summary_es?: string
          title_en: string
          title_es: string
          type?: string
          updated_at?: string
          video_url?: string | null
          what_to_bring_en?: string[]
          what_to_bring_es?: string[]
        }
        Update: {
          cancellation_policy_en?: string
          cancellation_policy_es?: string
          capacity_per_departure?: number
          category_id?: string | null
          cover_image_url?: string | null
          created_at?: string
          description_en?: string
          description_es?: string
          duration_minutes?: number
          featured?: boolean
          gallery?: NonNullable<Json>
          id?: string
          includes_en?: string[]
          includes_es?: string[]
          languages?: string[]
          max_people?: number
          meeting_point_en?: string
          meeting_point_es?: string
          meeting_point_map_url?: string | null
          min_notice_hours?: number
          min_people?: number
          not_included_en?: string[]
          not_included_es?: string[]
          price_cents?: number
          pricing_mode?: string
          provider_id?: string
          seo_description_en?: string | null
          seo_description_es?: string | null
          seo_title_en?: string | null
          seo_title_es?: string | null
          slug?: string
          sort_order?: number
          status?: string
          summary_en?: string
          summary_es?: string
          title_en?: string
          title_es?: string
          type?: string
          updated_at?: string
          video_url?: string | null
          what_to_bring_en?: string[]
          what_to_bring_es?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "experiences_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "experiences_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      payouts: {
        Row: {
          amount_cents: number
          created_at: string
          id: string
          notes: string | null
          paid_at: string | null
          period_end: string
          period_start: string
          provider_id: string
          reference: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          period_end: string
          period_start: string
          provider_id: string
          reference?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          period_end?: string
          period_start?: string
          provider_id?: string
          reference?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payouts_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      providers: {
        Row: {
          active: boolean
          commission_pct: number
          contact_name: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          payout_notes: string | null
          updated_at: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          commission_pct?: number
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name: string
          payout_notes?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          active?: boolean
          commission_pct?: number
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          payout_notes?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          count: number
          key: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          key: string
          window_start: string
        }
        Update: {
          count?: number
          key?: string
          window_start?: string
        }
        Relationships: []
      }
      restaurant_events: {
        Row: {
          actor: string
          created_at: string
          id: string
          payload: NonNullable<Json>
          reservation_id: string | null
          restaurant_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          actor?: string
          created_at?: string
          id?: string
          payload?: NonNullable<Json>
          reservation_id?: string | null
          restaurant_id: string
          type: string
        }
        Update: {
          actor?: string
          created_at?: string
          id?: string
          payload?: NonNullable<Json>
          reservation_id?: string | null
          restaurant_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_events_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_events_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "table_reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurants: {
        Row: {
          address: string
          blackout_dates: string[]
          contact_name: string
          cover_image_url: string | null
          created_at: string
          cuisine: string
          description_en: string
          description_es: string
          email: string
          hours: NonNullable<Json>
          id: string
          instagram: string | null
          internal_notes: string | null
          map_url: string | null
          max_party: number
          min_notice_hours: number
          name: string
          published_at: string | null
          seats_per_slot: number
          slot_minutes: number
          slug: string
          sort_order: number
          status: string
          terms_accepted_at: string | null
          updated_at: string
          whatsapp: string
          zone: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          blackout_dates?: string[]
          contact_name: string
          cover_image_url?: string | null
          created_at?: string
          cuisine?: string
          description_en?: string
          description_es?: string
          email: string
          hours?: NonNullable<Json>
          id?: string
          instagram?: string | null
          internal_notes?: string | null
          map_url?: string | null
          max_party?: number
          min_notice_hours?: number
          name: string
          published_at?: string | null
          seats_per_slot: number
          slot_minutes?: number
          slug: string
          sort_order?: number
          status?: string
          terms_accepted_at?: string | null
          updated_at?: string
          whatsapp: string
          zone?: string
        }
        Update: {
          address?: string
          blackout_dates?: string[]
          contact_name?: string
          cover_image_url?: string | null
          created_at?: string
          cuisine?: string
          description_en?: string
          description_es?: string
          email?: string
          hours?: NonNullable<Json>
          id?: string
          instagram?: string | null
          internal_notes?: string | null
          map_url?: string | null
          max_party?: number
          min_notice_hours?: number
          name?: string
          published_at?: string | null
          seats_per_slot?: number
          slot_minutes?: number
          slug?: string
          sort_order?: number
          status?: string
          terms_accepted_at?: string | null
          updated_at?: string
          whatsapp?: string
          zone?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          data: NonNullable<Json>
          id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          data?: NonNullable<Json>
          id?: number
          updated_at?: string
        }
        Update: {
          data?: NonNullable<Json>
          id?: number
          updated_at?: string
        }
        Relationships: []
      }
      stripe_events: {
        Row: {
          error: string | null
          id: string
          processed_at: string | null
          received_at: string
          type: string
        }
        ComputedFields: never
        Insert: {
          error?: string | null
          id: string
          processed_at?: string | null
          received_at?: string
          type: string
        }
        Update: {
          error?: string | null
          id?: string
          processed_at?: string | null
          received_at?: string
          type?: string
        }
        Relationships: []
      }
      table_reservations: {
        Row: {
          cancelled_at: string | null
          code: string
          confirmed_at: string | null
          created_at: string
          customer_email: string
          customer_locale: string
          customer_name: string
          customer_whatsapp: string
          date: string
          declined_at: string | null
          id: string
          notes: string | null
          overdue_alert_sent_at: string | null
          people: number
          reminder_sent_at: string | null
          restaurant_id: string
          source_ref: string | null
          status: string
          time: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          code: string
          confirmed_at?: string | null
          created_at?: string
          customer_email: string
          customer_locale?: string
          customer_name: string
          customer_whatsapp: string
          date: string
          declined_at?: string | null
          id?: string
          notes?: string | null
          overdue_alert_sent_at?: string | null
          people: number
          reminder_sent_at?: string | null
          restaurant_id: string
          source_ref?: string | null
          status?: string
          time: string
          updated_at?: string
        }
        Update: {
          cancelled_at?: string | null
          code?: string
          confirmed_at?: string | null
          created_at?: string
          customer_email?: string
          customer_locale?: string
          customer_name?: string
          customer_whatsapp?: string
          date?: string
          declined_at?: string | null
          id?: string
          notes?: string | null
          overdue_alert_sent_at?: string | null
          people?: number
          reminder_sent_at?: string | null
          restaurant_id?: string
          source_ref?: string | null
          status?: string
          time?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "table_reservations_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      used_provider_tokens: {
        Row: {
          action: string
          booking_id: string
          jti: string
          used_at: string
        }
        ComputedFields: never
        Insert: {
          action: string
          booking_id: string
          jti: string
          used_at?: string
        }
        Update: {
          action?: string
          booking_id?: string
          jti?: string
          used_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "used_provider_tokens_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_pending_booking: {
        Args: {
          p_customer_email: string
          p_customer_locale: string
          p_customer_name: string
          p_customer_whatsapp: string
          p_date: string
          p_experience_id: string
          p_hold_minutes?: number
          p_notes?: string
          p_people: number
          p_source_ref?: string
          p_start_time: string
          p_staying_at?: string
        }
        Returns: {
          cancelled_at: string | null
          code: string
          commission_cents: number
          commission_pct: number
          confirmed_at: string | null
          created_at: string
          currency: string
          customer_email: string
          customer_locale: string
          customer_name: string
          customer_whatsapp: string
          date: string
          declined_at: string | null
          experience_id: string
          expires_at: string | null
          id: string
          internal_notes: string | null
          notes: string | null
          overdue_alert_sent_at: string | null
          paid_at: string | null
          payout_id: string | null
          people: number
          provider_amount_cents: number
          provider_id: string
          provider_notified_at: string | null
          refunded_at: string | null
          reminder_sent_at: string | null
          source_ref: string | null
          start_time: string
          status: string
          staying_at: string | null
          stripe_checkout_session_id: string | null
          stripe_payment_intent_id: string | null
          total_cents: number
          unit_price_cents: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      generate_booking_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      create_table_reservation: {
        Args: {
          p_customer_email: string
          p_customer_locale: string
          p_customer_name: string
          p_customer_whatsapp: string
          p_date: string
          p_notes?: string
          p_people: number
          p_restaurant_id: string
          p_source_ref?: string
          p_time: string
        }
        Returns: {
          cancelled_at: string | null
          code: string
          confirmed_at: string | null
          created_at: string
          customer_email: string
          customer_locale: string
          customer_name: string
          customer_whatsapp: string
          date: string
          declined_at: string | null
          id: string
          notes: string | null
          overdue_alert_sent_at: string | null
          people: number
          reminder_sent_at: string | null
          restaurant_id: string
          source_ref: string | null
          status: string
          time: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "table_reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_reserved_covers: {
        Args: { p_from: string; p_restaurant_id: string; p_to: string }
        Returns: {
          date: string
          people: number
          start_time: string
        }[]
      }
      get_booked_seats: {
        Args: { p_experience_id: string; p_from: string; p_to: string }
        Returns: {
          date: string
          people: number
          start_time: string
        }[]
      }
      hit_rate_limit: {
        Args: { p_key: string; p_max: number; p_window_seconds: number }
        Returns: boolean
      }
      mark_payout_paid: {
        Args: {
          p_actor?: string
          p_booking_ids: string[]
          p_notes?: string
          p_period_end: string
          p_period_start: string
          p_provider_id: string
          p_reference?: string
        }
        Returns: {
          amount_cents: number
          created_at: string
          id: string
          notes: string | null
          paid_at: string | null
          period_end: string
          period_start: string
          provider_id: string
          reference: string | null
          status: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "payouts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
