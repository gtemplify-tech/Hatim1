import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { formatCurrency, formatDate } from '../utils/format';
import { Plus, Pencil, Trash2, Save, X, Banknote, ArrowDownToLine, ArrowUpFromLine, AlertCircle } from 'lucide-react';
import type { Loan, Account } from '../types';

interface LoanWithBalance extends Loan {
  balance: number;
}

export default function LoansPage() {
  const { user } = useAuth();
  const [loans, setLoans] = useState<LoanWithBalance[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<Loan | null>(null);
  const [saving, setSaving] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'bank' | 'personal'>('all');

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    lender_name: '',
    loan_received: 0,
    loan_payment: 0,
    account_id: '',
    loan_type: 'personal' as 'bank' | 'personal',
    notes: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [loansRes, accountsRes] = await Promise.all([
        supabase.from('loans').select('*, account:accounts(*)').order('date', { ascending: false }),
        supabase.from('accounts').select('*').eq('is_active', true).order('name'),
      ]);

      // Calculate balance for each lender
      const lenders = new Map<string, { received: number; payment: number }>();
      (loansRes.data || []).forEach((loan: Loan) => {
        if (!lenders.has(loan.lender_name)) {
          lenders.set(loan.lender_name, { received: 0, payment: 0 });
        }
        const current = lenders.get(loan.lender_name)!;
        current.received += loan.loan_received;
        current.payment += loan.loan_payment;
      });

      const loansWithBalance = (loansRes.data || []).map((loan: Loan) => {
        const lenderData = lenders.get(loan.lender_name)!;
        return {
          ...loan,
          balance: lenderData.received - lenderData.payment,
        };
      });

      setLoans(loansWithBalance as LoanWithBalance[]);
      setAccounts(accountsRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (editItem) {
      setFormData({
        date: editItem.date,
        lender_name: editItem.lender_name,
        loan_received: editItem.loan_received,
        loan_payment: editItem.loan_payment,
        account_id: editItem.account_id,
        loan_type: editItem.loan_type,
        notes: editItem.notes || '',
      });
      setShowForm(true);
    } else {
      resetForm();
    }
  }, [editItem]);

  function resetForm() {
    setFormData({
      date: new Date().toISOString().split('T')[0],
      lender_name: '',
      loan_received: 0,
      loan_payment: 0,
      account_id: accounts[0]?.id || '',
      loan_type: 'personal',
      notes: '',
    });
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = {
        ...formData,
        created_by: user?.id,
      };

      if (editItem) {
        await supabase.from('loans').update(data).eq('id', editItem.id);
      } else {
        await supabase.from('loans').insert(data);
      }
      setShowForm(false);
      setEditItem(null);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Error saving loan:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this entry?')) return;
    try {
      await supabase.from('loans').delete().eq('id', id);
      fetchData();
    } catch (error) {
      console.error('Error deleting loan:', error);
    }
  };

  const totalReceived = loans.reduce((sum, l) => sum + l.loan_received, 0);
  const totalPaid = loans.reduce((sum, l) => sum + l.loan_payment, 0);
  const outstanding = totalReceived - totalPaid;

  // Lender summary
  const lenderSummary = new Map<string, { received: number; payment: number; balance: number; type: string }>();
  loans.forEach((loan) => {
    if (!lenderSummary.has(loan.lender_name)) {
      lenderSummary.set(loan.lender_name, { received: 0, payment: 0, balance: 0, type: loan.loan_type });
    }
    const current = lenderSummary.get(loan.lender_name)!;
    current.received += loan.loan_received;
    current.payment += loan.loan_payment;
    current.balance = current.received - current.payment;
  });

  const filteredLoans = filterType === 'all' ? loans : loans.filter((l) => l.loan_type === filterType);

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
            <h1 className="text-2xl font-bold text-[#1D3557]">Loans</h1>
            <p className="text-gray-500">ঋণ ব্যবস্থাপনা</p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as 'all' | 'bank' | 'personal')}
              className="px-4 py-2 border border-gray-300 rounded-lg"
            >
              <option value="all">All Types</option>
              <option value="bank">Bank</option>
              <option value="personal">Personal</option>
            </select>
            <button
              onClick={() => {
                setEditItem(null);
                resetForm();
                setShowForm(true);
              }}
              className="flex items-center gap-2 bg-[#1D3557] text-white px-4 py-2 rounded-lg hover:bg-[#457B9D] transition-colors"
            >
              <Plus className="w-5 h-5" />
              Add Entry
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                <ArrowDownToLine className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Received</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(totalReceived)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-red-500 rounded-lg flex items-center justify-center">
                <ArrowUpFromLine className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Paid</p>
                <p className="text-2xl font-bold text-red-600">{formatCurrency(totalPaid)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#1D3557] rounded-lg flex items-center justify-center">
                <Banknote className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Outstanding</p>
                <p className={`text-2xl font-bold ${outstanding >= 0 ? 'text-[#E24B4A]' : 'text-green-600'}`}>{formatCurrency(Math.abs(outstanding))}</p>
                {outstanding > 0 && <p className="text-xs text-gray-500">To Pay</p>}
              </div>
            </div>
          </div>
        </div>

        {/* Lender Summary */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-bold text-[#1D3557] mb-4">Lender Summary</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from(lenderSummary.entries()).map(([name, data]) => (
              <div key={name} className="border rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium">{name}</h3>
                  <span className={`px-2 py-1 text-xs rounded-full ${data.type === 'bank' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'}`}>
                    {data.type}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-xs text-gray-500">Received</p>
                    <p className="font-medium text-green-600">{formatCurrency(data.received)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Paid</p>
                    <p className="font-medium text-red-600">{formatCurrency(data.payment)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Balance</p>
                    <p className={`font-medium ${data.balance >= 0 ? 'text-red-600' : 'text-green-600'}`}>{formatCurrency(Math.abs(data.balance))}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-lg">
              <div className="p-6 border-b">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-[#1D3557]">{editItem ? 'Edit Entry' : 'Add New Entry'}</h2>
                  <button onClick={() => { setShowForm(false); setEditItem(null); }} className="p-2 hover:bg-gray-100 rounded-lg">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                  <input type="date" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Lender Name</label>
                  <input type="text" value={formData.lender_name} onChange={(e) => setFormData({ ...formData, lender_name: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" placeholder="Enter lender name" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <select value={formData.loan_type} onChange={(e) => setFormData({ ...formData, loan_type: e.target.value as 'bank' | 'personal' })} className="w-full px-4 py-2 border border-gray-300 rounded-lg">
                    <option value="personal">Personal</option>
                    <option value="bank">Bank</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Loan Received</label>
                    <input type="number" value={formData.loan_received} onChange={(e) => setFormData({ ...formData, loan_received: parseFloat(e.target.value) || 0 })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" min="0" step="0.01" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Loan Payment</label>
                    <input type="number" value={formData.loan_payment} onChange={(e) => setFormData({ ...formData, loan_payment: parseFloat(e.target.value) || 0 })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" min="0" step="0.01" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Account</label>
                  <select value={formData.account_id} onChange={(e) => setFormData({ ...formData, account_id: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required>
                    <option value="">Select Account</option>
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>{acc.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                  <textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" rows={2} />
                </div>
                <div className="flex gap-3 pt-4">
                  <button type="button" onClick={() => { setShowForm(false); setEditItem(null); }} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
                  <button type="submit" disabled={saving} className="flex-1 flex items-center justify-center gap-2 bg-[#1D3557] text-white px-4 py-2 rounded-lg hover:bg-[#457B9D] disabled:opacity-50">
                    <Save className="w-4 h-4" />
                    Save
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Transactions Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Date</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Lender</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Type</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Received</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Payment</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Account</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Notes</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredLoans.map((loan) => (
                  <tr key={loan.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm">{formatDate(loan.date)}</td>
                    <td className="px-4 py-3 font-medium">{loan.lender_name}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 text-xs rounded-full ${loan.loan_type === 'bank' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'}`}>
                        {loan.loan_type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {loan.loan_received > 0 ? (
                        <span className="text-green-600 font-medium">{formatCurrency(loan.loan_received)}</span>
                      ) : '-'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {loan.loan_payment > 0 ? (
                        <span className="text-red-600 font-medium">{formatCurrency(loan.loan_payment)}</span>
                      ) : '-'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{loan.account?.name || '-'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{loan.notes || '-'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => setEditItem(loan)} className="p-1 text-gray-500 hover:text-[#1D3557]">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(loan.id)} className="p-1 text-gray-500 hover:text-red-500">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
