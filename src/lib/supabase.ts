import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          name: string;
          name_bn: string | null;
          role: 'owner' | 'manager' | 'sales' | 'accountant';
          phone: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          name: string;
          name_bn?: string | null;
          role: 'owner' | 'manager' | 'sales' | 'accountant';
          phone?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          name?: string;
          name_bn?: string | null;
          role?: 'owner' | 'manager' | 'sales' | 'accountant';
          phone?: string | null;
          is_active?: boolean;
          updated_at?: string;
        };
      };
      business_settings: {
        Row: {
          id: string;
          business_name: string;
          business_name_bn: string | null;
          phone: string | null;
          email: string | null;
          logo_url: string | null;
          address: string | null;
          website: string | null;
          trade_license: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          business_name: string;
          business_name_bn?: string | null;
          phone?: string | null;
          email?: string | null;
          logo_url?: string | null;
          address?: string | null;
          website?: string | null;
          trade_license?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          business_name?: string;
          business_name_bn?: string | null;
          phone?: string | null;
          email?: string | null;
          logo_url?: string | null;
          address?: string | null;
          website?: string | null;
          trade_license?: string | null;
          updated_at?: string;
        };
      };
      branches: {
        Row: {
          id: string;
          name: string;
          name_bn: string | null;
          address: string | null;
          phone: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          name_bn?: string | null;
          address?: string | null;
          phone?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          name_bn?: string | null;
          address?: string | null;
          phone?: string | null;
          is_active?: boolean;
          updated_at?: string;
        };
      };
      shareholders: {
        Row: {
          id: string;
          name: string;
          name_bn: string | null;
          phone: string | null;
          address: string | null;
          share_percentage: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          name_bn?: string | null;
          phone?: string | null;
          address?: string | null;
          share_percentage: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          name_bn?: string | null;
          phone?: string | null;
          address?: string | null;
          share_percentage?: number;
          is_active?: boolean;
          updated_at?: string;
        };
      };
      accounts: {
        Row: {
          id: string;
          name: string;
          name_bn: string | null;
          account_type: string;
          account_number: string | null;
          is_active: boolean;
          opening_balance: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          name_bn?: string | null;
          account_type: string;
          account_number?: string | null;
          is_active?: boolean;
          opening_balance?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          name_bn?: string | null;
          account_type?: string;
          account_number?: string | null;
          is_active?: boolean;
          opening_balance?: number;
          updated_at?: string;
        };
      };
      suppliers: {
        Row: {
          id: string;
          name: string;
          name_bn: string | null;
          phone: string | null;
          email: string | null;
          address: string | null;
          contact_person: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          name_bn?: string | null;
          phone?: string | null;
          email?: string | null;
          address?: string | null;
          contact_person?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          name_bn?: string | null;
          phone?: string | null;
          email?: string | null;
          address?: string | null;
          contact_person?: string | null;
          is_active?: boolean;
          updated_at?: string;
        };
      };
      products: {
        Row: {
          id: string;
          product_code: string;
          name: string;
          name_bn: string | null;
          image_url: string | null;
          supplier_id: string | null;
          description: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_code: string;
          name: string;
          name_bn?: string | null;
          image_url?: string | null;
          supplier_id?: string | null;
          description?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          product_code?: string;
          name?: string;
          name_bn?: string | null;
          image_url?: string | null;
          supplier_id?: string | null;
          description?: string | null;
          is_active?: boolean;
          updated_at?: string;
        };
      };
      customers: {
        Row: {
          id: string;
          name: string;
          name_bn: string | null;
          phone: string | null;
          email: string | null;
          address: string | null;
          notes: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          name_bn?: string | null;
          phone?: string | null;
          email?: string | null;
          address?: string | null;
          notes?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          name_bn?: string | null;
          phone?: string | null;
          email?: string | null;
          address?: string | null;
          notes?: string | null;
          is_active?: boolean;
          updated_at?: string;
        };
      };
      expense_categories: {
        Row: {
          id: string;
          name: string;
          name_bn: string | null;
          color: string;
          monthly_budget: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          name_bn?: string | null;
          color?: string;
          monthly_budget?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          name_bn?: string | null;
          color?: string;
          monthly_budget?: number;
          is_active?: boolean;
          updated_at?: string;
        };
      };
      expenses: {
        Row: {
          id: string;
          date: string;
          category_id: string;
          amount: number;
          account_id: string;
          branch_id: string | null;
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          date: string;
          category_id: string;
          amount: number;
          account_id: string;
          branch_id?: string | null;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          date?: string;
          category_id?: string;
          amount?: number;
          account_id?: string;
          branch_id?: string | null;
          notes?: string | null;
          updated_at?: string;
        };
      };
      purchase_orders: {
        Row: {
          id: string;
          si_no: string;
          supplier_id: string;
          order_date: string;
          payment_account_id: string | null;
          shipping_status: string;
          total_amount: number;
          total_deposit: number;
          total_due: number;
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          si_no: string;
          supplier_id: string;
          order_date: string;
          payment_account_id?: string | null;
          shipping_status?: string;
          total_amount?: number;
          total_deposit?: number;
          total_due?: number;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          si_no?: string;
          supplier_id?: string;
          order_date?: string;
          payment_account_id?: string | null;
          shipping_status?: string;
          total_amount?: number;
          total_deposit?: number;
          total_due?: number;
          notes?: string | null;
          updated_at?: string;
        };
      };
      purchase_items: {
        Row: {
          id: string;
          purchase_order_id: string;
          product_id: string;
          dp_price: number;
          discount_percent: number;
          actual_dp: number;
          qty: number;
          total_amount: number;
          sp_percent: number;
          sp_amount: number;
          received_qty: number;
          receive_date: string | null;
          receiver_name: string | null;
          condition_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          purchase_order_id: string;
          product_id: string;
          dp_price: number;
          discount_percent?: number;
          actual_dp: number;
          qty: number;
          total_amount: number;
          sp_percent?: number;
          sp_amount?: number;
          received_qty?: number;
          receive_date?: string | null;
          receiver_name?: string | null;
          condition_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          purchase_order_id?: string;
          product_id?: string;
          dp_price?: number;
          discount_percent?: number;
          actual_dp?: number;
          qty?: number;
          total_amount?: number;
          sp_percent?: number;
          sp_amount?: number;
          received_qty?: number;
          receive_date?: string | null;
          receiver_name?: string | null;
          condition_notes?: string | null;
          updated_at?: string;
        };
      };
      supplier_transactions: {
        Row: {
          id: string;
          date: string;
          supplier_id: string;
          purchase_order_id: string | null;
          amount: number;
          account_id: string;
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          date: string;
          supplier_id: string;
          purchase_order_id?: string | null;
          amount: number;
          account_id: string;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          date?: string;
          supplier_id?: string;
          purchase_order_id?: string | null;
          amount?: number;
          account_id?: string;
          notes?: string | null;
          updated_at?: string;
        };
      };
      inventory: {
        Row: {
          id: string;
          product_id: string;
          branch_id: string;
          available_qty: number;
          upcoming_qty: number;
          selling_price: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          branch_id: string;
          available_qty?: number;
          upcoming_qty?: number;
          selling_price?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          branch_id?: string;
          available_qty?: number;
          upcoming_qty?: number;
          selling_price?: number;
          updated_at?: string;
        };
      };
      inventory_history: {
        Row: {
          id: string;
          product_id: string;
          branch_id: string;
          change_type: string;
          qty_change: number;
          qty_before: number;
          qty_after: number;
          reference_type: string | null;
          reference_id: string | null;
          notes: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          branch_id: string;
          change_type: string;
          qty_change: number;
          qty_before: number;
          qty_after: number;
          reference_type?: string | null;
          reference_id?: string | null;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
      };
      sales: {
        Row: {
          id: string;
          invoice_no: string;
          customer_id: string | null;
          sale_date: string;
          branch_id: string;
          payment_method: string;
          payment_account_id: string | null;
          subtotal: number;
          discount_amount: number;
          total_amount: number;
          amount_paid: number;
          amount_due: number;
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          invoice_no: string;
          customer_id?: string | null;
          sale_date: string;
          branch_id: string;
          payment_method: string;
          payment_account_id?: string | null;
          subtotal: number;
          discount_amount?: number;
          total_amount: number;
          amount_paid?: number;
          amount_due?: number;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          invoice_no?: string;
          customer_id?: string | null;
          sale_date?: string;
          branch_id?: string;
          payment_method?: string;
          payment_account_id?: string | null;
          subtotal?: number;
          discount_amount?: number;
          total_amount?: number;
          amount_paid?: number;
          amount_due?: number;
            notes?: string | null;
          updated_at?: string;
        };
      };
      sales_items: {
        Row: {
          id: string;
          sale_id: string;
          product_id: string;
          qty: number;
          unit_price: number;
          discount_percent: number;
          total: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          sale_id: string;
          product_id: string;
          qty: number;
          unit_price: number;
          discount_percent?: number;
          total: number;
          created_at?: string;
        };
      };
      customer_transactions: {
        Row: {
          id: string;
          date: string;
          customer_id: string;
          sale_id: string | null;
          amount: number;
          account_id: string;
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          date: string;
          customer_id: string;
          sale_id?: string | null;
          amount: number;
          account_id: string;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          date?: string;
          customer_id?: string;
          sale_id?: string | null;
          amount?: number;
          account_id?: string;
          notes?: string | null;
          updated_at?: string;
        };
      };
      investments: {
        Row: {
          id: string;
          date: string;
          shareholder_id: string;
          investment_amount: number;
          withdraw_amount: number;
          account_id: string;
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          date: string;
          shareholder_id: string;
          investment_amount?: number;
          withdraw_amount?: number;
          account_id: string;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          date?: string;
          shareholder_id?: string;
          investment_amount?: number;
          withdraw_amount?: number;
          account_id?: string;
          notes?: string | null;
          updated_at?: string;
        };
      };
      profit_withdrawals: {
        Row: {
          id: string;
          date: string;
          shareholder_id: string;
          amount: number;
          account_id: string;
          profit_month: string | null;
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          date: string;
          shareholder_id: string;
          amount: number;
          account_id: string;
          profit_month?: string | null;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          date?: string;
          shareholder_id?: string;
          amount?: number;
          account_id?: string;
          profit_month?: string | null;
          notes?: string | null;
          updated_at?: string;
        };
      };
      loans: {
        Row: {
          id: string;
          date: string;
          lender_name: string;
          loan_received: number;
          loan_payment: number;
          account_id: string;
          loan_type: string;
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          date: string;
          lender_name: string;
          loan_received?: number;
          loan_payment?: number;
          account_id: string;
          loan_type: string;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          date?: string;
          lender_name?: string;
          loan_received?: number;
          loan_payment?: number;
          account_id?: string;
          loan_type?: string;
          notes?: string | null;
          updated_at?: string;
        };
      };
      adjustments: {
        Row: {
          id: string;
          date: string;
          from_account_id: string;
          to_account_id: string;
          amount: number;
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          date: string;
          from_account_id: string;
          to_account_id: string;
          amount: number;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          date?: string;
          from_account_id?: string;
          to_account_id?: string;
          amount?: number;
          notes?: string | null;
          updated_at?: string;
        };
      };
      other_income: {
        Row: {
          id: string;
          date: string;
          source: string;
          amount: number;
          account_id: string;
          branch_id: string | null;
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          date: string;
          source: string;
          amount: number;
          account_id: string;
          branch_id?: string | null;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          date?: string;
          source?: string;
          amount?: number;
          account_id?: string;
          branch_id?: string | null;
          notes?: string | null;
          updated_at?: string;
        };
      };
      monthly_targets: {
        Row: {
          id: string;
          year: number;
          month: number;
          sales_target: number;
          profit_target: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          year: number;
          month: number;
          sales_target?: number;
          profit_target?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          year?: number;
          month?: number;
          sales_target?: number;
          profit_target?: number;
          updated_at?: string;
        };
      };
    };
  };
};
