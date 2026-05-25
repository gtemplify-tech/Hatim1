import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { formatCurrency, formatDate } from '../utils/format';
import { Plus, Pencil, Trash2, Save, X, ArrowRightLeft, ArrowRight } from 'lucide-react';
import type { Adjustment, Account } from '../types';

export default function AdjustmentsPage() {
  const { user } = useAuth();
  const [adjustments, setAdjustments] = useState<Adjustment[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<Adjustment | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    from_account_id: '',
    to_account_id: '',
    amount: 0,
    notes: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [adjRes, accountsRes] = await Promise.all([
        supabase.from('adjustments').select('*, fromAccount:accounts!adjustments_from_account_id_fkey(*), toAccount:accounts!adjustments_to_account_id_fkey(*)').order('date', { ascending: false }),
        supabase.from('accounts').select('*').eq('is_active', true).order('name'),
      ]);

      setAdjustments(adjRes.data as Adjustment[] || []);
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
        from_account_id: editItem.from_account_id,
        to_account_id: editItem.to_account_id,
        amount: editItem.amount,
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
      from_account_id: accounts[0]?.id || '',
      to_account_id: accounts[1]?.id || '',
      amount: 0,
      notes: '',
    });
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.from_account_id === formData.to_account_id) {
      alert('Cannot transfer to the same account');
      return;
    }
    setSaving(true);
    try {
      const data = {
        ...formData,
        created_by: user?.id,
      };

      if (editItem) {
        await supabase.from('adjustments').update(data).eq('id', editItem.id);
      } else {
        await supabase.from('adjustments').insert(data);
      }
      setShowForm(false);
      setEditItem(null);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Error saving adjustment:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this entry?')) return;
    try {
      await supabase.from('adjustments').delete().eq('id', id);
      fetchData();
    } catch (error) {
      console.error('Error deleting adjustment:', error);
    }
  };

  const totalTransferred = adjustments.reduce((sum, a) => sum + a.amount, 0);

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
            <h1 className="text-2xl font-bold text-[#1D3557]">Adjustments</h1>
            <p className="text-gray-500">হিসাব স্থানান্তর</p>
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
            Add Transfer
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#3B82F6] rounded-lg flex items-center justify-center">
                <ArrowRightLeft className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Transferred</p>
                <p className="text-2xl font-bold text-[#3B82F6]">{formatCurrency(totalTransferred)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#1D3557] rounded-lg flex items-center justify-center">
                <ArrowRightLeft className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Transactions</p>
                <p className="text-2xl font-bold text-[#1D3557]">{adjustments.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-lg">
              <div className="p-6 border-b">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-[#1D3557]">{editItem ? 'Edit Transfer' : 'New Account Transfer'}</h2>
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
                <div className="grid grid-cols-2 gap-4 items-end">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">From Account</label>
                    <select value={formData.from_account_id} onChange={(e) => setFormData({ ...formData, from_account_id: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required>
                      <option value="">Select Account</option>
                      {accounts.filter(a => a.id !== formData.to_account_id).map((acc) => (
                        <option key={acc.id} value={acc.id}>{acc.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex justify-center pb-2">
                    <ArrowRight className="w-6 h-6 text-gray-400" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">To Account</label>
                    <select value={formData.to_account_id} onChange={(e) => setFormData({ ...formData, to_account_id: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required>
                      <option value="">Select Account</option>
                      {accounts.filter(a => a.id !== formData.from_account_id).map((acc) => (
                        <option key={acc.id} value={acc.id}>{acc.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                    <input type="number" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" min="0" step="0.01" required />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                  <textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" rows={2} />
                </div>
                <div className="flex gap-3 pt-4">
                  <button type="button" onClick={() => { setShowForm(false); setEditItem(null); }} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
                  <button type="submit" disabled={saving} className="flex-1 flex items-center justify-center gap-2 bg-[#1D3557] text-white px-4 py-2 rounded-lg hover:bg-[#457B9D] disabled:opacity-50">
                    <Save className="w-4 h-4" />
                    Save Transfer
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
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">From Account</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600"></th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">To Account</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Amount</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Notes</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {adjustments.map((adj) => (
                  <tr key={adj.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm">{formatDate(adj.date)}</td>
                    <td className="px-4 py-3">
                      <span className="text-red-600 font-medium">{adj.fromAccount?.name}</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <ArrowRight className="w-4 h-4 text-gray-400 inline" />
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-green-600 font-medium">{adj.toAccount?.name}</span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium">{formatCurrency(adj.amount)}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{adj.notes || '-'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => setEditItem(adj)} className="p-1 text-gray-500 hover:text-[#1D3557]">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(adj.id)} className="p-1 text-gray-500 hover:text-red-500">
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
