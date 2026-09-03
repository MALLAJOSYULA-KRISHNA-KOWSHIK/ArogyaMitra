import React from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { HeartPulse, Home, Search, Calendar, FileText, Bell, PhoneCall, User, LogOut } from 'lucide-react';

const Layout = () => {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const profileName = user?.profile?.full_name || 'User';

  const handleLogout = () => { logout(); navigate('/login'); };

  const navItems = [
    { path: '/dashboard', icon: Home, label: t('nav.home') },
    { path: '/find-care', icon: Search, label: t('nav.find_care') },
    { path: '/appointments', icon: Calendar, label: t('nav.appointments') },
    { path: '/health-records', icon: FileText, label: t('nav.health_records') },
    { path: '/reminders', icon: Bell, label: t('nav.reminders') },
    { path: '/profile', icon: User, label: t('nav.profile') },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <div className="flex h-screen bg-background text-foreground font-sans">
      {/* Sidebar for Desktop */}
      <aside className="w-64 bg-card border-r border-border hidden md:flex flex-col shadow-sm z-20 relative">
        <div className="p-5 border-b border-border flex items-center gap-3">
          <div className="bg-primary/10 p-2 rounded-xl">
            <HeartPulse className="text-primary h-7 w-7" />
          </div>
          <span className="text-xl font-bold text-primary tracking-tight">ArogyaMitra</span>
        </div>

        {/* User Info */}
        <div className="px-5 py-4 border-b border-border bg-muted/50 flex flex-col gap-1">
          <p className="font-bold text-card-foreground text-sm truncate">{profileName}</p>
          <p className="text-xs font-medium text-muted-foreground tracking-wide truncate">{user?.phone_number}</p>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                isActive(item.path)
                  ? 'bg-primary/10 text-primary shadow-sm'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              <item.icon className={`h-[18px] w-[18px] ${isActive(item.path) ? 'text-primary' : ''}`} /> {item.label}
            </Link>
          ))}
        </nav>

        <div className="p-4 space-y-3 border-t border-border bg-card">
          <Link to="/emergency" className={`flex items-center justify-center gap-2 p-3 rounded-full font-bold text-sm transition-all shadow-sm ${
            isActive('/emergency') ? 'bg-destructive/10 text-destructive border border-destructive/20' : 'bg-card border border-destructive/30 text-destructive hover:bg-destructive/10'
          }`}>
            <PhoneCall className="h-4 w-4" /> {t('common.emergency')}
          </Link>
          <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 p-3 rounded-full bg-muted text-muted-foreground font-bold text-sm hover:bg-muted-foreground/10 hover:text-foreground transition-all">
            <LogOut className="h-4 w-4" /> {t('logout')}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-[100dvh] overflow-y-auto w-full">
        {/* Mobile Header */}
        <header className="md:hidden bg-card px-4 pb-4 border-b border-border flex items-center justify-between sticky top-0 z-20 shadow-sm pt-[max(1rem,env(safe-area-inset-top))]">
          <div className="flex items-center gap-2">
            <HeartPulse className="text-primary h-6 w-6" />
            <span className="text-lg font-bold text-primary tracking-tight">ArogyaMitra</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/emergency" className="bg-destructive/10 border border-destructive/20 text-destructive p-2.5 rounded-full font-bold shadow-sm">
              <PhoneCall className="h-[18px] w-[18px]" />
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0 bg-background w-full">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 w-full bg-card border-t border-border flex justify-around p-2 z-50 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
        {[
          { path: '/dashboard', icon: Home, label: t('nav.home') },
          { path: '/find-care', icon: Search, label: t('nav.find_care') },
          { path: '/appointments', icon: Calendar, label: t('nav.appointments') },
          { path: '/health-records', icon: FileText, label: t('nav.health_records') },
          { path: '/profile', icon: User, label: t('nav.profile') },
        ].map((item) => (
          <Link key={item.path} to={item.path} className={`flex flex-col items-center p-2 rounded-xl transition-colors min-w-0 flex-1 ${isActive(item.path) ? 'text-primary bg-primary/10' : 'text-muted-foreground'}`}>
            <item.icon className="h-[22px] w-[22px] flex-shrink-0" />
            <span className="text-[9px] md:text-[10px] mt-1 font-bold tracking-tight text-center w-full truncate">{item.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
};

export default Layout;
