import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { formatCurrency, getMonthName } from '../utils/format';
import { TrendingUp, TrendingDown, DollarSign, Calendar, Award, AlertTriangle, BarChart3 } from 'lucide-react';

interface YearlyStats {
  totalSales: number;
  totalPurchases: number;
  totalExpenses: number;
  totalProfit: number;
  monthlyData: {
    month: number;
    sales: number;
    purchases: number;
    expenses: number;
    profit: number;
  }[];
}

export default function YearlyDashboard() {
  const [stats, setStats] = useState<YearlyStats>({ totalSales: 0, totalPurchases: 0, totalExpenses: 0, totalProfit: 0, monthlyData: [] });
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => {
    fetchDashboardData();
  }, [selectedYear]);

  async function fetchDashboardData() {
    setLoading(true);
    try {
      const startDate = new Date(selectedYear, 0, 1);
      const endDate = new Date(selectedYear, 11, 31);

      const [salesRes, purchasesRes, expensesRes] = await Promise.all([
        supabase.from('sales').select('total_amount, sale_date').gte('sale_date', startDate.toISOString().split('T')[0]).lte('sale_date', endDate.toISOString().split('T')[0]),
        supabase.from('purchase_orders').select('total_amount, order_date').gte('order_date', startDate.toISOString().split('T')[0]).lte('order_date', endDate.toISOString().split('T')[0]),
        supabase.from('expenses').select('amount, date').gte('date', startDate.toISOString().split('T')[0]).lte('date', endDate.toISOString().split('T')[0]),
      ]);

      // Calculate monthly data
      const monthlyData = [];
      for (let month = 1; month <= 12; month++) {
        const monthStart = new Date(selectedYear, month - 1, 1);
        const monthEnd = new Date(selectedYear, month, 0);

        const monthSales = salesRes.data?.filter((s: any) => {
          const date = new Date(s.sale_date);
          return date >= monthStart && date <= monthEnd;
        }).reduce((sum: number, s: any) => sum + s.total_amount, 0) || 0;

        const monthPurchases = purchasesRes.data?.filter((p: any) => {
          const date = new Date(p.order_date);
          return date >= monthStart && date <= monthEnd;
        }).reduce((sum: number, p: any) => sum + p.total_amount, 0) || 0;

        const monthExpenses = expensesRes.data?.filter((e: any) => {
          const date = new Date(e.date);
          return date >= monthStart && date <= monthEnd;
        }).reduce((sum: number, e: any) => sum + e.amount, 0) || 0;

        monthlyData.push({
          month,
          sales: monthSales,
          purchases: monthPurchases,
          expenses: monthExpenses,
          profit: monthSales - monthPurchases - monthExpenses,
        });
      }

      const totalSales = monthlyData.reduce((sum, m) => sum + m.sales, 0);
      const totalPurchases = monthlyData.reduce((sum, m) => sum + m.purchases, 0);
      const totalExpenses = monthlyData.reduce((sum, m) => sum + m.expenses, 0);
      const totalProfit = monthlyData.reduce((sum, m) => sum + m.profit, 0);

      setStats({
        totalSales,
        totalPurchases,
        totalExpenses,
        totalProfit,
        monthlyData,
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

  const bestMonth = stats.monthlyData.reduce((best, current) => current.profit > best.profit ? current : best, stats.monthlyData[0] || { month: 1, profit: 0 });
  const worstMonth = stats.monthlyData.reduce((worst, current) => current.profit < worst.profit ? current : worst, stats.monthlyData[0] || { month: 1, profit: 0 });

  const maxSales = Math.max(...stats.monthlyData.map((m) => m.sales), 1);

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
            <h1 className="text-2xl font-bold text-[#1D3557]">Yearly Dashboard</h1>
            <p className="text-gray-500">বার্ষিক ড্যাশবোর্ড - {selectedYear}</p>
          </div>
          <select value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))} className="px-4 py-2 border border-gray-300 rounded-lg">
            {years.map((year) => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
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
                <p className="text-2xl font-bold text-[#1D9E75]">{formatCurrency(stats.totalSales)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#3B82F6] rounded-lg flex items-center justify-center">
                <TrendingDown className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Purchases</p>
                <p className="text-2xl font-bold text-[#3B82F6]">{formatCurrency(stats.totalPurchases)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#E24B4A] rounded-lg flex items-center justify-center">
                <Calendar className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Expenses</p>
                <p className="text-2xl font-bold text-[#E24B4A]">{formatCurrency(stats.totalExpenses)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${stats.totalProfit >= 0 ? 'bg-[#1D3557]' : 'bg-rose-600'}`}>
                <DollarSign className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Net Profit</p>
                <p className={`text-2xl font-bold ${stats.totalProfit >= 0 ? 'text-[#1D3557]' : 'text-rose-600'}`}>{formatCurrency(stats.totalProfit)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Best/Worst Months */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#1D9E75] rounded-lg flex items-center justify-center">
                <Award className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Best Month</p>
                <p className="text-xl font-bold text-[#1D9E75]">{getMonthName(bestMonth.month)}</p>
                <p className="text-sm text-gray-600">{formatCurrency(bestMonth.profit)} profit</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#F59E0B] rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Worst Month</p>
                <p className="text-xl font-bold text-[#F59E0B]">{getMonthName(worstMonth.month)}</p>
                <p className="text-sm text-gray-600">{formatCurrency(worstMonth.profit)} profit</p>
              </div>
            </div>
          </div>
        </div>

        {/* Month by Month Chart */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-bold text-[#1D3557] mb-6 flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Monthly Performance
          </h2>
          <div className="overflow-x-auto">
            <div className="flex gap-2 min-w-[900px]">
              {stats.monthlyData.map((month) => (
                <div key={month.month} className="flex-1">
                  <div className="text-center mb-2">
                    <p className="text-xs text-gray-500">{getMonthName(month.month).substring(0, 3)}</p>
                  </div>
                  <div className="h-48 bg-gray-100 rounded relative flex flex-col justify-end">
                    {month.sales > 0 && (
                      <div
                        className="bg-[#1D9E75] rounded-t absolute bottom-0 w-full"
                        style={{ height: `${(month.sales / maxSales) * 100}%` }}
                      ></div>
                    )}
                  </div>
                  <div className="text-center mt-2">
                    <p className="text-xs font-medium">{formatCurrency(month.sales)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Monthly Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-4 border-b">
            <h2 className="text-lg font-bold text-[#1D3557]">Monthly Summary</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Month</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Sales</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Purchases</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Expenses</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {stats.monthlyData.map((month) => (
                  <tr key={month.month} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{getMonthName(month.month)}</td>
                    <td className="px-4 py-3 text-right text-green-600">{formatCurrency(month.sales)}</td>
                    <td className="px-4 py-3 text-right text-blue-600">{formatCurrency(month.purchases)}</td>
                    <td className="px-4 py-3 text-right text-red-600">{formatCurrency(month.expenses)}</td>
                    <td className={`px-4 py-3 text-right font-bold ${month.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {formatCurrency(month.profit)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-gray-100 font-bold">
                  <td className="px-4 py-3">Total</td>
                  <td className="px-4 py-3 text-right text-green-600">{formatCurrency(stats.totalSales)}</td>
                  <td className="px-4 py-3 text-right text-blue-600">{formatCurrency(stats.totalPurchases)}</td>
                  <td className="px-4 py-3 text-right text-red-600">{formatCurrency(stats.totalExpenses)}</td>
                  <td className={`px-4 py-3 text-right ${stats.totalProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {formatCurrency(stats.totalProfit)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
