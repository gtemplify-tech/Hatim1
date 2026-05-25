/*
  # Furniture Business Management System - Initial Schema

  Creates all necessary tables for a furniture business management system
  including branches, suppliers, products, inventory, sales, purchases,
  customers, accounts, expenses, and financial tracking.

  Security: RLS enabled on all tables with role-based access policies
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  name text NOT NULL,
  name_bn text,
  role text NOT NULL CHECK (role IN ('owner', 'manager', 'sales', 'accountant')),
  phone text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Business settings
CREATE TABLE IF NOT EXISTS business_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_name text NOT NULL,
  business_name_bn text,
  phone text,
  email text,
  logo_url text,
  address text,
  website text,
  trade_license text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE business_settings ENABLE ROW LEVEL SECURITY;

-- Branches
CREATE TABLE IF NOT EXISTS branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  name_bn text,
  address text,
  phone text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE branches ENABLE ROW LEVEL SECURITY;

-- Shareholders/Owners
CREATE TABLE IF NOT EXISTS shareholders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  name_bn text,
  phone text,
  address text,
  share_percentage decimal(5,2) NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE shareholders ENABLE ROW LEVEL SECURITY;

-- Payment Methods / Accounts
CREATE TABLE IF NOT EXISTS accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  name_bn text,
  account_type text NOT NULL CHECK (account_type IN ('cash', 'bkash', 'nagad', 'rocket', 'bank', 'cheque', 'personal')),
  account_number text,
  is_active boolean DEFAULT true,
  opening_balance decimal(15,2) DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;

-- Suppliers
CREATE TABLE IF NOT EXISTS suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  name_bn text,
  phone text,
  email text,
  address text,
  contact_person text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;

-- Products
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_code text UNIQUE NOT NULL,
  name text NOT NULL,
  name_bn text,
  image_url text,
  supplier_id uuid REFERENCES suppliers(id),
  description text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- Customers
CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  name_bn text,
  phone text,
  email text,
  address text,
  notes text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

-- Monthly Targets
CREATE TABLE IF NOT EXISTS monthly_targets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  year integer NOT NULL,
  month integer NOT NULL CHECK (month >= 1 AND month <= 12),
  sales_target decimal(15,2) DEFAULT 0,
  profit_target decimal(15,2) DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(year, month)
);

ALTER TABLE monthly_targets ENABLE ROW LEVEL SECURITY;

-- Expense Categories
CREATE TABLE IF NOT EXISTS expense_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  name_bn text,
  color text DEFAULT '#6B7280',
  monthly_budget decimal(15,2) DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE expense_categories ENABLE ROW LEVEL SECURITY;

-- Expenses
CREATE TABLE IF NOT EXISTS expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL,
  category_id uuid NOT NULL REFERENCES expense_categories(id),
  amount decimal(15,2) NOT NULL,
  account_id uuid NOT NULL REFERENCES accounts(id),
  branch_id uuid REFERENCES branches(id),
  notes text,
  created_by uuid REFERENCES users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

-- Purchase Orders
CREATE TABLE IF NOT EXISTS purchase_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  si_no text UNIQUE NOT NULL,
  supplier_id uuid NOT NULL REFERENCES suppliers(id),
  order_date date NOT NULL,
  payment_account_id uuid REFERENCES accounts(id),
  shipping_status text DEFAULT 'pending' CHECK (shipping_status IN ('pending', 'received', 'partial')),
  total_amount decimal(15,2) DEFAULT 0,
  total_deposit decimal(15,2) DEFAULT 0,
  total_due decimal(15,2) DEFAULT 0,
  notes text,
  created_by uuid REFERENCES users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;

-- Purchase Items
CREATE TABLE IF NOT EXISTS purchase_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id uuid NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id),
  dp_price decimal(15,2) NOT NULL,
  discount_percent decimal(5,2) DEFAULT 0,
  actual_dp decimal(15,2) NOT NULL,
  qty integer NOT NULL,
  total_amount decimal(15,2) NOT NULL,
  sp_percent decimal(5,2) DEFAULT 0,
  sp_amount decimal(15,2) DEFAULT 0,
  received_qty integer DEFAULT 0,
  receive_date date,
  receiver_name text,
  condition_notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE purchase_items ENABLE ROW LEVEL SECURITY;

-- Supplier Transactions
CREATE TABLE IF NOT EXISTS supplier_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL,
  supplier_id uuid NOT NULL REFERENCES suppliers(id),
  purchase_order_id uuid REFERENCES purchase_orders(id),
  amount decimal(15,2) NOT NULL,
  account_id uuid NOT NULL REFERENCES accounts(id),
  notes text,
  created_by uuid REFERENCES users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE supplier_transactions ENABLE ROW LEVEL SECURITY;

-- Inventory
CREATE TABLE IF NOT EXISTS inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id),
  branch_id uuid NOT NULL REFERENCES branches(id),
  available_qty integer DEFAULT 0,
  upcoming_qty integer DEFAULT 0,
  selling_price decimal(15,2) DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(product_id, branch_id)
);

ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;

-- Inventory History
CREATE TABLE IF NOT EXISTS inventory_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id),
  branch_id uuid NOT NULL REFERENCES branches(id),
  change_type text NOT NULL CHECK (change_type IN ('purchase_in', 'sales_out', 'transfer_in', 'transfer_out', 'adjustment', 'receive')),
  qty_change integer NOT NULL,
  qty_before integer NOT NULL,
  qty_after integer NOT NULL,
  reference_type text,
  reference_id uuid,
  notes text,
  created_by uuid REFERENCES users(id),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE inventory_history ENABLE ROW LEVEL SECURITY;

-- Sales / Invoices
CREATE TABLE IF NOT EXISTS sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_no text UNIQUE NOT NULL,
  customer_id uuid REFERENCES customers(id),
  sale_date date NOT NULL,
  branch_id uuid NOT NULL REFERENCES branches(id),
  payment_method text NOT NULL,
  payment_account_id uuid REFERENCES accounts(id),
  subtotal decimal(15,2) NOT NULL,
  discount_amount decimal(15,2) DEFAULT 0,
  total_amount decimal(15,2) NOT NULL,
  amount_paid decimal(15,2) DEFAULT 0,
  amount_due decimal(15,2) DEFAULT 0,
  notes text,
  created_by uuid REFERENCES users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE sales ENABLE ROW LEVEL SECURITY;

-- Sales Items
CREATE TABLE IF NOT EXISTS sales_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id),
  qty integer NOT NULL,
  unit_price decimal(15,2) NOT NULL,
  discount_percent decimal(5,2) DEFAULT 0,
  total decimal(15,2) NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE sales_items ENABLE ROW LEVEL SECURITY;

-- Customer Transactions
CREATE TABLE IF NOT EXISTS customer_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL,
  customer_id uuid NOT NULL REFERENCES customers(id),
  sale_id uuid REFERENCES sales(id),
  amount decimal(15,2) NOT NULL,
  account_id uuid NOT NULL REFERENCES accounts(id),
  notes text,
  created_by uuid REFERENCES users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE customer_transactions ENABLE ROW LEVEL SECURITY;

-- Investments
CREATE TABLE IF NOT EXISTS investments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL,
  shareholder_id uuid NOT NULL REFERENCES shareholders(id),
  investment_amount decimal(15,2) DEFAULT 0,
  withdraw_amount decimal(15,2) DEFAULT 0,
  account_id uuid NOT NULL REFERENCES accounts(id),
  notes text,
  created_by uuid REFERENCES users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE investments ENABLE ROW LEVEL SECURITY;

-- Profit Withdrawals
CREATE TABLE IF NOT EXISTS profit_withdrawals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL,
  shareholder_id uuid NOT NULL REFERENCES shareholders(id),
  amount decimal(15,2) NOT NULL,
  account_id uuid NOT NULL REFERENCES accounts(id),
  profit_month text,
  notes text,
  created_by uuid REFERENCES users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profit_withdrawals ENABLE ROW LEVEL SECURITY;

-- Loans
CREATE TABLE IF NOT EXISTS loans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL,
  lender_name text NOT NULL,
  loan_received decimal(15,2) DEFAULT 0,
  loan_payment decimal(15,2) DEFAULT 0,
  account_id uuid NOT NULL REFERENCES accounts(id),
  loan_type text NOT NULL CHECK (loan_type IN ('bank', 'personal')),
  notes text,
  created_by uuid REFERENCES users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE loans ENABLE ROW LEVEL SECURITY;

-- Adjustments
CREATE TABLE IF NOT EXISTS adjustments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL,
  from_account_id uuid NOT NULL REFERENCES accounts(id),
  to_account_id uuid NOT NULL REFERENCES accounts(id),
  amount decimal(15,2) NOT NULL,
  notes text,
  created_by uuid REFERENCES users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE adjustments ENABLE ROW LEVEL SECURITY;

-- Other Income
CREATE TABLE IF NOT EXISTS other_income (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL,
  source text NOT NULL,
  amount decimal(15,2) NOT NULL,
  account_id uuid NOT NULL REFERENCES accounts(id),
  branch_id uuid REFERENCES branches(id),
  notes text,
  created_by uuid REFERENCES users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE other_income ENABLE ROW LEVEL SECURITY;

-- Insert default data
INSERT INTO business_settings (business_name, business_name_bn)
VALUES ('Furniture Business', 'ফার্নিচার বিজনেস');

INSERT INTO accounts (name, name_bn, account_type, opening_balance) VALUES
('Cash', 'নগদ', 'cash', 0),
('Main Bank', 'প্রধান ব্যাংক', 'bank', 0),
('bKash', 'বিকাশ', 'bkash', 0),
('Nagad', 'নগদ', 'nagad', 0),
('Rocket', 'রকেট', 'rocket', 0);

INSERT INTO expense_categories (name, name_bn, color) VALUES
('Rent', 'ভাড়া', '#EF4444'),
('Utilities', 'ইউটিলিটি', '#F59E0B'),
('Salaries', 'বেতন', '#10B981'),
('Transport', 'পরিবহন', '#3B82F6'),
('Marketing', 'মার্কেটিং', '#8B5CF6'),
('Maintenance', 'রক্ষণাবেক্ষণ', '#EC4899'),
('Others', 'অন্যান্য', '#6B7280');

INSERT INTO branches (name, name_bn) VALUES ('Main Branch', 'প্রধান শাখা');

-- RLS Policies
CREATE POLICY "Users can view own data"
  ON users FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "View business settings"
  ON business_settings FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage business settings"
  ON business_settings FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'owner'));

CREATE POLICY "Update business settings"
  ON business_settings FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'owner'))
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'owner'));

CREATE POLICY "View branches"
  ON branches FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage branches"
  ON branches FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'owner'));

CREATE POLICY "Update branches"
  ON branches FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'owner'))
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'owner'));

CREATE POLICY "View shareholders"
  ON shareholders FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage shareholders"
  ON shareholders FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'owner'));

CREATE POLICY "Update shareholders"
  ON shareholders FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'owner'))
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'owner'));

CREATE POLICY "View accounts"
  ON accounts FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage accounts"
  ON accounts FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')));

CREATE POLICY "Update accounts"
  ON accounts FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')))
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')));

CREATE POLICY "View suppliers"
  ON suppliers FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage suppliers"
  ON suppliers FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')));

CREATE POLICY "Update suppliers"
  ON suppliers FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')))
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')));

CREATE POLICY "View products"
  ON products FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage products"
  ON products FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')));

CREATE POLICY "Update products"
  ON products FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')))
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')));

CREATE POLICY "View customers"
  ON customers FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage customers"
  ON customers FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')));

CREATE POLICY "Update customers"
  ON customers FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')))
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')));

CREATE POLICY "View monthly targets"
  ON monthly_targets FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage monthly targets"
  ON monthly_targets FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'owner'));

CREATE POLICY "Update monthly targets"
  ON monthly_targets FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'owner'))
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'owner'));

CREATE POLICY "View expense categories"
  ON expense_categories FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage expense categories"
  ON expense_categories FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager', 'accountant')));

CREATE POLICY "Update expense categories"
  ON expense_categories FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager', 'accountant')))
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager', 'accountant')));

CREATE POLICY "View expenses"
  ON expenses FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage expenses"
  ON expenses FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager', 'accountant')));

CREATE POLICY "Update expenses"
  ON expenses FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager', 'accountant')))
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager', 'accountant')));

CREATE POLICY "View purchase orders"
  ON purchase_orders FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage purchase orders"
  ON purchase_orders FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')));

CREATE POLICY "Update purchase orders"
  ON purchase_orders FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')))
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')));

CREATE POLICY "View purchase items"
  ON purchase_items FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage purchase items"
  ON purchase_items FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')));

CREATE POLICY "Update purchase items"
  ON purchase_items FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')))
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')));

CREATE POLICY "View supplier transactions"
  ON supplier_transactions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage supplier transactions"
  ON supplier_transactions FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')));

CREATE POLICY "Update supplier transactions"
  ON supplier_transactions FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')))
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')));

CREATE POLICY "View inventory"
  ON inventory FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage inventory"
  ON inventory FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')));

CREATE POLICY "Update inventory"
  ON inventory FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')))
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')));

CREATE POLICY "View inventory history"
  ON inventory_history FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Insert inventory history"
  ON inventory_history FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager')));

CREATE POLICY "View sales"
  ON sales FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage sales"
  ON sales FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager', 'sales')));

CREATE POLICY "Update sales"
  ON sales FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager', 'sales')))
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager', 'sales')));

CREATE POLICY "View sales items"
  ON sales_items FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage sales items"
  ON sales_items FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager', 'sales')));

CREATE POLICY "View customer transactions"
  ON customer_transactions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage customer transactions"
  ON customer_transactions FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager', 'accountant')));

CREATE POLICY "Update customer transactions"
  ON customer_transactions FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager', 'accountant')))
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'manager', 'accountant')));

CREATE POLICY "View investments"
  ON investments FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage investments"
  ON investments FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'owner'));

CREATE POLICY "Update investments"
  ON investments FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'owner'))
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'owner'));

CREATE POLICY "View profit withdrawals"
  ON profit_withdrawals FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage profit withdrawals"
  ON profit_withdrawals FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'owner'));

CREATE POLICY "View loans"
  ON loans FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage loans"
  ON loans FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'accountant')));

CREATE POLICY "Update loans"
  ON loans FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'accountant')))
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'accountant')));

CREATE POLICY "View adjustments"
  ON adjustments FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage adjustments"
  ON adjustments FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'accountant')));

CREATE POLICY "View other income"
  ON other_income FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Manage other income"
  ON other_income FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'accountant')));

CREATE POLICY "Update other income"
  ON other_income FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'accountant')))
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('owner', 'accountant')));

-- Create indexes
CREATE INDEX idx_purchase_orders_supplier ON purchase_orders(supplier_id);
CREATE INDEX idx_purchase_items_order ON purchase_items(purchase_order_id);
CREATE INDEX idx_inventory_product_branch ON inventory(product_id, branch_id);
CREATE INDEX idx_inventory_history_product ON inventory_history(product_id);
CREATE INDEX idx_sales_customer ON sales(customer_id);
CREATE INDEX idx_sales_date ON sales(sale_date);
CREATE INDEX idx_sales_items_sale ON sales_items(sale_id);
CREATE INDEX idx_customer_transactions_customer ON customer_transactions(customer_id);
CREATE INDEX idx_expenses_date ON expenses(date);
CREATE INDEX idx_supplier_transactions_supplier ON supplier_transactions(supplier_id);