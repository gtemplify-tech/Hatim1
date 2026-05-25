import { useState } from 'react';
import {
  LayoutDashboard,
  Settings,
  Wallet,
  ArrowRightLeft,
  Receipt,
  Package,
  ShoppingBag,
  Users,
  TrendingUp,
  Building2,
  LogOut,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  Building,
  CreditCard,
  PiggyBank,
  Banknote,
  DollarSign,
  BarChart3,
  Calendar,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { PERMISSIONS } from '../types';

interface MenuItem {
  id: string;
  label: string;
  labelBn: string;
  icon: React.ReactNode;
  permission?: string;
  children?: MenuItem[];
}

const menuItems: MenuItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    labelBn: 'ড্যাশবোর্ড',
    icon: <LayoutDashboard className="w-5 h-5" />,
    children: [
      { id: 'monthly-dashboard', label: 'Monthly', labelBn: 'মাসিক', icon: <Calendar className="w-4 h-4" /> },
      { id: 'yearly-dashboard', label: 'Yearly', labelBn: 'বাৎসরিক', icon: <BarChart3 className="w-4 h-4" /> },
    ],
  },
  {
    id: 'balance',
    label: 'Balance',
    labelBn: 'ব্যালেন্স',
    icon: <Wallet className="w-5 h-5" />,
  },
  {
    id: 'transactions',
    label: 'Transactions',
    labelBn: 'লেনদেন',
    icon: <ArrowRightLeft className="w-5 h-5" />,
    children: [
      { id: 'invest-withdraw', label: 'Invest/Withdraw', labelBn: 'বিনিয়োগ/উত্তোল', icon: <PiggyBank className="w-4 h-4" /> },
      { id: 'profit-withdraw', label: 'Profit Withdraw', labelBn: 'মুনাফা উত্তোল', icon: <DollarSign className="w-4 h-4" /> },
      { id: 'loans', label: 'Loans', labelBn: 'ঋণ', icon: <Banknote className="w-4 h-4" /> },
      { id: 'adjustments', label: 'Adjustments', labelBn: 'সংশোধন', icon: <CreditCard className="w-4 h-4" /> },
      { id: 'other-income', label: 'Other Income', labelBn: 'অন্যান্য আয়', icon: <TrendingUp className="w-4 h-4" /> },
    ],
  },
  {
    id: 'expenses',
    label: 'Expenses',
    labelBn: 'খরচ',
    icon: <Receipt className="w-5 h-5" />,
    children: [
      { id: 'expense-dashboard', label: 'Dashboard', labelBn: 'ড্যাশবোর্ড', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'expense-transactions', label: 'Transactions', labelBn: 'লেনদেন', icon: <Receipt className="w-4 h-4" /> },
    ],
  },
  {
    id: 'products',
    label: 'Products',
    labelBn: 'পণ্য',
    icon: <Package className="w-5 h-5" />,
  },
  {
    id: 'purchases',
    label: 'Purchases',
    labelBn: 'ক্রয়',
    icon: <ShoppingBag className="w-5 h-5" />,
    children: [
      { id: 'purchase-list', label: 'Purchase List', labelBn: 'ক্রয় তালিকা', icon: <ShoppingBag className="w-4 h-4" /> },
      { id: 'supplier-transactions', label: 'Supplier Payment', labelBn: 'সরবরাহকারী পেমেন্ট', icon: <CreditCard className="w-4 h-4" /> },
      { id: 'supplier-dashboard', label: 'Supplier Dashboard', labelBn: 'সরবরাহকারী ড্যাশবোর্ড', icon: <Building2 className="w-4 h-4" /> },
    ],
  },
  {
    id: 'inventory',
    label: 'Inventory',
    labelBn: 'ইনভেন্টরি',
    icon: <Package className="w-5 h-5" />,
    permission: 'manageInventory',
  },
  {
    id: 'sales',
    label: 'Sales',
    labelBn: 'বিক্রয়',
    icon: <DollarSign className="w-5 h-5" />,
    permission: 'manageSales',
  },
  {
    id: 'customers',
    label: 'Customers',
    labelBn: 'গ্রাহক',
    icon: <Users className="w-5 h-5" />,
    children: [
      { id: 'customer-list', label: 'Customer List', labelBn: 'গ্রাহক তালিকা', icon: <Users className="w-4 h-4" /> },
      { id: 'customer-ledger', label: 'Customer Ledger', labelBn: 'গ্রাহক খাতা', icon: <Receipt className="w-4 h-4" /> },
      { id: 'customer-dashboard', label: 'Customer Dashboard', labelBn: 'গ্রাহক ড্যাশবোর্ড', icon: <LayoutDashboard className="w-4 h-4" /> },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    labelBn: 'সেটিংস',
    icon: <Settings className="w-5 h-5" />,
    permission: 'changeSettings',
  },
];

