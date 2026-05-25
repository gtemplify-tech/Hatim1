import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { formatCurrency, formatDate } from '../utils/format';
import { Plus, Pencil, Trash2, Save, X, Tag, AlertTriangle, CheckCircle, DollarSign } from 'lucide-react';
import type { ExpenseCategory } from '../types';

interface CategoryWithStats extends ExpenseCategory {
  thisMonth: number;
  thisYear: number;
  status: 'ok' | 'warning' | 'over';
}

export default function ExpenseDashboard() {
  const [categories, setCategories] = useState<CategoryWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<ExpenseCategory | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    name_bn: '',
    color: '#6B7280',
    monthly_budget: 0,
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const startOfYear = new Date(now.getFullYear(), 0, 1);

      const [categoriesRes, expensesRes] = await Promise.all([
        supabase.from('expense_categories').select('*').eq('is_active', true).order('name'),
        supabase.from('expenses').select('category_id, amount, date'),
      ]);

      const categoriesWithStats: CategoryWithStats[] = (categoriesRes.data || []).map((cat) => {
        const catExpenses = expensesRes.data?.filter((e: {category_id: string}) => e.category_id === cat.id) || [];
        const thisMonth = catExpenses
          .filter((e: {date: string}) => new Date(e.date) >= startOfMonth)
          .reduce((sum: number, e: {amount: number}) => sum + e.amount, 0);
        const thisYear = catExpenses
          .filter((e: {date: string}) => new Date(e.date) >= startOfYear)
          .reduce((sum: number, e: {amount: number}) => sum + e.amount, 0);

        let status: 'ok' | 'warning' | 'over' = 'ok';
        if (cat.monthly_budget > 0) {
          const percentUsed = (thisMonth / cat.monthly_budget) * 100;
          if (percentUsed >= 100) status = 'over';
          else if (percentUsed >= 80) status = 'warning';
        }

        return {
          ...cat,
          thisMonth,
          thisYear,
          status,
        };
      });

      setCategories(categoriesWithStats);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (editItem) {
      setFormData({
        name: editItem.name,
        name_bn: editItem.name_bn || '',
        color: editItem.color,
        monthly_budget: editItem.monthly_budget,
      });
      setShowForm(true);
    } else {
      setFormData({ name: '', name_bn: '', color: '#6B7280', monthly_budget: 0 });
    }
  }, [editItem]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        await supabase.from('expense_categories').update(formData).eq('id', editItem.id);
      } else {
        await supabase.from('expense_categories').insert(formData);
      }
      setShowForm(false);
      setEditItem(null);
      fetchData();
    } catch (error) {
      console.error('Error saving category:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this category?')) return;
    try {
      await supabase.from('expense_categories').update({ is_active: false }).eq('id', id);
      fetchData();
    } catch (error) {
      console.error('Error deleting category:', error);
    }
  };

  const totalThisMonth = categories.reduce((sum, c) => sum + c.thisMonth, 0);
  const totalThisYear = categories.reduce((sum, c) => sum + c.thisYear, 0);
  const totalBudget = categories.reduce((sum, c) => sum + c.monthly_budget, 0);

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
            <h1 className="text-2xl font-bold text-[#1D3557]">Expense Categories</h1>
            <p className="text-gray-500">খরচের বিভাগ</p>
          </div>
          <button
            onClick={() => {
              setEditItem(null);
              setShowForm(true);
            }}
            className="flex items-center gap-2 bg-[#1D3557] text-white px-4 py-2 rounded-lg hover:bg-[#457B9D] transition-colors"
          >
            <Plus className="w-5 h-5" />
            Add Category
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#E24B4A] rounded-lg flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">This Month</p>
                <p className="text-2xl font-bold text-[#E24B4A]">{formatCurrency(totalThisMonth)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#F59E0B] rounded-lg flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">This Year</p>
                <p className="text-2xl font-bold text-[#F59E0B]">{formatCurrency(totalThisYear)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#1D3557] rounded-lg flex items-center justify-center">
                <Tag className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Monthly Budget</p>
                <p className="text-2xl font-bold text-[#1D3557]">{formatCurrency(totalBudget)}</p>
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
                  <h2 className="text-xl font-bold text-[#1D3557]">{editItem ? 'Edit Category' : 'Add Category'}</h2>
                  <button onClick={() => { setShowForm(false); setEditItem(null); }} className="p-2 hover:bg-gray-100 rounded-lg">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category Name</label>
                  <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name (বাংলা)</label>
                  <input type="text" value={formData.name_bn} onChange={(e) => setFormData({ ...formData, name_bn: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
                  <div className="flex items-center gap-3">
                    <input type="color" value={formData.color} onChange={(e) => setFormData({ ...formData, color: e.target.value })} className="w-12 h-10 border border-gray-300 rounded cursor-pointer" />
                    <input type="text" value={formData.color} onChange={(e) => setFormData({ ...formData, color: e.target.value })} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Budget</label>
                  <input type="number" value={formData.monthly_budget} onChange={(e) => setFormData({ ...formData, monthly_budget: parseFloat(e.target.value) || 0 })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" min="0" step="0.01" />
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

        {/* Category Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat) => {
            const percentUsed = cat.monthly_budget > 0 ? (cat.thisMonth / cat.monthly_budget) * 100 : 0;
            return (
              <div key={cat.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-4 flex items-start justify-between" style={{ backgroundColor: `${cat.color}15` }}>
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded" style={{ backgroundColor: cat.color }}></div>
                    <div>
                      <h3 className="font-bold text-[#1D3557]">{cat.name}</h3>
                      {cat.name_bn && <p className="text-sm text-gray-500">{cat.name_bn}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {cat.status === 'ok' && <CheckCircle className="w-5 h-5 text-green-500" />}
                    {cat.status === 'warning' && <AlertTriangle className="w-5 h-5 text-yellow-500" />}
                    {cat.status === 'over' && <AlertTriangle className="w-5 h-5 text-red-500" />}
                    <button onClick={() => setEditItem(cat)} className="p-1 text-gray-500 hover:text-[#1D3557]">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(cat.id)} className="p-1 text-gray-500 hover:text-red-500">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="p-4">
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <p className="text-xs text-gray-500">This Month</p>
                      <p className="text-lg font-bold text-[#E24B4A]">{formatCurrency(cat.thisMonth)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">This Year</p>
                      <p className="text-lg font-bold text-[#F59E0B]">{formatCurrency(cat.thisYear)}</p>
                    </div>
                  </div>
                  {cat.monthly_budget > 0 && (
                    <div>
                      <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                        <span>Budget: {formatCurrency(cat.monthly_budget)}</span>
                        <span>{percentUsed.toFixed(0)}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all ${
                            cat.status === 'ok' ? 'bg-green-500' : cat.status === 'warning' ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${Math.min(percentUsed, 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
