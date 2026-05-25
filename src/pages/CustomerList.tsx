import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { formatCurrency, formatDate } from '../utils/format';
import { Plus, Pencil, Trash2, Save, X, Users, DollarSign, Phone } from 'lucide-react';
import type { Customer } from '../types';

interface CustomerWithStats extends Customer {
  totalPurchases: number;
  totalDue: number;
}

export default function CustomerList() {
  const [customers, setCustomers] = useState<CustomerWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<Customer | null>(null);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    name_bn: '',
    phone: '',
    email: '',
    address: '',
    notes: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [customersRes, salesRes, paymentsRes] = await Promise.all([
        supabase.from('customers').select('*').eq('is_active', true).order('name'),
        supabase.from('sales').select('customer_id, total_amount'),
        supabase.from('customer_transactions').select('customer_id, amount'),
      ]);

      const customersWithStats: CustomerWithStats[] = (customersRes.data || []).map((cust: Customer) => {
        const custSales = salesRes.data?.filter((s: {customer_id: string}) => s.customer_id === cust.id) || [];
        const custPayments = paymentsRes.data?.filter((p: {customer_id: string}) => p.customer_id === cust.id) || [];

        const totalPurchases = custSales.reduce((sum: number, s: {total_amount: number}) => sum + (s.total_amount || 0), 0);
        const totalPaid = custPayments.reduce((sum: number, p: {amount: number}) => sum + p.amount, 0);
        const totalDue = totalPurchases - totalPaid;

        return {
          ...cust,
          totalPurchases,
          totalDue,
        };
      });

      setCustomers(customersWithStats);
    } catch (error) {
      console.error('Error fetching customers:', error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (editItem) {
      setFormData({
        name: editItem.name,
        name_bn: editItem.name_bn || '',
        phone: editItem.phone || '',
        email: editItem.email || '',
        address: editItem.address || '',
        notes: editItem.notes || '',
      });
      setShowForm(true);
    } else {
      setFormData({ name: '', name_bn: '', phone: '', email: '', address: '', notes: '' });
    }
  }, [editItem]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        await supabase.from('customers').update(formData).eq('id', editItem.id);
      } else {
        await supabase.from('customers').insert(formData);
      }
      setShowForm(false);
      setEditItem(null);
      fetchData();
    } catch (error) {
      console.error('Error saving customer:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this customer?')) return;
    try {
      await supabase.from('customers').update({ is_active: false }).eq('id', id);
      fetchData();
    } catch (error) {
      console.error('Error deleting customer:', error);
    }
  };

  const filteredCustomers = customers.filter((cust) =>
    cust.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    cust.phone?.includes(searchTerm)
  );

  const totalDue = customers.reduce((sum, c) => sum + c.totalDue, 0);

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
            <h1 className="text-2xl font-bold text-[#1D3557]">Customers</h1>
            <p className="text-gray-500">গ্রাহক তালিকা</p>
          </div>
          <button onClick={() => { setEditItem(null); setFormData({ name: '', name_bn: '', phone: '', email: '', address: '', notes: '' }); setShowForm(true); }} className="flex items-center gap-2 bg-[#1D3557] text-white px-4 py-2 rounded-lg hover:bg-[#457B9D] transition-colors">
            <Plus className="w-5 h-5" />
            Add Customer
          </button>
        </div>

        {/* Summary */}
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
                <p className="text-sm text-gray-500">Total Due</p>
                <p className="text-2xl font-bold text-[#E24B4A]">{formatCurrency(totalDue)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
          <input type="text" placeholder="Search by name or phone..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
        </div>

        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-lg">
              <div className="p-6 border-b">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-[#1D3557]">{editItem ? 'Edit Customer' : 'Add Customer'}</h2>
                  <button onClick={() => { setShowForm(false); setEditItem(null); }} className="p-2 hover:bg-gray-100 rounded-lg">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                    <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Name (বাংলা)</label>
                    <input type="text" value={formData.name_bn} onChange={(e) => setFormData({ ...formData, name_bn: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                    <input type="tel" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                  <textarea value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" rows={2} />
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

        {/* Customers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCustomers.map((customer) => (
            <div key={customer.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-4 border-b bg-gray-50">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-[#1D3557]">{customer.name}</h3>
                    {customer.name_bn && <p className="text-sm text-gray-500">{customer.name_bn}</p>}
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setEditItem(customer)} className="p-1 text-gray-500 hover:text-[#1D3557]">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(customer.id)} className="p-1 text-gray-500 hover:text-red-500">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
              <div className="p-4 space-y-2">
                {customer.phone && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone className="w-4 h-4" />
                    <span>{customer.phone}</span>
                  </div>
                )}
                {customer.address && (
                  <p className="text-sm text-gray-600">{customer.address}</p>
                )}
                <div className="pt-2 border-t mt-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-gray-500">Total Purchases</p>
                      <p className="font-medium">{formatCurrency(customer.totalPurchases)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Due</p>
                      <p className={`font-medium ${customer.totalDue > 0 ? 'text-red-600' : 'text-green-600'}`}>
                        {formatCurrency(customer.totalDue)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