interface SidebarProps {
  currentPage: string;
  onPageChange: (page: string) => void;
}

export default function Sidebar({ currentPage, onPageChange }: SidebarProps) {
  const [expandedItems, setExpandedItems] = useState<string[]>(['transactions', 'purchases', 'customers', 'dashboard', 'expenses']);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const { user, signOut } = useAuth();

  const userPermissions = user ? PERMISSIONS[user.role] : null;

  const toggleExpand = (itemId: string) => {
    setExpandedItems((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const hasPermission = (item: MenuItem): boolean => {
    if (!userPermissions) return false;
    if (!item.permission) return true;
    return userPermissions[item.permission as keyof typeof userPermissions] === true;
  };

  const renderMenuItem = (item: MenuItem, depth = 0) => {
    if (!hasPermission(item)) return null;

    const isExpanded = expandedItems.includes(item.id);
    const isActive = currentPage === item.id;
    const hasChildren = item.children && item.children.length > 0;

    return (
      <div key={item.id}>
        <button
          onClick={() => {
            if (hasChildren) {
              toggleExpand(item.id);
            } else {
              onPageChange(item.id);
              setIsMobileOpen(false);
            }
          }}
          className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-all duration-200 rounded-lg mx-2 ${
            depth > 0 ? 'pl-10' : ''
          } ${
            isActive
              ? 'bg-[#1D9E75] text-white shadow-lg'
              : 'text-gray-300 hover:bg-[#2D4A6F] hover:text-white'
          }`}
        >
          {item.icon}
          <span className="flex-1">
            <span className="block text-sm font-medium">{item.label}</span>
            <span className="block text-xs opacity-70">{item.labelBn}</span>
          </span>
          {hasChildren && (
            <span className="ml-auto">
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </span>
          )}
        </button>

        {hasChildren && isExpanded && (
          <div className="mt-1 space-y-1">
            {item.children!.map((child) => renderMenuItem(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Mobile menu button */}
      <button
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-[#1D3557] text-white rounded-lg shadow-lg"
      >
        {isMobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* Overlay */}
      {isMobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-[#1D3557] flex flex-col transform transition-transform duration-300 ease-in-out ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Logo */}
        <div className="p-6 border-b border-[#2D4A6F]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
              <Building className="w-6 h-6 text-[#1D3557]" />
            </div>
            <div>
              <h1 className="text-white font-bold text-lg">Furniture Pro</h1>
              <p className="text-gray-400 text-xs">বিজনেস ম্যানেজমেন্ট</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 overflow-y-auto">
          <div className="space-y-1">{menuItems.map((item) => renderMenuItem(item))}</div>
        </nav>

        {/* User info */}
        <div className="p-4 border-t border-[#2D4A6F]">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-[#2D4A6F] rounded-full flex items-center justify-center">
              <span className="text-white font-medium">
                {user?.name?.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="flex-1">
              <p className="text-white text-sm font-medium">{user?.name}</p>
              <p className="text-gray-400 text-xs capitalize">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={signOut}
            className="w-full flex items-center gap-2 px-4 py-2 text-gray-300 hover:text-white hover:bg-[#2D4A6F] rounded-lg transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span className="text-sm">Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
