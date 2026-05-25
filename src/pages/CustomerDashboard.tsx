import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { formatCurrency, getMonthName } from '../utils/format';
import { Users, DollarSign, TrendingUp, PieChart } from 'lucide-react';
import type { Customer, Sale, CustomerTransaction } from '../types';

interface CustomerSummary extends Customer {
  totalPurchases: number;
  totalPayments: number;
  balanceDue: number;
}

export default function CustomerDashboard() {
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => {
    fetchData();
  }, [selectedMonth, selectedYear]);

  async function fetchData() {
    setLoading(true);
    try {
      const startDate = new Date(selectedYear, selectedMonth - 1, 1);
      const endDate = new Date(selectedYear, selectedMonth, 0);

      const [customersRes, salesRes, paymentsRes] = await Promise.all([
        supabase.from('customers').select('*').eq('is_active', true).order('name'),
        supabase.from('sales').select('*'),
        supabase.from('customer_transactions').select('*'),
      ]);

      const customerSummary: CustomerSummary[] = (customersRes.data || []).map((cust: Customer) => {
        const custSales = salesRes.data?.filter((s: Sale) => s.customer_id === cust.id) || [];
        const custPayments = paymentsRes.data?.filter((p: CustomerTransaction) => p.customer_id === cust.id) || [];
        const monthSales = custSales.filter((s) => {
          const date = new Date(s.sale_date);
          return date >= startDate && date <= endDate;
        });
        const monthPayments = custPayments.filter((p) => {
          const date = new Date(p.date);
          return date >= startDate && date <= endDate;
        });

        const totalPurchases = custSales.reduce((sum: number, s: Sale) => sum + s.total_amount, 0);
        const totalPayments = custPayments.reduce((sum: number, p: CustomerTransaction) => sum + p.amount, 0);
        const monthTotalPurchases = monthSales.reduce((sum: number, s: Sale) => sum + s.total_amount, 0);
        const monthTotalPayments = monthPayments.reduce((sum: number, p: CustomerTransaction) => sum + p.amount, 0);

        return {
          ...cust,
          totalPurchases,
          totalPayments,
          balanceDue: totalPurchases - totalPayments,
          monthPurchases: monthTotalPurchases,
          monthPayments: monthTotalPayments,
        } as CustomerSummary & { monthPurchases: number; monthPayments: number };
      });

      setCustomers(customerSummary);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }

  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

  const totalReceivable = customers.reduce((sum, c) => sum + c.balanceDue, 0);
  const monthCollections = customers.reduce((sum: number, c: any) => sum + c.monthPayments, 0);
  const topCustomers = [...customers].sort((a, b) => b.totalPurchases - a.totalPurchases).slice(0, 5);
  const dueCustomers = customers.filter((c) => c.balanceDue > 0).sort((a, b) => b.balanceDue - a.balanceDue);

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
            <h1 className="text-2xl font-bold text-[#1D3557]">Customer Dashboard</h1>
            <p className="text-gray-500">গ্রাহক ড্যাশবোর্ড</p>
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

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#1D3557] rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Customers</p>
                <p className="text-2xl font-bold text-[#1D3557]">{customers.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#E24B4A] rounded-lg flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Receivable</p>
                <p className="text-2xl font-bold text-[#E24B4A]">{formatCurrency(totalReceivable)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#1D9E75] rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">{months[selectedMonth - 1]} Collections</p>
                <p className="text-2xl font-bold text-[#1D9E75]">{formatCurrency(monthCollections)}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Customers */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-4 border-b">
              <h2 className="text-lg font-bold text-[#1D3557] flex items-center gap-2">
                <PieChart className="w-5 h-5" />
                Top Customers
              </h2>
            </div>
            <div className="p-4 space-y-4">
              {topCustomers.map((cust, idx) => (
                <div key={cust.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-[#1D3557] text-white flex items-center justify-center text-sm font-bold">{idx + 1}</span>
                    <div>
                      <p className="font-medium">{cust.name}</p>
                      <p className="text-xs text-gray-500">{cust.totalPayments} payments</p>
                    </div>
                  </div>
                  <p className="font-bold text-[#1D3557]">{formatCurrency(cust.totalPurchases)}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Due Customers */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-4 border-b">
              <h2 className="text-lg font-bold text-[#E24B4A]">Customers with Due</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-600">Customer</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-600">Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {dueCustomers.slice(0, 5).map((cust) => (
                    <tr key={cust.id}>
                      <td className="px-4 py-3 font-medium">{cust.name}</td>
                      <td className="px-4 py-3 text-right text-red-600 font-bold">{formatCurrency(cust.balanceDue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
