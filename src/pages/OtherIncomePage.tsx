import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { formatCurrency, formatDate } from '../utils/format';
import { Plus, Pencil, Trash2, Save, X, TrendingUp, DollarSign } from 'lucide-react';
import type { OtherIncome, Account, Branch } from '../types';

export default function OtherIncomePage() {
  const { user } = useAuth();
  const [incomes, setIncomes] = useState<OtherIncome[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<OtherIncome | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    source: '',
    amount: 0,
    account_id: '',
    branch_id: '',
    notes: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [incomeRes, accountsRes, branchesRes] = await Promise.all([
        supabase.from('other_income').select('*, account:accounts(*), branch:branches(*)').order('date', { ascending: false }),
        supabase.from('accounts').select('*').eq('is_active', true).order('name'),
        supabase.from('branches').select('*').order('name'),
      ]);

      setIncomes(incomeRes.data as OtherIncome[] || []);
      setAccounts(accountsRes.data || []);
      setBranches(branchesRes.data || []);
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
        source: editItem.source,
        amount: editItem.amount,
        account_id: editItem.account_id,
        branch_id: editItem.branch_id || '',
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
      source: '',
      amount: 0,
      account_id: accounts[0]?.id || '',
      branch_id: branches[0]?.id || '',
      notes: '',
    });
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = {
        ...formData,
        branch_id: formData.branch_id || null,
        created_by: user?.id,
      };

      if (editItem) {
        await supabase.from('other_income').update(data).eq('id', editItem.id);
      } else {
        await supabase.from('other_income').insert(data);
      }
      setShowForm(false);
      setEditItem(null);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Error saving other income:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this entry?')) return;
    try {
      await supabase.from('other_income').delete().eq('id', id);
      fetchData();
    } catch (error) {
      console.error('Error deleting other income:', error);
    }
  };

  const totalIncome = incomes.reduce((sum, i) => sum + i.amount, 0);

  // Group by source
  const sourceSummary = new Map<string, number>();
  incomes.forEach((inc) => {
    sourceSummary.set(inc.source, (sourceSummary.get(inc.source) || 0) + inc.amount);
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
            <h1 className="text-2xl font-bold text-[#1D3557]">Other Income</h1>
            <p className="text-gray-500">অন্যান্য আয়</p>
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
              <div className="w-12 h-12 bg-[#1D9E75] rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Other Income</p>
                <p className="text-2xl font-bold text-[#1D9E75]">{formatCurrency(totalIncome)}</p>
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
                <p className="text-2xl font-bold text-[#1D3557]">{incomes.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Source Summary */}
        {sourceSummary.size > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
            <h2 className="text-lg font-bold text-[#1D3557] mb-4">By Source</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from(sourceSummary.entries()).map(([source, amount]) => (
                <div key={source} className="border rounded-lg p-4">
                  <h3 className="font-medium">{source}</h3>
                  <p className="text-xl font-bold text-green-600 mt-1">{formatCurrency(amount)}</p>
                </div>
              ))}
            </div>
          </div>
        )}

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
                  <label className="block text-sm font-medium text-gray-700 mb-1">Source</label>
                  <input type="text" value={formData.source} onChange={(e) => setFormData({ ...formData, source: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" placeholder="e.g., Rent Income, Service Fee" required />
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
                  <label className="block text-sm font-medium text-gray-700 mb-1">Branch (Optional)</label>
                  <select value={formData.branch_id} onChange={(e) => setFormData({ ...formData, branch_id: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg">
                    <option value="">All Branches</option>
                    {branches.map((br) => (
                      <option key={br.id} value={br.id}>{br.name}</option>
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
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Source</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Amount</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Account</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Branch</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Notes</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {incomes.map((inc) => (
                  <tr key={inc.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm">{formatDate(inc.date)}</td>
                    <td className="px-4 py-3 font-medium">{inc.source}</td>
                    <td className="px-4 py-3 text-right text-green-600 font-medium">{formatCurrency(inc.amount)}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{inc.account?.name || '-'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{inc.branch?.name || '-'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{inc.notes || '-'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => setEditItem(inc)} className="p-1 text-gray-500 hover:text-[#1D3557]">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(inc.id)} className="p-1 text-gray-500 hover:text-red-500">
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
