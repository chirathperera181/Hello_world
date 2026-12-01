export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '17.1';
  };
  public: {
    Tables: {
      order_events: {
        Row: {
          chamber_temp_f: number;
          humidity_pct: number;
          id: string;
          notes: string;
          order_id: string;
          recorded_at: string;
          root_length_mm: number;
          stage: string;
          title: string;
        };
        Insert: {
          chamber_temp_f: number;
          humidity_pct: number;
          id?: string;
          notes: string;
          order_id: string;
          recorded_at?: string;
          root_length_mm: number;
          stage: string;
          title: string;
        };
        Update: {
          chamber_temp_f?: number;
          humidity_pct?: number;
          id?: string;
          notes?: string;
          order_id?: string;
          recorded_at?: string;
          root_length_mm?: number;
          stage?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'order_events_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
        ];
      };
      order_items: {
        Row: {
          genus: string;
          id: string;
          image_url: string;
          node_grade: string;
          order_id: string;
          quantity: number;
          rooting_medium: string;
          specimen_id: string;
          specimen_name: string;
          unit_price_cents: number;
        };
        Insert: {
          genus: string;
          id?: string;
          image_url: string;
          node_grade: string;
          order_id: string;
          quantity: number;
          rooting_medium: string;
          specimen_id: string;
          specimen_name: string;
          unit_price_cents: number;
        };
        Update: {
          genus?: string;
          id?: string;
          image_url?: string;
          node_grade?: string;
          order_id?: string;
          quantity?: number;
          rooting_medium?: string;
          specimen_id?: string;
          specimen_name?: string;
          unit_price_cents?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'order_items_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'order_items_specimen_id_fkey';
            columns: ['specimen_id'];
            isOneToOne: false;
            referencedRelation: 'specimens';
            referencedColumns: ['id'];
          },
        ];
      };
      orders: {
        Row: {
          created_at: string;
          customer_name: string;
          delivery_window: string;
          estimated_ship_date: string;
          frost_hold_active: boolean;
          id: string;
          notes: string | null;
          operating_mode: string;
          order_number: string;
          progress_pct: number;
          shipping_address: Json;
          shipping_cents: number;
          status: string;
          subtotal_cents: number;
          thermal_protection: string;
          total_cents: number;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          customer_name: string;
          delivery_window: string;
          estimated_ship_date: string;
          frost_hold_active?: boolean;
          id?: string;
          notes?: string | null;
          operating_mode: string;
          order_number: string;
          progress_pct: number;
          shipping_address: Json;
          shipping_cents: number;
          status: string;
          subtotal_cents: number;
          thermal_protection: string;
          total_cents: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          customer_name?: string;
          delivery_window?: string;
          estimated_ship_date?: string;
          frost_hold_active?: boolean;
          id?: string;
          notes?: string | null;
          operating_mode?: string;
          order_number?: string;
          progress_pct?: number;
          shipping_address?: Json;
          shipping_cents?: number;
          status?: string;
          subtotal_cents?: number;
          thermal_protection?: string;
          total_cents?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'orders_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          business_name: string | null;
          created_at: string;
          full_name: string;
          id: string;
          role: string;
          updated_at: string;
        };
        Insert: {
          business_name?: string | null;
          created_at?: string;
          full_name?: string;
          id: string;
          role?: string;
          updated_at?: string;
        };
        Update: {
          business_name?: string | null;
          created_at?: string;
          full_name?: string;
          id?: string;
          role?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      saved_specimens: {
        Row: {
          created_at: string;
          restock_alert: boolean;
          specimen_id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          restock_alert?: boolean;
          specimen_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          restock_alert?: boolean;
          specimen_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'saved_specimens_specimen_id_fkey';
            columns: ['specimen_id'];
            isOneToOne: false;
            referencedRelation: 'specimens';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'saved_specimens_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      shipping_addresses: {
        Row: {
          city: string;
          country: string;
          created_at: string;
          id: string;
          is_default: boolean;
          label: string;
          line1: string;
          line2: string | null;
          postal_code: string;
          recipient_name: string;
          state: string;
          user_id: string;
        };
        Insert: {
          city: string;
          country?: string;
          created_at?: string;
          id?: string;
          is_default?: boolean;
          label: string;
          line1: string;
          line2?: string | null;
          postal_code: string;
          recipient_name: string;
          state: string;
          user_id: string;
        };
        Update: {
          city?: string;
          country?: string;
          created_at?: string;
          id?: string;
          is_default?: boolean;
          label?: string;
          line1?: string;
          line2?: string | null;
          postal_code?: string;
          recipient_name?: string;
          state?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'shipping_addresses_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      specimens: {
        Row: {
          acclimation_notes: string;
          badge_text: string | null;
          botanical_name: string;
          compare_at_cents: number | null;
          created_at: string;
          cultivar_tier: string;
          estimated_root_days: number;
          genus: string;
          humidity_target_pct: number;
          id: string;
          image_url: string;
          is_active: boolean;
          is_bestseller: boolean;
          name: string;
          price_cents: number;
          rating: number;
          rooting_medium: string;
          sku: string;
          slug: string;
          stage_available: string;
          stand: string;
          stock_qty: number;
          temp_range_f: string;
        };
        Insert: {
          acclimation_notes: string;
          badge_text?: string | null;
          botanical_name: string;
          compare_at_cents?: number | null;
          created_at?: string;
          cultivar_tier: string;
          estimated_root_days?: number;
          genus: string;
          humidity_target_pct?: number;
          id: string;
          image_url: string;
          is_active?: boolean;
          is_bestseller?: boolean;
          name: string;
          price_cents: number;
          rating?: number;
          rooting_medium: string;
          sku: string;
          slug: string;
          stage_available: string;
          stand?: string;
          stock_qty?: number;
          temp_range_f?: string;
        };
        Update: {
          acclimation_notes?: string;
          badge_text?: string | null;
          botanical_name?: string;
          compare_at_cents?: number | null;
          created_at?: string;
          cultivar_tier?: string;
          estimated_root_days?: number;
          genus?: string;
          humidity_target_pct?: number;
          id?: string;
          image_url?: string;
          is_active?: boolean;
          is_bestseller?: boolean;
          name?: string;
          price_cents?: number;
          rating?: number;
          rooting_medium?: string;
          sku?: string;
          slug?: string;
          stage_available?: string;
          stand?: string;
          stock_qty?: number;
          temp_range_f?: string;
        };
        Relationships: [];
      };
      user_settings: {
        Row: {
          auto_thermal_pack: boolean;
          density_mode: string;
          frost_guard_enabled: boolean;
          frost_threshold_f: number;
          min_rooting_threshold: string;
          notify_restocks: boolean;
          notify_stage_changes: boolean;
          nursery_simulator_mode: boolean;
          operating_mode: string;
          theme_mode: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          auto_thermal_pack?: boolean;
          density_mode?: string;
          frost_guard_enabled?: boolean;
          frost_threshold_f?: number;
          min_rooting_threshold?: string;
          notify_restocks?: boolean;
          notify_stage_changes?: boolean;
          nursery_simulator_mode?: boolean;
          operating_mode?: string;
          theme_mode?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          auto_thermal_pack?: boolean;
          density_mode?: string;
          frost_guard_enabled?: boolean;
          frost_threshold_f?: number;
          min_rooting_threshold?: string;
          notify_restocks?: boolean;
          notify_stage_changes?: boolean;
          nursery_simulator_mode?: boolean;
          operating_mode?: string;
          theme_mode?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'user_settings_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      cancel_client_order: { Args: { p_order_id: string }; Returns: undefined };
      create_propagation_order: {
        Args: {
          p_delivery_window: string;
          p_frost_hold: boolean;
          p_items: Json;
          p_notes?: string;
          p_shipping_address: Json;
          p_thermal_protection: string;
        };
        Returns: string;
      };
      seed_sample_orders_for_user: { Args: never; Returns: undefined };
      simulate_next_order_stage: {
        Args: { p_order_id: string };
        Returns: undefined;
      };
      toggle_order_frost_hold: {
        Args: { p_order_id: string };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
