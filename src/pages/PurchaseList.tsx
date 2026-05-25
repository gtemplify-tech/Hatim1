import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { formatCurrency, formatDate, generateSiNo } from '../utils/format';
import { Plus, Pencil, Trash2, Save, X, ShoppingBag, Package, Eye, CheckCircle } from 'lucide-react';
import type { PurchaseOrder, PurchaseItem, Supplier, Product, Account, Branch } from '../types';

export default function PurchaseList() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<PurchaseOrder | null>(null);
  const [saving, setSaving] = useState(false);
  const [orderItems, setOrderItems] = useState<PurchaseItem[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<PurchaseOrder | null>(null);

  const [formData, setFormData] = useState({
    si_no: '',
    supplier_id: '',
    order_date: new Date().toISOString().split('T')[0],
    payment_account_id: '',
    notes: '',
  });

  const [itemData, setItemData] = useState({
    product_id: '',
    dp_price: 0,
    discount_percent: 0,
    actual_dp: 0,
    qty: 0,
    sp_percent: 0,
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [ordersRes, suppliersRes, productsRes, accountsRes, branchesRes] = await Promise.all([
        supabase.from('purchase_orders').select('*, supplier:suppliers(*), items:purchase_items(*, product:products(*))').order('order_date', { ascending: false }),
        supabase.from('suppliers').select('*').eq('is_active', true).order('name'),
        supabase.from('products').select('*').eq('is_active', true).order('name'),
        supabase.from('accounts').select('*').eq('is_active', true).order('name'),
        supabase.from('branches').select('*').order('name'),
      ]);

      setOrders(ordersRes.data as PurchaseOrder[] || []);
      setSuppliers(suppliersRes.data || []);
      setProducts(productsRes.data || []);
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
        si_no: editItem.si_no,
        supplier_id: editItem.supplier_id,
        order_date: editItem.order_date,
        payment_account_id: editItem.payment_account_id || '',
        notes: editItem.notes || '',
      });
      setOrderItems(editItem.items || []);
      setShowForm(true);
    } else {
      resetForm();
    }
  }, [editItem]);

  function resetForm() {
    setFormData({
      si_no: generateSiNo(),
      supplier_id: suppliers[0]?.id || '',
      order_date: new Date().toISOString().split('T')[0],
      payment_account_id: accounts[0]?.id || '',
      notes: '',
    });
    setOrderItems([]);
    setItemData({
      product_id: '',
      dp_price: 0,
      discount_percent: 0,
      actual_dp: 0,
      qty: 0,
      sp_percent: 0,
    });
  }

  const calculateItemTotals = () => {
    const actualDp = itemData.dp_price * (1 - itemData.discount_percent / 100);
    const totalAmount = actualDp * itemData.qty;
    const spAmount = totalAmount * (itemData.sp_percent / 100);
    return { actualDp, totalAmount, spAmount };
  };

  const handleAddItem = () => {
    if (!itemData.product_id || itemData.qty <= 0) return;
    const { actualDp, totalAmount, spAmount } = calculateItemTotals();
    const newItem: PurchaseItem = {
      id: `temp-${Date.now()}`,
      purchase_order_id: '',
      product_id: itemData.product_id,
      dp_price: itemData.dp_price,
      discount_percent: itemData.discount_percent,
      actual_dp: actualDp,
      qty: itemData.qty,
      total_amount: totalAmount,
      sp_percent: itemData.sp_percent,
      sp_amount: spAmount,
      received_qty: 0,
      receive_date: null,
      receiver_name: null,
      condition_notes: null,
      product: products.find((p) => p.id === itemData.product_id),
    };
    setOrderItems([...orderItems, newItem]);
    setItemData({ product_id: '', dp_price: 0, discount_percent: 0, actual_dp: 0, qty: 0, sp_percent: 0 });
  };

  const handleRemoveItem = (index: number) => {
    setOrderItems(orderItems.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (orderItems.length === 0) {
      alert('Please add at least one item');
      return;
    }
    setSaving(true);
    try {
      const totalAmount = orderItems.reduce((sum, item) => sum + item.total_amount, 0);
      const orderData = {
        ...formData,
        total_amount: totalAmount,
        total_due: totalAmount,
        payment_account_id: formData.payment_account_id || null,
        created_by: user?.id,
      };

      let orderId: string;
      if (editItem) {
        await supabase.from('purchase_orders').update(orderData).eq('id', editItem.id);
        await supabase.from('purchase_items').delete().eq('purchase_order_id', editItem.id);
        orderId = editItem.id;
      } else {
        const { data, error } = await supabase.from('purchase_orders').insert(orderData).select('id').maybeSingle();
        if (error) throw error;
        orderId = data!.id;
      }

      const itemsData = orderItems.map((item) => ({
        purchase_order_id: orderId,
        product_id: item.product_id,
        dp_price: item.dp_price,
        discount_percent: item.discount_percent,
        actual_dp: item.actual_dp,
        qty: item.qty,
        total_amount: item.total_amount,
        sp_percent: item.sp_percent,
        sp_amount: item.sp_amount,
      }));

      await supabase.from('purchase_items').insert(itemsData);

      // Update inventory for each item
      for (const item of orderItems) {
        const mainBranch = branches[0];
        if (mainBranch) {
          const { data: existingInventory } = await supabase
            .from('inventory')
            .select('*')
            .eq('product_id', item.product_id)
            .eq('branch_id', mainBranch.id)
            .maybeSingle();

          if (existingInventory) {
            await supabase
              .from('inventory')
              .update({ upcoming_qty: existingInventory.upcoming_qty + item.qty })
              .eq('id', existingInventory.id);
          } else {
            await supabase.from('inventory').insert({
              product_id: item.product_id,
              branch_id: mainBranch.id,
              upcoming_qty: item.qty,
              available_qty: 0,
              selling_price: item.sp_amount > 0 ? item.sp_amount / item.qty : 0,
            });
          }
        }
      }

      setShowForm(false);
      setEditItem(null);
      fetchData();
    } catch (error) {
      console.error('Error saving purchase order:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleReceive = async (order: PurchaseOrder) => {
    const mainBranch = branches[0];
    if (!mainBranch) return;

    try {
      await supabase.from('purchase_orders').update({ shipping_status: 'received' }).eq('id', order.id);

      for (const item of order.items || []) {
        await supabase.from('purchase_items').update({
          received_qty: item.qty,
          receive_date: new Date().toISOString().split('T')[0],
        }).eq('id', item.id);

        // Move from upcoming to available
        const { data: inventory } = await supabase
          .from('inventory')
          .select('*')
          .eq('product_id', item.product_id)
          .eq('branch_id', mainBranch.id)
          .maybeSingle();

        if (inventory) {
          await supabase.from('inventory').update({
            upcoming_qty: Math.max(0, inventory.upcoming_qty - item.qty),
            available_qty: inventory.available_qty + item.qty,
          }).eq('id', inventory.id);

          // Add to inventory history
          await supabase.from('inventory_history').insert({
            product_id: item.product_id,
            branch_id: mainBranch.id,
            change_type: 'receive',
            qty_change: item.qty,
            qty_before: inventory.available_qty,
            qty_after: inventory.available_qty + item.qty,
            reference_type: 'purchase_order',
            reference_id: order.id,
            notes: `Received from PO ${order.si_no}`,
          });
        }
      }

      fetchData();
    } catch (error) {
      console.error('Error receiving order:', error);
    }
  };

  const totalPurchase = orders.reduce((sum, o) => sum + o.total_amount, 0);
  const totalDue = orders.reduce((sum, o) => sum + o.total_due, 0);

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
            <h1 className="text-2xl font-bold text-[#1D3557]">Purchase Orders</h1>
            <p className="text-gray-500">ক্রয় অর্ডার</p>
          </div>
          <button onClick={() => { setEditItem(null); resetForm(); setShowForm(true); }} className="flex items-center gap-2 bg-[#1D3557] text-white px-4 py-2 rounded-lg hover:bg-[#457B9D] transition-colors">
            <Plus className="w-5 h-5" />
            New Purchase
          </button>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#3B82F6] rounded-lg flex items-center justify-center">
                <ShoppingBag className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Orders</p>
                <p className="text-2xl font-bold text-[#3B82F6]">{orders.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#1D9E75] rounded-lg flex items-center justify-center">
                <Package className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Purchase</p>
                <p className="text-2xl font-bold text-[#1D9E75]">{formatCurrency(totalPurchase)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#E24B4A] rounded-lg flex items-center justify-center">
                <Package className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Due</p>
                <p className="text-2xl font-bold text-[#E24B4A]">{formatCurrency(totalDue)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-auto">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl my-8">
              <div className="p-6 border-b sticky top-0 bg-white">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-[#1D3557]">{editItem ? 'Edit Purchase Order' : 'New Purchase Order'}</h2>
                  <button onClick={() => { setShowForm(false); setEditItem(null); }} className="p-2 hover:bg-gray-100 rounded-lg">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">SI No</label>
                    <input type="text" value={formData.si_no} onChange={(e) => setFormData({ ...formData, si_no: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required />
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
                    <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                    <input type="date" value={formData.order_date} onChange={(e) => setFormData({ ...formData, order_date: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Payment Account</label>
                    <select value={formData.payment_account_id} onChange={(e) => setFormData({ ...formData, payment_account_id: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg">
                      <option value="">Select Account</option>
                      {accounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>{acc.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Add Item */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="text-sm font-medium text-gray-700 mb-3">Add Item</h3>
                  <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                    <select value={itemData.product_id} onChange={(e) => setItemData({ ...itemData, product_id: e.target.value })} className="px-3 py-2 border border-gray-300 rounded-lg text-sm">
                      <option value="">Product</option>
                      {products.map((prod) => (
                        <option key={prod.id} value={prod.id}>{prod.name}</option>
                      ))}
                    </select>
                    <input type="number" placeholder="DP Price" value={itemData.dp_price || ''} onChange={(e) => setItemData({ ...itemData, dp_price: parseFloat(e.target.value) || 0 })} className="px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                    <input type="number" placeholder="Discount %" value={itemData.discount_percent || ''} onChange={(e) => setItemData({ ...itemData, discount_percent: parseFloat(e.target.value) || 0 })} className="px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                    <input type="number" placeholder="QTY" value={itemData.qty || ''} onChange={(e) => setItemData({ ...itemData, qty: parseInt(e.target.value) || 0 })} className="px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                    <input type="number" placeholder="SP %" value={itemData.sp_percent || ''} onChange={(e) => setItemData({ ...itemData, sp_percent: parseFloat(e.target.value) || 0 })} className="px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                    <button type="button" onClick={handleAddItem} className="px-4 py-2 bg-[#1D3557] text-white rounded-lg text-sm hover:bg-[#457B9D]">Add</button>
                  </div>
                </div>

                {/* Items Table */}
                {orderItems.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-gray-50">
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-600">Product</th>
                          <th className="px-3 py-2 text-right text-xs font-medium text-gray-600">DP</th>
                          <th className="px-3 py-2 text-right text-xs font-medium text-gray-600">Disc%</th>
                          <th className="px-3 py-2 text-right text-xs font-medium text-gray-600">Actual DP</th>
                          <th className="px-3 py-2 text-right text-xs font-medium text-gray-600">QTY</th>
                          <th className="px-3 py-2 text-right text-xs font-medium text-gray-600">Total</th>
                          <th className="px-3 py-2 text-right text-xs font-medium text-gray-600">SP%</th>
                          <th className="px-3 py-2 text-center text-xs font-medium text-gray-600">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {orderItems.map((item, idx) => (
                          <tr key={idx}>
                            <td className="px-3 py-2 text-sm">{item.product?.name}</td>
                            <td className="px-3 py-2 text-sm text-right">{formatCurrency(item.dp_price)}</td>
                            <td className="px-3 py-2 text-sm text-right">{item.discount_percent}%</td>
                            <td className="px-3 py-2 text-sm text-right">{formatCurrency(item.actual_dp)}</td>
                            <td className="px-3 py-2 text-sm text-right">{item.qty}</td>
                            <td className="px-3 py-2 text-sm text-right font-medium">{formatCurrency(item.total_amount)}</td>
                            <td className="px-3 py-2 text-sm text-right">{item.sp_percent}%</td>
                            <td className="px-3 py-2 text-center">
                              <button type="button" onClick={() => handleRemoveItem(idx)} className="p-1 text-red-500 hover:text-red-700">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="bg-gray-50 font-medium">
                          <td className="px-3 py-2" colSpan={5}>Total</td>
                          <td className="px-3 py-2 text-right">{formatCurrency(orderItems.reduce((sum, i) => sum + i.total_amount, 0))}</td>
                          <td className="px-3 py-2" colSpan={2}></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                  <textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" rows={2} />
                </div>

                <div className="flex gap-3 pt-4">
                  <button type="button" onClick={() => { setShowForm(false); setEditItem(null); }} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
                  <button type="submit" disabled={saving} className="flex-1 flex items-center justify-center gap-2 bg-[#1D3557] text-white px-4 py-2 rounded-lg hover:bg-[#457B9D] disabled:opacity-50">
                    <Save className="w-4 h-4" />
                    Save Order
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Orders Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">SI No</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Date</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Supplier</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Total</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Due</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">Status</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{order.si_no}</td>
                    <td className="px-4 py-3 text-sm">{formatDate(order.order_date)}</td>
                    <td className="px-4 py-3">{order.supplier?.name}</td>
                    <td className="px-4 py-3 text-right">{formatCurrency(order.total_amount)}</td>
                    <td className="px-4 py-3 text-right text-red-600">{formatCurrency(order.total_due)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        order.shipping_status === 'received' ? 'bg-green-100 text-green-800' :
                        order.shipping_status === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-purple-100 text-purple-800'
                      }`}>
                        {order.shipping_status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => setSelectedOrder(order)} className="p-1 text-gray-500 hover:text-[#1D3557]">
                          <Eye className="w-4 h-4" />
                        </button>
                        {order.shipping_status === 'pending' && (
                          <button onClick={() => handleReceive(order)} className="p-1 text-gray-500 hover:text-green-600">
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}
                        <button onClick={() => setEditItem(order)} className="p-1 text-gray-500 hover:text-[#1D3557]">
                          <Pencil className="w-4 h-4" />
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
