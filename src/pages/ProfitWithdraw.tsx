import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { formatCurrency, formatDate, getMonthName } from '../utils/format';
import { Plus, Pencil, Trash2, Save, X, DollarSign, TrendingDown } from 'lucide-react';
import type { ProfitWithdrawal, Shareholder, Account } from '../types';

export default function ProfitWithdraw() {
  const { user } = useAuth();
  const [withdrawals, setWithdrawals] = useState<ProfitWithdrawal[]>([]);
  const [shareholders, setShareholders] = useState<Shareholder[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<ProfitWithdrawal | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    shareholder_id: '',
    amount: 0,
    account_id: '',
    profit_month: '',
    notes: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [wdRes, shareholdersRes, accountsRes] = await Promise.all([
        supabase.from('profit_withdrawals').select('*, shareholder:shareholders(*)').order('date', { ascending: false }),
        supabase.from('shareholders').select('*').eq('is_active', true).order('name'),
        supabase.from('accounts').select('*').eq('is_active', true).order('name'),
      ]);

      setWithdrawals(wdRes.data as ProfitWithdrawal[] || []);
      setShareholders(shareholdersRes.data || []);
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
        shareholder_id: editItem.shareholder_id,
        amount: editItem.amount,
        account_id: editItem.account_id,
        profit_month: editItem.profit_month || '',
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
      shareholder_id: shareholders[0]?.id || '',
      amount: 0,
      account_id: accounts[0]?.id || '',
      profit_month: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`,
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
        await supabase.from('profit_withdrawals').update(data).eq('id', editItem.id);
      } else {
        await supabase.from('profit_withdrawals').insert(data);
      }
      setShowForm(false);
      setEditItem(null);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Error saving profit withdrawal:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this entry?')) return;
    try {
      await supabase.from('profit_withdrawals').delete().eq('id', id);
      fetchData();
    } catch (error) {
      console.error('Error deleting profit withdrawal:', error);
    }
  };

  const totalWithdrawn = withdrawals.reduce((sum, w) => sum + w.amount, 0);

  const shareholderSummary = shareholders.map((sh) => {
    const shWithdrawals = withdrawals.filter((w) => w.shareholder_id === sh.id);
    const total = shWithdrawals.reduce((sum, w) => sum + w.amount, 0);
    return { ...sh, total_withdrawn: total };
  });

  const months = Array.from({ length: 12 }, (_, i) => {
    const date = new Date();
    date.setMonth(date.getMonth() - i);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  });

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
            <h1 className="text-2xl font-bold text-[#1D3557]">Profit Withdrawal</h1>
            <p className="text-gray-500">মুনাফা উত্তোল</p>
          </div>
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

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#E24B4A] rounded-lg flex items-center justify-center">
                <TrendingDown className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Withdrawn</p>
                <p className="text-2xl font-bold text-[#E24B4A]">{formatCurrency(totalWithdrawn)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#1D3557] rounded-lg flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Entries</p>
                <p className="text-2xl font-bold text-[#1D3557]">{withdrawals.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Shareholder Summary */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-bold text-[#1D3557] mb-4">Per-Owner Summary</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {shareholderSummary.map((sh) => (
              <div key={sh.id} className="border rounded-lg p-4">
                <h3 className="font-medium">{sh.name}</h3>
                {sh.name_bn && <p className="text-sm text-gray-500">{sh.name_bn}</p>}
                <div className="mt-3">
                  <p className="text-xs text-gray-500">Total Withdrawn</p>
                  <p className="text-xl font-bold text-red-600">{formatCurrency(sh.total_withdrawn)}</p>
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
                  <label className="block text-sm font-medium text-gray-700 mb-1">Owner</label>
                  <select value={formData.shareholder_id} onChange={(e) => setFormData({ ...formData, shareholder_id: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required>
                    <option value="">Select Owner</option>
                    {shareholders.map((sh) => (
                      <option key={sh.id} value={sh.id}>{sh.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                  <input type="number" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" min="0" step="0.01" required />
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
                  <label className="block text-sm font-medium text-gray-700 mb-1">Profit Month</label>
                  <select value={formData.profit_month} onChange={(e) => setFormData({ ...formData, profit_month: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg">
                    <option value="">Select Month</option>
                    {months.map((m) => {
                      const [year, month] = m.split('-');
                      return <option key={m} value={m}>{getMonthName(parseInt(month))} {year}</option>;
                    })}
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
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Owner</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Amount</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Account</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Profit Month</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Notes</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {withdrawals.map((wd) => (
                  <tr key={wd.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm">{formatDate(wd.date)}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{wd.shareholder?.name}</div>
                      {wd.shareholder?.name_bn && <div className="text-xs text-gray-500">{wd.shareholder.name_bn}</div>}
                    </td>
                    <td className="px-4 py-3 text-right text-red-600 font-medium">{formatCurrency(wd.amount)}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{accounts.find((a) => a.id === wd.account_id)?.name || '-'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{wd.profit_month || '-'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{wd.notes || '-'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => setEditItem(wd)} className="p-1 text-gray-500 hover:text-[#1D3557]">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(wd.id)} className="p-1 text-gray-500 hover:text-red-500">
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
