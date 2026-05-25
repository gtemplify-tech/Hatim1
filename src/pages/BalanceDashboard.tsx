import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { formatCurrency, formatDate } from '../utils/format';
import { ChevronDown, ChevronUp, Download, Filter, Wallet, TrendingUp, TrendingDown, AlertTriangle } from 'lucide-react';
import type { Account } from '../types';

interface BalanceRow {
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

export default function BalanceDashboard() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [balanceRows, setBalanceRows] = useState<BalanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [expandedAccount, setExpandedAccount] = useState<string | null>(null);

  useEffect(() => {
    fetchBalances();
  }, [selectedMonth, selectedYear]);

  async function fetchBalances() {
    setLoading(true);
    try {
      const { data: accountsData } = await supabase
        .from('accounts')
        .select('*')
        .eq('is_active', true)
        .order('name');

      setAccounts(accountsData || []);

      if (accountsData && accountsData.length > 0) {
        const startDate = new Date(selectedYear, selectedMonth - 1, 1);
        const endDate = new Date(selectedYear, selectedMonth, 0);

        const rows: BalanceRow[] = await Promise.all(
          accountsData.map(async (account) => {
            const [investments, investmentsWithdraw, profitWithdrawals, loans, supplierTrans, sales, customerTrans, expenses, otherIncome, adjustments] = await Promise.all([
              supabase.from('investments').select('investment_amount').eq('account_id', account.id).gte('date', startDate.toISOString().split('T')[0]).lte('date', endDate.toISOString().split('T')[0]),
              supabase.from('investments').select('withdraw_amount').eq('account_id', account.id).gte('date', startDate.toISOString().split('T')[0]).lte('date', endDate.toISOString().split('T')[0]),
              supabase.from('profit_withdrawals').select('amount').eq('account_id', account.id).gte('date', startDate.toISOString().split('T')[0]).lte('date', endDate.toISOString().split('T')[0]),
              supabase.from('loans').select('loan_received, loan_payment').eq('account_id', account.id).gte('date', startDate.toISOString().split('T')[0]).lte('date', endDate.toISOString().split('T')[0]),
              supabase.from('supplier_transactions').select('amount').eq('account_id', account.id).gte('date', startDate.toISOString().split('T')[0]).lte('date', endDate.toISOString().split('T')[0]),
              supabase.from('sales').select('amount_paid').eq('payment_account_id', account.id).gte('sale_date', startDate.toISOString().split('T')[0]).lte('sale_date', endDate.toISOString().split('T')[0]),
              supabase.from('customer_transactions').select('amount').eq('account_id', account.id).gte('date', startDate.toISOString().split('T')[0]).lte('date', endDate.toISOString().split('T')[0]),
              supabase.from('expenses').select('amount').eq('account_id', account.id).gte('date', startDate.toISOString().split('T')[0]).lte('date', endDate.toISOString().split('T')[0]),
              supabase.from('other_income').select('amount').eq('account_id', account.id).gte('date', startDate.toISOString().split('T')[0]).lte('date', endDate.toISOString().split('T')[0]),
              supabase.from('adjustments').select('amount, from_account_id, to_account_id').or(`from_account_id.eq.${account.id},to_account_id.eq.${account.id}`).gte('date', startDate.toISOString().split('T')[0]).lte('date', endDate.toISOString().split('T')[0]),
            ]);

            const totalInvest = investments.data?.reduce((sum, i) => sum + (i.investment_amount || 0), 0) || 0;
            const investWithdraw = investmentsWithdraw.data?.reduce((sum, i) => sum + (i.withdraw_amount || 0), 0) || 0;
            const profitWithdraw = profitWithdrawals.data?.reduce((sum, p) => sum + p.amount, 0) || 0;
            const loanReceived = loans.data?.reduce((sum, l) => sum + (l.loan_received || 0), 0) || 0;
            const loanPayment = loans.data?.reduce((sum, l) => sum + (l.loan_payment || 0), 0) || 0;
            const supplierPayment = supplierTrans.data?.reduce((sum, s) => sum + s.amount, 0) || 0;
            const cashSales = sales.data?.reduce((sum, s) => sum + (s.amount_paid || 0), 0) || 0;
            const customerDueReceived = customerTrans.data?.reduce((sum, c) => sum + c.amount, 0) || 0;
            const expensePay = expenses.data?.reduce((sum, e) => sum + e.amount, 0) || 0;
            const otherIncomeTotal = otherIncome.data?.reduce((sum, o) => sum + o.amount, 0) || 0;
            const adjustmentsIn = adjustments.data?.filter(a => a.to_account_id === account.id).reduce((sum, a) => sum + a.amount, 0) || 0;
            const adjustmentsOut = adjustments.data?.filter(a => a.from_account_id === account.id).reduce((sum, a) => sum + a.amount, 0) || 0;

            const currentBalance = account.opening_balance + totalInvest + loanReceived + cashSales + customerDueReceived + otherIncomeTotal + adjustmentsIn - investWithdraw - profitWithdraw - loanPayment - supplierPayment - expensePay - adjustmentsOut;

            return {
              account_id: account.id,
              account_name: account.name,
              account_name_bn: account.name_bn,
              account_type: account.account_type,
              opening_balance: account.opening_balance,
              total_invest: totalInvest,
              invest_withdraw: investWithdraw,
              profit_withdraw: profitWithdraw,
              profit_payment: 0,
              loan_received: loanReceived,
              loan_payment: loanPayment,
              supplier_payment: supplierPayment,
              cash_sales: cashSales,
              other_income: otherIncomeTotal,
              customer_due_received: customerDueReceived,
              expense_pay: expensePay,
              commission: 0,
              adjustments_in: adjustmentsIn,
              adjustments_out: adjustmentsOut,
              current_balance: currentBalance,
            };
          })
        );

        setBalanceRows(rows);
      }
    } catch (error) {
      console.error('Error fetching balances:', error);
    } finally {
      setLoading(false);
    }
  }

