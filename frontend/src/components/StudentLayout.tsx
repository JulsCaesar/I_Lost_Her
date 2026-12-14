import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import {
  Bell,
  ClipboardList,
  GraduationCap,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fetchStudentNotifications } from '../services/api';

export interface StudentLayoutContext {
  refreshUnreadCount: () => Promise<void>;
}

export function useStudentLayout() {
  return useOutletContext<StudentLayoutContext>();
}

export function StudentLayout() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const res = await fetchStudentNotifications();
      setUnreadCount(res.unread_count);
    } catch {
      // Ignore transient badge refresh failures
    }
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    void refreshUnreadCount();
  }, [location.pathname, refreshUnreadCount]);

  const handleLogout = async () => {
    try {
      await logout();
      showToast('Signed out successfully.', 'info');
      navigate('/');
    } catch {
      showToast('Unable to sign out right now.', 'error');
    }
  };

  const navItems = [
    { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/student/items', label: 'Browse Items', icon: Search },
    { to: '/student/claims', label: 'My Claims', icon: ClipboardList },
    {
      to: '/student/notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadCount,
    },
    { to: '/', label: 'Public Home', icon: Home, end: true },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0455e2] text-white">
      <div className="flex items-center gap-3 border-b border-white/15 px-5 py-4">
        <Link to="/student/dashboard" className="flex items-center gap-3">
          <img
            src="/osas-logo.jpg"
            alt="OSAS Logo"
            className="h-11 w-11 rounded-full bg-white object-cover ring-2 ring-white/40"
          />
          <div>
            <p className="text-sm font-bold tracking-wide">OSAS Student</p>
            <p className="text-xs text-blue-100">Lost &amp; Found Portal</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Student navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#fcfc03] font-semibold text-[#172033] shadow-sm'
                    : 'text-blue-50 hover:bg-white/15 hover:text-white'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="rounded-full bg-[#e99620] px-2 py-0.5 text-[11px] font-bold text-[#172033]">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/15 p-3">
        <div className="mb-2 flex items-center gap-2.5 rounded-xl bg-white/10 px-3 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e99620] text-xs font-bold text-[#172033]">
            {(user?.first_name?.[0] || user?.username?.[0] || 'S').toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">{user?.full_name}</p>
            <p className="flex items-center gap-1 truncate text-[11px] text-blue-100">
              <GraduationCap className="h-3 w-3 text-[#fcfc03]" />
              {user?.student_id || 'Verified Student'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-blue-50 transition hover:bg-red-600 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f3f6fc]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 shadow-lg lg:block">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[85vw] shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-blue-100 bg-white/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-sm font-semibold text-slate-900 sm:text-base">
                Office of Student Affairs &amp; Services
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Student Lost &amp; Found Portal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/student/items"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#e99620] px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-[#172033] shadow-xs transition hover:bg-[#fcfc03] sm:text-sm"
            >
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Browse Items</span>
            </Link>

            <Link
              to="/student/notifications"
              className="relative rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 hover:text-[#0455e2]"
              aria-label="View notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet context={{ refreshUnreadCount } satisfies StudentLayoutContext} />
        </main>
      </div>
    </div>
  );
}
