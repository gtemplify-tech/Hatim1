import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { formatCurrency, formatDate } from '../utils/format';
import { Plus, Pencil, Trash2, Save, X, CreditCard, DollarSign } from 'lucide-react';
import type { SupplierTransaction, Supplier, PurchaseOrder, Account } from '../types';

export default function SupplierTransactions() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<SupplierTransaction[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<SupplierTransaction | null>(null);
  const [saving, setSaving] = useState(false);
  const [filterSupplier, setFilterSupplier] = useState('');

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    supplier_id: '',
    purchase_order_id: '',
    amount: 0,
    account_id: '',
    notes: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [transRes, suppliersRes, ordersRes, accountsRes] = await Promise.all([
        supabase.from('supplier_transactions').select('*, supplier:suppliers(*), purchase_order:purchase_orders(*)').order('date', { ascending: false }),
        supabase.from('suppliers').select('*').eq('is_active', true).order('name'),
        supabase.from('purchase_orders').select('*').order('order_date', { ascending: false }),
        supabase.from('accounts').select('*').eq('is_active', true).order('name'),
      ]);

      setTransactions(transRes.data as SupplierTransaction[] || []);
      setSuppliers(suppliersRes.data || []);
      setPurchaseOrders(ordersRes.data || []);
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
        supplier_id: editItem.supplier_id,
        purchase_order_id: editItem.purchase_order_id || '',
        amount: editItem.amount,
        account_id: editItem.account_id,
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
      supplier_id: suppliers[0]?.id || '',
      purchase_order_id: '',
      amount: 0,
      account_id: accounts[0]?.id || '',
      notes: '',
    });
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = {
        ...formData,
        purchase_order_id: formData.purchase_order_id || null,
        created_by: user?.id,
      };

      if (editItem) {
        await supabase.from('supplier_transactions').update(data).eq('id', editItem.id);
      } else {
        await supabase.from('supplier_transactions').insert(data);
      }

      // Update purchase order due if linked
      if (formData.purchase_order_id) {
        const order = purchaseOrders.find((o) => o.id === formData.purchase_order_id);
        if (order) {
          const newDeposit = order.total_deposit + (editItem ? formData.amount - editItem.amount : formData.amount);
          await supabase.from('purchase_orders').update({
            total_deposit: newDeposit,
            total_due: order.total_amount - newDeposit,
          }).eq('id', formData.purchase_order_id);
        }
      }

      setShowForm(false);
      setEditItem(null);
      fetchData();
    } catch (error) {
      console.error('Error saving transaction:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this transaction?')) return;
    try {
      await supabase.from('supplier_transactions').delete().eq('id', id);
      fetchData();
    } catch (error) {
      console.error('Error deleting transaction:', error);
    }
  };

  const totalPaid = transactions.reduce((sum, t) => sum + t.amount, 0);
  const filteredTransactions = filterSupplier ? transactions.filter((t) => t.supplier_id === filterSupplier) : transactions;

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
            <h1 className="text-2xl font-bold text-[#1D3557]">Supplier Payments</h1>
            <p className="text-gray-500">সরবরাহকারী পেমেন্ট</p>
          </div>
          <div className="flex items-center gap-3">
            <select value={filterSupplier} onChange={(e) => setFilterSupplier(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg">
              <option value="">All Suppliers</option>
              {suppliers.map((sup) => (
                <option key={sup.id} value={sup.id}>{sup.name}</option>
              ))}
            </select>
            <button onClick={() => { setEditItem(null); resetForm(); setShowForm(true); }} className="flex items-center gap-2 bg-[#1D3557] text-white px-4 py-2 rounded-lg hover:bg-[#457B9D] transition-colors">
              <Plus className="w-5 h-5" />
              Add Payment
            </button>
          </div>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#E24B4A] rounded-lg flex items-center justify-center">
                <CreditCard className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Paid</p>
                <p className="text-2xl font-bold text-[#E24B4A]">{formatCurrency(totalPaid)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#1D3557] rounded-lg flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Transactions</p>
                <p className="text-2xl font-bold text-[#1D3557]">{transactions.length}</p>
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
                  <h2 className="text-xl font-bold text-[#1D3557]">{editItem ? 'Edit Payment' : 'Add Payment'}</h2>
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
                  <label className="block text-sm font-medium text-gray-700 mb-1">Supplier</label>
                  <select value={formData.supplier_id} onChange={(e) => setFormData({ ...formData, supplier_id: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required>
                    <option value="">Select Supplier</option>
                    {suppliers.map((sup) => (
                      <option key={sup.id} value={sup.id}>{sup.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Purchase Order (Optional)</label>
                  <select value={formData.purchase_order_id} onChange={(e) => setFormData({ ...formData, purchase_order_id: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg">
                    <option value="">No Reference</option>
                    {purchaseOrders.filter((o) => o.supplier_id === formData.supplier_id).map((order) => (
                      <option key={order.id} value={order.id}>{order.si_no} - {formatCurrency(order.total_amount)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                  <input type="number" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" min="0" step="0.01" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Payment Account</label>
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
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Supplier</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Reference</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Amount</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Account</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredTransactions.map((trans) => (
                  <tr key={trans.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm">{formatDate(trans.date)}</td>
                    <td className="px-4 py-3 font-medium">{trans.supplier?.name}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{trans.purchase_order?.si_no || '-'}</td>
                    <td className="px-4 py-3 text-right text-red-600 font-medium">{formatCurrency(trans.amount)}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{accounts.find((a) => a.id === trans.account_id)?.name || '-'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => setEditItem(trans)} className="p-1 text-gray-500 hover:text-[#1D3557]">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(trans.id)} className="p-1 text-gray-500 hover:text-red-500">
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