  const totalCash = balanceRows.reduce((sum, r) => sum + r.current_balance, 0);
  const totalInvestment = balanceRows.reduce((sum, r) => sum + r.total_invest, 0);
  const totalWithdraw = balanceRows.reduce((sum, r) => sum + r.invest_withdraw + r.profit_withdraw, 0);

  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#1D3557]"></div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto">
      <div className="p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#1D3557]">Balance Dashboard</h1>
            <p className="text-gray-500">ব্যালেন্স ড্যাশবোর্ড</p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1D3557]"
            >
              {months.map((month, idx) => (
                <option key={idx} value={idx + 1}>{month}</option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1D3557]"
            >
              {years.map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#1D9E75] rounded-lg flex items-center justify-center">
                <Wallet className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Cash</p>
                <p className="text-2xl font-bold text-[#1D3557]">{formatCurrency(totalCash)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#3B82F6] rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Investment</p>
                <p className="text-2xl font-bold text-[#3B82F6]">{formatCurrency(totalInvestment)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#E24B4A] rounded-lg flex items-center justify-center">
                <TrendingDown className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Withdrawal</p>
                <p className="text-2xl font-bold text-[#E24B4A]">{formatCurrency(totalWithdraw)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Balance Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-[#1D3557] text-white">
                  <th className="px-4 py-3 text-left text-sm font-medium sticky left-0 bg-[#1D3557]">Account</th>
                  <th className="px-4 py-3 text-right text-sm font-medium">Opening</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-green-300">Invest +</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-red-300">Withdraw -</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-red-300">Profit W -</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-green-300">Loan +</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-red-300">Loan Pay -</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-red-300">Supplier -</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-green-300">Sales +</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-green-300">Other +</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-green-300">Customer +</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-red-300">Expense -</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-blue-300">Adj +/-</th>
                  <th className="px-4 py-3 text-right text-sm font-medium bg-[#1D9E75]">Current</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {balanceRows.map((row) => (
                  <tr key={row.account_id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 sticky left-0 bg-white">
                      <div className="font-medium">{row.account_name}</div>
                      {row.account_name_bn && <div className="text-xs text-gray-500">{row.account_name_bn}</div>}
                    </td>
                    <td className="px-4 py-3 text-right">{formatCurrency(row.opening_balance)}</td>
                    <td className="px-4 py-3 text-right text-green-600">{row.total_invest > 0 ? formatCurrency(row.total_invest) : '-'}</td>
                    <td className="px-4 py-3 text-right text-red-600">{row.invest_withdraw > 0 ? formatCurrency(row.invest_withdraw) : '-'}</td>
                    <td className="px-4 py-3 text-right text-red-600">{row.profit_withdraw > 0 ? formatCurrency(row.profit_withdraw) : '-'}</td>
                    <td className="px-4 py-3 text-right text-green-600">{row.loan_received > 0 ? formatCurrency(row.loan_received) : '-'}</td>
                    <td className="px-4 py-3 text-right text-red-600">{row.loan_payment > 0 ? formatCurrency(row.loan_payment) : '-'}</td>
                    <td className="px-4 py-3 text-right text-red-600">{row.supplier_payment > 0 ? formatCurrency(row.supplier_payment) : '-'}</td>
                    <td className="px-4 py-3 text-right text-green-600">{row.cash_sales > 0 ? formatCurrency(row.cash_sales) : '-'}</td>
                    <td className="px-4 py-3 text-right text-green-600">{row.other_income > 0 ? formatCurrency(row.other_income) : '-'}</td>
                    <td className="px-4 py-3 text-right text-green-600">{row.customer_due_received > 0 ? formatCurrency(row.customer_due_received) : '-'}</td>
                    <td className="px-4 py-3 text-right text-red-600">{row.expense_pay > 0 ? formatCurrency(row.expense_pay) : '-'}</td>
                    <td className="px-4 py-3 text-right">
                      {row.adjustments_in > 0 && <span className="text-green-600">+{formatCurrency(row.adjustments_in)}</span>}
                      {row.adjustments_out > 0 && <span className="text-red-600 ml-1">-{formatCurrency(row.adjustments_out)}</span>}
                      {row.adjustments_in === 0 && row.adjustments_out === 0 && '-'}
                    </td>
                    <td className="px-4 py-3 text-right font-bold bg-green-50">{formatCurrency(row.current_balance)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-gray-100 font-bold">
                  <td className="px-4 py-3 sticky left-0 bg-gray-100">Total</td>
                  <td className="px-4 py-3 text-right">{formatCurrency(balanceRows.reduce((s, r) => s + r.opening_balance, 0))}</td>
                  <td className="px-4 py-3 text-right text-green-600">{formatCurrency(totalInvestment)}</td>
                  <td className="px-4 py-3 text-right text-red-600">{formatCurrency(balanceRows.reduce((s, r) => s + r.invest_withdraw, 0))}</td>
                  <td className="px-4 py-3 text-right text-red-600">{formatCurrency(balanceRows.reduce((s, r) => s + r.profit_withdraw, 0))}</td>
                  <td className="px-4 py-3 text-right text-green-600">{formatCurrency(balanceRows.reduce((s, r) => s + r.loan_received, 0))}</td>
                  <td className="px-4 py-3 text-right text-red-600">{formatCurrency(balanceRows.reduce((s, r) => s + r.loan_payment, 0))}</td>
                  <td className="px-4 py-3 text-right text-red-600">{formatCurrency(balanceRows.reduce((s, r) => s + r.supplier_payment, 0))}</td>
                  <td className="px-4 py-3 text-right text-green-600">{formatCurrency(balanceRows.reduce((s, r) => s + r.cash_sales, 0))}</td>
                  <td className="px-4 py-3 text-right text-green-600">{formatCurrency(balanceRows.reduce((s, r) => s + r.other_income, 0))}</td>
                  <td className="px-4 py-3 text-right text-green-600">{formatCurrency(balanceRows.reduce((s, r) => s + r.customer_due_received, 0))}</td>
                  <td className="px-4 py-3 text-right text-red-600">{formatCurrency(balanceRows.reduce((s, r) => s + r.expense_pay, 0))}</td>
                  <td className="px-4 py-3 text-right">{formatCurrency(balanceRows.reduce((s, r) => s + r.adjustments_in - r.adjustments_out, 0))}</td>
                  <td className="px-4 py-3 text-right bg-green-50">{formatCurrency(totalCash)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
