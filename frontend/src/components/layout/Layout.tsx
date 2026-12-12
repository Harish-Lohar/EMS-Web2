import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard, Users, Clock, Calendar, CreditCard,
  FileText, LogOut as ExitIcon, Settings, ChevronLeft, Menu, Bell, LogOut, PartyPopper, CheckCheck,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { authService, notificationService } from '../../services';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', roles: ['admin', 'hr', 'manager', 'employee', 'trainee', 'intern'] },
  { to: '/employees', icon: Users, label: 'Employees', roles: ['admin', 'hr', 'manager'] },
  { to: '/attendance', icon: Clock, label: 'Attendance', roles: ['admin', 'hr', 'manager', 'employee', 'trainee', 'intern'] },
  { to: '/leave', icon: Calendar, label: 'Leave', roles: ['admin', 'hr', 'manager', 'employee', 'trainee', 'intern'] },
  { to: '/payroll', icon: CreditCard, label: 'Payroll', roles: ['admin', 'hr', 'employee', 'trainee', 'intern'] },
  { to: '/documents', icon: FileText, label: 'Documents', roles: ['admin', 'hr', 'employee', 'trainee', 'intern'] },
  { to: '/exit', icon: ExitIcon, label: 'Exit Mgmt', roles: ['admin', 'hr'] },
  { to: '/holidays', icon: PartyPopper, label: 'Holidays', roles: ['admin', 'hr', 'manager', 'employee', 'trainee', 'intern'] },
];

const typeIcons: Record<string, string> = {
  HOLIDAY_ADDED: '🎉',
  HOLIDAY_UPDATED: '📝',
  HOLIDAY_REMOVED: '🗑️',
  LEAVE_TYPE_ADDED: '📋',
  LEAVE_TYPE_UPDATED: '📋',
  LEAVE_TYPE_REMOVED: '📋',
  LEAVE_APPLIED: '📅',
  LEAVE_APPROVED: '✅',
  LEAVE_REJECTED: '❌',
  LEAVE_CANCELLED: '🚫',
  GENERAL: '🔔',
};

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const { user, logout } = useAuthStore();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { data: unreadData } = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: () => notificationService.getUnreadCount(),
    refetchInterval: 30000,
  });

  const { data: recentNotifs } = useQuery({
    queryKey: ['notifications-recent'],
    queryFn: () => notificationService.getAll(1, 8),
    enabled: showDropdown,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationService.markRead(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications-unread'] });
      qc.invalidateQueries({ queryKey: ['notifications-recent'] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationService.markAllRead(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications-unread'] });
      qc.invalidateQueries({ queryKey: ['notifications-recent'] });
      toast.success('All notifications marked as read');
    },
  });

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const unreadCount = unreadData?.data?.data?.unreadCount || 0;
  const notifications = recentNotifs?.data?.data?.notifications || [];

  const handleLogout = async () => {
    try {
      await authService.logout();
    } finally {
      logout();
      window.location.href = '/login';
    }
  };

  const visibleItems = navItems.filter((item) => user && item.roles.includes(user.role));

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className={`${collapsed ? 'w-16' : 'w-64'} bg-white border-r border-gray-200 flex flex-col transition-all duration-300 ease-in-out`}>
        {/* Logo */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          {!collapsed && (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">E</span>
              </div>
              <span className="font-bold text-gray-900 text-sm">EMS Portal</span>
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            {collapsed ? <Menu size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`
              }
              title={collapsed ? label : ''}
            >
              <Icon size={18} className="flex-shrink-0" />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div className="p-3 border-t border-gray-100">
          <div className={`flex items-center gap-2 ${collapsed ? 'justify-center' : ''}`}>
            <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
              {user?.avatar ? (
                <img src={user.avatar} alt="avatar" className="w-8 h-8 rounded-full object-cover" />
              ) : (
                <span className="text-primary-700 font-semibold text-xs">
                  {user?.firstName?.[0]}{user?.lastName?.[0]}
                </span>
              )}
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-gray-900 truncate">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
              </div>
            )}
            {!collapsed && (
              <button
                onClick={handleLogout}
                className="p-1.5 text-gray-400 hover:text-red-500 rounded"
                title="Logout"
              >
                <LogOut size={16} />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
          <div />
          <div className="flex items-center gap-3">
            {/* Notification bell */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className="relative p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center bg-red-500 text-white text-[10px] font-bold rounded-full px-1">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Dropdown */}
              {showDropdown && (
                <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-2xl border border-gray-100 z-50 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                    <h4 className="font-semibold text-gray-900 text-sm">Notifications</h4>
                    {unreadCount > 0 && (
                      <button
                        onClick={() => markAllReadMutation.mutate()}
                        className="text-xs text-primary-600 hover:text-primary-800 flex items-center gap-1"
                      >
                        <CheckCheck size={13} /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="text-center text-gray-400 text-sm py-8">No notifications</p>
                    ) : (
                      notifications.map((n: any) => (
                        <button
                          key={n._id}
                          onClick={() => {
                            markReadMutation.mutate(n._id);
                            setShowDropdown(false);
                            if (n.link) navigate(n.link);
                          }}
                          className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-gray-50 transition-colors border-b border-gray-50 ${
                            !n.isRead ? 'bg-primary-50/30' : ''
                          }`}
                        >
                          <span className="text-lg mt-0.5">{typeIcons[n.type] || '🔔'}</span>
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm ${!n.isRead ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>
                              {n.title}
                            </p>
                            <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.message}</p>
                            <p className="text-[10px] text-gray-400 mt-1">{dayjs(n.createdAt).fromNow()}</p>
                          </div>
                          {!n.isRead && (
                            <div className="w-2 h-2 bg-primary-500 rounded-full mt-2 flex-shrink-0" />
                          )}
                        </button>
                      ))
                    )}
                  </div>
                  <div className="border-t border-gray-100 px-4 py-2.5">
                    <button
                      onClick={() => {
                        setShowDropdown(false);
                        navigate('/notifications');
                      }}
                      className="w-full text-center text-xs text-primary-600 hover:text-primary-800 font-medium"
                    >
                      View all notifications →
                    </button>
                  </div>
                </div>
              )}
            </div>

            <NavLink to="/profile" className="flex items-center gap-2 text-sm text-gray-600 hover:text-primary-600">
              <Settings size={18} />
              <span className="hidden md:inline">Settings</span>
            </NavLink>
          </div>
        </header>

        {/* Page content */}
        <div className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
