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
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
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
      account_profiles: {
        Row: {
          created_at: string
          owner_id: string
          pseudonym: string
          revision: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          owner_id: string
          pseudonym: string
          revision?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          owner_id?: string
          pseudonym?: string
          revision?: number
          updated_at?: string
        }
        Relationships: []
      }
      personal_tower_items: {
        Row: {
          created_at: string
          personal_note: string | null
          position: number
          protocol_id: string
          protocol_version: number
          tower_id: string
        }
        Insert: {
          created_at?: string
          personal_note?: string | null
          position: number
          protocol_id: string
          protocol_version: number
          tower_id: string
        }
        Update: {
          created_at?: string
          personal_note?: string | null
          position?: number
          protocol_id?: string
          protocol_version?: number
          tower_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "personal_tower_items_protocol_version_fkey"
            columns: ["protocol_id", "protocol_version"]
            isOneToOne: false
            referencedRelation: "protocol_versions"
            referencedColumns: ["protocol_id", "version"]
          },
          {
            foreignKeyName: "personal_tower_items_tower_id_fkey"
            columns: ["tower_id"]
            isOneToOne: false
            referencedRelation: "personal_towers"
            referencedColumns: ["id"]
          },
        ]
      }
      public_tower_editions: {
        Row: { id: string; title: string; category: string; byline: string | null; protocols: Json; measures: Json; published_at: string }
        Insert: { id: string; title: string; category: string; byline?: string | null; protocols: Json; measures: Json; published_at?: string }
        Update: { id?: string; title?: string; category?: string; byline?: string | null; protocols?: Json; measures?: Json; published_at?: string }
        Relationships: []
      }
      personal_towers: {
        Row: {
          category: string | null
          audience: string
          cadence: string
          created_at: string
          custom_dates: string[]
          definition: string | null
          id: string
          identity_mode: string
          intent_text: string | null
          owner_id: string
          revision: number
          starter_match_key: string | null
          title: string
          updated_at: string
        }
        Insert: {
          category?: string | null
          audience?: string
          cadence?: string
          created_at?: string
          custom_dates?: string[]
          definition?: string | null
          id?: string
          identity_mode?: string
          intent_text?: string | null
          owner_id: string
          revision?: number
          starter_match_key?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          audience?: string
          cadence?: string
          created_at?: string
          custom_dates?: string[]
          definition?: string | null
          id?: string
          identity_mode?: string
          intent_text?: string | null
          owner_id?: string
          revision?: number
          starter_match_key?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      starter_rules: {
        Row: {
          caution_lines: string[]
          match_key: string
          metric_label: string | null
          overlap_note: string | null
          primary_protocol_id: string | null
          primary_slug: string | null
          primary_step_description: string | null
          primary_step_title: string | null
          primary_title: string | null
          primary_version: number | null
          secondary_protocol_id: string | null
          secondary_slug: string | null
          secondary_title: string | null
          secondary_version: number | null
          show_cautions: boolean
        }
        Insert: {
          caution_lines?: string[]
          match_key: string
          metric_label?: string | null
          overlap_note?: string | null
          primary_protocol_id?: string | null
          primary_slug?: string | null
          primary_step_description?: string | null
          primary_step_title?: string | null
          primary_title?: string | null
          primary_version?: number | null
          secondary_protocol_id?: string | null
          secondary_slug?: string | null
          secondary_title?: string | null
          secondary_version?: number | null
          show_cautions?: boolean
        }
        Update: {
          caution_lines?: string[]
          match_key?: string
          metric_label?: string | null
          overlap_note?: string | null
          primary_protocol_id?: string | null
          primary_slug?: string | null
          primary_step_description?: string | null
          primary_step_title?: string | null
          primary_title?: string | null
          primary_version?: number | null
          secondary_protocol_id?: string | null
          secondary_slug?: string | null
          secondary_title?: string | null
          secondary_version?: number | null
          show_cautions?: boolean
        }
        Relationships: []
      }
      starter_outcome_metrics: {
        Row: {
          id: string
          label: string
          tower_id: string
        }
        Insert: {
          id?: string
          label: string
          tower_id: string
        }
        Update: {
          id?: string
          label?: string
          tower_id?: string
        }
        Relationships: []
      }
      starter_adherence: {
        Row: {
          period_start: string
          protocol_id: string
          status: string
          tower_id: string
        }
        Insert: {
          period_start: string
          protocol_id: string
          status: string
          tower_id: string
        }
        Update: {
          period_start?: string
          protocol_id?: string
          status?: string
          tower_id?: string
        }
        Relationships: []
      }
      starter_outcome_readings: {
        Row: {
          period_start: string
          skipped: boolean
          text_value: string | null
          tower_id: string
        }
        Insert: {
          period_start: string
          skipped: boolean
          text_value?: string | null
          tower_id: string
        }
        Update: {
          period_start?: string
          skipped?: boolean
          text_value?: string | null
          tower_id?: string
        }
        Relationships: []
      }
      check_in_reminder_preferences: {
        Row: {
          opted_out: boolean
          owner_id: string
          token: string
        }
        Insert: {
          opted_out?: boolean
          owner_id: string
          token?: string
        }
        Update: {
          opted_out?: boolean
          owner_id?: string
          token?: string
        }
        Relationships: []
      }
      check_in_reminder_sends: {
        Row: {
          created_at: string
          owner_id: string
          period_start: string
        }
        Insert: {
          created_at?: string
          owner_id: string
          period_start: string
        }
        Update: {
          created_at?: string
          owner_id?: string
          period_start?: string
        }
        Relationships: []
      }
      tower_checkin_protocol_marks: {
        Row: {
          checkin_id: string
          protocol_id: string
          ran: boolean
        }
        Insert: {
          checkin_id: string
          protocol_id: string
          ran: boolean
        }
        Update: {
          checkin_id?: string
          protocol_id?: string
          ran?: boolean
        }
        Relationships: []
      }
      tower_checkin_responses: {
        Row: {
          checkin_id: string
          completion: string | null
          metric_id: string
          numeric_value: string | null
          secondary_numeric: string | null
          skipped: boolean
          text_value: string | null
        }
        Insert: {
          checkin_id: string
          completion?: string | null
          metric_id: string
          numeric_value?: string | null
          secondary_numeric?: string | null
          skipped: boolean
          text_value?: string | null
        }
        Update: {
          checkin_id?: string
          completion?: string | null
          metric_id?: string
          numeric_value?: string | null
          secondary_numeric?: string | null
          skipped?: boolean
          text_value?: string | null
        }
        Relationships: []
      }
      tower_checkins: {
        Row: {
          created_at: string
          id: string
          owner_id: string
          period_date: string
          tower_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          owner_id: string
          period_date: string
          tower_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          owner_id?: string
          period_date?: string
          tower_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      tower_measurement_observations: {
        Row: { id: string; owner_id: string; tower_id: string; metric_id: string; label: string; unit: string | null; measured_on: string; numeric_value: string | null; text_value: string | null; created_at: string }
        Insert: { id?: string; owner_id: string; tower_id: string; metric_id: string; label: string; unit?: string | null; measured_on: string; numeric_value?: string | null; text_value?: string | null; created_at?: string }
        Update: { id?: string; owner_id?: string; tower_id?: string; metric_id?: string; label?: string; unit?: string | null; measured_on?: string; numeric_value?: string | null; text_value?: string | null; created_at?: string }
        Relationships: []
      }
      tower_metrics: {
        Row: {
          created_at: string
          id: string
          kind: string
          label: string
          unit: string | null
          position: number
          preset_key: string | null
          shape: string
          tower_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          kind: string
          label: string
          unit?: string | null
          position: number
          preset_key?: string | null
          shape: string
          tower_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          label?: string
          unit?: string | null
          position?: number
          preset_key?: string | null
          shape?: string
          tower_id?: string
        }
        Relationships: []
      }
      tower_protocols: {
        Row: {
          created_at: string
          how_to: string
          id: string
          personal_note: string | null
          position: number
          source_protocol_id: string | null
          source_protocol_version: number | null
          title: string
          tower_id: string
        }
        Insert: {
          created_at?: string
          how_to: string
          id?: string
          personal_note?: string | null
          position: number
          source_protocol_id?: string | null
          source_protocol_version?: number | null
          title: string
          tower_id: string
        }
        Update: {
          created_at?: string
          how_to?: string
          id?: string
          personal_note?: string | null
          position?: number
          source_protocol_id?: string | null
          source_protocol_version?: number | null
          title?: string
          tower_id?: string
        }
        Relationships: []
      }
      protocol_practice_checkins: {
        Row: {
          created_at: string
          id: string
          owner_id: string
          practice_date: string
          protocol_id: string
          protocol_version: number
          tower_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          owner_id: string
          practice_date: string
          protocol_id: string
          protocol_version: number
          tower_id: string
        }
        Update: {
          created_at?: string
          id?: string
          owner_id?: string
          practice_date?: string
          protocol_id?: string
          protocol_version?: number
          tower_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "protocol_practice_checkins_protocol_version_fkey"
            columns: ["protocol_id", "protocol_version"]
            isOneToOne: false
            referencedRelation: "protocol_versions"
            referencedColumns: ["protocol_id", "version"]
          },
          {
            foreignKeyName: "protocol_practice_checkins_tower_owner_fkey"
            columns: ["tower_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "personal_towers"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      protocol_versions: {
        Row: {
          cautions: Json
          created_at: string
          overview: string
          protocol_id: string
          published_at: string | null
          reference_links: Json
          steps: Json
          summary: string
          title: string
          version: number
        }
        Insert: {
          cautions: Json
          created_at?: string
          overview: string
          protocol_id: string
          published_at?: string | null
          reference_links?: Json
          steps: Json
          summary: string
          title: string
          version: number
        }
        Update: {
          cautions?: Json
          created_at?: string
          overview?: string
          protocol_id?: string
          published_at?: string | null
          reference_links?: Json
          steps?: Json
          summary?: string
          title?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "protocol_versions_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "protocol_versions_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "published_protocol_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      protocols: {
        Row: {
          created_at: string
          id: string
          slug: string
          status: string
        }
        Insert: {
          created_at?: string
          id: string
          slug: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          slug?: string
          status?: string
        }
        Relationships: []
      }
    }
    Views: {
      published_protocol_catalog: {
        Row: {
          cautions: Json | null
          id: string | null
          overview: string | null
          published_at: string | null
          reference_links: Json | null
          slug: string | null
          steps: Json | null
          summary: string | null
          title: string | null
          version: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      claim_wearable_trial: { Args: { expected: string }; Returns: string }
      finish_wearable_trial: { Args: { expected: string; sealed: string }; Returns: boolean }
      read_wearable_trial: {
        Args: Record<PropertyKey, never>
        Returns: { envelope: string; version: string }[]
      }
      manage_tower_assistant: {
        Args: { tid?: string; operation: string; proposal?: string }
        Returns: Json
      }
      assistant_resource: {Args:{credential:string;kind:string;verb:string;tid:string|null;child:string|null;input:Json;request_key?:string};Returns:Json}
      comparison_protocol_feedback: {Args:{block_slug:string;stars_in?:number};Returns:Json}
      adopt_tower:{Args:{reference_id:string;private_invitation:boolean;reviewed_plan:Json};Returns:string}
      append_optional_measure:{Args:{tid:string;expected_revision:number;measure_label:string;measure_shape:string};Returns:undefined}
      request_tower_correction:{Args:{tid:string;field_name:string;row_id:string;old_text:string;new_text:string};Returns:string}
      tower_edit_policy:{Args:{tid:string};Returns:Json}
      create_tower_variant:{Args:{tid:string;expected_revision:number;variant_name:string};Returns:string}
      comparison_catalog: {Args:Record<PropertyKey,never>;Returns:Json}
      my_comparison: {Args:{tid:string};Returns:Json}
      try_comparison: {Args:{goal_slug:string;arm_slug:string};Returns:string}
      report_comparison: {Args:{tid:string;rating:string;changed:boolean};Returns:Json}
      received_tower_plans: {Args:Record<PropertyKey,never>;Returns:Json}
      manage_plan_invitation: { Args:{ tid:string; op:string; email?:string; invitation?:string; confirmed?:boolean }; Returns:Json }
      my_reminder_subscriptions:{Args:Record<PropertyKey,never>;Returns:Json}
      ack_agent_reminder:{Args:{credential:string;tid:string;period_date:string};Returns:boolean}
      agent_event_dispatch:{Args:{ticket:string;op:string;proof:string;accepted?:boolean};Returns:Json}
      agent_event_subscription:{Args:{credential:string;op:string;callback:string;signer:string|null;pump_origin:string;worker_digest:string};Returns:Json}
      oauth_client_manage: {Args:{op:string;client?:string;label?:string;callback?:string;confidential?:boolean};Returns:Json}
      oauth_consent:{Args:{client:string;callback:string;challenge:string;requested:string[];resource:string};Returns:string}
      oauth_exchange:{Args:{client:string;secret:string|null;kind:string;token:string;callback:string|null;verifier:string|null;audience:string};Returns:Json}
      assistant_entries: { Args: {credential:string; operation:string; tid:string; input:Json; request_key?:string}; Returns:Json }
      set_new_assistant_permissions: { Args:{selected_scopes:string[];valid_days?:number}; Returns:Json }
      my_agent_observations: {Args:{tid:string}; Returns:Json}
      my_assistant_audit: {Args:Record<never, never>;Returns:Json}
      assistant_due_reminders: { Args: { credential: string }; Returns: Json }
      use_tower_assistant: {
        Args: { credential: string; tid?: string; payload?: Json }
        Returns: Json
      }
      tower_public_preview: { Args: {tid:string}; Returns: Json }
      manage_tower_publication: { Args: {tid:string; expected_revision:number; operation:string; group_key:string | null; attribution:string}; Returns: undefined }
      create_grouped_tower: { Args: Database["public"]["Functions"]["create_configured_personal_tower"]["Args"] & {group_key:string | null}; Returns: string }
      create_grouped_starter: { Args: {candidate_intent:string;candidate_match_key:string;group_key:string | null}; Returns:string }
      create_configured_personal_tower: {
        Args: {
          candidate_audience: string
          candidate_cadence: string
          candidate_custom_dates: string[]
          candidate_definition: string | null
          candidate_identity: string
          candidate_metrics: Json
          candidate_protocols: Json
          candidate_title: string
        }
        Returns: {
          audience: string
          cadence: string
          created_at: string
          custom_dates: string[]
          definition: string | null
          id: string
          identity_mode: string
          revision: number
          title: string
          updated_at: string
        }[]
      }
      create_starter_tower: {
        Args: {
          candidate_intent: string
          candidate_match_key: string
        }
        Returns: {
          created_at: string
          id: string
          revision: number
          title: string
          updated_at: string
        }[]
      }
      opt_out_check_in_reminder: {
        Args: { candidate_token: string }
        Returns: boolean
      }
      record_starter_adherence: {
        Args: {
          candidate_marks: Json
          candidate_tower_id: string
        }
        Returns: boolean
      }
      record_starter_outcome: {
        Args: {
          candidate_skipped: boolean
          candidate_text: string | null
          candidate_tower_id: string
        }
        Returns: boolean
      }
      create_personal_tower: {
        Args: { candidate_title: string }
        Returns: {
          created_at: string
          id: string
          revision: number
          title: string
          updated_at: string
        }[]
      }
      delete_personal_tower: {
        Args: { candidate_id: string; expected_revision: number }
        Returns: boolean
      }
      save_account_pseudonym: {
        Args: { candidate_pseudonym: string; expected_revision?: number }
        Returns: {
          created_at: string
          pseudonym: string
          revision: number
          updated_at: string
        }[]
      }
      record_tower_checkin: {
        Args: {
          candidate_marks: Json
          candidate_period_date: string
          candidate_responses: Json
          candidate_tower_id: string
        }
        Returns: string
      }
      save_personal_tower: {
        Args: {
          candidate_id: string
          candidate_items: Json
          candidate_title: string
          expected_revision: number
        }
        Returns: {
          created_at: string
          id: string
          revision: number
          title: string
          updated_at: string
        }[]
      }
      save_tower_setup: {
        Args: {
          candidate_audience: string
          candidate_cadence: string
          candidate_custom_dates: string[]
          candidate_definition: string | null
          candidate_id: string
          candidate_identity: string
          candidate_metrics: Json
          candidate_title: string
          candidate_protocols: Json
          expected_revision: number
        }
        Returns: {
          audience: string
          cadence: string
          created_at: string
          custom_dates: string[]
          definition: string | null
          id: string
          identity_mode: string
          revision: number
          title: string
          updated_at: string
        }[]
      }
      save_tower_item_note: {
        Args: {
          candidate_id: string
          candidate_note: string | null
          candidate_protocol_id: string
          candidate_protocol_version: number
          expected_revision: number
        }
        Returns: undefined
      }
      set_protocol_practice_checkin: {
        Args: {
          candidate_practice_date: string
          candidate_protocol_id: string
          candidate_protocol_version: number
          candidate_recorded: boolean
          candidate_tower_id: string
        }
        Returns: boolean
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
