import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { formatCurrency } from '../utils/format';
import {
  Building2,
  Users,
  CreditCard,
  Target,
  Building,
  Truck,
  Plus,
  Pencil,
  Trash2,
  Save,
  X,
  ChevronRight,
  AlertCircle,
} from 'lucide-react';
import type { BusinessSettings, Shareholder, Account, Supplier, Branch, MonthlyTarget, User } from '../types';

type TabType = 'business' | 'shareholders' | 'accounts' | 'branches' | 'suppliers' | 'targets' | 'users';

export default function SettingsPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('business');
  const [loading, setLoading] = useState(true);

  // Data states
  const [businessSettings, setBusinessSettings] = useState<BusinessSettings | null>(null);
  const [shareholders, setShareholders] = useState<Shareholder[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [targets, setTargets] = useState<MonthlyTarget[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  // Form states
  const [editShareholder, setEditShareholder] = useState<Shareholder | null>(null);
  const [editAccount, setEditAccount] = useState<Account | null>(null);
  const [editBranch, setEditBranch] = useState<Branch | null>(null);
  const [editSupplier, setEditSupplier] = useState<Supplier | null>(null);

  useEffect(() => {
    fetchAllData();
  }, []);

  async function fetchAllData() {
    setLoading(true);
    try {
      const [settingsRes, shareholdersRes, accountsRes, branchesRes, suppliersRes, targetsRes, usersRes] = await Promise.all([
        supabase.from('business_settings').select('*').maybeSingle(),
        supabase.from('shareholders').select('*').eq('is_active', true).order('created_at'),
        supabase.from('accounts').select('*').order('created_at'),
        supabase.from('branches').select('*').order('created_at'),
        supabase.from('suppliers').select('*').eq('is_active', true).order('created_at'),
        supabase.from('monthly_targets').select('*').order('year', { ascending: false }).order('month'),
        supabase.from('users').select('*').order('created_at'),
      ]);

      if (settingsRes.data) setBusinessSettings(settingsRes.data);
      setShareholders(shareholdersRes.data || []);
      setAccounts(accountsRes.data || []);
      setBranches(branchesRes.data || []);
      setSuppliers(suppliersRes.data || []);
      setTargets((targetsRes.data || []) as MonthlyTarget[]);
      setUsers(usersRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }

  const tabs = [
    { id: 'business' as TabType, label: 'Business Info', labelBn: 'ব্যবসার তথ্য', icon: <Building2 className="w-5 h-5" /> },
    { id: 'shareholders' as TabType, label: 'Shareholders', labelBn: 'অংশীদার', icon: <Users className="w-5 h-5" /> },
    { id: 'accounts' as TabType, label: 'Accounts', labelBn: 'হিসাব', icon: <CreditCard className="w-5 h-5" /> },
    { id: 'branches' as TabType, label: 'Branches', labelBn: 'শাখা', icon: <Building className="w-5 h-5" /> },
    { id: 'suppliers' as TabType, label: 'Suppliers', labelBn: 'সরবরাহকারী', icon: <Truck className="w-5 h-5" /> },
    { id: 'targets' as TabType, label: 'Targets', labelBn: 'লক্ষ্য', icon: <Target className="w-5 h-5" /> },
    { id: 'users' as TabType, label: 'Users', labelBn: 'ব্যবহারকারী', icon: <Users className="w-5 h-5" /> },
  ];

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
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[#1D3557]">Settings</h1>
          <p className="text-gray-500">সেটিংস</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          {/* Tabs */}
          <div className="border-b border-gray-200">
            <div className="flex overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-6 py-4 whitespace-nowrap border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-[#1D3557] text-[#1D3557] bg-gray-50'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {tab.icon}
                  <div className="text-left">
                    <div className="text-sm font-medium">{tab.label}</div>
                    <div className="text-xs text-gray-400">{tab.labelBn}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="p-6">
            {activeTab === 'business' && (
              <BusinessInfoTab
                settings={businessSettings}
                onSave={(data) => {
                  setBusinessSettings(data);
                }}
              />
            )}
            {activeTab === 'shareholders' && (
              <ShareholdersTab
                shareholders={shareholders}
                editShareholder={editShareholder}
                setEditShareholder={setEditShareholder}
                onRefresh={fetchAllData}
              />
            )}
            {activeTab === 'accounts' && (
              <AccountsTab
                accounts={accounts}
                editAccount={editAccount}
                setEditAccount={setEditAccount}
                onRefresh={fetchAllData}
              />
            )}
            {activeTab === 'branches' && (
              <BranchesTab
                branches={branches}
                editBranch={editBranch}
                setEditBranch={setEditBranch}
                onRefresh={fetchAllData}
              />
            )}
            {activeTab === 'suppliers' && (
              <SuppliersTab
                suppliers={suppliers}
                editSupplier={editSupplier}
                setEditSupplier={setEditSupplier}
                onRefresh={fetchAllData}
              />
            )}
            {activeTab === 'targets' && <TargetsTab targets={targets} onRefresh={fetchAllData} />}
            {activeTab === 'users' && <UsersTab users={users} currentUser={user} onRefresh={fetchAllData} />}
          </div>
        </div>
      </div>
    </div>
  );
}

interface BusinessInfoTabProps {
  settings: BusinessSettings | null;
  onSave: (data: BusinessSettings) => void;
}

function BusinessInfoTab({ settings, onSave }: BusinessInfoTabProps) {
  const [formData, setFormData] = useState({
    business_name: settings?.business_name || '',
    business_name_bn: settings?.business_name_bn || '',
    phone: settings?.phone || '',
    email: settings?.email || '',
    logo_url: settings?.logo_url || '',
    address: settings?.address || '',
    website: settings?.website || '',
    trade_license: settings?.trade_license || '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setFormData({
        business_name: settings.business_name || '',
        business_name_bn: settings.business_name_bn || '',
        phone: settings.phone || '',
        email: settings.email || '',
        logo_url: settings.logo_url || '',
        address: settings.address || '',
        website: settings.website || '',
        trade_license: settings.trade_license || '',
      });
    }
  }, [settings]);

  const handleSave = async () => {
    setSaving(true);
    try {
      if (settings?.id) {
        const { data, error } = await supabase
          .from('business_settings')
          .update(formData)
          .eq('id', settings.id)
          .select()
          .maybeSingle();
        if (error) throw error;
        if (data) onSave(data as BusinessSettings);
      } else {
        const { data, error } = await supabase
          .from('business_settings')
          .insert(formData)
          .select()
          .maybeSingle();
        if (error) throw error;
        if (data) onSave(data as BusinessSettings);
      }
    } catch (error) {
      console.error('Error saving business settings:', error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Business Name (English)</label>
          <input
            type="text"
            value={formData.business_name}
            onChange={(e) => setFormData({ ...formData, business_name: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1D3557] focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Business Name (বাংলা)</label>
          <input
            type="text"
            value={formData.business_name_bn || ''}
            onChange={(e) => setFormData({ ...formData, business_name_bn: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1D3557] focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
          <input
            type="tel"
            value={formData.phone || ''}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1D3557] focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
          <input
            type="email"
            value={formData.email || ''}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1D3557] focus:border-transparent"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
          <textarea
            value={formData.address || ''}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            rows={2}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1D3557] focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Logo URL</label>
          <input
            type="url"
            value={formData.logo_url || ''}
            onChange={(e) => setFormData({ ...formData, logo_url: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1D3557] focus:border-transparent"
            placeholder="https://..."
          />
          {formData.logo_url && (
            <img src={formData.logo_url} alt="Logo" className="mt-2 h-16 object-contain" />
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Website</label>
          <input
            type="url"
            value={formData.website || ''}
            onChange={(e) => setFormData({ ...formData, website: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1D3557] focus:border-transparent"
            placeholder="https://..."
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">Trade License</label>
          <input
            type="text"
            value={formData.trade_license || ''}
            onChange={(e) => setFormData({ ...formData, trade_license: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1D3557] focus:border-transparent"
          />
        </div>
      </div>
      <button
        onClick={handleSave}
        disabled={saving}
        className="flex items-center gap-2 bg-[#1D3557] text-white px-6 py-2 rounded-lg hover:bg-[#457B9D] transition-colors disabled:opacity-50"
      >
        {saving ? (
          <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
        ) : (
          <Save className="w-4 h-4" />
        )}
        Save Changes
      </button>
    </div>
  );
}

interface ShareholdersTabProps {
  shareholders: Shareholder[];
  editShareholder: Shareholder | null;
  setEditShareholder: (s: Shareholder | null) => void;
  onRefresh: () => void;
}

function ShareholdersTab({ shareholders, editShareholder, setEditShareholder, onRefresh }: ShareholdersTabProps) {
  const [formData, setFormData] = useState({
    name: '',
    name_bn: '',
    phone: '',
    address: '',
    share_percentage: 0,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editShareholder) {
      setFormData({
        name: editShareholder.name,
        name_bn: editShareholder.name_bn || '',
        phone: editShareholder.phone || '',
        address: editShareholder.address || '',
        share_percentage: editShareholder.share_percentage,
      });
    } else {
      setFormData({ name: '', name_bn: '', phone: '', address: '', share_percentage: 0 });
    }
  }, [editShareholder]);

  const totalShares = shareholders.reduce((sum, s) => sum + s.share_percentage, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editShareholder && formData.share_percentage === 0) return;
    if (!editShareholder && formData.share_percentage <= 0) return;

    setSaving(true);
    try {
      if (editShareholder) {
        const { error } = await supabase
          .from('shareholders')
          .update(formData)
          .eq('id', editShareholder.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('shareholders').insert(formData);
        if (error) throw error;
      }
      setEditShareholder(null);
      setFormData({ name: '', name_bn: '', phone: '', address: '', share_percentage: 0 });
      onRefresh();
    } catch (error) {
      console.error('Error saving shareholder:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this shareholder?')) return;
    try {
      await supabase.from('shareholders').update({ is_active: false }).eq('id', id);
      onRefresh();
    } catch (error) {
      console.error('Error deleting shareholder:', error);
    }
  };

  return (
    <div className="space-y-6">
      {totalShares !== 100 && totalShares !== 0 && (
        <div className="flex items-center gap-2 bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg">
          <AlertCircle className="w-5 h-5" />
          <span>Total shares: {totalShares.toFixed(2)}% (should be 100%)</span>
        </div>
      )}

      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          {editShareholder ? 'Edit Shareholder' : 'Add Shareholder'}
        </h3>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            type="text"
            placeholder="Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1D3557]"
            required
          />
          <input
            type="text"
            placeholder="Name (বাংলা)"
            value={formData.name_bn}
            onChange={(e) => setFormData({ ...formData, name_bn: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1D3557]"
          />
          <input
            type="tel"
            placeholder="Phone"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1D3557]"
          />
          <input
            type="text"
            placeholder="Address"
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1D3557]"
          />
          <input
            type="number"
            placeholder="Share %"
            value={formData.share_percentage}
            onChange={(e) => setFormData({ ...formData, share_percentage: parseFloat(e.target.value) || 0 })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1D3557]"
            min="0"
            max="100"
            step="0.01"
            required
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 flex items-center justify-center gap-2 bg-[#1D3557] text-white px-4 py-2 rounded-lg hover:bg-[#457B9D] disabled:opacity-50"
            >
              {saving ? <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div> : <Plus className="w-4 h-4" />}
              {editShareholder ? 'Update' : 'Add'}
            </button>
            {editShareholder && (
              <button
                type="button"
                onClick={() => setEditShareholder(null)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50">
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Name</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Phone</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Address</th>
              <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Share %</th>
              <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {shareholders.map((shareholder) => (
              <tr key={shareholder.id}>
                <td className="px-4 py-3">
                  <div className="font-medium">{shareholder.name}</div>
                  {shareholder.name_bn && <div className="text-sm text-gray-500">{shareholder.name_bn}</div>}
                </td>
                <td className="px-4 py-3 text-gray-600">{shareholder.phone || '-'}</td>
                <td className="px-4 py-3 text-gray-600">{shareholder.address || '-'}</td>
                <td className="px-4 py-3 text-right font-medium">{shareholder.share_percentage}%</td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={() => setEditShareholder(shareholder)}
                      className="p-1 text-gray-500 hover:text-[#1D3557]"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(shareholder.id)}
                      className="p-1 text-gray-500 hover:text-red-500"
                    >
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
  );
}

interface AccountsTabProps {
  accounts: Account[];
  editAccount: Account | null;
  setEditAccount: (a: Account | null) => void;
  onRefresh: () => void;
}

function AccountsTab({ accounts, editAccount, setEditAccount, onRefresh }: AccountsTabProps) {
  const [formData, setFormData] = useState({
    name: '',
    name_bn: '',
    account_type: 'cash' as Account['account_type'],
    account_number: '',
    opening_balance: 0,
    is_active: true,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editAccount) {
      setFormData({
        name: editAccount.name,
        name_bn: editAccount.name_bn || '',
        account_type: editAccount.account_type,
        account_number: editAccount.account_number || '',
        opening_balance: editAccount.opening_balance,
        is_active: editAccount.is_active,
      });
    } else {
      setFormData({
        name: '',
        name_bn: '',
        account_type: 'cash',
        account_number: '',
        opening_balance: 0,
        is_active: true,
      });
    }
  }, [editAccount]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editAccount) {
        const { error } = await supabase.from('accounts').update(formData).eq('id', editAccount.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('accounts').insert(formData);
        if (error) throw error;
      }
      setEditAccount(null);
      onRefresh();
    } catch (error) {
      console.error('Error saving account:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id: string, isActive: boolean) => {
    try {
      await supabase.from('accounts').update({ is_active: !isActive }).eq('id', id);
      onRefresh();
    } catch (error) {
      console.error('Error toggling account:', error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          {editAccount ? 'Edit Account' : 'Add Account'}
        </h3>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            type="text"
            placeholder="Account Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg"
            required
          />
          <input
            type="text"
            placeholder="Name (বাংলা)"
            value={formData.name_bn}
            onChange={(e) => setFormData({ ...formData, name_bn: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg"
          />
          <select
            value={formData.account_type}
            onChange={(e) => setFormData({ ...formData, account_type: e.target.value as Account['account_type'] })}
            className="px-4 py-2 border border-gray-300 rounded-lg"
          >
            <option value="cash">Cash</option>
            <option value="bkash">bKash</option>
            <option value="nagad">Nagad</option>
            <option value="rocket">Rocket</option>
            <option value="bank">Bank</option>
            <option value="cheque">Cheque</option>
            <option value="personal">Personal</option>
          </select>
          <input
            type="text"
            placeholder="Account Number"
            value={formData.account_number}
            onChange={(e) => setFormData({ ...formData, account_number: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg"
          />
          <input
            type="number"
            placeholder="Opening Balance"
            value={formData.opening_balance}
            onChange={(e) => setFormData({ ...formData, opening_balance: parseFloat(e.target.value) || 0 })}
            className="px-4 py-2 border border-gray-300 rounded-lg"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 flex items-center justify-center gap-2 bg-[#1D3557] text-white px-4 py-2 rounded-lg hover:bg-[#457B9D] disabled:opacity-50"
            >
              {editAccount ? 'Update' : 'Add'}
            </button>
            {editAccount && (
              <button
                type="button"
                onClick={() => setEditAccount(null)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {accounts.map((account) => (
          <div
            key={account.id}
            className={`bg-white border rounded-lg p-4 ${!account.is_active ? 'opacity-50' : ''}`}
          >
            <div className="flex items-start justify-between">
              <div>
                <h4 className="font-medium">{account.name}</h4>
                {account.name_bn && <p className="text-sm text-gray-500">{account.name_bn}</p>}
                <p className="text-xs text-gray-400 capitalize mt-1">{account.account_type}</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={account.is_active}
                  onChange={() => handleToggle(account.id, account.is_active)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#1D9E75]"></div>
              </label>
            </div>
            <div className="mt-3 pt-3 border-t">
              <p className="text-xs text-gray-500">Opening Balance</p>
              <p className="text-lg font-bold text-[#1D3557]">{formatCurrency(account.opening_balance)}</p>
            </div>
            <div className="mt-2 flex justify-end">
              <button
                onClick={() => setEditAccount(account)}
                className="p-1 text-gray-500 hover:text-[#1D3557]"
              >
                <Pencil className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function BranchesTab({ branches, editBranch, setEditBranch, onRefresh }: { branches: Branch[]; editBranch: Branch | null; setEditBranch: (b: Branch | null) => void; onRefresh: () => void }) {
  const [formData, setFormData] = useState({ name: '', name_bn: '', address: '', phone: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editBranch) {
      setFormData({
        name: editBranch.name,
        name_bn: editBranch.name_bn || '',
        address: editBranch.address || '',
        phone: editBranch.phone || '',
      });
    } else {
      setFormData({ name: '', name_bn: '', address: '', phone: '' });
    }
  }, [editBranch]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editBranch) {
        await supabase.from('branches').update(formData).eq('id', editBranch.id);
      } else {
        await supabase.from('branches').insert(formData);
      }
      setEditBranch(null);
      onRefresh();
    } catch (error) {
      console.error('Error saving branch:', error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="text-lg font-medium text-gray-900 mb-4">{editBranch ? 'Edit Branch' : 'Add Branch'}</h3>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <input
            type="text"
            placeholder="Branch Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg"
            required
          />
          <input
            type="text"
            placeholder="Name (বাংলা)"
            value={formData.name_bn}
            onChange={(e) => setFormData({ ...formData, name_bn: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg"
          />
          <input
            type="text"
            placeholder="Address"
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg"
          />
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className="flex-1 bg-[#1D3557] text-white px-4 py-2 rounded-lg hover:bg-[#457B9D] disabled:opacity-50">
              {editBranch ? 'Update' : 'Add'}
            </button>
            {editBranch && (
              <button type="button" onClick={() => setEditBranch(null)} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {branches.map((branch) => (
          <div key={branch.id} className="bg-white border rounded-lg p-4">
            <div className="flex items-start justify-between">
              <div>
                <h4 className="font-medium">{branch.name}</h4>
                {branch.name_bn && <p className="text-sm text-gray-500">{branch.name_bn}</p>}
              </div>
              <button onClick={() => setEditBranch(branch)} className="p-1 text-gray-500 hover:text-[#1D3557]">
                <Pencil className="w-4 h-4" />
              </button>
            </div>
            {branch.address && <p className="text-sm text-gray-500 mt-2">{branch.address}</p>}
            {branch.phone && <p className="text-sm text-gray-500">{branch.phone}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

function SuppliersTab({ suppliers, editSupplier, setEditSupplier, onRefresh }: { suppliers: Supplier[]; editSupplier: Supplier | null; setEditSupplier: (s: Supplier | null) => void; onRefresh: () => void }) {
  const [formData, setFormData] = useState({ name: '', name_bn: '', phone: '', email: '', address: '', contact_person: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editSupplier) {
      setFormData({
        name: editSupplier.name,
        name_bn: editSupplier.name_bn || '',
        phone: editSupplier.phone || '',
        email: editSupplier.email || '',
        address: editSupplier.address || '',
        contact_person: editSupplier.contact_person || '',
      });
    } else {
      setFormData({ name: '', name_bn: '', phone: '', email: '', address: '', contact_person: '' });
    }
  }, [editSupplier]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editSupplier) {
        await supabase.from('suppliers').update(formData).eq('id', editSupplier.id);
      } else {
        await supabase.from('suppliers').insert(formData);
      }
      setEditSupplier(null);
      onRefresh();
    } catch (error) {
      console.error('Error saving supplier:', error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="text-lg font-medium text-gray-900 mb-4">{editSupplier ? 'Edit Supplier' : 'Add Supplier'}</h3>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input type="text" placeholder="Supplier Name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="px-4 py-2 border border-gray-300 rounded-lg" required />
          <input type="text" placeholder="Name (বাংলা)" value={formData.name_bn} onChange={(e) => setFormData({ ...formData, name_bn: e.target.value })} className="px-4 py-2 border border-gray-300 rounded-lg" />
          <input type="tel" placeholder="Phone" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="px-4 py-2 border border-gray-300 rounded-lg" />
          <input type="email" placeholder="Email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="px-4 py-2 border border-gray-300 rounded-lg" />
          <input type="text" placeholder="Contact Person" value={formData.contact_person} onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })} className="px-4 py-2 border border-gray-300 rounded-lg" />
          <input type="text" placeholder="Address" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} className="px-4 py-2 border border-gray-300 rounded-lg" />
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className="flex-1 bg-[#1D3557] text-white px-4 py-2 rounded-lg hover:bg-[#457B9D] disabled:opacity-50">
              {editSupplier ? 'Update' : 'Add'}
            </button>
            {editSupplier && (
              <button type="button" onClick={() => setEditSupplier(null)} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50">
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Name</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Phone</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Contact Person</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {suppliers.map((supplier) => (
              <tr key={supplier.id}>
                <td className="px-4 py-3">
                  <div className="font-medium">{supplier.name}</div>
                  {supplier.name_bn && <div className="text-sm text-gray-500">{supplier.name_bn}</div>}
                </td>
                <td className="px-4 py-3 text-gray-600">{supplier.phone || '-'}</td>
                <td className="px-4 py-3 text-gray-600">{supplier.contact_person || '-'}</td>
                <td className="px-4 py-3">
                  <button onClick={() => setEditSupplier(supplier)} className="p-1 text-gray-500 hover:text-[#1D3557]">
                    <Pencil className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TargetsTab({ targets, onRefresh }: { targets: MonthlyTarget[]; onRefresh: () => void }) {
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState<MonthlyTarget | null>(null);

  const months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
  ];

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 10 }, (_, i) => currentYear - 5 + i);

  const [formData, setFormData] = useState({
    month: currentYear,
    year: currentYear,
    sales_target: 0,
    profit_target: 0,
  });

  useEffect(() => {
    if (editTarget) {
      setFormData({
        month: editTarget.month,
        year: editTarget.year,
        sales_target: editTarget.sales_target,
        profit_target: editTarget.profit_target,
      });
      setShowForm(true);
    } else {
      setFormData({
        month: new Date().getMonth() + 1,
        year: currentYear,
        sales_target: 0,
        profit_target: 0,
      });
    }
  }, [editTarget]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editTarget) {
        const { error } = await supabase
          .from('monthly_targets')
          .update({
            month: formData.month,
            year: formData.year,
            sales_target: formData.sales_target,
            profit_target: formData.profit_target,
          })
          .eq('id', editTarget.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('monthly_targets').insert({
          month: formData.month,
          year: formData.year,
          sales_target: formData.sales_target,
          profit_target: formData.profit_target,
        });
        if (error) throw error;
      }
      setShowForm(false);
      setEditTarget(null);
      onRefresh();
    } catch (error) {
      console.error('Error saving target:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this target?')) return;
    try {
      await supabase.from('monthly_targets').delete().eq('id', id);
      onRefresh();
    } catch (error) {
      console.error('Error deleting target:', error);
    }
  };

  const getMonthName = (monthNum: number) => {
    return months.find((m) => m.value === monthNum)?.label || '';
  };

  const sortedTargets = [...targets].sort((a, b) => {
    if (a.year !== b.year) return b.year - a.year;
    return a.month - b.month;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-900">Monthly Targets</h3>
        <button
          onClick={() => {
            setEditTarget(null);
            setShowForm(true);
          }}
          className="flex items-center gap-2 bg-[#1D3557] text-white px-4 py-2 rounded-lg hover:bg-[#457B9D] transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Monthly Target
        </button>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="p-6 border-b">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#1D3557]">
                  {editTarget ? 'Edit Monthly Target' : 'Add Monthly Target'}
                </h2>
                <button
                  onClick={() => {
                    setShowForm(false);
                    setEditTarget(null);
                  }}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Month</label>
                  <select
                    value={formData.month}
                    onChange={(e) => setFormData({ ...formData, month: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    required
                  >
                    {months.map((month) => (
                      <option key={month.value} value={month.value}>
                        {month.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Year</label>
                  <select
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    required
                  >
                    {years.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Target Amount (Sales)</label>
                <input
                  type="number"
                  value={formData.sales_target}
                  onChange={(e) => setFormData({ ...formData, sales_target: parseFloat(e.target.value) || 0 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  min="0"
                  step="0.01"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Profit Target</label>
                <input
                  type="number"
                  value={formData.profit_target}
                  onChange={(e) => setFormData({ ...formData, profit_target: parseFloat(e.target.value) || 0 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  min="0"
                  step="0.01"
                  required
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditTarget(null);
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 flex items-center justify-center gap-2 bg-[#1D3557] text-white px-4 py-2 rounded-lg hover:bg-[#457B9D] disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Targets List */}
      {sortedTargets.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <Target className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <p>No targets added yet. Click "Add Monthly Target" to get started.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Month</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Year</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Sales Target</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Profit Target</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {sortedTargets.map((target) => (
                <tr key={target.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{getMonthName(target.month)}</td>
                  <td className="px-4 py-3 text-gray-600">{target.year}</td>
                  <td className="px-4 py-3 text-right font-medium text-[#3B82F6]">
                    {formatCurrency(target.sales_target)}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-[#1D9E75]">
                    {formatCurrency(target.profit_target)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => setEditTarget(target)}
                        className="p-1 text-gray-500 hover:text-[#1D3557]"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(target.id)}
                        className="p-1 text-gray-500 hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function UsersTab({ users, currentUser, onRefresh }: { users: User[]; currentUser: any; onRefresh: () => void }) {
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'sales' as User['role'],
  });

  const isOwner = currentUser?.role === 'owner';

  const roles = ['manager', 'sales', 'accountant'];

  useEffect(() => {
    if (editUser) {
      setFormData({
        name: editUser.name,
        email: editUser.email,
        role: editUser.role,
      });
      setShowForm(true);
    } else {
      setFormData({
        name: '',
        email: '',
        role: 'sales',
      });
    }
  }, [editUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner) return;

    setSaving(true);
    try {
      if (editUser) {
        const { error } = await supabase
          .from('users')
          .update({
            name: formData.name,
            email: formData.email,
            role: formData.role,
          })
          .eq('id', editUser.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('users').insert({
          name: formData.name,
          email: formData.email,
          role: formData.role,
          is_active: true,
        });
        if (error) throw error;
      }
      setShowForm(false);
      setEditUser(null);
      onRefresh();
    } catch (error) {
      console.error('Error saving user:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!isOwner) return;
    if (!confirm('Are you sure you want to delete this user?')) return;
    try {
      await supabase.from('users').update({ is_active: false }).eq('id', id);
      onRefresh();
    } catch (error) {
      console.error('Error deleting user:', error);
    }
  };

  const handleToggleStatus = async (id: string, isActive: boolean) => {
    if (!isOwner) return;
    try {
      await supabase.from('users').update({ is_active: !isActive }).eq('id', id);
      onRefresh();
    } catch (error) {
      console.error('Error toggling user status:', error);
    }
  };

  return (
    <div className="space-y-6">
      {!isOwner && (
        <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 text-blue-800 px-4 py-3 rounded-lg">
          <AlertCircle className="w-5 h-5" />
          <span>Only owners can manage users.</span>
        </div>
      )}

      {isOwner && (
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900">Team Members</h3>
          <button
            onClick={() => {
              setEditUser(null);
              setShowForm(true);
            }}
            className="flex items-center gap-2 bg-[#1D3557] text-white px-4 py-2 rounded-lg hover:bg-[#457B9D] transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add User
          </button>
        </div>
      )}

      {/* Form Modal */}
      {showForm && isOwner && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="p-6 border-b">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#1D3557]">
                  {editUser ? 'Edit User' : 'Add User'}
                </h2>
                <button
                  onClick={() => {
                    setShowForm(false);
                    setEditUser(null);
                  }}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as User['role'] })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  required
                >
                  {roles.map((role) => (
                    <option key={role} value={role}>
                      {role.charAt(0).toUpperCase() + role.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditUser(null);
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 flex items-center justify-center gap-2 bg-[#1D3557] text-white px-4 py-2 rounded-lg hover:bg-[#457B9D] disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Users List */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50">
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Name</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Email</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Role</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Status</th>
              {isOwner && <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {users.map((user) => (
              <tr key={user.id} className={!user.is_active ? 'opacity-50' : ''}>
                <td className="px-4 py-3 font-medium">{user.name}</td>
                <td className="px-4 py-3 text-gray-600">{user.email}</td>
                <td className="px-4 py-3">
                  <span className="px-2 py-1 text-xs rounded-full bg-[#1D3557] text-white capitalize">
                    {user.role}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {isOwner ? (
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={user.is_active}
                        onChange={() => handleToggleStatus(user.id, user.is_active)}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#1D9E75]"></div>
                    </label>
                  ) : (
                    <span
                      className={`px-2 py-1 text-xs rounded-full ${
                        user.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {user.is_active ? 'Active' : 'Inactive'}
                    </span>
                  )}
                </td>
                {isOwner && (
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => setEditUser(user)}
                        className="p-1 text-gray-500 hover:text-[#1D3557]"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(user.id)}
                        className="p-1 text-gray-500 hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
