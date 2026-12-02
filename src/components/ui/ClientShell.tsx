import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/EnhancedAuthContext';
import LogoutButton from '../LogoutButton';
import Logo from './Logo';

/** Dark header + health-scale rule shared by the client pages. */
const ClientShell: React.FC<{ children: React.ReactNode; back?: boolean }> = ({ children, back }) => {
  const { profile, isAdmin } = useAuth();
  const name = profile?.name || (profile as any)?.full_name || profile?.email || 'Account';
  return (
    <div className="min-h-screen bg-mist">
      <header className="contour-bg contour-bg-dark">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-5">
            <Link to="/portal" aria-label="HealthMaps home"><Logo dark /></Link>
            {back && (
              <Link to="/portal" className="rounded-md px-2.5 py-1 text-sm font-medium text-turf-200 hover:bg-white/10">
                Back to menu
              </Link>
            )}
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-white">{name}</p>
              <p className="text-xs text-turf-200">{isAdmin ? 'Administrator' : 'Club member'}</p>
            </div>
            <LogoutButton showText={true} tone="dark" />
          </div>
        </div>
        <div className="health-rule h-1" />
      </header>
      {children}
    </div>
  );
};

export default ClientShell;
