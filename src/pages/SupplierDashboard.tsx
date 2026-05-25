import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { formatCurrency, formatDate } from '../utils/format';
import { Building2, Package, DollarSign, CreditCard, TrendingUp } from 'lucide-react';
import type { Supplier, PurchaseOrder, SupplierTransaction } from '../types';

interface SupplierStats {
  id: string;
  name: string;
  totalPurchase: number;
  totalPaid: number;
  dueBalance: number;
  orderCount: number;
  progress: number;
}

export default function SupplierDashboard() {
  const [suppliers, setSuppliers] = useState<SupplierStats[]>([]);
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

      const [suppliersRes, ordersRes, transactionsRes] = await Promise.all([
        supabase.from('suppliers').select('*').eq('is_active', true).order('name'),
        supabase.from('purchase_orders').select('*').gte('order_date', startDate.toISOString().split('T')[0]).lte('order_date', endDate.toISOString().split('T')[0]),
        supabase.from('supplier_transactions').select('*').gte('date', startDate.toISOString().split('T')[0]).lte('date', endDate.toISOString().split('T')[0]),
      ]);

      const stats: SupplierStats[] = (suppliersRes.data || []).map((sup: Supplier) => {
        const supplierOrders = ordersRes.data?.filter((o: PurchaseOrder) => o.supplier_id === sup.id) || [];
        const supplierTransactions = transactionsRes.data?.filter((t: SupplierTransaction) => t.supplier_id === sup.id) || [];

        const totalPurchase = supplierOrders.reduce((sum: number, o: PurchaseOrder) => sum + o.total_amount, 0);
        const totalPaid = supplierTransactions.reduce((sum: number, t: SupplierTransaction) => sum + t.amount, 0);
        const dueBalance = totalPurchase - totalPaid;
        const progress = totalPurchase > 0 ? (totalPaid / totalPurchase) * 100 : 0;

        return {
          id: sup.id,
          name: sup.name,
          totalPurchase,
          totalPaid,
          dueBalance,
          orderCount: supplierOrders.length,
          progress,
        };
      });

      setSuppliers(stats);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }

  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

  const totalPurchase = suppliers.reduce((sum, s) => sum + s.totalPurchase, 0);
  const totalPaid = suppliers.reduce((sum, s) => sum + s.totalPaid, 0);
  const totalDue = suppliers.reduce((sum, s) => sum + s.dueBalance, 0);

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
            <h1 className="text-2xl font-bold text-[#1D3557]">Supplier Dashboard</h1>
            <p className="text-gray-500">সরবরাহকারী ড্যাশবোর্ড</p>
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
              <div className="w-12 h-12 bg-[#3B82F6] rounded-lg flex items-center justify-center">
                <Package className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Purchase</p>
                <p className="text-2xl font-bold text-[#3B82F6]">{formatCurrency(totalPurchase)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#1D9E75] rounded-lg flex items-center justify-center">
                <CreditCard className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Paid</p>
                <p className="text-2xl font-bold text-[#1D9E75]">{formatCurrency(totalPaid)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#E24B4A] rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Due</p>
                <p className="text-2xl font-bold text-[#E24B4A]">{formatCurrency(totalDue)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Supplier Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {suppliers.map((supplier) => (
            <div key={supplier.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-4 border-b bg-gray-50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#1D3557] rounded-lg flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-[#1D3557]">{supplier.name}</h3>
                    <p className="text-xs text-gray-500">{supplier.orderCount} orders</p>
                  </div>
                </div>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">Total Purchase</span>
                  <span className="font-medium">{formatCurrency(supplier.totalPurchase)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">Total Paid</span>
                  <span className="font-medium text-green-600">{formatCurrency(supplier.totalPaid)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">Due Balance</span>
                  <span className="font-medium text-red-600">{formatCurrency(supplier.dueBalance)}</span>
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                    <span>Payment Progress</span>
                    <span>{supplier.progress.toFixed(0)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full ${supplier.progress >= 100 ? 'bg-green-500' : supplier.progress >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                      style={{ width: `${Math.min(supplier.progress, 100)}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mt-6">
          <div className="p-4 border-b">
            <h2 className="text-lg font-bold text-[#1D3557]">Summary Table</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Supplier</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Purchase</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Paid</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Due</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {suppliers.map((supplier) => (
                  <tr key={supplier.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{supplier.name}</td>
                    <td className="px-4 py-3 text-right">{formatCurrency(supplier.totalPurchase)}</td>
                    <td className="px-4 py-3 text-right text-green-600">{formatCurrency(supplier.totalPaid)}</td>
                    <td className="px-4 py-3 text-right text-red-600">{formatCurrency(supplier.dueBalance)}</td>
                    <td className="px-4 py-3">
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${supplier.progress >= 100 ? 'bg-green-500' : 'bg-blue-500'}`}
                          style={{ width: `${Math.min(supplier.progress, 100)}%` }}
                        ></div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-gray-100 font-bold">
                  <td className="px-4 py-3">Total</td>
                  <td className="px-4 py-3 text-right">{formatCurrency(totalPurchase)}</td>
                  <td className="px-4 py-3 text-right text-green-600">{formatCurrency(totalPaid)}</td>
                  <td className="px-4 py-3 text-right text-red-600">{formatCurrency(totalDue)}</td>
                  <td className="px-4 py-3"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
