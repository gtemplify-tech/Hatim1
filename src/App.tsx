import { useState, Suspense, lazy } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Sidebar from './components/Sidebar';
import Login from './components/Login';

// Lazy load pages for better performance
const MonthlyDashboard = lazy(() => import('./pages/MonthlyDashboard'));
const YearlyDashboard = lazy(() => import('./pages/YearlyDashboard'));
const BalanceDashboard = lazy(() => import('./pages/BalanceDashboard'));
const InvestWithdraw = lazy(() => import('./pages/InvestWithdraw'));
const ProfitWithdraw = lazy(() => import('./pages/ProfitWithdraw'));
const LoansPage = lazy(() => import('./pages/LoansPage'));
const AdjustmentsPage = lazy(() => import('./pages/AdjustmentsPage'));
const OtherIncomePage = lazy(() => import('./pages/OtherIncomePage'));
const ExpenseDashboard = lazy(() => import('./pages/ExpenseDashboard'));
const ExpenseTransactions = lazy(() => import('./pages/ExpenseTransactions'));
const ProductsPage = lazy(() => import('./pages/ProductsPage'));
const PurchaseList = lazy(() => import('./pages/PurchaseList'));
const SupplierTransactions = lazy(() => import('./pages/SupplierTransactions'));
const SupplierDashboard = lazy(() => import('./pages/SupplierDashboard'));
const InventoryPage = lazy(() => import('./pages/InventoryPage'));
const SalesPage = lazy(() => import('./pages/SalesPage'));
const CustomerList = lazy(() => import('./pages/CustomerList'));
const CustomerLedger = lazy(() => import('./pages/CustomerLedger'));
const CustomerDashboard = lazy(() => import('./pages/CustomerDashboard'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

function LoadingFallback() {
  return (
    <div className="flex items-center justify-center h-full">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#1D3557]"></div>
    </div>
  );
}

function AppContent() {
  const { user, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState('monthly-dashboard');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#1D3557] mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'monthly-dashboard':
        return <MonthlyDashboard />;
      case 'yearly-dashboard':
        return <YearlyDashboard />;
      case 'balance':
        return <BalanceDashboard />;
      case 'invest-withdraw':
        return <InvestWithdraw />;
      case 'profit-withdraw':
        return <ProfitWithdraw />;
      case 'loans':
        return <LoansPage />;
      case 'adjustments':
        return <AdjustmentsPage />;
      case 'other-income':
        return <OtherIncomePage />;
      case 'expense-dashboard':
        return <ExpenseDashboard />;
      case 'expense-transactions':
        return <ExpenseTransactions />;
      case 'products':
        return <ProductsPage />;
      case 'purchase-list':
        return <PurchaseList />;
      case 'supplier-transactions':
        return <SupplierTransactions />;
      case 'supplier-dashboard':
        return <SupplierDashboard />;
      case 'inventory':
        return <InventoryPage />;
      case 'sales':
        return <SalesPage />;
      case 'customer-list':
        return <CustomerList />;
      case 'customer-ledger':
        return <CustomerLedger />;
      case 'customer-dashboard':
        return <CustomerDashboard />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <MonthlyDashboard />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar currentPage={currentPage} onPageChange={setCurrentPage} />
      <main className="flex-1 overflow-hidden">
        <Suspense fallback={<LoadingFallback />}>{renderPage()}</Suspense>
      </main>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
