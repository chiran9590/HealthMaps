import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, Users, Building2, UploadCloud, Map as MapIcon } from 'lucide-react';
import { useAuth } from '../../context/EnhancedAuthContext';
import LogoutButton from '../../components/LogoutButton';
import Logo from '../../components/ui/Logo';

const links = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/clubs', label: 'Clubs', icon: Building2 },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/upload', label: 'Upload', icon: UploadCloud },
];

const AdminLayout: React.FC = () => {
  const { user } = useAuth();

  const item = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
      isActive ? 'bg-turf-600 text-white' : 'text-turf-100 hover:bg-white/10'
    }`;

  return (
    <div className="min-h-screen bg-mist">
      {/* Sidebar (desktop) */}
      <aside className="contour-bg contour-bg-dark fixed inset-y-0 left-0 z-30 hidden w-60 flex-col md:flex">
        <div className="px-5 py-6"><Logo dark /></div>
        <nav className="flex-1 space-y-1 px-3">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={item}>
              <Icon className="h-5 w-5" /> {label}
            </NavLink>
          ))}
          <div className="my-3 border-t border-white/10" />
          <NavLink to="/portal/map" className={item}>
            <MapIcon className="h-5 w-5" /> View a course map
          </NavLink>
        </nav>
        <div className="border-t border-white/10 p-4">
          <p className="truncate text-xs text-turf-200">{user?.email}</p>
          <p className="mb-3 text-xs font-semibold text-white">Administrator</p>
          <LogoutButton showText={true} tone="dark" />
        </div>
      </aside>

      {/* Top bar (mobile) */}
      <header className="contour-bg contour-bg-dark md:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Logo dark />
          <LogoutButton showText={false} tone="dark" />
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3">
          {links.map(({ to, label, end }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium ${isActive ? 'bg-turf-600 text-white' : 'text-turf-100'}`}>
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <div className="md:pl-60">
        <div className="health-rule h-1" />
        <main className="mx-auto max-w-6xl px-5 py-8 md:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
