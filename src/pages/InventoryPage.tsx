import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { formatCurrency } from '../utils/format';
import { Package, Search, AlertTriangle, Box, TrendingDown, CheckCircle, XCircle } from 'lucide-react';
import type { Inventory, InventoryHistory, Product, Branch } from '../types';

interface InventoryWithStatus extends Inventory {
  product?: Product;
  branch?: Branch;
  status: 'available' | 'upcoming' | 'low_stock' | 'out_of_stock';
  stockValue: number;
}

export default function InventoryPage() {
  const [inventory, setInventory] = useState<InventoryWithStatus[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterBranch, setFilterBranch] = useState('');
  const [selectedHistory, setSelectedHistory] = useState<InventoryHistory[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<string>('');

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [inventoryRes, branchesRes] = await Promise.all([
        supabase.from('inventory').select('*, product:products(*), branch:branches(*)').order('created_at', { ascending: false }),
        supabase.from('branches').select('*').order('name'),
      ]);

      const inventoryWithStatus: InventoryWithStatus[] = (inventoryRes.data || []).map((inv: Inventory) => {
        const total = inv.available_qty + inv.upcoming_qty;
        let status: 'available' | 'upcoming' | 'low_stock' | 'out_of_stock' = 'available';
        if (total === 0) status = 'out_of_stock';
        else if (total < 5) status = 'low_stock';
        else if (inv.available_qty === 0 && inv.upcoming_qty > 0) status = 'upcoming';

        return {
          ...inv,
          product: inv.product as Product,
          branch: inv.branch as Branch,
          status,
          stockValue: inv.available_qty * inv.selling_price,
        };
      });

      setInventory(inventoryWithStatus);
      setBranches(branchesRes.data || []);
    } catch (error) {
      console.error('Error fetching inventory:', error);
    } finally {
      setLoading(false);
    }
  }

  async function fetchHistory(productId: string, branchId: string) {
    try {
      const { data } = await supabase
        .from('inventory_history')
        .select('*, product:products(*), branch:branches(*)')
        .eq('product_id', productId)
        .eq('branch_id', branchId)
        .order('created_at', { ascending: false })
        .limit(20);
      setSelectedHistory((data as InventoryHistory[]) || []);
      setSelectedProduct(productId);
      setShowHistory(true);
    } catch (error) {
      console.error('Error fetching history:', error);
    }
  }

  const filteredInventory = inventory.filter((inv) => {
    const matchesSearch = inv.product?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.product?.product_code.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = !filterStatus || inv.status === filterStatus;
    const matchesBranch = !filterBranch || inv.branch_id === filterBranch;
    return matchesSearch && matchesStatus && matchesBranch;
  });

  const totalAvailable = inventory.reduce((sum, inv) => sum + inv.available_qty, 0);
  const totalUpcoming = inventory.reduce((sum, inv) => sum + inv.upcoming_qty, 0);
  const totalValue = inventory.reduce((sum, inv) => sum + inv.stockValue, 0);

  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'available':
        return { label: 'Available', labelBn: 'উপলব্ধ', color: 'bg-green-100 text-green-800', icon: <CheckCircle className="w-4 h-4" /> };
      case 'upcoming':
        return { label: 'Upcoming', labelBn: 'আসন্ন', color: 'bg-purple-100 text-purple-800', icon: <Box className="w-4 h-4" /> };
      case 'low_stock':
        return { label: 'Low Stock', labelBn: 'স্টক কম', color: 'bg-orange-100 text-orange-800', icon: <AlertTriangle className="w-4 h-4" /> };
      case 'out_of_stock':
        return { label: 'Out of Stock', labelBn: 'স্টক নেই', color: 'bg-red-100 text-red-800', icon: <XCircle className="w-4 h-4" /> };
      default:
        return { label: status, labelBn: '', color: 'bg-gray-100 text-gray-800', icon: null };
    }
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
            <h1 className="text-2xl font-bold text-[#1D3557]">Inventory</h1>
            <p className="text-gray-500">ইনভেন্টরি</p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#1D9E75] rounded-lg flex items-center justify-center">
                <Package className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Available</p>
                <p className="text-2xl font-bold text-[#1D9E75]">{totalAvailable}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#8B5CF6] rounded-lg flex items-center justify-center">
                <Box className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Upcoming</p>
                <p className="text-2xl font-bold text-[#8B5CF6]">{totalUpcoming}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#F59E0B] rounded-lg flex items-center justify-center">
                <TrendingDown className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Low Stock Items</p>
                <p className="text-2xl font-bold text-[#F59E0B]">{inventory.filter((i) => i.status === 'low_stock').length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#1D3557] rounded-lg flex items-center justify-center">
                <Package className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Stock Value</p>
                <p className="text-2xl font-bold text-[#1D3557]">{formatCurrency(totalValue)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input type="text" placeholder="Search by name or code..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg" />
            </div>
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg">
              <option value="">All Status</option>
              <option value="available">Available</option>
              <option value="upcoming">Upcoming</option>
              <option value="low_stock">Low Stock</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>
            <select value={filterBranch} onChange={(e) => setFilterBranch(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg">
              <option value="">All Branches</option>
              {branches.map((br) => (
                <option key={br.id} value={br.id}>{br.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* History Modal */}
        {showHistory && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[80vh] overflow-hidden">
              <div className="p-6 border-b sticky top-0 bg-white">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-[#1D3557]">Stock History</h2>
                  <button onClick={() => setShowHistory(false)} className="p-2 hover:bg-gray-100 rounded-lg">X</button>
                </div>
              </div>
              <div className="p-6 overflow-auto max-h-[60vh]">
                {selectedHistory.length === 0 ? (
                  <p className="text-center text-gray-500">No history available</p>
                ) : (
                  <table className="w-full">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-600">Date</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-600">Type</th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-600">Change</th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-600">After</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-600">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {selectedHistory.map((h) => (
                        <tr key={h.id}>
                          <td className="px-4 py-2 text-sm">{new Date(h.created_at).toLocaleDateString()}</td>
                          <td className="px-4 py-2">
                            <span className="px-2 py-1 text-xs rounded-full bg-gray-100">{h.change_type}</span>
                          </td>
                          <td className="px-4 py-2 text-right">
                            <span className={h.qty_change >= 0 ? 'text-green-600' : 'text-red-600'}>
                              {h.qty_change >= 0 ? '+' : ''}{h.qty_change}
                            </span>
                          </td>
                          <td className="px-4 py-2 text-right">{h.qty_after}</td>
                          <td className="px-4 py-2 text-sm text-gray-600">{h.notes || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Inventory Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Product</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Code</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">Available</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">Upcoming</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">Total</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">SP</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Value</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Branch</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">Status</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">History</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredInventory.map((inv) => {
                  const statusInfo = getStatusInfo(inv.status);
                  return (
                    <tr key={inv.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {inv.product?.image_url ? (
                            <img src={inv.product.image_url} alt={inv.product.name} className="w-10 h-10 object-cover rounded" />
                          ) : (
                            <div className="w-10 h-10 bg-gray-100 rounded flex items-center justify-center">
                              <Package className="w-5 h-5 text-gray-400" />
                            </div>
                          )}
                          <span className="font-medium">{inv.product?.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">{inv.product?.product_code}</td>
                      <td className="px-4 py-3 text-center font-medium">{inv.available_qty}</td>
                      <td className="px-4 py-3 text-center font-medium text-purple-600">{inv.upcoming_qty}</td>
                      <td className="px-4 py-3 text-center font-medium">{inv.available_qty + inv.upcoming_qty}</td>
                      <td className="px-4 py-3 text-right">{formatCurrency(inv.selling_price)}</td>
                      <td className="px-4 py-3 text-right font-medium">{formatCurrency(inv.stockValue)}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{inv.branch?.name}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 text-xs rounded-full ${statusInfo.color}`}>
                          {statusInfo.icon}
                          {statusInfo.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button onClick={() => fetchHistory(inv.product_id, inv.branch_id)} className="text-[#1D3557] hover:underline text-sm">View</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
