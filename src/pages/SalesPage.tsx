import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { formatCurrency, formatDate, generateInvoiceNo } from '../utils/format';
import { Plus, X, Save, ShoppingCart, DollarSign, Package, User, Printer } from 'lucide-react';
import type { Sale, SaleItem, Customer, Product, Account, Branch, Inventory } from '../types';

export default function SalesPage() {
  const { user } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [inventory, setInventory] = useState<Inventory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(true);
  const [showInvoice, setShowInvoice] = useState(false);
  const [completedSale, setCompletedSale] = useState<Sale | null>(null);

  const [formData, setFormData] = useState({
    customer_id: '',
    sale_date: new Date().toISOString().split('T')[0],
    branch_id: '',
    payment_method: 'cash',
    payment_account_id: '',
    discount_amount: 0,
    notes: '',
  });

  const [saleItems, setSaleItems] = useState<SaleItem[]>([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [selectedQty, setSelectedQty] = useState(1);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [customersRes, productsRes, accountsRes, branchesRes, inventoryRes] = await Promise.all([
        supabase.from('customers').select('*').eq('is_active', true).order('name'),
        supabase.from('products').select('*').eq('is_active', true).order('name'),
        supabase.from('accounts').select('*').eq('is_active', true).order('name'),
        supabase.from('branches').select('*').order('name'),
        supabase.from('inventory').select('*, product:products(*)').gt('available_qty', 0),
      ]);

      setCustomers(customersRes.data || []);
      setProducts(productsRes.data || []);
      setAccounts(accountsRes.data || []);
      setBranches(branchesRes.data || []);
      setInventory(inventoryRes.data || []);

      if (branchesRes.data && branchesRes.data.length > 0) {
        setFormData((prev) => ({ ...prev, branch_id: branchesRes.data![0].id }));
      }
      if (accountsRes.data && accountsRes.data.length > 0) {
        setFormData((prev) => ({ ...prev, payment_account_id: accountsRes.data![0].id }));
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }

  const addItemToSale = () => {
    if (!selectedProduct) return;
    const product = products.find((p) => p.id === selectedProduct);
    if (!product) return;

    const inv = inventory.find((i) => i.product_id === selectedProduct);
    const sellingPrice = inv?.selling_price || 0;

    const newItem: SaleItem = {
      id: `temp-${Date.now()}`,
      sale_id: '',
      product_id: product.id,
      qty: selectedQty,
      unit_price: sellingPrice,
      discount_percent: 0,
      total: sellingPrice * selectedQty,
      product,
    };

    setSaleItems([...saleItems, newItem]);
    setSelectedProduct('');
    setSelectedQty(1);
  };

  const removeItem = (index: number) => {
    setSaleItems(saleItems.filter((_, i) => i !== index));
  };

  const updateItemQty = (index: number, qty: number) => {
    const updatedItems = [...saleItems];
    updatedItems[index].qty = qty;
    updatedItems[index].total = updatedItems[index].unit_price * qty * (1 - updatedItems[index].discount_percent / 100);
    setSaleItems(updatedItems);
  };

  const updateItemDiscount = (index: number, discount: number) => {
    const updatedItems = [...saleItems];
    updatedItems[index].discount_percent = discount;
    updatedItems[index].total = updatedItems[index].unit_price * updatedItems[index].qty * (1 - discount / 100);
    setSaleItems(updatedItems);
  };

  const subtotal = saleItems.reduce((sum, item) => sum + item.unit_price * item.qty, 0);
  const totalAmount = saleItems.reduce((sum, item) => sum + item.total, 0) - formData.discount_amount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saleItems.length === 0) {
      alert('Please add at least one item');
      return;
    }

    setSaving(true);
    try {
      const invoiceNo = generateInvoiceNo();
      const saleData = {
        invoice_no: invoiceNo,
        customer_id: formData.customer_id || null,
        sale_date: formData.sale_date,
        branch_id: formData.branch_id,
        payment_method: formData.payment_method,
        payment_account_id: formData.payment_account_id,
        subtotal,
        discount_amount: formData.discount_amount,
        total_amount: totalAmount,
        amount_paid: totalAmount,
        amount_due: 0,
        notes: formData.notes,
        created_by: user?.id,
      };

      const { data: sale, error } = await supabase.from('sales').insert(saleData).select('*').maybeSingle();
      if (error) throw error;

      const itemsData = saleItems.map((item) => ({
        sale_id: sale!.id,
        product_id: item.product_id,
        qty: item.qty,
        unit_price: item.unit_price,
        discount_percent: item.discount_percent,
        total: item.total,
      }));

      await supabase.from('sales_items').insert(itemsData);

      // Update inventory
      for (const item of saleItems) {
        const inv = inventory.find((i) => i.product_id === item.product_id && i.branch_id === formData.branch_id);
        if (inv) {
          await supabase.from('inventory').update({
            available_qty: Math.max(0, inv.available_qty - item.qty),
          }).eq('id', inv.id);

          await supabase.from('inventory_history').insert({
            product_id: item.product_id,
            branch_id: formData.branch_id,
            change_type: 'sales_out',
            qty_change: -item.qty,
            qty_before: inv.available_qty,
            qty_after: Math.max(0, inv.available_qty - item.qty),
            reference_type: 'sale',
            reference_id: sale!.id,
            notes: `Sale ${invoiceNo}`,
          });
        }
      }

      setCompletedSale({ ...sale!, items: saleItems } as Sale);
      setShowInvoice(true);
      setSaleItems([]);
      setFormData({
        customer_id: '',
        sale_date: new Date().toISOString().split('T')[0],
        branch_id: branches[0]?.id || '',
        payment_method: 'cash',
        payment_account_id: accounts[0]?.id || '',
        discount_amount: 0,
        notes: '',
      });
    } catch (error) {
      console.error('Error saving sale:', error);
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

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
            <h1 className="text-2xl font-bold text-[#1D3557]">Sales</h1>
            <p className="text-gray-500">বিক্রয়</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sales Form */}
          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Add Product */}
            <div className="mb-6">
              <h3 className="text-sm font-medium text-gray-700 mb-3">Add Product</h3>
              <div className="flex gap-3">
                <select value={selectedProduct} onChange={(e) => setSelectedProduct(e.target.value)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg">
                  <option value="">Select Product</option>
                  {products.filter((p) => inventory.some((i) => i.product_id === p.id && i.available_qty > 0)).map((prod) => (
                    <option key={prod.id} value={prod.id}>{prod.name} (Stock: {inventory.find((i) => i.product_id === prod.id)?.available_qty})</option>
                  ))}
                </select>
                <input type="number" value={selectedQty} onChange={(e) => setSelectedQty(parseInt(e.target.value) || 1)} className="w-20 px-4 py-2 border border-gray-300 rounded-lg" min="1" />
                <button onClick={addItemToSale} className="px-4 py-2 bg-[#1D3557] text-white rounded-lg hover:bg-[#457B9D]">
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Items Table */}
            {saleItems.length > 0 && (
              <div className="mb-6 overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-600">Product</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-600">Price</th>
                      <th className="px-4 py-2 text-center text-xs font-medium text-gray-600">QTY</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-600">Disc%</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-600">Total</th>
                      <th className="px-4 py-2 text-center text-xs font-medium text-gray-600">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {saleItems.map((item, idx) => (
                      <tr key={idx}>
                        <td className="px-4 py-3">{item.product?.name}</td>
                        <td className="px-4 py-3 text-right">{formatCurrency(item.unit_price)}</td>
                        <td className="px-4 py-3">
                          <input type="number" value={item.qty} onChange={(e) => updateItemQty(idx, parseInt(e.target.value) || 1)} className="w-16 text-center px-2 py-1 border rounded" min="1" />
                        </td>
                        <td className="px-4 py-3">
                          <input type="number" value={item.discount_percent} onChange={(e) => updateItemDiscount(idx, parseFloat(e.target.value) || 0)} className="w-16 text-center px-2 py-1 border rounded" min="0" max="100" />
                        </td>
                        <td className="px-4 py-3 text-right font-medium">{formatCurrency(item.total)}</td>
                        <td className="px-4 py-3 text-center">
                          <button onClick={() => removeItem(idx)} className="text-red-500 hover:text-red-700">X</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Sale Details Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Customer (Optional)</label>
                  <select value={formData.customer_id} onChange={(e) => setFormData({ ...formData, customer_id: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg">
                    <option value="">Walk-in Customer</option>
                    {customers.map((cust) => (
                      <option key={cust.id} value={cust.id}>{cust.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                  <input type="date" value={formData.sale_date} onChange={(e) => setFormData({ ...formData, sale_date: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Branch</label>
                  <select value={formData.branch_id} onChange={(e) => setFormData({ ...formData, branch_id: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required>
                    {branches.map((br) => (
                      <option key={br.id} value={br.id}>{br.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method</label>
                  <select value={formData.payment_method} onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg">
                    <option value="cash">Cash</option>
                    <option value="bkash">bKash</option>
                    <option value="nagad">Nagad</option>
                    <option value="rocket">Rocket</option>
                    <option value="card">Card</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Account</label>
                  <select value={formData.payment_account_id} onChange={(e) => setFormData({ ...formData, payment_account_id: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required>
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>{acc.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Discount</label>
                  <input type="number" value={formData.discount_amount} onChange={(e) => setFormData({ ...formData, discount_amount: parseFloat(e.target.value) || 0 })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" min="0" step="0.01" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" rows={2} />
              </div>

              <button type="submit" disabled={saving || saleItems.length === 0} className="w-full flex items-center justify-center gap-2 bg-[#1D9E75] text-white px-4 py-3 rounded-lg hover:bg-green-600 disabled:opacity-50 text-lg font-medium">
                {saving ? 'Processing...' : 'Complete Sale'}
              </button>
            </form>
          </div>

          {/* Summary */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 h-fit">
            <h2 className="text-lg font-bold text-[#1D3557] mb-4">Summary</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-500">Subtotal</span>
                <span className="font-medium">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Items Discount</span>
                <span className="font-medium text-red-600">-{formatCurrency(subtotal - saleItems.reduce((sum, i) => sum + i.total, 0))}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Additional Discount</span>
                <span className="font-medium text-red-600">-{formatCurrency(formData.discount_amount)}</span>
              </div>
              <hr />
              <div className="flex justify-between text-lg font-bold">
                <span>Total</span>
                <span className="text-[#1D3557]">{formatCurrency(totalAmount)}</span>
              </div>
              <div className="flex justify-between text-sm text-gray-500">
                <span>Items</span>
                <span>{saleItems.length} items / {saleItems.reduce((sum, i) => sum + i.qty, 0)} units</span>
              </div>
            </div>
          </div>
        </div>

        {/* Invoice Modal */}
        {showInvoice && completedSale && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md print:shadow-none" id="invoice">
              <div className="p-6 border-b">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-[#1D3557]">Invoice</h2>
                  <button onClick={() => setShowInvoice(false)} className="p-2 hover:bg-gray-100 rounded-lg print:hidden">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="p-6">
                <div className="text-center mb-6">
                  <h3 className="text-lg font-bold">Furniture Business</h3>
                  <p className="text-sm text-gray-500">{completedSale.invoice_no}</p>
                  <p className="text-sm text-gray-500">{formatDate(completedSale.sale_date)}</p>
                </div>

                <div className="border-t border-b py-3 mb-3">
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        <th className="text-left">Item</th>
                        <th className="text-right">QTY</th>
                        <th className="text-right">Price</th>
                        <th className="text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {completedSale.items?.map((item, idx) => (
                        <tr key={idx}>
                          <td className="py-1">{item.product?.name}</td>
                          <td className="py-1 text-right">{item.qty}</td>
                          <td className="py-1 text-right">{formatCurrency(item.unit_price)}</td>
                          <td className="py-1 text-right">{formatCurrency(item.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatCurrency(completedSale.subtotal)}</span>
                  </div>
                  {completedSale.discount_amount > 0 && (
                    <div className="flex justify-between text-red-600">
                      <span>Discount</span>
                      <span>-{formatCurrency(completedSale.discount_amount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-bold pt-2 border-t">
                    <span>Total</span>
                    <span>{formatCurrency(completedSale.total_amount)}</span>
                  </div>
                </div>

                <div className="mt-4 text-center text-sm text-gray-500">
                  <p>Payment: {completedSale.payment_method}</p>
                  <p className="mt-4">Thank you for your purchase!</p>
                </div>
              </div>
              <div className="p-6 border-t print:hidden">
                <button onClick={handlePrint} className="w-full flex items-center justify-center gap-2 bg-[#1D3557] text-white px-4 py-2 rounded-lg hover:bg-[#457B9D]">
                  <Printer className="w-5 h-5" />
                  Print Invoice
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
