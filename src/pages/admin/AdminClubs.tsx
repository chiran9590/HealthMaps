import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { supabase, callFunction } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';

interface Club { id: string; club_name: string; created_at: string }

const AdminClubs: React.FC = () => {
  const { showSuccess, showError } = useToast();
  const [clubs, setClubs] = useState<Club[]>([]);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data, error } = await supabase.from('clubs').select('*').order('club_name');
    if (error) showError('Could not load clubs', error.message);
    else setClubs(data || []);
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      // Creates the club in Supabase and its folders in Cloudflare R2 in one step.
      await callFunction('create-club', { name: name.trim() });
      showSuccess('Club created', `${name.trim()} (database + Cloudflare folder)`);
      setName('');
      load();
    } catch (err: any) {
      showError('Could not create club', err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (club: Club) => {
    if (!confirm(`Delete club "${club.club_name}"? Users assigned to it will become unassigned. Its files stay in Cloudflare.`)) return;
    const { error } = await supabase.from('clubs').delete().eq('id', club.id);
    if (error) return showError('Could not delete club', error.message);
    showSuccess('Club deleted', club.club_name);
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold text-ink">Clubs</h1>

      <form onSubmit={create} className="bg-white rounded-xl border border-mist-300 p-5 flex gap-3">
        <input
          value={name} onChange={(e) => setName(e.target.value)} placeholder="New club name (e.g. Club 001)"
          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
        />
        <button disabled={busy} className="px-4 py-2 bg-turf-600 text-white rounded-lg font-semibold hover:bg-turf-700 disabled:opacity-50">
          {busy ? 'Creating…' : 'Create club'}
        </button>
      </form>

      <div className="bg-white rounded-xl border border-mist-300 divide-y divide-mist-200">
        {clubs.length === 0 && <p className="p-5 text-gray-500">No clubs yet.</p>}
        {clubs.map((c) => (
          <div key={c.id} className="p-4 flex items-center justify-between">
            <div>
              <div className="font-medium text-ink">{c.club_name}</div>
              <div className="text-xs text-gray-500">{new Date(c.created_at).toLocaleDateString()}</div>
            </div>
            <button onClick={() => remove(c)} className="p-2 text-red-600 hover:bg-red-50 rounded" title="Delete club">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminClubs;
