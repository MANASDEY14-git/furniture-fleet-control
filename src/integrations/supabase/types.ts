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
    PostgrestVersion: "12.2.3"
  }
  public: {
    Tables: {
      agent_briefings: {
        Row: {
          agent_outputs: NonNullable<Json>
          created_at: string
          generated_at: string
          generated_for_date: string
          id: string
          source: string
          store_id: string
          summary: string
        }
        ComputedFields: never
        Insert: {
          agent_outputs?: NonNullable<Json>
          created_at?: string
          generated_at?: string
          generated_for_date?: string
          id?: string
          source?: string
          store_id: string
          summary: string
        }
        Update: {
          agent_outputs?: NonNullable<Json>
          created_at?: string
          generated_at?: string
          generated_for_date?: string
          id?: string
          source?: string
          store_id?: string
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_briefings_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_settings: {
        Row: {
          briefing_enabled: boolean
          briefing_time: string
          briefing_timezone: string
          created_at: string
          enabled_agents: string[]
          last_briefing_at: string | null
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          briefing_enabled?: boolean
          briefing_time?: string
          briefing_timezone?: string
          created_at?: string
          enabled_agents?: string[]
          last_briefing_at?: string | null
          store_id: string
          updated_at?: string
        }
        Update: {
          briefing_enabled?: boolean
          briefing_time?: string
          briefing_timezone?: string
          created_at?: string
          enabled_agents?: string[]
          last_briefing_at?: string | null
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_settings_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_conversations: {
        Row: {
          created_at: string
          id: string
          store_id: string
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          store_id: string
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          store_id?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_conversations_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_insights: {
        Row: {
          category: string
          confidence: number
          created_at: string | null
          id: string
          impact_score: number
          priority: string
          recommendation: string
          store_id: string | null
          summary: string
        }
        ComputedFields: never
        Insert: {
          category: string
          confidence?: number
          created_at?: string | null
          id?: string
          impact_score?: number
          priority: string
          recommendation: string
          store_id?: string | null
          summary: string
        }
        Update: {
          category?: string
          confidence?: number
          created_at?: string | null
          id?: string
          impact_score?: number
          priority?: string
          recommendation?: string
          store_id?: string | null
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_insights_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          metadata: Json | null
          role: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          metadata?: Json | null
          role: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          metadata?: Json | null
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_trails: {
        Row: {
          action: string
          created_at: string
          id: string
          new_data: Json | null
          old_data: Json | null
          record_id: string
          table_name: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          record_id: string
          table_name: string
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string
          table_name?: string
          user_id?: string | null
        }
        Relationships: []
      }
      bank_accounts: {
        Row: {
          account_name: string
          account_number: string
          account_type: string | null
          bank_name: string
          branch_name: string | null
          created_at: string | null
          current_balance: number | null
          id: string
          ifsc_code: string | null
          is_active: boolean | null
          opening_balance: number | null
          store_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          account_name: string
          account_number: string
          account_type?: string | null
          bank_name: string
          branch_name?: string | null
          created_at?: string | null
          current_balance?: number | null
          id?: string
          ifsc_code?: string | null
          is_active?: boolean | null
          opening_balance?: number | null
          store_id: string
          updated_at?: string | null
        }
        Update: {
          account_name?: string
          account_number?: string
          account_type?: string | null
          bank_name?: string
          branch_name?: string | null
          created_at?: string | null
          current_balance?: number | null
          id?: string
          ifsc_code?: string | null
          is_active?: boolean | null
          opening_balance?: number | null
          store_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bank_accounts_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      bom: {
        Row: {
          created_at: string | null
          created_by: string | null
          estimated_cost: number | null
          id: string
          is_active: boolean | null
          item_id: string | null
          last_cost_calculation: string | null
          name: string | null
          updated_at: string | null
          updated_by: string | null
          version: number | null
          version_notes: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          estimated_cost?: number | null
          id?: string
          is_active?: boolean | null
          item_id?: string | null
          last_cost_calculation?: string | null
          name?: string | null
          updated_at?: string | null
          updated_by?: string | null
          version?: number | null
          version_notes?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          estimated_cost?: number | null
          id?: string
          is_active?: boolean | null
          item_id?: string | null
          last_cost_calculation?: string | null
          name?: string | null
          updated_at?: string | null
          updated_by?: string | null
          version?: number | null
          version_notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bom_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
        ]
      }
      bom_component_options: {
        Row: {
          bom_component_id: string | null
          created_at: string | null
          id: string
          is_default: boolean | null
          material_id: string | null
          option_name: string
          price_adjustment: number | null
          quantity_required: number | null
        }
        ComputedFields: never
        Insert: {
          bom_component_id?: string | null
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          material_id?: string | null
          option_name: string
          price_adjustment?: number | null
          quantity_required?: number | null
        }
        Update: {
          bom_component_id?: string | null
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          material_id?: string | null
          option_name?: string
          price_adjustment?: number | null
          quantity_required?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "bom_component_options_bom_component_id_fkey"
            columns: ["bom_component_id"]
            isOneToOne: false
            referencedRelation: "bom_components"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bom_component_options_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
        ]
      }
      bom_components: {
        Row: {
          bom_id: string | null
          component_name: string | null
          component_type: string
          created_at: string | null
          created_by: string | null
          hourly_rate: number | null
          id: string
          is_customizable: boolean | null
          labor_category_id: string | null
          material_id: string | null
          notes: string | null
          quantity_required: number
          service_cost: number | null
          service_cost_type: string
          time_hours: number | null
          time_minutes: number | null
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          bom_id?: string | null
          component_name?: string | null
          component_type?: string
          created_at?: string | null
          created_by?: string | null
          hourly_rate?: number | null
          id?: string
          is_customizable?: boolean | null
          labor_category_id?: string | null
          material_id?: string | null
          notes?: string | null
          quantity_required: number
          service_cost?: number | null
          service_cost_type?: string
          time_hours?: number | null
          time_minutes?: number | null
          updated_by?: string | null
        }
        Update: {
          bom_id?: string | null
          component_name?: string | null
          component_type?: string
          created_at?: string | null
          created_by?: string | null
          hourly_rate?: number | null
          id?: string
          is_customizable?: boolean | null
          labor_category_id?: string | null
          material_id?: string | null
          notes?: string | null
          quantity_required?: number
          service_cost?: number | null
          service_cost_type?: string
          time_hours?: number | null
          time_minutes?: number | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bom_components_bom_id_fkey"
            columns: ["bom_id"]
            isOneToOne: false
            referencedRelation: "bom"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bom_components_labor_category_id_fkey"
            columns: ["labor_category_id"]
            isOneToOne: false
            referencedRelation: "labor_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bom_components_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string | null
          id: string
          name: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      challan_sequences: {
        Row: {
          financial_year_id: string
          last_sequence: number
          source_store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          financial_year_id: string
          last_sequence?: number
          source_store_id: string
          updated_at?: string
        }
        Update: {
          financial_year_id?: string
          last_sequence?: number
          source_store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "challan_sequences_financial_year_id_fkey"
            columns: ["financial_year_id"]
            isOneToOne: false
            referencedRelation: "financial_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "challan_sequences_source_store_id_fkey"
            columns: ["source_store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      chart_of_accounts: {
        Row: {
          account_type: string
          classification: string
          code: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          is_group: boolean
          name: string
          normal_balance: string
          parent_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_type: string
          classification: string
          code: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_group?: boolean
          name: string
          normal_balance: string
          parent_id?: string | null
          updated_at?: string
        }
        Update: {
          account_type?: string
          classification?: string
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_group?: boolean
          name?: string
          normal_balance?: string
          parent_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chart_of_accounts_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "chart_of_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chart_of_accounts_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "view_trial_balance"
            referencedColumns: ["account_id"]
          },
        ]
      }
      customer_addresses: {
        Row: {
          address: string
          contact_person: string | null
          created_at: string
          customer_id: string
          id: string
          is_default: boolean
          label: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address: string
          contact_person?: string | null
          created_at?: string
          customer_id: string
          id?: string
          is_default?: boolean
          label?: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string
          contact_person?: string | null
          created_at?: string
          customer_id?: string
          id?: string
          is_default?: boolean
          label?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_addresses_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_balances"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "customer_addresses_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_ledger: {
        Row: {
          created_at: string
          credit_amount: number
          customer_id: string
          debit_amount: number
          id: string
          notes: string | null
          reference_id: string | null
          reference_type: string | null
          store_id: string
          transaction_date: string
          transaction_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credit_amount?: number
          customer_id: string
          debit_amount?: number
          id?: string
          notes?: string | null
          reference_id?: string | null
          reference_type?: string | null
          store_id: string
          transaction_date?: string
          transaction_type: string
        }
        Update: {
          created_at?: string
          credit_amount?: number
          customer_id?: string
          debit_amount?: number
          id?: string
          notes?: string | null
          reference_id?: string | null
          reference_type?: string | null
          store_id?: string
          transaction_date?: string
          transaction_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_ledger_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_balances"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "customer_ledger_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_ledger_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          address: string | null
          created_at: string
          credit_limit: number
          email: string | null
          gst_number: string | null
          gst_type: string | null
          id: string
          legal_name: string | null
          name: string
          notes: string | null
          pan: string | null
          phone: string | null
          state_code: string | null
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          credit_limit?: number
          email?: string | null
          gst_number?: string | null
          gst_type?: string | null
          id?: string
          legal_name?: string | null
          name: string
          notes?: string | null
          pan?: string | null
          phone?: string | null
          state_code?: string | null
          store_id: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          credit_limit?: number
          email?: string | null
          gst_number?: string | null
          gst_type?: string | null
          id?: string
          legal_name?: string | null
          name?: string
          notes?: string | null
          pan?: string | null
          phone?: string | null
          state_code?: string | null
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_state_code_fkey"
            columns: ["state_code"]
            isOneToOne: false
            referencedRelation: "gst_states"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "customers_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_business_kpis: {
        Row: {
          collections_amount: number
          created_at: string | null
          date: string
          dead_stock_value: number
          delivery_success_rate: number
          gross_margin: number
          id: string
          inventory_value: number
          pending_collections: number
          sales_amount: number
          store_id: string
        }
        ComputedFields: never
        Insert: {
          collections_amount?: number
          created_at?: string | null
          date: string
          dead_stock_value?: number
          delivery_success_rate?: number
          gross_margin?: number
          id?: string
          inventory_value?: number
          pending_collections?: number
          sales_amount?: number
          store_id: string
        }
        Update: {
          collections_amount?: number
          created_at?: string | null
          date?: string
          dead_stock_value?: number
          delivery_success_rate?: number
          gross_margin?: number
          id?: string
          inventory_value?: number
          pending_collections?: number
          sales_amount?: number
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_business_kpis_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      digest_runs: {
        Row: {
          created_at: string
          error: string | null
          id: string
          mode: string
          recipients: number
          run_date: string
          status: string
          store_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          id?: string
          mode: string
          recipients?: number
          run_date: string
          status: string
          store_id: string
        }
        Update: {
          created_at?: string
          error?: string | null
          id?: string
          mode?: string
          recipients?: number
          run_date?: string
          status?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "digest_runs_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      fin_accounts: {
        Row: {
          color: string | null
          created_at: string
          currency: string
          id: string
          name: string
          opening_balance: number
          status: string
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          currency?: string
          id?: string
          name: string
          opening_balance?: number
          status?: string
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          color?: string | null
          created_at?: string
          currency?: string
          id?: string
          name?: string
          opening_balance?: number
          status?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      fin_audit_logs: {
        Row: {
          action: string
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          new_data: Json | null
          old_data: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      fin_categories: {
        Row: {
          color: string
          created_at: string
          icon: string
          id: string
          is_system: boolean
          name: string
          type: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          icon?: string
          id?: string
          is_system?: boolean
          name: string
          type: string
          user_id?: string | null
        }
        Update: {
          color?: string
          created_at?: string
          icon?: string
          id?: string
          is_system?: boolean
          name?: string
          type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      fin_daily_summaries: {
        Row: {
          created_at: string
          id: string
          largest_expense_amount: number
          largest_expense_category: string | null
          net_movement: number
          summary_date: string
          total_expense: number
          total_income: number
          transaction_count: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          largest_expense_amount?: number
          largest_expense_category?: string | null
          net_movement?: number
          summary_date: string
          total_expense?: number
          total_income?: number
          transaction_count?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          largest_expense_amount?: number
          largest_expense_category?: string | null
          net_movement?: number
          summary_date?: string
          total_expense?: number
          total_income?: number
          transaction_count?: number
          user_id?: string
        }
        Relationships: []
      }
      fin_profiles: {
        Row: {
          created_at: string
          currency: string
          email: string | null
          full_name: string | null
          id: string
          onboarding_completed: boolean
          summary_time: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          email?: string | null
          full_name?: string | null
          id: string
          onboarding_completed?: boolean
          summary_time?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          email?: string | null
          full_name?: string | null
          id?: string
          onboarding_completed?: boolean
          summary_time?: string
          updated_at?: string
        }
        Relationships: []
      }
      fin_transaction_entries: {
        Row: {
          account_id: string
          amount: number
          created_at: string
          entry_type: string
          id: string
          transaction_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          amount: number
          created_at?: string
          entry_type: string
          id?: string
          transaction_id: string
        }
        Update: {
          account_id?: string
          amount?: number
          created_at?: string
          entry_type?: string
          id?: string
          transaction_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fin_transaction_entries_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "fin_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fin_transaction_entries_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "fin_transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      fin_transactions: {
        Row: {
          amount: number
          category_id: string | null
          created_at: string
          date: string
          id: string
          note: string | null
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category_id?: string | null
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          category_id?: string | null
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fin_transactions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "fin_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_years: {
        Row: {
          closed_at: string | null
          closed_by: string | null
          created_at: string | null
          end_date: string
          id: string
          is_active: boolean | null
          is_closed: boolean | null
          label: string
          start_date: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          closed_by?: string | null
          created_at?: string | null
          end_date: string
          id?: string
          is_active?: boolean | null
          is_closed?: boolean | null
          label: string
          start_date: string
        }
        Update: {
          closed_at?: string | null
          closed_by?: string | null
          created_at?: string | null
          end_date?: string
          id?: string
          is_active?: boolean | null
          is_closed?: boolean | null
          label?: string
          start_date?: string
        }
        Relationships: []
      }
      gst_states: {
        Row: {
          code: string
          created_at: string | null
          is_union_territory: boolean | null
          name: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string | null
          is_union_territory?: boolean | null
          name: string
        }
        Update: {
          code?: string
          created_at?: string | null
          is_union_territory?: boolean | null
          name?: string
        }
        Relationships: []
      }
      inventory_snapshots: {
        Row: {
          age_days_avg: number | null
          cost_price: number
          created_at: string | null
          dead_stock_value: number | null
          fast_moving_value: number | null
          id: string
          item_id: string | null
          quantity_available: number
          selling_price: number
          slow_moving_value: number | null
          snapshot_date: string
          store_id: string | null
          total_cost: number
          total_value: number
        }
        ComputedFields: never
        Insert: {
          age_days_avg?: number | null
          cost_price?: number
          created_at?: string | null
          dead_stock_value?: number | null
          fast_moving_value?: number | null
          id?: string
          item_id?: string | null
          quantity_available?: number
          selling_price?: number
          slow_moving_value?: number | null
          snapshot_date?: string
          store_id?: string | null
          total_cost?: number
          total_value?: number
        }
        Update: {
          age_days_avg?: number | null
          cost_price?: number
          created_at?: string | null
          dead_stock_value?: number | null
          fast_moving_value?: number | null
          id?: string
          item_id?: string | null
          quantity_available?: number
          selling_price?: number
          slow_moving_value?: number | null
          snapshot_date?: string
          store_id?: string | null
          total_cost?: number
          total_value?: number
        }
        Relationships: [
          {
            foreignKeyName: "inventory_snapshots_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_snapshots_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_sequences: {
        Row: {
          financial_year: string
          id: string
          last_sequence: number
          store_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          financial_year: string
          id?: string
          last_sequence?: number
          store_id: string
          updated_at?: string | null
        }
        Update: {
          financial_year?: string
          id?: string
          last_sequence?: number
          store_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoice_sequences_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      item_opening_balances: {
        Row: {
          created_at: string
          created_by: string | null
          effective_date: string
          financial_year_id: string
          id: string
          item_id: string
          notes: string | null
          opening_quantity: number
          opening_unit_cost: number
          opening_value: number
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          effective_date: string
          financial_year_id: string
          id?: string
          item_id: string
          notes?: string | null
          opening_quantity?: number
          opening_unit_cost?: number
          opening_value?: number
          store_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          effective_date?: string
          financial_year_id?: string
          id?: string
          item_id?: string
          notes?: string | null
          opening_quantity?: number
          opening_unit_cost?: number
          opening_value?: number
          store_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      item_suppliers: {
        Row: {
          created_at: string | null
          id: string
          is_preferred: boolean | null
          item_id: string
          last_cost_price: number | null
          store_id: string
          supplier_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          is_preferred?: boolean | null
          item_id: string
          last_cost_price?: number | null
          store_id: string
          supplier_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_preferred?: boolean | null
          item_id?: string
          last_cost_price?: number | null
          store_id?: string
          supplier_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "item_suppliers_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_suppliers_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_suppliers_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      item_variants: {
        Row: {
          attributes: Json | null
          cost_price: number
          created_at: string | null
          id: string
          is_active: boolean | null
          is_discontinued: boolean
          parent_item_id: string
          quantity_available: number
          selling_price: number
          sku: string | null
          updated_at: string | null
          variant_name: string
        }
        ComputedFields: never
        Insert: {
          attributes?: Json | null
          cost_price?: number
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          is_discontinued?: boolean
          parent_item_id: string
          quantity_available?: number
          selling_price?: number
          sku?: string | null
          updated_at?: string | null
          variant_name: string
        }
        Update: {
          attributes?: Json | null
          cost_price?: number
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          is_discontinued?: boolean
          parent_item_id?: string
          quantity_available?: number
          selling_price?: number
          sku?: string | null
          updated_at?: string | null
          variant_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "item_variants_parent_item_id_fkey"
            columns: ["parent_item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
        ]
      }
      items: {
        Row: {
          brand: string | null
          category_id: string | null
          cost_price: number
          created_at: string | null
          gst_rate: number | null
          hsn_code: string | null
          id: string
          image_url: string | null
          is_discontinued: boolean
          is_tax_inclusive: boolean | null
          last_restocked_date: string | null
          name: string
          quantity_available: number
          selling_price: number
          stock_receive_date: string | null
          store_id: string | null
          supplier_id: string | null
          updated_at: string | null
          warehouse: string | null
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          category_id?: string | null
          cost_price: number
          created_at?: string | null
          gst_rate?: number | null
          hsn_code?: string | null
          id?: string
          image_url?: string | null
          is_discontinued?: boolean
          is_tax_inclusive?: boolean | null
          last_restocked_date?: string | null
          name: string
          quantity_available?: number
          selling_price: number
          stock_receive_date?: string | null
          store_id?: string | null
          supplier_id?: string | null
          updated_at?: string | null
          warehouse?: string | null
        }
        Update: {
          brand?: string | null
          category_id?: string | null
          cost_price?: number
          created_at?: string | null
          gst_rate?: number | null
          hsn_code?: string | null
          id?: string
          image_url?: string | null
          is_discontinued?: boolean
          is_tax_inclusive?: boolean | null
          last_restocked_date?: string | null
          name?: string
          quantity_available?: number
          selling_price?: number
          stock_receive_date?: string | null
          store_id?: string | null
          supplier_id?: string | null
          updated_at?: string | null
          warehouse?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "items_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "items_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_entries: {
        Row: {
          created_at: string
          created_by: string | null
          entry_date: string
          entry_number: string
          id: string
          narration: string | null
          reference_id: string | null
          reference_type: string | null
          status: string
          store_id: string | null
          total_credit: number
          total_debit: number
          updated_at: string
          voucher_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          entry_date?: string
          entry_number: string
          id?: string
          narration?: string | null
          reference_id?: string | null
          reference_type?: string | null
          status?: string
          store_id?: string | null
          total_credit?: number
          total_debit?: number
          updated_at?: string
          voucher_type: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          entry_date?: string
          entry_number?: string
          id?: string
          narration?: string | null
          reference_id?: string | null
          reference_type?: string | null
          status?: string
          store_id?: string | null
          total_credit?: number
          total_debit?: number
          updated_at?: string
          voucher_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "journal_entries_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_entry_lines: {
        Row: {
          account_id: string
          credit_amount: number
          debit_amount: number
          id: string
          journal_entry_id: string
          line_order: number
          narration: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          credit_amount?: number
          debit_amount?: number
          id?: string
          journal_entry_id: string
          line_order?: number
          narration?: string | null
        }
        Update: {
          account_id?: string
          credit_amount?: number
          debit_amount?: number
          id?: string
          journal_entry_id?: string
          line_order?: number
          narration?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "journal_entry_lines_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "chart_of_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journal_entry_lines_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "view_trial_balance"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "journal_entry_lines_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      labor_categories: {
        Row: {
          created_at: string | null
          default_hourly_rate: number | null
          description: string | null
          id: string
          name: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          default_hourly_rate?: number | null
          description?: string | null
          id?: string
          name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          default_hourly_rate?: number | null
          description?: string | null
          id?: string
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      low_stock_alerts: {
        Row: {
          created_at: string
          current_quantity: number
          id: string
          is_resolved: boolean
          item_id: string
          item_name: string
          resolved_at: string | null
          store_id: string | null
          threshold_quantity: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_quantity: number
          id?: string
          is_resolved?: boolean
          item_id: string
          item_name: string
          resolved_at?: string | null
          store_id?: string | null
          threshold_quantity?: number
        }
        Update: {
          created_at?: string
          current_quantity?: number
          id?: string
          is_resolved?: boolean
          item_id?: string
          item_name?: string
          resolved_at?: string | null
          store_id?: string | null
          threshold_quantity?: number
        }
        Relationships: []
      }
      material_consumptions: {
        Row: {
          created_at: string | null
          created_by: string | null
          date: string
          id: string
          material_id: string | null
          notes: string | null
          quantity_used: number
          reference_id: string | null
          reference_type: string
          store_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          date?: string
          id?: string
          material_id?: string | null
          notes?: string | null
          quantity_used: number
          reference_id?: string | null
          reference_type?: string
          store_id?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          date?: string
          id?: string
          material_id?: string | null
          notes?: string | null
          quantity_used?: number
          reference_id?: string | null
          reference_type?: string
          store_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "material_consumptions_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "material_consumptions_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      material_purchases: {
        Row: {
          created_at: string | null
          date: string | null
          id: string
          invoice_number: string | null
          material_id: string | null
          quantity: number
          round_off: number
          store_id: string | null
          supplier_id: string | null
          supplier_order_line_id: string | null
          total_cost: number
          unit_cost: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          date?: string | null
          id?: string
          invoice_number?: string | null
          material_id?: string | null
          quantity: number
          round_off?: number
          store_id?: string | null
          supplier_id?: string | null
          supplier_order_line_id?: string | null
          total_cost: number
          unit_cost: number
        }
        Update: {
          created_at?: string | null
          date?: string | null
          id?: string
          invoice_number?: string | null
          material_id?: string | null
          quantity?: number
          round_off?: number
          store_id?: string | null
          supplier_id?: string | null
          supplier_order_line_id?: string | null
          total_cost?: number
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "material_purchases_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "material_purchases_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "material_purchases_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "material_purchases_supplier_order_line_id_fkey"
            columns: ["supplier_order_line_id"]
            isOneToOne: false
            referencedRelation: "supplier_order_lines"
            referencedColumns: ["id"]
          },
        ]
      }
      material_stock_movements: {
        Row: {
          created_at: string | null
          id: string
          material_id: string | null
          movement_type: string
          notes: string | null
          quantity_change: number
          reference_id: string | null
          reference_type: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          material_id?: string | null
          movement_type: string
          notes?: string | null
          quantity_change: number
          reference_id?: string | null
          reference_type?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          material_id?: string | null
          movement_type?: string
          notes?: string | null
          quantity_change?: number
          reference_id?: string | null
          reference_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "material_stock_movements_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
        ]
      }
      materials: {
        Row: {
          avg_cost: number | null
          cost_price: number
          costing_method: string
          created_at: string | null
          gst_rate: number | null
          hsn_code: string | null
          id: string
          name: string
          quantity_available: number | null
          store_id: string | null
          supplier_id: string | null
          unit: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          avg_cost?: number | null
          cost_price?: number
          costing_method?: string
          created_at?: string | null
          gst_rate?: number | null
          hsn_code?: string | null
          id?: string
          name: string
          quantity_available?: number | null
          store_id?: string | null
          supplier_id?: string | null
          unit?: string | null
          updated_at?: string | null
        }
        Update: {
          avg_cost?: number | null
          cost_price?: number
          costing_method?: string
          created_at?: string | null
          gst_rate?: number | null
          hsn_code?: string | null
          id?: string
          name?: string
          quantity_available?: number | null
          store_id?: string | null
          supplier_id?: string | null
          unit?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "materials_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "materials_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      operational_alerts: {
        Row: {
          ai_confidence: number | null
          ai_recommendation: string | null
          ai_summary: string | null
          alert_type: string
          assigned_to: string | null
          auto_resolved: boolean
          created_at: string | null
          dedupe_key: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          last_numeric_signal: number | null
          last_seen_at: string | null
          last_signal_hash: string | null
          message: string
          metadata: Json | null
          priority_score: number | null
          reopened_from: string | null
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          resolved_source: string | null
          severity: string
          snoozed_until: string | null
          status: string | null
          store_id: string
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ai_confidence?: number | null
          ai_recommendation?: string | null
          ai_summary?: string | null
          alert_type: string
          assigned_to?: string | null
          auto_resolved?: boolean
          created_at?: string | null
          dedupe_key?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          last_numeric_signal?: number | null
          last_seen_at?: string | null
          last_signal_hash?: string | null
          message: string
          metadata?: Json | null
          priority_score?: number | null
          reopened_from?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          resolved_source?: string | null
          severity: string
          snoozed_until?: string | null
          status?: string | null
          store_id: string
          title: string
          updated_at?: string | null
        }
        Update: {
          ai_confidence?: number | null
          ai_recommendation?: string | null
          ai_summary?: string | null
          alert_type?: string
          assigned_to?: string | null
          auto_resolved?: boolean
          created_at?: string | null
          dedupe_key?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          last_numeric_signal?: number | null
          last_seen_at?: string | null
          last_signal_hash?: string | null
          message?: string
          metadata?: Json | null
          priority_score?: number | null
          reopened_from?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          resolved_source?: string | null
          severity?: string
          snoozed_until?: string | null
          status?: string | null
          store_id?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "operational_alerts_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      order_followups: {
        Row: {
          created_at: string
          created_by: string | null
          done_at: string | null
          id: string
          kind: string
          next_action_date: string | null
          note: string | null
          order_id: string
          outcome: string | null
          snooze_until: string | null
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          done_at?: string | null
          id?: string
          kind?: string
          next_action_date?: string | null
          note?: string | null
          order_id: string
          outcome?: string | null
          snooze_until?: string | null
          store_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          done_at?: string | null
          id?: string
          kind?: string
          next_action_date?: string | null
          note?: string | null
          order_id?: string
          outcome?: string | null
          snooze_until?: string | null
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_followups_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "sale_payment_status"
            referencedColumns: ["sale_id"]
          },
          {
            foreignKeyName: "order_followups_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "sales_order_material_cost"
            referencedColumns: ["sales_order_id"]
          },
          {
            foreignKeyName: "order_followups_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_followups_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "view_gstr1_b2b"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "order_followups_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          bank_account_id: string | null
          bank_charges: number | null
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          card_last_four: string | null
          cheque_date: string | null
          cheque_number: string | null
          cleared_at: string | null
          created_at: string | null
          date: string
          description: string | null
          id: string
          net_amount: number | null
          notes: string | null
          payment_gateway: string | null
          payment_method:
            | Database["public"]["Enums"]["payment_method_type"]
            | null
          payment_status: string | null
          reference_id: string | null
          reference_type: string | null
          sale_id: string | null
          store_id: string | null
          supplier_id: string | null
          transaction_reference: string | null
          type: string
          upi_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          bank_account_id?: string | null
          bank_charges?: number | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          card_last_four?: string | null
          cheque_date?: string | null
          cheque_number?: string | null
          cleared_at?: string | null
          created_at?: string | null
          date: string
          description?: string | null
          id?: string
          net_amount?: never
          notes?: string | null
          payment_gateway?: string | null
          payment_method?:
            | Database["public"]["Enums"]["payment_method_type"]
            | null
          payment_status?: string | null
          reference_id?: string | null
          reference_type?: string | null
          sale_id?: string | null
          store_id?: string | null
          supplier_id?: string | null
          transaction_reference?: string | null
          type: string
          upi_id?: string | null
        }
        Update: {
          amount?: number
          bank_account_id?: string | null
          bank_charges?: number | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          card_last_four?: string | null
          cheque_date?: string | null
          cheque_number?: string | null
          cleared_at?: string | null
          created_at?: string | null
          date?: string
          description?: string | null
          id?: string
          net_amount?: never
          notes?: string | null
          payment_gateway?: string | null
          payment_method?:
            | Database["public"]["Enums"]["payment_method_type"]
            | null
          payment_status?: string | null
          reference_id?: string | null
          reference_type?: string | null
          sale_id?: string | null
          store_id?: string | null
          supplier_id?: string | null
          transaction_reference?: string | null
          type?: string
          upi_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_bank_account_id_fkey"
            columns: ["bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sale_payment_status"
            referencedColumns: ["sale_id"]
          },
          {
            foreignKeyName: "payments_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_order_material_cost"
            referencedColumns: ["sales_order_id"]
          },
          {
            foreignKeyName: "payments_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "view_gstr1_b2b"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "payments_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      product_catalog: {
        Row: {
          category_id: string | null
          created_at: string
          created_by: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          sku: string
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          sku: string
          unit?: string
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          sku?: string
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_catalog_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          first_name: string | null
          id: string
          last_name: string | null
          onboarding_completed: boolean
          onboarding_step: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          onboarding_completed?: boolean
          onboarding_step?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          onboarding_completed?: boolean
          onboarding_step?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      purchases: {
        Row: {
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          created_at: string | null
          date: string
          id: string
          invoice_date: string | null
          invoice_number: string | null
          item_id: string | null
          item_name: string
          items: Json | null
          quantity: number
          round_off: number
          status: string
          store_id: string | null
          supplier_id: string | null
          supplier_order_line_id: string | null
          total_cost: number
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string | null
          date: string
          id?: string
          invoice_date?: string | null
          invoice_number?: string | null
          item_id?: string | null
          item_name: string
          items?: Json | null
          quantity: number
          round_off?: number
          status?: string
          store_id?: string | null
          supplier_id?: string | null
          supplier_order_line_id?: string | null
          total_cost: number
          variant_id?: string | null
        }
        Update: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string | null
          date?: string
          id?: string
          invoice_date?: string | null
          invoice_number?: string | null
          item_id?: string | null
          item_name?: string
          items?: Json | null
          quantity?: number
          round_off?: number
          status?: string
          store_id?: string | null
          supplier_id?: string | null
          supplier_order_line_id?: string | null
          total_cost?: number
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchases_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchases_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchases_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchases_supplier_order_line_id_fkey"
            columns: ["supplier_order_line_id"]
            isOneToOne: false
            referencedRelation: "supplier_order_lines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchases_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "item_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_sequences: {
        Row: {
          last_sequence: number
          store_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          last_sequence?: number
          store_id: string
          updated_at?: string | null
        }
        Update: {
          last_sequence?: number
          store_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quote_sequences_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_customizations: {
        Row: {
          bom_component_id: string | null
          created_at: string | null
          id: string
          quantity_used: number
          sale_id: string | null
          selected_material_id: string | null
          selected_option_name: string | null
        }
        ComputedFields: never
        Insert: {
          bom_component_id?: string | null
          created_at?: string | null
          id?: string
          quantity_used: number
          sale_id?: string | null
          selected_material_id?: string | null
          selected_option_name?: string | null
        }
        Update: {
          bom_component_id?: string | null
          created_at?: string | null
          id?: string
          quantity_used?: number
          sale_id?: string | null
          selected_material_id?: string | null
          selected_option_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_sales_customizations_sale_id"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sale_payment_status"
            referencedColumns: ["sale_id"]
          },
          {
            foreignKeyName: "fk_sales_customizations_sale_id"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_order_material_cost"
            referencedColumns: ["sales_order_id"]
          },
          {
            foreignKeyName: "fk_sales_customizations_sale_id"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_sales_customizations_sale_id"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "view_gstr1_b2b"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "fk_sales_customizations_selected_material_id"
            columns: ["selected_material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_customizations_selected_material_id_fkey"
            columns: ["selected_material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_order_bom_snapshot: {
        Row: {
          bom_id: string | null
          bom_name: string | null
          bom_version: number | null
          created_at: string
          id: string
          sales_order_item_id: string
          snapshot_json: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          bom_id?: string | null
          bom_name?: string | null
          bom_version?: number | null
          created_at?: string
          id?: string
          sales_order_item_id: string
          snapshot_json?: NonNullable<Json>
        }
        Update: {
          bom_id?: string | null
          bom_name?: string | null
          bom_version?: number | null
          created_at?: string
          id?: string
          sales_order_item_id?: string
          snapshot_json?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "sales_order_bom_snapshot_sales_order_item_id_fkey"
            columns: ["sales_order_item_id"]
            isOneToOne: false
            referencedRelation: "sales_order_items"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_order_items: {
        Row: {
          cgst_amount: number | null
          cgst_rate: number | null
          created_at: string
          discount: number | null
          gst_rate: number | null
          hsn_code: string | null
          id: string
          igst_amount: number | null
          igst_rate: number | null
          is_removed: boolean
          item_id: string | null
          item_name: string
          order_id: string
          quantity: number
          removal_reason: string | null
          removed_at: string | null
          removed_by: string | null
          sgst_amount: number | null
          sgst_rate: number | null
          stock_deducted: boolean | null
          supplier_id: string | null
          taxable_amount: number | null
          total_price: number
          unit_price: number
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          cgst_amount?: number | null
          cgst_rate?: number | null
          created_at?: string
          discount?: number | null
          gst_rate?: number | null
          hsn_code?: string | null
          id?: string
          igst_amount?: number | null
          igst_rate?: number | null
          is_removed?: boolean
          item_id?: string | null
          item_name: string
          order_id: string
          quantity: number
          removal_reason?: string | null
          removed_at?: string | null
          removed_by?: string | null
          sgst_amount?: number | null
          sgst_rate?: number | null
          stock_deducted?: boolean | null
          supplier_id?: string | null
          taxable_amount?: number | null
          total_price: number
          unit_price: number
          variant_id?: string | null
        }
        Update: {
          cgst_amount?: number | null
          cgst_rate?: number | null
          created_at?: string
          discount?: number | null
          gst_rate?: number | null
          hsn_code?: string | null
          id?: string
          igst_amount?: number | null
          igst_rate?: number | null
          is_removed?: boolean
          item_id?: string | null
          item_name?: string
          order_id?: string
          quantity?: number
          removal_reason?: string | null
          removed_at?: string | null
          removed_by?: string | null
          sgst_amount?: number | null
          sgst_rate?: number | null
          stock_deducted?: boolean | null
          supplier_id?: string | null
          taxable_amount?: number | null
          total_price?: number
          unit_price?: number
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sales_order_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "sale_payment_status"
            referencedColumns: ["sale_id"]
          },
          {
            foreignKeyName: "sales_order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "sales_order_material_cost"
            referencedColumns: ["sales_order_id"]
          },
          {
            foreignKeyName: "sales_order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "view_gstr1_b2b"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "sales_order_items_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "item_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_order_material_usage: {
        Row: {
          created_at: string
          id: string
          material_id: string | null
          material_name: string | null
          quantity_used: number
          sales_order_item_id: string
          source: string
          total_cost: number
          unit_cost: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          material_id?: string | null
          material_name?: string | null
          quantity_used?: number
          sales_order_item_id: string
          source?: string
          total_cost?: number
          unit_cost?: number
        }
        Update: {
          created_at?: string
          id?: string
          material_id?: string | null
          material_name?: string | null
          quantity_used?: number
          sales_order_item_id?: string
          source?: string
          total_cost?: number
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "sales_order_material_usage_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_order_material_usage_sales_order_item_id_fkey"
            columns: ["sales_order_item_id"]
            isOneToOne: false
            referencedRelation: "sales_order_items"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_orders: {
        Row: {
          advance_paid: number | null
          balance_due: number | null
          bom_processed: boolean | null
          cancellation_reason: string | null
          cancelled_at: string | null
          cgst_amount: number | null
          created_at: string
          customer_address: string | null
          customer_id: string | null
          customer_name: string | null
          customer_phone: string | null
          customer_phone_2: string | null
          date: string
          delivered_at: string | null
          delivery_date: string | null
          delivery_delay_reason: string | null
          delivery_status: string
          description: string | null
          document_type: string | null
          id: string
          igst_amount: number | null
          invoice_date: string | null
          invoice_number: string | null
          is_reverse_charge: boolean | null
          order_number: string
          order_sequence: number
          place_of_supply_state_code: string | null
          quote_number: string | null
          quote_status: string | null
          round_off: number
          salesperson_name: string | null
          sgst_amount: number | null
          status: string | null
          stock_deducted: boolean | null
          store_id: string | null
          supplier_id: string | null
          taxable_amount: number | null
          total_amount: number
          total_tax_amount: number | null
          updated_at: string
          workflow_state: string | null
        }
        ComputedFields: never
        Insert: {
          advance_paid?: number | null
          balance_due?: never
          bom_processed?: boolean | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cgst_amount?: number | null
          created_at?: string
          customer_address?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          customer_phone_2?: string | null
          date: string
          delivered_at?: string | null
          delivery_date?: string | null
          delivery_delay_reason?: string | null
          delivery_status?: string
          description?: string | null
          document_type?: string | null
          id?: string
          igst_amount?: number | null
          invoice_date?: string | null
          invoice_number?: string | null
          is_reverse_charge?: boolean | null
          order_number: string
          order_sequence?: number
          place_of_supply_state_code?: string | null
          quote_number?: string | null
          quote_status?: string | null
          round_off?: number
          salesperson_name?: string | null
          sgst_amount?: number | null
          status?: string | null
          stock_deducted?: boolean | null
          store_id?: string | null
          supplier_id?: string | null
          taxable_amount?: number | null
          total_amount?: number
          total_tax_amount?: number | null
          updated_at?: string
          workflow_state?: string | null
        }
        Update: {
          advance_paid?: number | null
          balance_due?: never
          bom_processed?: boolean | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cgst_amount?: number | null
          created_at?: string
          customer_address?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          customer_phone_2?: string | null
          date?: string
          delivered_at?: string | null
          delivery_date?: string | null
          delivery_delay_reason?: string | null
          delivery_status?: string
          description?: string | null
          document_type?: string | null
          id?: string
          igst_amount?: number | null
          invoice_date?: string | null
          invoice_number?: string | null
          is_reverse_charge?: boolean | null
          order_number?: string
          order_sequence?: number
          place_of_supply_state_code?: string | null
          quote_number?: string | null
          quote_status?: string | null
          round_off?: number
          salesperson_name?: string | null
          sgst_amount?: number | null
          status?: string | null
          stock_deducted?: boolean | null
          store_id?: string | null
          supplier_id?: string | null
          taxable_amount?: number | null
          total_amount?: number
          total_tax_amount?: number | null
          updated_at?: string
          workflow_state?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sales_orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_balances"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "sales_orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_orders_place_of_supply_state_code_fkey"
            columns: ["place_of_supply_state_code"]
            isOneToOne: false
            referencedRelation: "gst_states"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "sales_orders_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      security_audit_log: {
        Row: {
          action: string
          created_at: string | null
          id: string
          ip_address: unknown
          record_id: string | null
          table_name: string
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string | null
          id?: string
          ip_address?: unknown
          record_id?: string | null
          table_name: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          id?: string
          ip_address?: unknown
          record_id?: string | null
          table_name?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      stock_adjustments: {
        Row: {
          adjusted_by: string | null
          adjustment_type: string
          created_at: string | null
          id: string
          item_id: string | null
          notes: string | null
          quantity_change: number
          reason: string | null
          store_id: string | null
          updated_at: string | null
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          adjusted_by?: string | null
          adjustment_type: string
          created_at?: string | null
          id?: string
          item_id?: string | null
          notes?: string | null
          quantity_change: number
          reason?: string | null
          store_id?: string | null
          updated_at?: string | null
          variant_id?: string | null
        }
        Update: {
          adjusted_by?: string | null
          adjustment_type?: string
          created_at?: string | null
          id?: string
          item_id?: string | null
          notes?: string | null
          quantity_change?: number
          reason?: string | null
          store_id?: string | null
          updated_at?: string | null
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_adjustments_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_adjustments_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_adjustments_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "item_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_batch_allocations: {
        Row: {
          allocated_at: string
          batch_id: string
          id: string
          quantity: number
          reference_id: string
          reference_type: string
          unit_cost: number
        }
        ComputedFields: never
        Insert: {
          allocated_at?: string
          batch_id: string
          id?: string
          quantity: number
          reference_id: string
          reference_type: string
          unit_cost?: number
        }
        Update: {
          allocated_at?: string
          batch_id?: string
          id?: string
          quantity?: number
          reference_id?: string
          reference_type?: string
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "stock_batch_allocations_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "stock_batches"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_batches: {
        Row: {
          batch_number: string
          created_at: string
          id: string
          initial_quantity: number
          is_active: boolean
          item_id: string
          notes: string | null
          quantity_remaining: number
          received_date: string
          source_id: string | null
          source_type: string
          store_id: string
          unit_cost: number
          updated_at: string
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          batch_number: string
          created_at?: string
          id?: string
          initial_quantity: number
          is_active?: boolean
          item_id: string
          notes?: string | null
          quantity_remaining: number
          received_date?: string
          source_id?: string | null
          source_type: string
          store_id: string
          unit_cost?: number
          updated_at?: string
          variant_id?: string | null
        }
        Update: {
          batch_number?: string
          created_at?: string
          id?: string
          initial_quantity?: number
          is_active?: boolean
          item_id?: string
          notes?: string | null
          quantity_remaining?: number
          received_date?: string
          source_id?: string | null
          source_type?: string
          store_id?: string
          unit_cost?: number
          updated_at?: string
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_batches_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_batches_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_batches_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "item_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_transfer_events: {
        Row: {
          actor_id: string
          created_at: string
          details: NonNullable<Json>
          event_type: string
          id: string
          transfer_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string
          created_at?: string
          details?: NonNullable<Json>
          event_type: string
          id?: string
          transfer_id: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          details?: NonNullable<Json>
          event_type?: string
          id?: string
          transfer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_transfer_events_transfer_id_fkey"
            columns: ["transfer_id"]
            isOneToOne: false
            referencedRelation: "stock_transfers"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_transfer_lines: {
        Row: {
          condition_note: string | null
          created_at: string
          destination_item_id: string
          destination_variant_id: string | null
          id: string
          item_name_snapshot: string
          line_value: number | null
          product_id: string | null
          quantity_damaged: number
          quantity_dispatched: number
          quantity_received: number
          quantity_short: number
          source_item_id: string
          source_variant_id: string | null
          transfer_id: string
          unit_snapshot: string
          unit_transfer_price: number
        }
        ComputedFields: never
        Insert: {
          condition_note?: string | null
          created_at?: string
          destination_item_id: string
          destination_variant_id?: string | null
          id?: string
          item_name_snapshot: string
          line_value?: never
          product_id?: string | null
          quantity_damaged?: number
          quantity_dispatched: number
          quantity_received?: number
          quantity_short?: number
          source_item_id: string
          source_variant_id?: string | null
          transfer_id: string
          unit_snapshot?: string
          unit_transfer_price: number
        }
        Update: {
          condition_note?: string | null
          created_at?: string
          destination_item_id?: string
          destination_variant_id?: string | null
          id?: string
          item_name_snapshot?: string
          line_value?: never
          product_id?: string | null
          quantity_damaged?: number
          quantity_dispatched?: number
          quantity_received?: number
          quantity_short?: number
          source_item_id?: string
          source_variant_id?: string | null
          transfer_id?: string
          unit_snapshot?: string
          unit_transfer_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "stock_transfer_lines_destination_item_id_fkey"
            columns: ["destination_item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_transfer_lines_destination_variant_id_fkey"
            columns: ["destination_variant_id"]
            isOneToOne: false
            referencedRelation: "item_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_transfer_lines_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_transfer_lines_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_transfer_lines_source_variant_id_fkey"
            columns: ["source_variant_id"]
            isOneToOne: false
            referencedRelation: "item_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_transfer_lines_transfer_id_fkey"
            columns: ["transfer_id"]
            isOneToOne: false
            referencedRelation: "stock_transfers"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_transfer_receipt_lines: {
        Row: {
          created_at: string
          discrepancy_note: string | null
          id: string
          quantity_damaged: number
          quantity_received: number
          quantity_short: number
          receipt_id: string
          transfer_line_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discrepancy_note?: string | null
          id?: string
          quantity_damaged?: number
          quantity_received?: number
          quantity_short?: number
          receipt_id: string
          transfer_line_id: string
        }
        Update: {
          created_at?: string
          discrepancy_note?: string | null
          id?: string
          quantity_damaged?: number
          quantity_received?: number
          quantity_short?: number
          receipt_id?: string
          transfer_line_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_transfer_receipt_lines_receipt_id_fkey"
            columns: ["receipt_id"]
            isOneToOne: false
            referencedRelation: "stock_transfer_receipts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_transfer_receipt_lines_transfer_line_id_fkey"
            columns: ["transfer_line_id"]
            isOneToOne: false
            referencedRelation: "stock_transfer_lines"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_transfer_receipts: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          receipt_number: string
          received_at: string
          received_by: string
          transfer_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          receipt_number: string
          received_at?: string
          received_by?: string
          transfer_id: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          receipt_number?: string
          received_at?: string
          received_by?: string
          transfer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_transfer_receipts_transfer_id_fkey"
            columns: ["transfer_id"]
            isOneToOne: false
            referencedRelation: "stock_transfers"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_transfers: {
        Row: {
          challan_number: string | null
          challan_sequence: number | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string
          destination_snapshot: Json | null
          destination_store_id: string
          dispatched_at: string | null
          dispatched_by: string | null
          draft_reference: string
          expected_arrival_date: string | null
          external_document_reference: string | null
          financial_year_id: string | null
          id: string
          lr_number: string | null
          notes: string | null
          planned_dispatch_date: string
          source_snapshot: Json | null
          source_store_id: string
          status: string
          total_quantity: number
          total_value: number
          transfer_reason: string
          transporter_name: string | null
          updated_at: string
          vehicle_number: string | null
        }
        ComputedFields: never
        Insert: {
          challan_number?: string | null
          challan_sequence?: number | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string
          destination_snapshot?: Json | null
          destination_store_id: string
          dispatched_at?: string | null
          dispatched_by?: string | null
          draft_reference?: string
          expected_arrival_date?: string | null
          external_document_reference?: string | null
          financial_year_id?: string | null
          id?: string
          lr_number?: string | null
          notes?: string | null
          planned_dispatch_date?: string
          source_snapshot?: Json | null
          source_store_id: string
          status?: string
          total_quantity?: number
          total_value?: number
          transfer_reason: string
          transporter_name?: string | null
          updated_at?: string
          vehicle_number?: string | null
        }
        Update: {
          challan_number?: string | null
          challan_sequence?: number | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string
          destination_snapshot?: Json | null
          destination_store_id?: string
          dispatched_at?: string | null
          dispatched_by?: string | null
          draft_reference?: string
          expected_arrival_date?: string | null
          external_document_reference?: string | null
          financial_year_id?: string | null
          id?: string
          lr_number?: string | null
          notes?: string | null
          planned_dispatch_date?: string
          source_snapshot?: Json | null
          source_store_id?: string
          status?: string
          total_quantity?: number
          total_value?: number
          transfer_reason?: string
          transporter_name?: string | null
          updated_at?: string
          vehicle_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_transfers_destination_store_id_fkey"
            columns: ["destination_store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_transfers_financial_year_id_fkey"
            columns: ["financial_year_id"]
            isOneToOne: false
            referencedRelation: "financial_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_transfers_source_store_id_fkey"
            columns: ["source_store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_operational_scores: {
        Row: {
          compliance_score: number
          created_at: string | null
          customer_score: number
          date: string
          delivery_score: number
          finance_score: number
          id: string
          inventory_score: number
          overall_score: number
          store_id: string
        }
        ComputedFields: never
        Insert: {
          compliance_score?: number
          created_at?: string | null
          customer_score?: number
          date: string
          delivery_score?: number
          finance_score?: number
          id?: string
          inventory_score?: number
          overall_score?: number
          store_id: string
        }
        Update: {
          compliance_score?: number
          created_at?: string | null
          customer_score?: number
          date?: string
          delivery_score?: number
          finance_score?: number
          id?: string
          inventory_score?: number
          overall_score?: number
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_operational_scores_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_product_items: {
        Row: {
          approved_by: string
          created_at: string
          id: string
          item_id: string
          product_id: string
          store_id: string
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          approved_by?: string
          created_at?: string
          id?: string
          item_id: string
          product_id: string
          store_id: string
          variant_id?: string | null
        }
        Update: {
          approved_by?: string
          created_at?: string
          id?: string
          item_id?: string
          product_id?: string
          store_id?: string
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_product_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_product_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_product_items_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_product_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "item_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      store_transfer_settings: {
        Row: {
          address: string | null
          challan_prefix: string
          contact_person: string | null
          created_at: string
          external_document_note: string | null
          godown_code: string
          phone: string | null
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          challan_prefix?: string
          contact_person?: string | null
          created_at?: string
          external_document_note?: string | null
          godown_code: string
          phone?: string | null
          store_id: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          challan_prefix?: string
          contact_person?: string | null
          created_at?: string
          external_document_note?: string | null
          godown_code?: string
          phone?: string | null
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_transfer_settings_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      stores: {
        Row: {
          created_at: string | null
          email: string | null
          gstin: string | null
          id: string
          invoice_prefix: string | null
          legal_name: string | null
          location: string
          name: string
          pan: string | null
          phone: string | null
          state_code: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email?: string | null
          gstin?: string | null
          id?: string
          invoice_prefix?: string | null
          legal_name?: string | null
          location: string
          name: string
          pan?: string | null
          phone?: string | null
          state_code?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          gstin?: string | null
          id?: string
          invoice_prefix?: string | null
          legal_name?: string | null
          location?: string
          name?: string
          pan?: string | null
          phone?: string | null
          state_code?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stores_state_code_fkey"
            columns: ["state_code"]
            isOneToOne: false
            referencedRelation: "gst_states"
            referencedColumns: ["code"]
          },
        ]
      }
      supplier_ledger: {
        Row: {
          created_at: string
          credit_amount: number | null
          debit_amount: number | null
          description: string | null
          id: string
          invoice_number: string | null
          payment_reference: string | null
          store_id: string
          supplier_id: string
          transaction_date: string
          transaction_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credit_amount?: number | null
          debit_amount?: number | null
          description?: string | null
          id?: string
          invoice_number?: string | null
          payment_reference?: string | null
          store_id: string
          supplier_id: string
          transaction_date?: string
          transaction_type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          credit_amount?: number | null
          debit_amount?: number | null
          description?: string | null
          id?: string
          invoice_number?: string | null
          payment_reference?: string | null
          store_id?: string
          supplier_id?: string
          transaction_date?: string
          transaction_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_ledger_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_ledger_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_opening_balances: {
        Row: {
          balance_type: string
          created_at: string | null
          effective_date: string
          financial_year_id: string | null
          id: string
          notes: string | null
          opening_balance: number
          store_id: string
          supplier_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          balance_type?: string
          created_at?: string | null
          effective_date: string
          financial_year_id?: string | null
          id?: string
          notes?: string | null
          opening_balance?: number
          store_id: string
          supplier_id: string
          updated_at?: string | null
        }
        Update: {
          balance_type?: string
          created_at?: string | null
          effective_date?: string
          financial_year_id?: string | null
          id?: string
          notes?: string | null
          opening_balance?: number
          store_id?: string
          supplier_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_opening_balances_financial_year_id_fkey"
            columns: ["financial_year_id"]
            isOneToOne: false
            referencedRelation: "financial_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_opening_balances_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_opening_balances_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_order_lines: {
        Row: {
          created_at: string
          id: string
          item_id: string | null
          line_type: string
          material_id: string | null
          quantity_ordered: number
          store_id: string
          supplier_order_id: string
          unit_cost: number
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_id?: string | null
          line_type: string
          material_id?: string | null
          quantity_ordered: number
          store_id: string
          supplier_order_id: string
          unit_cost?: number
          variant_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string | null
          line_type?: string
          material_id?: string | null
          quantity_ordered?: number
          store_id?: string
          supplier_order_id?: string
          unit_cost?: number
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_order_lines_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_order_lines_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_order_lines_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_order_lines_supplier_order_id_fkey"
            columns: ["supplier_order_id"]
            isOneToOne: false
            referencedRelation: "supplier_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_order_lines_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "item_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_orders: {
        Row: {
          created_at: string
          created_by: string | null
          expected_date: string | null
          id: string
          notes: string | null
          order_date: string
          order_number: string
          status: string
          store_id: string
          supplier_id: string
          supplier_reference: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          expected_date?: string | null
          id?: string
          notes?: string | null
          order_date?: string
          order_number: string
          status?: string
          store_id: string
          supplier_id: string
          supplier_reference?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          expected_date?: string | null
          id?: string
          notes?: string | null
          order_date?: string
          order_number?: string
          status?: string
          store_id?: string
          supplier_id?: string
          supplier_reference?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_orders_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_store_access: {
        Row: {
          created_at: string
          id: string
          store_id: string
          supplier_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          store_id: string
          supplier_id: string
        }
        Update: {
          created_at?: string
          id?: string
          store_id?: string
          supplier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_store_access_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_store_access_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address: string | null
          contact_person: string | null
          created_at: string
          email: string | null
          gst_type: string | null
          gstin: string | null
          id: string
          is_rcm_applicable: boolean | null
          legal_name: string | null
          name: string
          pan: string | null
          phone: string | null
          state_code: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          gst_type?: string | null
          gstin?: string | null
          id?: string
          is_rcm_applicable?: boolean | null
          legal_name?: string | null
          name: string
          pan?: string | null
          phone?: string | null
          state_code?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          gst_type?: string | null
          gstin?: string | null
          id?: string
          is_rcm_applicable?: boolean | null
          legal_name?: string | null
          name?: string
          pan?: string | null
          phone?: string | null
          state_code?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_state_code_fkey"
            columns: ["state_code"]
            isOneToOne: false
            referencedRelation: "gst_states"
            referencedColumns: ["code"]
          },
        ]
      }
      system_events: {
        Row: {
          created_at: string | null
          entity_id: string | null
          entity_type: string | null
          event_type: string
          id: string
          payload: Json | null
          processed: boolean | null
          processed_at: string | null
          source_operation: string | null
          source_table: string | null
          store_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          event_type: string
          id?: string
          payload?: Json | null
          processed?: boolean | null
          processed_at?: string | null
          source_operation?: string | null
          source_table?: string | null
          store_id?: string | null
        }
        Update: {
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          event_type?: string
          id?: string
          payload?: Json | null
          processed?: boolean | null
          processed_at?: string | null
          source_operation?: string | null
          source_table?: string | null
          store_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "system_events_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_chat_context: {
        Row: {
          active_store_id: string
          ai_conversation_id: string | null
          chat_id: number
          created_at: string
          last_message_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active_store_id: string
          ai_conversation_id?: string | null
          chat_id: number
          created_at?: string
          last_message_at?: string
          updated_at?: string
        }
        Update: {
          active_store_id?: string
          ai_conversation_id?: string | null
          chat_id?: number
          created_at?: string
          last_message_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "telegram_chat_context_active_store_id_fkey"
            columns: ["active_store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telegram_chat_context_ai_conversation_id_fkey"
            columns: ["ai_conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_link_codes: {
        Row: {
          code: string
          created_at: string
          expires_at: string
          id: string
          store_id: string
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          expires_at?: string
          id?: string
          store_id: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string
          id?: string
          store_id?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "telegram_link_codes_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_links: {
        Row: {
          ai_conversation_id: string | null
          chat_id: number
          created_at: string
          id: string
          is_active: boolean
          linked_at: string
          notification_preferences: NonNullable<Json>
          store_id: string
          telegram_first_name: string | null
          telegram_username: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_conversation_id?: string | null
          chat_id: number
          created_at?: string
          id?: string
          is_active?: boolean
          linked_at?: string
          notification_preferences?: NonNullable<Json>
          store_id: string
          telegram_first_name?: string | null
          telegram_username?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_conversation_id?: string | null
          chat_id?: number
          created_at?: string
          id?: string
          is_active?: boolean
          linked_at?: string
          notification_preferences?: NonNullable<Json>
          store_id?: string
          telegram_first_name?: string | null
          telegram_username?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "telegram_links_ai_conversation_id_fkey"
            columns: ["ai_conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telegram_links_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_messages: {
        Row: {
          chat_id: number
          created_at: string
          raw_update: NonNullable<Json>
          text: string | null
          update_id: number
          user_id: number | null
        }
        ComputedFields: never
        Insert: {
          chat_id: number
          created_at?: string
          raw_update: NonNullable<Json>
          text?: string | null
          update_id: number
          user_id?: number | null
        }
        Update: {
          chat_id?: number
          created_at?: string
          raw_update?: NonNullable<Json>
          text?: string | null
          update_id?: number
          user_id?: number | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_store_access: {
        Row: {
          created_at: string | null
          id: string
          store_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          store_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          store_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_store_access_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      year_end_snapshots: {
        Row: {
          balance_type: string | null
          closing_amount: number | null
          closing_quantity: number | null
          created_at: string | null
          entity_id: string
          entity_name: string | null
          financial_year_id: string
          id: string
          metadata: Json | null
          snapshot_type: string
          store_id: string | null
        }
        ComputedFields: never
        Insert: {
          balance_type?: string | null
          closing_amount?: number | null
          closing_quantity?: number | null
          created_at?: string | null
          entity_id: string
          entity_name?: string | null
          financial_year_id: string
          id?: string
          metadata?: Json | null
          snapshot_type: string
          store_id?: string | null
        }
        Update: {
          balance_type?: string | null
          closing_amount?: number | null
          closing_quantity?: number | null
          created_at?: string | null
          entity_id?: string
          entity_name?: string | null
          financial_year_id?: string
          id?: string
          metadata?: Json | null
          snapshot_type?: string
          store_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "year_end_snapshots_financial_year_id_fkey"
            columns: ["financial_year_id"]
            isOneToOne: false
            referencedRelation: "financial_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "year_end_snapshots_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      bank_transaction_ledger: {
        Row: {
          account_name: string | null
          account_number: string | null
          amount: number | null
          bank_charges: number | null
          bank_name: string | null
          card_last_four: string | null
          cheque_date: string | null
          cheque_number: string | null
          cleared_at: string | null
          created_at: string | null
          date: string | null
          description: string | null
          id: string | null
          net_amount: number | null
          payment_gateway: string | null
          payment_method:
            | Database["public"]["Enums"]["payment_method_type"]
            | null
          payment_status: string | null
          store_name: string | null
          supplier_name: string | null
          transaction_reference: string | null
          type: string | null
          upi_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      customer_balances: {
        Row: {
          balance_due: number | null
          customer_id: string | null
          name: string | null
          store_id: string | null
          total_credit: number | null
          total_debit: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "customers_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_summary: {
        Row: {
          net_balance: number | null
          store_id: string | null
          total_payments: number | null
          total_receipts: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "payments_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      sale_payment_status: {
        Row: {
          balance_due: number | null
          customer_address: string | null
          customer_name: string | null
          customer_phone: string | null
          delivery_date: string | null
          delivery_status: string | null
          document_type: string | null
          order_number: string | null
          quote_status: string | null
          sale_date: string | null
          sale_id: string | null
          salesperson_name: string | null
          store_id: string | null
          supplier_id: string | null
          total_paid: number | null
          total_price: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "sales_orders_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_order_material_cost: {
        Row: {
          margin: number | null
          order_number: string | null
          order_total: number | null
          sales_order_id: string | null
          total_material_cost: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      view_gstr1_b2b: {
        Row: {
          cgst_amount: number | null
          igst_amount: number | null
          invoice_date: string | null
          invoice_number: string | null
          invoice_type: string | null
          invoice_value: number | null
          order_id: string | null
          pos_state_code: string | null
          pos_state_name: string | null
          recipient_gstin: string | null
          recipient_name: string | null
          reverse_charge: string | null
          sgst_amount: number | null
          store_name: string | null
          supplier_gstin: string | null
          taxable_amount: number | null
          total_tax_amount: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "sales_orders_place_of_supply_state_code_fkey"
            columns: ["pos_state_code"]
            isOneToOne: false
            referencedRelation: "gst_states"
            referencedColumns: ["code"]
          },
        ]
      }
      view_gstr1_b2cs: {
        Row: {
          invoice_count: number | null
          pos_state_code: string | null
          pos_state_name: string | null
          rate: number | null
          total_cgst: number | null
          total_igst: number | null
          total_sgst: number | null
          total_taxable_value: number | null
          type: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      view_gstr1_hsn_summary: {
        Row: {
          central_tax_amount: number | null
          description: string | null
          hsn_code: string | null
          integrated_tax_amount: number | null
          state_tax_amount: number | null
          taxable_value: number | null
          total_quantity: number | null
          total_tax_amount: number | null
          total_value: number | null
          uqc: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      view_gstr3b_outward_supplies: {
        Row: {
          nature_of_supplies: string | null
          tax_period: string | null
          total_cess: number | null
          total_cgst: number | null
          total_igst: number | null
          total_sgst: number | null
          total_taxable_value: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      view_trial_balance: {
        Row: {
          account_id: string | null
          account_type: string | null
          classification: string | null
          code: string | null
          name: string | null
          net_balance: number | null
          normal_balance: string | null
          total_credit: number | null
          total_debit: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      adjust_material_stock: {
        Args: {
          p_adjustment_type: string
          p_material_id: string
          p_notes?: string
          p_quantity_change: number
        }
        Returns: undefined
      }
      ai_get_cash_position: { Args: { _store_id: string }; Returns: Json }
      ai_get_deliveries: { Args: { _store_id: string }; Returns: Json }
      ai_get_followups: { Args: { _store_id: string }; Returns: Json }
      ai_get_payables: { Args: { _store_id: string }; Returns: Json }
      ai_get_receivables: { Args: { _store_id: string }; Returns: Json }
      ai_get_sales_summary: {
        Args: { _from: string; _store_id: string; _to: string }
        Returns: Json
      }
      ai_get_stock_status: { Args: { _store_id: string }; Returns: Json }
      assert_finance_store_access: {
        Args: { p_store_id?: string }
        Returns: undefined
      }
      calculate_daily_kpis_and_scores: {
        Args: { p_date: string }
        Returns: Json
      }
      calculate_order_taxes: { Args: { p_order_id: string }; Returns: Json }
      can_access_customer_pii: { Args: { _user_id?: string }; Returns: boolean }
      cancel_sales_order: {
        Args: {
          _order_id: string
          _reason: string
          _refund_bank_account_id?: string
          _refund_method?: Database["public"]["Enums"]["payment_method_type"]
          _settlement?: string
        }
        Returns: Json
      }
      cancel_stock_transfer: {
        Args: { _reason: string; _transfer_id: string }
        Returns: undefined
      }
      close_and_rollover_financial_year: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      consume_stock_fifo: {
        Args: {
          p_item_id: string
          p_qty: number
          p_ref_id: string
          p_ref_type: string
          p_store_id: string
          p_variant_id: string
        }
        Returns: number
      }
      convert_quote_to_order: {
        Args: { _new_order_number?: string; _order_id: string }
        Returns: undefined
      }
      create_fin_transaction_atomic: {
        Args: {
          p_amount: number
          p_category_id: string
          p_date: string
          p_entries: Json
          p_note: string
          p_type: string
        }
        Returns: string
      }
      create_sales_order_secure:
        | {
            Args: {
              _advance_bank_account_id?: string
              _advance_paid?: number
              _advance_payment_method?: string
              _customer_address?: string
              _customer_id?: string
              _customer_name?: string
              _customer_phone?: string
              _customizations?: Json
              _date?: string
              _delivery_date?: string
              _delivery_status?: string
              _description?: string
              _document_type?: string
              _items?: Json
              _order_number: string
              _round_off?: number
              _salesperson_name?: string
              _store_id: string
              _supplier_id?: string
              _total_amount?: number
            }
            Returns: string
          }
        | {
            Args: {
              _advance_bank_account_id?: string
              _advance_description?: string
              _advance_paid?: number
              _advance_payment_method?: string
              _advance_transaction_reference?: string
              _customer_address?: string
              _customer_id?: string
              _customer_name?: string
              _customer_phone?: string
              _customizations?: Json
              _date?: string
              _delivery_date?: string
              _delivery_status?: string
              _description?: string
              _document_type?: string
              _items?: Json
              _order_number: string
              _round_off?: number
              _salesperson_name?: string
              _store_id: string
              _supplier_id?: string
              _total_amount?: number
            }
            Returns: string
          }
      create_sales_order_with_secondary_phone:
        | {
            Args: {
              _advance_bank_account_id?: string
              _advance_paid?: number
              _advance_payment_method?: string
              _customer_address?: string
              _customer_id?: string
              _customer_name?: string
              _customer_phone?: string
              _customer_phone_2?: string
              _customizations?: Json
              _date?: string
              _delivery_date?: string
              _delivery_status?: string
              _description?: string
              _document_type?: string
              _items?: Json
              _order_number: string
              _round_off?: number
              _salesperson_name?: string
              _store_id: string
              _supplier_id?: string
              _total_amount?: number
            }
            Returns: string
          }
        | {
            Args: {
              _advance_bank_account_id?: string
              _advance_description?: string
              _advance_paid?: number
              _advance_payment_method?: string
              _advance_transaction_reference?: string
              _customer_address?: string
              _customer_id?: string
              _customer_name?: string
              _customer_phone?: string
              _customer_phone_2?: string
              _customizations?: Json
              _date?: string
              _delivery_date?: string
              _delivery_status?: string
              _description?: string
              _document_type?: string
              _items?: Json
              _order_number: string
              _round_off?: number
              _salesperson_name?: string
              _store_id: string
              _supplier_id?: string
              _total_amount?: number
            }
            Returns: string
          }
      create_stock_transfer_draft: {
        Args: {
          _destination_store_id: string
          _expected_arrival_date: string
          _external_document_reference: string
          _lines: Json
          _lr_number: string
          _notes: string
          _planned_dispatch_date: string
          _source_store_id: string
          _transfer_reason: string
          _transporter_name: string
          _vehicle_number: string
        }
        Returns: string
      }
      create_supplier_order: {
        Args: {
          p_expected_date: string
          p_lines: Json
          p_notes: string
          p_order_date: string
          p_store_id: string
          p_supplier_id: string
          p_supplier_reference: string
        }
        Returns: Json
      }
      cron_check_briefings: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      customer_summary: {
        Args: {
          p_end_date?: string
          p_start_date?: string
          store_uuid?: string
        }
        Returns: {
          balance_due: number
          customer_id: string
          last_order_date: string
          name: string
          phone: string
          store_id: string
          total_orders: number
          total_revenue: number
        }[]
      }
      delete_fin_transaction_atomic: {
        Args: { p_transaction_id: string }
        Returns: boolean
      }
      dispatch_stock_transfer: {
        Args: { _transfer_id: string }
        Returns: string
      }
      generate_ai_insights: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      generate_batch_number: {
        Args: { p_received_date?: string }
        Returns: string
      }
      generate_gst_invoice_number: {
        Args: { p_date?: string; p_store_id: string }
        Returns: string
      }
      generate_quote_number: { Args: { p_store_id: string }; Returns: string }
      get_active_financial_year: {
        Args: Record<PropertyKey, never>
        Returns: {
          closed_at: string | null
          closed_by: string | null
          created_at: string | null
          end_date: string
          id: string
          is_active: boolean | null
          is_closed: boolean | null
          label: string
          start_date: string
        }[]
        SetofOptions: {
          from: "*"
          to: "financial_years"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_aging_analysis: {
        Args: { p_as_of_date?: string; p_store_id?: string; p_type: string }
        Returns: Json
      }
      get_all_users_for_admin: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          email: string
          first_name: string
          last_name: string
          role: string
          store_count: number
          user_id: string
        }[]
      }
      get_bank_reconciliation_statement: {
        Args: { p_as_of_date?: string; p_bank_account_id: string }
        Returns: Json
      }
      get_bank_transactions: {
        Args: { _store_id?: string }
        Returns: {
          account_name: string
          account_number: string
          amount: number
          bank_charges: number
          bank_name: string
          card_last_four: string
          cheque_date: string
          cheque_number: string
          cleared_at: string
          created_at: string
          date: string
          description: string
          id: string
          net_amount: number
          payment_gateway: string
          payment_method: Database["public"]["Enums"]["payment_method_type"]
          payment_status: string
          store_name: string
          supplier_name: string
          transaction_reference: string
          type: string
          upi_id: string
        }[]
      }
      get_batch_analysis: {
        Args: {
          p_include_depleted?: boolean
          p_item_id?: string
          p_store_id?: string
        }
        Returns: {
          age_bucket: string
          age_days: number
          batch_id: string
          batch_number: string
          category_name: string
          initial_quantity: number
          item_id: string
          item_name: string
          notes: string
          quantity_remaining: number
          quantity_sold: number
          received_date: string
          remaining_cost_value: number
          remaining_selling_value: number
          selling_price: number
          source_type: string
          store_id: string
          store_name: string
          unit_cost: number
          variant_id: string
          variant_name: string
        }[]
      }
      get_customer_credit: { Args: { _customer_id: string }; Returns: number }
      get_customer_money_summary: {
        Args: { _customer_id: string }
        Returns: {
          credit_held: number
          credit_limit: number
          last_order_date: string
          open_orders: number
          outstanding: number
          total_billed: number
          total_collected: number
        }[]
      }
      get_delivery_performance: {
        Args: { _months?: number; _store_id: string }
        Returns: {
          avg_delay_days: number
          delivered_count: number
          late_count: number
          month: string
          on_time_count: number
          on_time_rate: number
        }[]
      }
      get_digest_recipients: {
        Args: { _store_id: string }
        Returns: {
          chat_id: number
        }[]
      }
      get_dispatch_board: {
        Args: { _store_id: string }
        Returns: {
          balance_due: number
          bucket: string
          customer_address: string
          customer_id: string
          customer_name: string
          customer_phone: string
          days_overdue: number
          delivery_date: string
          delivery_status: string
          items_count: number
          order_date: string
          order_id: string
          order_number: string
          total_amount: number
        }[]
      }
      get_edge_internal_secret: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_fin_account_balance: {
        Args: { p_account_id: string }
        Returns: number
      }
      get_followup_worklist: {
        Args: { _store_id: string }
        Returns: {
          age_bucket: string
          age_days: number
          balance_due: number
          collected: number
          customer_id: string
          customer_name: string
          customer_phone: string
          delivery_date: string
          delivery_status: string
          document_type: string
          kind: string
          last_followup_at: string
          last_followup_by: string
          last_note: string
          next_action_date: string
          order_date: string
          order_id: string
          order_number: string
          priority: number
          quote_status: string
          snooze_until: string
          snoozed: boolean
          total_amount: number
        }[]
      }
      get_inventory_intelligence: {
        Args: {
          p_age_max_days?: number
          p_age_min_days?: number
          p_brand?: string
          p_category_id?: string
          p_end_date?: string
          p_price_max?: number
          p_price_min?: number
          p_start_date?: string
          p_store_id?: string
          p_supplier_id?: string
          p_warehouse?: string
        }
        Returns: {
          brand: string
          cash_locked: number
          category_id: string
          category_name: string
          cost_price: number
          days_since_last_sale: number
          days_to_sell: number
          gross_profit_period: number
          hero_score: number
          image_url: string
          inventory_cost: number
          inventory_value: number
          item_id: string
          item_name: string
          last_sold_date: string
          monthly_velocity: number
          quantity_available: number
          recommended_action: string
          reorder_status: string
          revenue_period: number
          selling_price: number
          stock_age_bucket: string
          stock_age_days: number
          stock_receive_date: string
          store_id: string
          store_name: string
          supplier_id: string
          supplier_name: string
          units_sold_period: number
          warehouse: string
        }[]
      }
      get_item_sale_batch_allocations: {
        Args: { p_item_id: string; p_store_id?: string }
        Returns: {
          allocated_at: string
          allocated_quantity: number
          allocation_id: string
          batch_id: string
          batch_number: string
          batch_received_date: string
          customer_name: string
          order_date: string
          order_id: string
          order_number: string
          sales_order_item_id: string
          unit_cost: number
          variant_id: string
          variant_name: string
        }[]
      }
      get_ledger_account_statement: {
        Args: {
          p_account_id: string
          p_from_date?: string
          p_store_id?: string
          p_to_date?: string
        }
        Returns: Json
      }
      get_receivables_aging: {
        Args: { _store_id: string }
        Returns: {
          bucket_0_30: number
          bucket_31_60: number
          bucket_61_90: number
          bucket_90_plus: number
          credit_limit: number
          customer_id: string
          customer_name: string
          customer_phone: string
          last_followup_at: string
          last_note: string
          next_action_date: string
          oldest_age_days: number
          oldest_unpaid_date: string
          open_orders: number
          outstanding: number
          total_billed: number
          total_collected: number
        }[]
      }
      get_reorder_intelligence: {
        Args: {
          _horizon_days?: number
          _store_id: string
          _window_days?: number
        }
        Returns: {
          avg_units_per_order: number
          brand: string
          bucket: string
          category_id: string
          category_monthly_rate: number
          category_name: string
          confidence: string
          cost_price: number
          cover_days: number
          current_stock: number
          days_held: number
          days_since_last_sale: number
          days_since_sale: number
          decision: string
          demand_class: string
          demand_rate_basis: string
          estimated_monthly_demand: number
          evidence_sentence: string
          first_sale_date: string
          item_id: string
          item_name: string
          last_purchase_date: string
          last_sale_date: string
          lead_time_demand: number
          net_stock: number
          open_demand: number
          orders_count_30d: number
          orders_count_365d: number
          orders_count_90d: number
          orders_count_ever: number
          quantity_available: number
          selling_months_count: number
          selling_price: number
          stock_value: number
          suggested_order_cost: number
          suggested_qty: number
          supplier_id: string
          supplier_lead_days: number
          supplier_name: string
          units_sold: number
          units_sold_30d: number
          units_sold_365d: number
          units_sold_90d: number
          warehouse: string
        }[]
      }
      get_sales_intelligence_summary: {
        Args: { _end_date?: string; _start_date?: string; _store_id?: string }
        Returns: Json
      }
      get_sales_order_for_user: {
        Args: { _order_id: string }
        Returns: {
          advance_paid: number
          balance_due: number
          cancellation_reason: string
          cancelled_at: string
          created_at: string
          customer_address: string
          customer_name: string
          customer_phone: string
          customer_phone_2: string
          date: string
          delivered_at: string
          delivery_date: string
          delivery_status: string
          description: string
          id: string
          order_number: string
          round_off: number
          sales_order_items: Json
          salesperson_name: string
          status: string
          store_id: string
          supplier_id: string
          total_amount: number
          updated_at: string
        }[]
      }
      get_sales_orders_for_user: {
        Args: {
          _document_type?: string
          _store_id?: string
          p_end_date?: string
          p_start_date?: string
        }
        Returns: {
          advance_paid: number
          balance_due: number
          created_at: string
          customer_address: string
          customer_name: string
          customer_phone: string
          date: string
          delivered_at: string
          delivery_date: string
          delivery_status: string
          description: string
          document_type: string
          id: string
          order_number: string
          quote_status: string
          round_off: number
          salesperson_name: string
          status: string
          store_id: string
          supplier_id: string
          total_amount: number
          updated_at: string
        }[]
      }
      get_sales_orders_secure: {
        Args: {
          _store_id?: string
          _user_id?: string
          p_end_date?: string
          p_start_date?: string
        }
        Returns: {
          advance_paid: number
          balance_due: number
          created_at: string
          customer_address: string
          customer_name: string
          customer_phone: string
          date: string
          delivered_at: string
          delivery_date: string
          delivery_status: string
          description: string
          id: string
          order_number: string
          status: string
          store_id: string
          supplier_id: string
          total_amount: number
          updated_at: string
        }[]
      }
      get_schedule_iii_balance_sheet: {
        Args: { p_as_of_date?: string; p_store_id?: string }
        Returns: Json
      }
      get_schedule_iii_profit_and_loss: {
        Args: { p_from_date?: string; p_store_id?: string; p_to_date?: string }
        Returns: Json
      }
      get_stock_opening_balance: {
        Args: { p_as_of_date: string; p_item_id: string; p_store_id: string }
        Returns: number
      }
      get_stock_opening_value: {
        Args: { p_as_of_date: string; p_item_id: string; p_store_id: string }
        Returns: {
          qty: number
          value: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      import_past_sales_order: {
        Args: {
          _category_name: string
          _cost_price: number
          _customer_name: string
          _discount_pct: number
          _item_name: string
          _order_date: string
          _order_number: string
          _quantity: number
          _salespeople: string
          _store_id: string
          _unit_price: number
        }
        Returns: string
      }
      is_module_enabled: {
        Args: { _module: string; _store_id: string }
        Returns: boolean
      }
      modify_sales_order_line: {
        Args: {
          p_action: string
          p_item_id?: string
          p_item_name?: string
          p_order_id: string
          p_order_line_id?: string
          p_quantity?: number
          p_reason?: string
          p_supplier_id?: string
          p_unit_price?: number
          p_variant_id?: string
        }
        Returns: Json
      }
      notify_telegram: {
        Args: { p_data: Json; p_event: string; p_store_id: string }
        Returns: undefined
      }
      perform_year_end_closing: { Args: { p_year_id: string }; Returns: Json }
      ping: { Args: Record<PropertyKey, never>; Returns: undefined }
      post_journal_entry_atomic: {
        Args: {
          p_entry_date: string
          p_lines: Json
          p_narration: string
          p_reference_id: string
          p_reference_type: string
          p_store_id: string
          p_voucher_type: string
        }
        Returns: string
      }
      process_system_events: { Args: Record<PropertyKey, never>; Returns: Json }
      raise_operational_alert: {
        Args: {
          p_alert_type: string
          p_dedupe_key: string
          p_entity_id: string
          p_entity_type: string
          p_message: string
          p_metadata: Json
          p_numeric_signal: number
          p_priority: number
          p_severity: string
          p_store_id: string
          p_title: string
          p_worsen_ratio?: number
        }
        Returns: string
      }
      reassign_sale_batch_allocation: {
        Args: {
          p_allocation_id: string
          p_quantity?: number
          p_target_batch_id: string
        }
        Returns: Json
      }
      receive_stock_transfer: {
        Args: { _lines: Json; _notes: string; _transfer_id: string }
        Returns: string
      }
      reconcile_bank_transaction: {
        Args: { p_cleared_at?: string; p_payment_id: string }
        Returns: boolean
      }
      refresh_supplier_order_receipt_status_for_order: {
        Args: { p_order_id: string }
        Returns: undefined
      }
      restore_stock_from_allocations: {
        Args: { p_ref_id: string; p_ref_type: string }
        Returns: undefined
      }
      scan_operational_risks: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      search_items_enhanced: {
        Args: {
          category_id_filter?: string
          page_offset?: number
          page_size?: number
          search_term?: string
          show_low_stock_only?: boolean
          store_id_filter?: string
          supplier_id_filter?: string
        }
        Returns: {
          brand: string
          category_id: string
          cost_price: number
          created_at: string
          has_variants: boolean
          id: string
          is_discontinued: boolean
          last_restocked_date: string
          name: string
          quantity_available: number
          selling_price: number
          stock_receive_date: string
          store_id: string
          supplier_id: string
          total_count: number
          total_quantity: number
          updated_at: string
        }[]
      }
      set_supplier_order_status: {
        Args: { p_order_id: string; p_status: string }
        Returns: Json
      }
      update_payment_metadata: {
        Args: {
          p_description?: string
          p_notes?: string
          p_payment_id: string
          p_transaction_reference?: string
        }
        Returns: {
          amount: number
          bank_account_id: string | null
          bank_charges: number | null
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          card_last_four: string | null
          cheque_date: string | null
          cheque_number: string | null
          cleared_at: string | null
          created_at: string | null
          date: string
          description: string | null
          id: string
          net_amount: number | null
          notes: string | null
          payment_gateway: string | null
          payment_method:
            | Database["public"]["Enums"]["payment_method_type"]
            | null
          payment_status: string | null
          reference_id: string | null
          reference_type: string | null
          sale_id: string | null
          store_id: string | null
          supplier_id: string | null
          transaction_reference: string | null
          type: string
          upi_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "payments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_quote_status: {
        Args: { _order_id: string; _quote_status: string }
        Returns: undefined
      }
      user_has_any_store_access: {
        Args: { _user_id?: string }
        Returns: boolean
      }
      user_has_store_access: { Args: { _store_id: string }; Returns: boolean }
    }
    Enums: {
      app_role:
        | "admin"
        | "manager"
        | "employee"
        | "sales_representative"
        | "accountant"
      payment_method_type:
        | "cash"
        | "upi"
        | "bank_transfer"
        | "debit_card"
        | "credit_card"
        | "cheque"
        | "online_wallet"
        | "other"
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
      app_role: [
        "admin",
        "manager",
        "employee",
        "sales_representative",
        "accountant",
      ],
      payment_method_type: [
        "cash",
        "upi",
        "bank_transfer",
        "debit_card",
        "credit_card",
        "cheque",
        "online_wallet",
        "other",
      ],
    },
  },
} as const
