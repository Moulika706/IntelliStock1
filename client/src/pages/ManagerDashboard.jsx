import React, { lazy, Suspense } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { 
  LayoutDashboard, 
  Package, 
  AlertTriangle, 
  Upload, 
  BrainCircuit, 
  BarChart3, 
  ShoppingCart,
  Settings,
  LogOut,
  PackageOpen
} from 'lucide-react';

const DashboardHome = lazy(() => import('./DashboardHome'));
const AlertsPage = lazy(() => import('./AlertsPage'));
const InventoryPage = lazy(() => import('./InventoryPage'));
const CsvUploads = lazy(() => import('./CsvUploads'));
const ProcurementPage = lazy(() => import('./ProcurementPage'));
const PredictionsPage = lazy(() => import('./PredictionsPage'));
const AnalyticsPage = lazy(() => import('./AnalyticsPage'));

export default function ManagerDashboard() {
  const { user, logout } = useAuthStore();
  const location = useLocation();

  const navItems = [
    { name: 'Dashboard', path: '/manager', icon: <LayoutDashboard size={20} />, exact: true },
    { name: 'Inventory & FIFO', path: '/manager/inventory', icon: <Package size={20} /> },
    { name: 'Expiry Alerts', path: '/manager/alerts', icon: <AlertTriangle size={20} /> },
    { name: 'Procurement AI', path: '/manager/procurement', icon: <ShoppingCart size={20} /> },
    { name: 'Data Uploads', path: '/manager/uploads', icon: <Upload size={20} /> },
    { name: 'ML Predictions', path: '/manager/predictions', icon: <BrainCircuit size={20} /> },
    { name: 'Sales Analytics', path: '/manager/analytics', icon: <BarChart3 size={20} /> },
  ];

  return (
    <div className="flex h-screen bg-background overflow-hidden selection:bg-brand selection:text-white">
      {/* Sidebar Navigation - Glass */}
      <aside className="w-64 flex flex-col bg-surface/50 backdrop-blur-2xl border-r border-white/5">
        <div className="h-16 flex items-center px-6 border-b border-white/5">
          <PackageOpen className="text-brand mr-2" size={24} />
          <span className="font-bold text-lg text-white tracking-tight">IntelliStock</span>
          <span className="ml-2 text-[10px] uppercase font-bold tracking-widest text-brand bg-brand/10 px-2 py-0.5 rounded-sm">OS</span>
        </div>

        <div className="flex-1 overflow-y-auto py-6 px-3">
          <div className="mb-6 px-3">
            <p className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2">Main Menu</p>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const isActive = item.exact ? location.pathname === item.path || location.pathname === item.path + '/' : location.pathname.startsWith(item.path);
                return (
                  <Link 
                    key={item.name} 
                    to={item.path}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                      isActive 
                        ? 'bg-brand/15 text-brand relative before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:bg-brand before:rounded-r-full' 
                        : 'text-white/60 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <span className={isActive ? 'text-brand' : 'text-white/40'}>{item.icon}</span>
                    {item.name}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="p-4 border-t border-white/5 bg-black/10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-brand to-purple-500 flex flex-shrink-0 items-center justify-center text-white font-bold text-xs">
              {user?.name?.charAt(0) || 'M'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user?.name}</p>
              <p className="text-xs text-white/40 truncate capitalize">{user?.role}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button className="flex-1 flex items-center justify-center gap-2 p-2 rounded-md bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors text-xs font-medium">
              <Settings size={14} /> Settings
            </button>
            <button onClick={logout} className="p-2 rounded-md bg-white/5 hover:bg-critical/20 hover:text-critical text-white/70 transition-colors">
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative min-w-0">
        {/* Top ambient glow */}
        <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-brand/30 to-transparent z-10"></div>
        
        <div className="flex-1 overflow-auto bg-black/20">
          <Suspense fallback={<div className="p-8 flex justify-center"><div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin"></div></div>}>
            <Routes>
              <Route path="/" element={<DashboardHome />} />
              <Route path="/inventory" element={<InventoryPage />} />
              <Route path="/alerts" element={<AlertsPage />} />
              <Route path="/procurement" element={<ProcurementPage />} />
              <Route path="/uploads" element={<CsvUploads />} />
              <Route path="/predictions" element={<PredictionsPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              {/* Fallback */}
              <Route path="*" element={<div className="p-6 h-full flex items-center justify-center text-white/50">Page not found</div>} />
            </Routes>
          </Suspense>
        </div>
      </main>
    </div>
  );
}
