import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { formatCurrency, formatDate } from '../utils/format';
import { Search, FileText, DollarSign, TrendingUp, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import type { Customer, CustomerTransaction, Sale } from '../types';

export default function CustomerLedger() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [transactions, setTransactions] = useState<(CustomerTransaction | Sale)[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCustomer, setSelectedCustomer] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchCustomers();
  }, []);

  async function fetchCustomers() {
    try {
      const { data } = await supabase.from('customers').select('*').eq('is_active', true).order('name');
      setCustomers(data || []);
      if (data && data.length > 0) {
        setSelectedCustomer(data[0].id);
      }
    } catch (error) {
      console.error('Error fetching customers:', error);
    }
  }

  useEffect(() => {
    if (selectedCustomer) {
      fetchTransactions();
    }
  }, [selectedCustomer]);

  async function fetchTransactions() {
    setLoading(true);
    try {
      const [salesRes, paymentsRes] = await Promise.all([
        supabase.from('sales').select('*').eq('customer_id', selectedCustomer).order('sale_date', { ascending: false }),
        supabase.from('customer_transactions').select('*').eq('customer_id', selectedCustomer).order('date', { ascending: false }),
      ]);

      // Combine and sort all transactions
      const allTransactions = [
        ...(salesRes.data || []).map((s: Sale) => ({ ...s, type: 'sale', date: s.sale_date })),
        ...(paymentsRes.data || []).map((p: CustomerTransaction) => ({ ...p, type: 'payment' })),
      ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      setTransactions(allTransactions);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setLoading(false);
    }
  }

  const customer = customers.find((c) => c.id === selectedCustomer);
  const filteredCustomers = customers.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Calculate balance
  let runningBalance = 0;
  const transactionsWithBalance = transactions.map((t: any) => {
    if (t.type === 'sale') {
      runningBalance += t.total_amount - t.amount_paid;
    } else {
      runningBalance -= t.amount;
    }
    return { ...t, balance: runningBalance };
  });

  const totalPurchases = transactions.filter((t: any) => t.type === 'sale').reduce((sum: number, t: any) => sum + t.total_amount, 0);
  const totalPayments = transactions.filter((t: any) => t.type === 'payment').reduce((sum: number, t: any) => sum + t.amount, 0);
  const currentDue = runningBalance;

  if (loading && !selectedCustomer) {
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
            <h1 className="text-2xl font-bold text-[#1D3557]">Customer Ledger</h1>
            <p className="text-gray-500">গ্রাহক খাতা</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Customer List */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 h-fit">
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input type="text" placeholder="Search customer..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg" />
            </div>
            <div className="max-h-[60vh] overflow-auto space-y-2">
              {filteredCustomers.map((cust) => (
                <button
                  key={cust.id}
                  onClick={() => setSelectedCustomer(cust.id)}
                  className={`w-full text-left p-3 rounded-lg transition-colors ${selectedCustomer === cust.id ? 'bg-[#1D3557] text-white' : 'hover:bg-gray-100'}`}
                >
                  <div className="font-medium">{cust.name}</div>
                  {cust.phone && <div className="text-sm opacity-70">{cust.phone}</div>}
                </button>
              ))}
            </div>
          </div>

          {/* Ledger */}
          <div className="lg:col-span-3 space-y-6">
            {customer && (
              <>
                {/* Customer Info */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-[#1D3557]">{customer.name}</h2>
                      {customer.name_bn && <p className="text-gray-500">{customer.name_bn}</p>}
                      {customer.phone && <p className="text-sm text-gray-600">{customer.phone}</p>}
                      {customer.address && <p className="text-sm text-gray-600">{customer.address}</p>}
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-500">Current Due</p>
                      <p className={`text-3xl font-bold ${currentDue > 0 ? 'text-red-600' : 'text-green-600'}`}>{formatCurrency(Math.abs(currentDue))}</p>
                    </div>
                  </div>
                </div>

                {/* Summary */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-[#3B82F6] rounded-lg flex items-center justify-center">
                        <FileText className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Total Purchases</p>
                        <p className="font-bold text-[#3B82F6]">{formatCurrency(totalPurchases)}</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-[#1D9E75] rounded-lg flex items-center justify-center">
                        <ArrowDownToLine className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Total Payments</p>
                        <p className="font-bold text-[#1D9E75]">{formatCurrency(totalPayments)}</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-[#E24B4A] rounded-lg flex items-center justify-center">
                        <DollarSign className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Balance Due</p>
                        <p className="font-bold text-[#E24B4A]">{formatCurrency(currentDue)}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Transaction Table */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-gray-50">
                          <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Date</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Type</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Reference</th>
                          <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Debit (+)</th>
                          <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Credit (-)</th>
                          <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Balance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {transactionsWithBalance.map((t: any, idx) => (
                          <tr key={idx} className="hover:bg-gray-50">
                            <td className="px-4 py-3 text-sm">{formatDate(t.date)}</td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-1 text-xs rounded-full ${t.type === 'sale' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'}`}>
                                {t.type === 'sale' ? 'Sale' : 'Payment'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm">{t.type === 'sale' ? t.invoice_no : '-'}</td>
                            <td className="px-4 py-3 text-right text-blue-600">
                              {t.type === 'sale' ? formatCurrency(t.total_amount - t.amount_paid) : '-'}
                            </td>
                            <td className="px-4 py-3 text-right text-green-600">
                              {t.type === 'payment' ? formatCurrency(t.amount) : '-'}
                            </td>
                            <td className="px-4 py-3 text-right font-medium">{formatCurrency(t.balance)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
