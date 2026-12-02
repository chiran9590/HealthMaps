import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Loader2, MapPin } from 'lucide-react';
import { useAuth } from '../context/EnhancedAuthContext';
import { useClubMapData } from '../lib/clubMapData';
import ClubMap from './map/ClubMap';
import Logo from './ui/Logo';
import ClientShell from './ui/ClientShell';
import LogoutButton from './LogoutButton';

interface GolfCourseMapProps { clubId?: string }

/** Full-screen map page (/portal/map). The dashboard embeds the same map in a box. */
const GolfCourseMap: React.FC<GolfCourseMapProps> = ({ clubId: propClubId }) => {
  const { profile } = useAuth();
  const [params] = useSearchParams();
  const clubId = propClubId || params.get('club') || profile?.club_id || undefined;
  const { data, loading, error } = useClubMapData(clubId);

  if (!clubId) {
    return (
      <ClientShell back>
        <div className="mx-auto mt-16 flex max-w-md flex-col items-center rounded-2xl border border-mist-300 bg-white p-10 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-mist-200 text-ink-600">
            <MapPin className="h-6 w-6" />
          </div>
          <h3 className="font-display text-xl font-bold text-ink">No club assigned</h3>
          <p className="mt-2 text-ink-600">Ask your administrator to assign your golf club, then reload this page.</p>
        </div>
      </ClientShell>
    );
  }

  if (error) {
    return (
      <ClientShell back>
        <div className="mx-auto mt-16 flex max-w-md flex-col items-center rounded-2xl border border-red-200 bg-white p-10 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 text-red-600">
            <MapPin className="h-6 w-6" />
          </div>
          <h3 className="font-display text-xl font-bold text-ink">The map couldn't load</h3>
          <p className="mt-2 text-ink-600">{error}</p>
        </div>
      </ClientShell>
    );
  }

  return (
    <div className="flex h-screen w-full flex-col">
      <header className="contour-bg contour-bg-dark shrink-0">
        <div className="flex items-center justify-between px-4 py-2.5">
          <div className="flex items-center gap-4">
            <Link to="/portal" aria-label="HealthMaps home"><Logo dark /></Link>
            <Link to="/portal" className="rounded-md px-2.5 py-1 text-sm font-medium text-turf-200 hover:bg-white/10">
              Back to dashboard
            </Link>
          </div>
          <div className="flex items-center gap-4">
            {data && <span className="hidden text-sm font-semibold text-white sm:block">{data.clubName}</span>}
            <LogoutButton showText={true} tone="dark" />
          </div>
        </div>
        <div className="health-rule h-1" />
      </header>

      <div className="relative flex-1">
        {loading || !data ? (
          <div className="absolute inset-0 flex items-center justify-center bg-mist">
            <div className="flex flex-col items-center">
              <Loader2 className="mb-2 h-8 w-8 animate-spin text-turf-600" />
              <span className="text-ink-600">Loading map…</span>
            </div>
          </div>
        ) : (
          <ClubMap data={data} variant="main" />
        )}
      </div>
    </div>
  );
};

export default GolfCourseMap;
