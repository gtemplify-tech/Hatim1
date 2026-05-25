export type UserRole = 'owner' | 'manager' | 'sales' | 'accountant';

export interface User {
  id: string;
  email: string;
  name: string;
  name_bn: string | null;
  role: UserRole;
  phone: string | null;
  is_active: boolean;
}

export interface BusinessSettings {
  id: string;
  business_name: string;
  business_name_bn: string | null;
  phone: string | null;
  email: string | null;
  logo_url: string | null;
  address: string | null;
  website: string | null;
  trade_license: string | null;
}

export interface Branch {
  id: string;
  name: string;
  name_bn: string | null;
  address: string | null;
  phone: string | null;
  is_active: boolean;
}

export interface Shareholder {
  id: string;
  name: string;
  name_bn: string | null;
  phone: string | null;
  address: string | null;
  share_percentage: number;
  is_active: boolean;
}

export interface Account {
  id: string;
  name: string;
  name_bn: string | null;
  account_type: 'cash' | 'bkash' | 'nagad' | 'rocket' | 'bank' | 'cheque' | 'personal';
  account_number: string | null;
  is_active: boolean;
  opening_balance: number;
}

export interface Supplier {
  id: string;
  name: string;
  name_bn: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  contact_person: string | null;
  is_active: boolean;
}

export interface Product {
  id: string;
  product_code: string;
  name: string;
  name_bn: string | null;
  image_url: string | null;
  supplier_id: string | null;
  description: string | null;
  is_active: boolean;
  supplier?: Supplier;
}

export interface Customer {
  id: string;
  name: string;
  name_bn: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  is_active: boolean;
}

export interface ExpenseCategory {
  id: string;
  name: string;
  name_bn: string | null;
  color: string;
  monthly_budget: number;
  is_active: boolean;
}

export interface Expense {
  id: string;
  date: string;
  category_id: string;
  amount: number;
  account_id: string;
  branch_id: string | null;
  notes: string | null;
  category?: ExpenseCategory;
  account?: Account;
  branch?: Branch;
}

export interface PurchaseOrder {
  id: string;
  si_no: string;
  supplier_id: string;
  order_date: string;
  payment_account_id: string | null;
  shipping_status: 'pending' | 'received' | 'partial';
  total_amount: number;
  total_deposit: number;
  total_due: number;
  notes: string | null;
  supplier?: Supplier;
  items?: PurchaseItem[];
}

export interface PurchaseItem {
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
  product?: Product;
}

export interface SupplierTransaction {
  id: string;
  date: string;
  supplier_id: string;
  purchase_order_id: string | null;
  amount: number;
  account_id: string;
  notes: string | null;
  supplier?: Supplier;
  purchase_order?: PurchaseOrder;
}

export interface Inventory {
  id: string;
  product_id: string;
  branch_id: string;
  available_qty: number;
  upcoming_qty: number;
  selling_price: number;
  product?: Product;
  branch?: Branch;
}

export interface InventoryHistory {
  id: string;
  product_id: string;
  branch_id: string;
  change_type: 'purchase_in' | 'sales_out' | 'transfer_in' | 'transfer_out' | 'adjustment' | 'receive';
  qty_change: number;
  qty_before: number;
  qty_after: number;
  reference_type: string | null;
  reference_id: string | null;
  notes: string | null;
  product?: Product;
  branch?: Branch;
}

export interface Sale {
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
  customer?: Customer;
  branch?: Branch;
  items?: SaleItem[];
}

export interface SaleItem {
  id: string;
  sale_id: string;
  product_id: string;
  qty: number;
  unit_price: number;
  discount_percent: number;
  total: number;
  product?: Product;
}

export interface CustomerTransaction {
  id: string;
  date: string;
  customer_id: string;
  sale_id: string | null;
  amount: number;
  account_id: string;
  notes: string | null;
  customer?: Customer;
}

export interface Investment {
  id: string;
  date: string;
  shareholder_id: string;
  investment_amount: number;
  withdraw_amount: number;
  account_id: string;
  notes: string | null;
  shareholder?: Shareholder;
}

export interface ProfitWithdrawal {
  id: string;
  date: string;
  shareholder_id: string;
  amount: number;
  account_id: string;
  profit_month: string | null;
  notes: string | null;
  shareholder?: Shareholder;
}

export interface Loan {
  id: string;
  date: string;
  lender_name: string;
  loan_received: number;
  loan_payment: number;
  account_id: string;
  loan_type: 'bank' | 'personal';
  notes: string | null;
  account?: Account;
}

export interface Adjustment {
  id: string;
  date: string;
  from_account_id: string;
  to_account_id: string;
  amount: number;
  notes: string | null;
  fromAccount?: Account;
  toAccount?: Account;
}

export interface OtherIncome {
  id: string;
  date: string;
  source: string;
  amount: number;
  account_id: string;
  branch_id: string | null;
  notes: string | null;
  account?: Account;
  branch?: Branch;
}

export interface MonthlyTarget {
  id: string;
  year: number;
  month: number;
  sales_target: number;
  profit_target: number;
}

export interface AccountBalance {
  account_id: string;
  account_name: string;
  account_name_bn: string | null;
  account_type: string;
  opening_balance: number;
  total_invest: number;
  invest_withdraw: number;
  profit_withdraw: number;
  profit_payment: number;
  loan_received: number;
  loan_payment: number;
  supplier_payment: number;
  cash_sales: number;
  other_income: number;
  customer_due_received: number;
  expense_pay: number;
  commission: number;
  adjustments_in: number;
  adjustments_out: number;
  current_balance: number;
}

export const PERMISSIONS = {
  owner: {
    viewPurchasePrice: true,
    changeSettings: true,
    viewAllReports: true,
    manageSales: true,
    managePurchases: true,
    manageExpenses: true,
    manageCustomers: true,
    manageInventory: true,
    manageUsers: true,
    manageAccounts: true,
    manageSuppliers: true,
    manageInvestments: true,
    manageLoans: true,
    manageAdjustments: true,
  },
  manager: {
    viewPurchasePrice: false,
    changeSettings: false,
    viewAllReports: true,
    manageSales: true,
    managePurchases: true,
    manageExpenses: true,
    manageCustomers: true,
    manageInventory: true,
    manageUsers: false,
    manageAccounts: true,
    manageSuppliers: true,
    manageInvestments: false,
    manageLoans: false,
    manageAdjustments: false,
  },
  sales: {
    viewPurchasePrice: false,
    changeSettings: false,
    viewAllReports: false,
    manageSales: true,
    managePurchases: false,
    manageExpenses: false,
    manageCustomers: false,
    manageInventory: false,
    manageUsers: false,
    manageAccounts: false,
    manageSuppliers: false,
    manageInvestments: false,
    manageLoans: false,
    manageAdjustments: false,
  },
  accountant: {
    viewPurchasePrice: false,
    changeSettings: false,
    viewAllReports: true,
    manageSales: false,
    managePurchases: false,
    manageExpenses: true,
    manageCustomers: true,
    manageInventory: false,
    manageUsers: false,
    manageAccounts: false,
    manageSuppliers: false,
    manageInvestments: false,
    manageLoans: true,
    manageAdjustments: true,
  },
} as const;

export type Permission = keyof typeof PERMISSIONS.owner;
