import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface ClubRow {
  id: string; name: string; created: string;
  normal: number; health: number; layers: number; clients: number;
}

const AdminOverview: React.FC = () => {
  const [rows, setRows] = useState<ClubRow[] | null>(null);
  const [users, setUsers] = useState(0);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [{ data: clubs }, { data: profiles }] = await Promise.all([
        supabase.from('clubs').select('id, club_name, created_at').order('club_name'),
        supabase.from('profiles').select('club_id, role'),
      ]);
      const tiles = async (id: string, folder: string) =>
        (await supabase.from('tiles').select('*', { count: 'exact', head: true })
          .eq('club_id', id).like('file_path', `%/${folder}/%`)).count ?? 0;
      const layers = async (id: string) =>
        (await supabase.from('metadata').select('*', { count: 'exact', head: true }).eq('club_id', id)).count ?? 0;

      const out: ClubRow[] = await Promise.all((clubs ?? []).map(async (c: any) => {
        const [normal, health, lay] = await Promise.all([tiles(c.id, 'tiles'), tiles(c.id, 'healthmap'), layers(c.id)]);
        return {
          id: c.id, name: c.club_name, created: c.created_at,
          normal, health, layers: lay,
          clients: (profiles ?? []).filter((p: any) => p.club_id === c.id && p.role !== 'admin').length,
        };
      }));
      if (!alive) return;
      setRows(out);
      setUsers((profiles ?? []).length);
    })();
    return () => { alive = false; };
  }, []);

  const total = (k: 'normal' | 'health' | 'layers') => (rows ?? []).reduce((a, r) => a + r[k], 0);
  const stats = [
    { label: 'Clubs', value: rows?.length ?? 0 },
    { label: 'Users', value: users },
    { label: 'Map tiles', value: total('normal') + total('health') },
    { label: 'Course layers', value: total('layers') },
  ];

  const missing = (r: ClubRow) =>
    [r.normal === 0 && 'normal map', r.health === 0 && 'health map', r.layers === 0 && 'course layers', r.clients === 0 && 'clients']
      .filter(Boolean) as string[];

  const cell = (value: number, label: string) => (
    <div>
      <div className={`font-display text-xl font-bold ${value ? 'text-ink' : 'text-ink-600/40'}`}>{value.toLocaleString()}</div>
      <div className="text-xs text-ink-600">{label}</div>
    </div>
  );

  return (
    <div>
      <h1 className="font-display text-3xl font-bold text-ink">Overview</h1>
      <p className="mt-1 text-ink-600">Set-up status for every club.</p>

      <div className="mt-6 overflow-hidden rounded-xl border border-mist-300 bg-white">
        <div className="health-rule h-1" />
        <dl className="grid grid-cols-2 divide-x divide-mist-300 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="px-5 py-4">
              <dd className="font-display text-3xl font-bold text-ink">{s.value.toLocaleString()}</dd>
              <dt className="text-sm text-ink-600">{s.label}</dt>
            </div>
          ))}
        </dl>
      </div>

      <h2 className="mb-3 mt-10 font-display text-xl font-bold text-ink">Clubs</h2>
      {rows === null && <p className="text-ink-600">Loading…</p>}
      {rows && rows.length === 0 && (
        <div className="rounded-xl border border-dashed border-mist-300 bg-white p-8 text-center">
          <p className="font-medium text-ink">No clubs yet</p>
          <p className="mt-1 text-sm text-ink-600">Create a club first, then upload its tiles and course layers.</p>
          <Link to="/admin/clubs" className="mt-4 inline-block rounded-lg bg-turf-600 px-4 py-2 text-sm font-semibold text-white hover:bg-turf-700">
            Create a club
          </Link>
        </div>
      )}
      <div className="space-y-3">
        {(rows ?? []).map((r) => {
          const gaps = missing(r);
          return (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-xl border border-mist-300 bg-white px-5 py-4">
              <div className="min-w-[12rem] flex-1">
                <div className="font-display text-lg font-bold text-ink">{r.name}</div>
                <div className={`mt-1 inline-flex items-center gap-1.5 text-xs font-medium ${gaps.length ? 'text-amber-700' : 'text-turf-700'}`}>
                  {gaps.length ? <AlertCircle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                  {gaps.length ? `Still needs: ${gaps.join(', ')}` : 'Ready for clients'}
                </div>
              </div>
              <div className="grid w-full grid-cols-2 gap-4 sm:w-auto sm:grid-cols-4 sm:gap-8">
                {cell(r.normal, 'Normal tiles')}
                {cell(r.health, 'Health tiles')}
                {cell(r.layers, 'Layers')}
                {cell(r.clients, 'Clients')}
              </div>
              <Link to="/admin/upload" className="rounded-lg border border-mist-300 px-3 py-1.5 text-sm font-semibold text-turf-700 hover:bg-turf-50">
                Upload
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AdminOverview;
