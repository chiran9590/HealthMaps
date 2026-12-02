import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, Clock, Maximize2, Shield, Link2, Loader2 } from 'lucide-react';
import { useAuth } from '../context/EnhancedAuthContext';
import { supabase } from '../lib/supabase';
import { useClubMapData } from '../lib/clubMapData';
import ClientShell from '../components/ui/ClientShell';
import ClubMap from '../components/map/ClubMap';
import ChatAssistant from '../components/ChatAssistant';

interface ClubOption { id: string; club_name: string }

/** Client dashboard: main map, normal-vs-health comparison, and the course assistant. */
const PostLoginChooser: React.FC = () => {
  const { profile, isAdmin } = useAuth();
  const [clubs, setClubs] = useState<ClubOption[]>([]);
  const [adminClub, setAdminClub] = useState('');
  const [linked, setLinked] = useState(true);

  // Admins have no club of their own: let them pick which course to look at.
  useEffect(() => {
    if (!isAdmin) return;
    supabase.from('clubs').select('id, club_name').order('club_name').then(({ data }) => {
      setClubs(data || []);
      if (data?.length) setAdminClub((cur) => cur || profile?.club_id || data[0].id);
    });
  }, [isAdmin, profile?.club_id]);

  const clubId = isAdmin ? adminClub || undefined : profile?.club_id || undefined;
  const { data, loading, error } = useClubMapData(clubId);
  const first = (profile?.name || (profile as any)?.full_name || '').split(' ')[0];

  const info = data && [
    data.ranges.normal ? `Normal map: levels ${data.ranges.normal.min}–${data.ranges.normal.max}` : 'Normal map: not uploaded',
    data.ranges.health ? `Health map: levels ${data.ranges.health.min}–${data.ranges.health.max}` : 'Health map: not uploaded',
    `${data.geos.length} course layer${data.geos.length === 1 ? '' : 's'}`,
  ];

  const mapBox = (children: React.ReactNode, height: string) => (
    <div className={`overflow-hidden rounded-xl border border-mist-300 bg-mist-200 ${height}`}>{children}</div>
  );
  const loadingBox = (
    <div className="flex h-full items-center justify-center text-ink-600">
      <Loader2 className="mr-2 h-5 w-5 animate-spin text-turf-600" /> Loading map…
    </div>
  );

  return (
    <ClientShell>
      <main className="mx-auto max-w-6xl space-y-8 px-5 py-8">
        {/* ---------- welcome ---------- */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl font-bold text-ink">{first ? `Welcome back, ${first}` : 'Welcome back'}</h1>
            <p className="mt-1 text-ink-600">
              {clubId ? 'Your course at a glance: explore the map, compare it with the health map, or ask the assistant.'
                : isAdmin ? 'Create a club in the admin area to see its map here.'
                : 'An administrator needs to assign your golf club before you can see your course.'}
            </p>
          </div>
          <div className="flex gap-3">
            <Link to="/portal/analyze" className="flex items-center gap-2 rounded-lg border border-mist-300 bg-white px-4 py-2 text-sm font-semibold text-ink hover:border-turf-400">
              <Camera className="h-4 w-4 text-turf-600" /> Analyze images
            </Link>
            {isAdmin && (
              <Link to="/admin" className="flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-700">
                <Shield className="h-4 w-4" /> Admin area
              </Link>
            )}
          </div>
        </div>

        {!clubId ? (
          <div className="rounded-2xl border border-mist-300 bg-white p-8">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-mist-200 text-ink-600"><Clock className="h-6 w-6" /></div>
            <h2 className="mt-4 font-display text-2xl font-bold text-ink">Course map not available yet</h2>
            <p className="mt-2 max-w-md text-ink-600">
              {isAdmin ? 'There are no clubs yet.' : "Your account isn't linked to a golf club. Ask your administrator to assign one, then reload this page."}
            </p>
          </div>
        ) : (
          <>
            {/* ---------- 1. main map ---------- */}
            <section className="rounded-2xl border border-mist-300 bg-white p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-ink">{data?.clubName ?? 'Course map'}</h2>
                  {info && <p className="text-xs text-ink-600">{info.join('  ·  ')}</p>}
                </div>
                <div className="flex items-center gap-3">
                  {isAdmin && clubs.length > 1 && (
                    <select value={adminClub} onChange={(e) => setAdminClub(e.target.value)}
                            className="rounded-lg border border-mist-300 bg-white px-3 py-1.5 text-sm text-ink">
                      {clubs.map((c) => <option key={c.id} value={c.id}>{c.club_name}</option>)}
                    </select>
                  )}
                  <Link to={`/portal/map${isAdmin && clubId ? `?club=${clubId}` : ''}`}
                        className="flex items-center gap-1.5 rounded-lg border border-mist-300 px-3 py-1.5 text-sm font-semibold text-turf-700 hover:bg-turf-50">
                    <Maximize2 className="h-4 w-4" /> Full screen
                  </Link>
                </div>
              </div>
              {error ? mapBox(<div className="flex h-full items-center justify-center p-6 text-center text-ink-600">{error}</div>, 'h-[520px]')
                : mapBox(loading || !data ? loadingBox : <ClubMap data={data} variant="main" />, 'h-[520px]')}
            </section>

            {/* ---------- 2. compare ---------- */}
            <section className="rounded-2xl border border-mist-300 bg-white p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-ink">Compare normal map and health map</h2>
                  <p className="text-xs text-ink-600">Same area, side by side. Pan or zoom one map and the other follows.</p>
                </div>
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-mist-300 px-3 py-1.5 text-sm font-medium text-ink">
                  <Link2 className="h-4 w-4 text-turf-600" />
                  <input type="checkbox" className="accent-turf-600" checked={linked} onChange={(e) => setLinked(e.target.checked)} />
                  Link maps
                </label>
              </div>
              <div className="grid gap-4 lg:grid-cols-2">
                {mapBox(loading || !data ? loadingBox : <ClubMap data={data} variant="normal" syncGroup="compare" linked={linked} />, 'h-[380px]')}
                {mapBox(loading || !data ? loadingBox : <ClubMap data={data} variant="health" syncGroup="compare" linked={linked} />, 'h-[380px]')}
              </div>
            </section>

            {/* ---------- 3. assistant ---------- */}
            <ChatAssistant
              context={data ? {
                club: data.clubName,
                normalMapZoomLevels: data.ranges.normal,
                healthMapZoomLevels: data.ranges.health,
                courseLayers: data.geos.map((g) => g.name.replace(/\.(geo)?json$/i, '')),
              } : undefined}
            />
          </>
        )}
      </main>
    </ClientShell>
  );
};

export default PostLoginChooser;
