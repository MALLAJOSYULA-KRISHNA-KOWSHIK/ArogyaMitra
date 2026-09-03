import React from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, LayoutDashboard, Building2, LogOut } from 'lucide-react';

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const profileName = user?.profile?.full_name || 'Super Admin';

  const handleLogout = () => { logout(); navigate('/login'); };

  const navItems = [
    { path: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/admin/hospitals', icon: Building2, label: 'Hospitals' },
  ];

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200">
      {/* Sidebar for Desktop */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 hidden md:flex flex-col">
        <div className="p-5 border-b border-slate-800 flex items-center gap-3">
          <div className="bg-amber-500/10 p-2.5 rounded-xl">
            <ShieldCheck className="text-amber-500 h-6 w-6" />
          </div>
          <div>
            <span className="text-lg font-bold text-white tracking-tight">ArogyaMitra</span>
            <span className="block text-[10px] font-semibold text-amber-500 uppercase tracking-widest">Admin Panel</span>
          </div>
        </div>

        {/* User Info */}
        <div className="px-5 py-4 border-b border-slate-800 bg-slate-800/50">
          <p className="font-bold text-white text-sm truncate">{profileName}</p>
          <p className="text-xs font-medium text-slate-500 tracking-wide truncate">{user?.phone_number}</p>
          <span className="inline-block mt-1.5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest bg-amber-500/10 text-amber-500 rounded-full border border-amber-500/20">Super Admin</span>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                isActive(item.path)
                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <item.icon className={`h-[18px] w-[18px] ${isActive(item.path) ? 'text-amber-400' : ''}`} /> {item.label}
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 p-3 rounded-xl bg-slate-800 text-slate-400 font-semibold text-sm hover:bg-slate-700 hover:text-white transition-all">
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-screen overflow-y-auto">
        {/* Mobile Header */}
        <header className="md:hidden bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <ShieldCheck className="text-amber-500 h-6 w-6" />
            <span className="text-lg font-bold text-white">Admin Panel</span>
          </div>
          <button onClick={handleLogout} className="text-slate-400 hover:text-white p-2">
            <LogOut className="h-5 w-5" />
          </button>
        </header>

        {/* Page Content */}
        <div className="flex-1 pb-16 md:pb-0 bg-slate-950">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 w-full bg-slate-900 border-t border-slate-800 flex justify-around p-3 z-50">
        {navItems.map((item) => (
          <Link key={item.path} to={item.path} className={`flex flex-col items-center gap-1 px-4 py-1 rounded-xl transition-colors ${isActive(item.path) ? 'text-amber-400' : 'text-slate-500'}`}>
            <item.icon className="h-5 w-5" />
            <span className="text-[10px] font-bold">{item.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
};

export default AdminLayout;
