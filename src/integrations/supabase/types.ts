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
      library_books: {
        Row: {
          author: string
          category: string
          created_at: string
          description: string
          id: string
          isbn: string
          title: string
        }
        ComputedFields: never
        Insert: {
          author: string
          category: string
          created_at?: string
          description?: string
          id?: string
          isbn: string
          title: string
        }
        Update: {
          author?: string
          category?: string
          created_at?: string
          description?: string
          id?: string
          isbn?: string
          title?: string
        }
        Relationships: []
      }
      library_clock: {
        Row: {
          day_offset: number
          id: boolean
        }
        ComputedFields: never
        Insert: {
          day_offset?: number
          id?: boolean
        }
        Update: {
          day_offset?: number
          id?: boolean
        }
        Relationships: []
      }
      library_copies: {
        Row: {
          book_id: string
          copy_code: string
          created_at: string
          current_borrower: string | null
          due_date: string | null
          id: string
          status: Database["public"]["Enums"]["library_copy_status"]
        }
        ComputedFields: never
        Insert: {
          book_id: string
          copy_code: string
          created_at?: string
          current_borrower?: string | null
          due_date?: string | null
          id?: string
          status?: Database["public"]["Enums"]["library_copy_status"]
        }
        Update: {
          book_id?: string
          copy_code?: string
          created_at?: string
          current_borrower?: string | null
          due_date?: string | null
          id?: string
          status?: Database["public"]["Enums"]["library_copy_status"]
        }
        Relationships: [
          {
            foreignKeyName: "library_copies_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "library_books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_copies_current_borrower_fkey"
            columns: ["current_borrower"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      library_fines: {
        Row: {
          amount: number
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["library_fine_kind"]
          loan_id: string
          paid_amount: number
          student_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["library_fine_kind"]
          loan_id: string
          paid_amount?: number
          student_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["library_fine_kind"]
          loan_id?: string
          paid_amount?: number
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "library_fines_loan_id_fkey"
            columns: ["loan_id"]
            isOneToOne: false
            referencedRelation: "library_loans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_fines_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      library_holds: {
        Row: {
          book_id: string
          closed_at: string | null
          copy_id: string | null
          expires_on: string | null
          id: string
          ready_at: string | null
          requested_at: string
          status: Database["public"]["Enums"]["library_hold_status"]
          student_id: string
        }
        ComputedFields: never
        Insert: {
          book_id: string
          closed_at?: string | null
          copy_id?: string | null
          expires_on?: string | null
          id?: string
          ready_at?: string | null
          requested_at?: string
          status?: Database["public"]["Enums"]["library_hold_status"]
          student_id: string
        }
        Update: {
          book_id?: string
          closed_at?: string | null
          copy_id?: string | null
          expires_on?: string | null
          id?: string
          ready_at?: string | null
          requested_at?: string
          status?: Database["public"]["Enums"]["library_hold_status"]
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "library_holds_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "library_books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_holds_copy_id_fkey"
            columns: ["copy_id"]
            isOneToOne: false
            referencedRelation: "library_copies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_holds_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      library_loans: {
        Row: {
          book_id: string
          close_reason: string | null
          closed_at: string | null
          copy_id: string
          due_date: string
          id: string
          issued_at: string
          renewals_used: number
          returned_at: string | null
          student_id: string
        }
        ComputedFields: never
        Insert: {
          book_id: string
          close_reason?: string | null
          closed_at?: string | null
          copy_id: string
          due_date: string
          id?: string
          issued_at?: string
          renewals_used?: number
          returned_at?: string | null
          student_id: string
        }
        Update: {
          book_id?: string
          close_reason?: string | null
          closed_at?: string | null
          copy_id?: string
          due_date?: string
          id?: string
          issued_at?: string
          renewals_used?: number
          returned_at?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "library_loans_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "library_books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_loans_copy_id_fkey"
            columns: ["copy_id"]
            isOneToOne: false
            referencedRelation: "library_copies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_loans_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      library_payments: {
        Row: {
          amount: number
          fine_id: string
          id: string
          paid_at: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          fine_id: string
          id?: string
          paid_at?: string
          student_id: string
        }
        Update: {
          amount?: number
          fine_id?: string
          id?: string
          paid_at?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "library_payments_fine_id_fkey"
            columns: ["fine_id"]
            isOneToOne: false
            referencedRelation: "library_fines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          programme: string | null
          staff_id: string | null
          student_id: string | null
          updated_at: string
          year_of_study: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name: string
          id: string
          programme?: string | null
          staff_id?: string | null
          student_id?: string | null
          updated_at?: string
          year_of_study?: number | null
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          programme?: string | null
          staff_id?: string | null
          student_id?: string | null
          updated_at?: string
          year_of_study?: number | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_set_user_role: {
        Args: {
          p_enabled: boolean
          p_role: Database["public"]["Enums"]["app_role"]
          p_user_id: string
        }
        Returns: Json
      }
      admin_update_profile: {
        Args: {
          p_programme: string
          p_user_id: string
          p_year_of_study: number
        }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_library_staff: { Args: { _user_id: string }; Returns: boolean }
      library_cancel_hold: { Args: { p_hold_id: string }; Returns: Json }
      library_current_date: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      library_is_blocked: { Args: { _student_id: string }; Returns: boolean }
      library_issue_loan: {
        Args: { p_copy_code: string; p_student_number: string }
        Returns: Json
      }
      library_mark_copy: {
        Args: {
          p_copy_code: string
          p_replacement_fee?: number
          p_status: string
        }
        Returns: Json
      }
      library_now: { Args: Record<PropertyKey, never>; Returns: string }
      library_outstanding: { Args: { _student_id: string }; Returns: number }
      library_pay_fines: { Args: Record<PropertyKey, never>; Returns: Json }
      library_prepare: { Args: Record<PropertyKey, never>; Returns: string }
      library_queue_positions: {
        Args: Record<PropertyKey, never>
        Returns: {
          hold_id: string
          queue_position: number
        }[]
      }
      library_renew_loan: { Args: { p_loan_id: string }; Returns: Json }
      library_require_staff: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      library_reserve: { Args: { p_book_id: string }; Returns: Json }
      library_return_copy: { Args: { p_copy_code: string }; Returns: Json }
      library_skip_days: { Args: { p_days: number }; Returns: Json }
      library_sync_fines: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      library_tick: { Args: Record<PropertyKey, never>; Returns: undefined }
      next_staff_id: { Args: Record<PropertyKey, never>; Returns: string }
      next_student_id: { Args: { _faculty?: string }; Returns: string }
    }
    Enums: {
      app_role: "student" | "library_staff" | "admin" | "finance_staff"
      library_copy_status:
        | "available"
        | "on_loan"
        | "on_hold_shelf"
        | "reference_only"
        | "lost"
        | "damaged"
      library_fine_kind: "overdue" | "replacement"
      library_hold_status:
        | "waiting"
        | "ready"
        | "collected"
        | "cancelled"
        | "expired"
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
    Enums: {
      app_role: ["student", "library_staff", "admin", "finance_staff"],
      library_copy_status: [
        "available",
        "on_loan",
        "on_hold_shelf",
        "reference_only",
        "lost",
        "damaged",
      ],
      library_fine_kind: ["overdue", "replacement"],
      library_hold_status: [
        "waiting",
        "ready",
        "collected",
        "cancelled",
        "expired",
      ],
    },
  },
} as const
