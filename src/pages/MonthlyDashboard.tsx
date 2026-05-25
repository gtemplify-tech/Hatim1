import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { formatCurrency, getMonthName, getMonthNameBn } from '../utils/format';
import { TrendingUp, TrendingDown, DollarSign, ShoppingCart, Package, BarChart3, Activity, Target } from 'lucide-react';
import type { Sale, PurchaseOrder, Expense, MonthlyTarget } from '../types';

interface MonthlyStats {
  sales: number;
  purchases: number;
  expenses: number;
  profit: number;
  salesCount: number;
  purchaseCount: number;
}

export default function MonthlyDashboard() {
  const [stats, setStats] = useState<MonthlyStats>({ sales: 0, purchases: 0, expenses: 0, profit: 0, salesCount: 0, purchaseCount: 0 });
  const [target, setTarget] = useState<MonthlyTarget | null>(null);
  const [topProducts, setTopProducts] = useState<{ name: string; qty: number; total: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => {
    fetchDashboardData();
  }, [selectedMonth, selectedYear]);

  async function fetchDashboardData() {
    setLoading(true);
    try {
      const startDate = new Date(selectedYear, selectedMonth - 1, 1);
      const endDate = new Date(selectedYear, selectedMonth, 0);

      const [salesRes, purchasesRes, expensesRes, targetRes, salesItemsRes] = await Promise.all([
        supabase.from('sales').select('total_amount').gte('sale_date', startDate.toISOString().split('T')[0]).lte('sale_date', endDate.toISOString().split('T')[0]),
        supabase.from('purchase_orders').select('total_amount').gte('order_date', startDate.toISOString().split('T')[0]).lte('order_date', endDate.toISOString().split('T')[0]),
        supabase.from('expenses').select('amount').gte('date', startDate.toISOString().split('T')[0]).lte('date', endDate.toISOString().split('T')[0]),
        supabase.from('monthly_targets').select('*').eq('year', selectedYear).eq('month', selectedMonth).maybeSingle(),
        supabase.from('sales_items').select('qty, total, product:products(name)').gte('created_at', startDate.toISOString()).lte('created_at', endDate.toISOString()),
      ]);

      const sales = salesRes.data?.reduce((sum: number, s: Sale) => sum + s.total_amount, 0) || 0;
      const purchases = purchasesRes.data?.reduce((sum: number, p: PurchaseOrder) => sum + p.total_amount, 0) || 0;
      const expenses = expensesRes.data?.reduce((sum: number, e: Expense) => sum + e.amount, 0) || 0;
      const profit = sales - purchases - expenses;

      setStats({
        sales,
        purchases,
        expenses,
        profit,
        salesCount: salesRes.data?.length || 0,
        purchaseCount: purchasesRes.data?.length || 0,
      });

      setTarget(targetRes.data as MonthlyTarget | null);

      // Calculate top products
      const productStats = new Map<string, { qty: number; total: number }>();
      (salesItemsRes.data || []).forEach((item: any) => {
        const name = item.product?.name || 'Unknown';
        if (!productStats.has(name)) {
          productStats.set(name, { qty: 0, total: 0 });
        }
        const current = productStats.get(name)!;
        current.qty += item.qty;
        current.total += item.total;
      });

      const sortedProducts = Array.from(productStats.entries())
        .map(([name, data]) => ({ name, ...data }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 5);

      setTopProducts(sortedProducts);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }

  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

  const salesProgress = target && target.sales_target > 0 ? (stats.sales / target.sales_target) * 100 : 0;
  const profitProgress = target && target.profit_target > 0 ? (stats.profit / target.profit_target) * 100 : 0;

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
            <h1 className="text-2xl font-bold text-[#1D3557]">Monthly Dashboard</h1>
            <p className="text-gray-500">মাসিক ড্যাশবোর্ড - {getMonthName(selectedMonth)} {selectedYear}</p>
          </div>
          <div className="flex items-center gap-3">
            <select value={selectedMonth} onChange={(e) => setSelectedMonth(parseInt(e.target.value))} className="px-4 py-2 border border-gray-300 rounded-lg">
              {months.map((month, idx) => (
                <option key={idx} value={idx + 1}>{month}</option>
              ))}
            </select>
            <select value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))} className="px-4 py-2 border border-gray-300 rounded-lg">
              {years.map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Main Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#1D9E75] rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Sales</p>
                <p className="text-2xl font-bold text-[#1D9E75]">{formatCurrency(stats.sales)}</p>
                <p className="text-xs text-gray-400">{stats.salesCount} transactions</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#3B82F6] rounded-lg flex items-center justify-center">
                <ShoppingCart className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Purchases</p>
                <p className="text-2xl font-bold text-[#3B82F6]">{formatCurrency(stats.purchases)}</p>
                <p className="text-xs text-gray-400">{stats.purchaseCount} orders</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#E24B4A] rounded-lg flex items-center justify-center">
                <TrendingDown className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Expenses</p>
                <p className="text-2xl font-bold text-[#E24B4A]">{formatCurrency(stats.expenses)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${stats.profit >= 0 ? 'bg-[#1D3557]' : 'bg-rose-600'}`}>
                <DollarSign className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Net Profit</p>
                <p className={`text-2xl font-bold ${stats.profit >= 0 ? 'text-[#1D3557]' : 'text-rose-600'}`}>{formatCurrency(stats.profit)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Target Progress */}
        {target && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
            <h2 className="text-lg font-bold text-[#1D3557] mb-4 flex items-center gap-2">
              <Target className="w-5 h-5" />
              Target Progress
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-gray-600">Sales Target: {formatCurrency(target.sales_target)}</span>
                  <span className="text-sm font-medium">{salesProgress.toFixed(1)}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4">
                  <div className={`h-4 rounded-full ${salesProgress >= 100 ? 'bg-green-500' : 'bg-[#1D3557]'}`} style={{ width: `${Math.min(salesProgress, 100)}%` }}></div>
                </div>
                <p className="text-sm text-gray-500 mt-1">Achieved: {formatCurrency(stats.sales)}</p>
              </div>
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-gray-600">Profit Target: {formatCurrency(target.profit_target)}</span>
                  <span className="text-sm font-medium">{profitProgress.toFixed(1)}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4">
                  <div className={`h-4 rounded-full ${profitProgress >= 100 ? 'bg-green-500' : 'bg-[#1D3557]'}`} style={{ width: `${Math.min(profitProgress, 100)}%` }}></div>
                </div>
                <p className="text-sm text-gray-500 mt-1">Achieved: {formatCurrency(stats.profit)}</p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Income Breakdown */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-bold text-[#1D3557] mb-4">Income Breakdown</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Sales</span>
                <span className="font-medium">{formatCurrency(stats.sales)}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-4">
                <div className="h-4 rounded-full bg-[#1D9E75]" style={{ width: '100%' }}></div>
              </div>
            </div>
          </div>

          {/* Top Products */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-bold text-[#1D3557] mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Top Selling Products
            </h2>
            {topProducts.length > 0 ? (
              <div className="space-y-3">
                {topProducts.map((prod, idx) => (
                  <div key={idx} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded bg-[#1D3557] text-white text-xs flex items-center justify-center">{idx + 1}</span>
                      <div>
                        <p className="font-medium">{prod.name}</p>
                        <p className="text-xs text-gray-500">{prod.qty} units</p>
                      </div>
                    </div>
                    <span className="font-bold text-[#1D3557]">{formatCurrency(prod.total)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No sales data for this month</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
