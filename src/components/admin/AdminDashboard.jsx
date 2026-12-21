import { useMemo, useState } from 'react';
import { BarChart3, Boxes, Settings, Download, Trash2, AlertTriangle, Users } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { useStore } from '../../lib/store';
import { toCSV, downloadText } from '../../lib/csv';
import { Badge, Empty, Tabs, pctColor } from '../ui';
import ProfileEditor from './ProfileEditor';
import SettingsPanel from './SettingsPanel';
import UserManagement from './UserManagement';

export default function AdminDashboard() {
  const store = useStore();
  const { state, modules, profile } = store;
  const [tab, setTab] = useState('overview');

  const volunteers = useMemo(() => state.users.filter((u) => !u.isAdmin), [state.users]);

  // Per-question failure rates across attempts for the active profile
  const questionStats = useMemo(() => {
    const map = new Map();
    state.attempts
      .filter((a) => a.profileId === profile.id)
      .forEach((a) => {
        const mod = modules.find((m) => m.id === a.moduleId);
        a.answers.forEach((ans) => {
          const entry = map.get(ans.qid) || { qid: ans.qid, q: ans.q, moduleId: a.moduleId, moduleTitle: mod?.title || a.moduleId, total: 0, wrong: 0 };
          entry.total++;
          if (!ans.correct) entry.wrong++;
          map.set(ans.qid, entry);
        });
      });
    return [...map.values()]
      .filter((x) => x.wrong > 0)
      .sort((a, b) => b.wrong / b.total - a.wrong / a.total);
  }, [state.attempts, profile.id, modules]);

  // Average module mastery for chart
  const moduleChart = useMemo(() => {
    return modules.map((m) => {
      const scores = volunteers.map((v) => store.bestPct(v.id, profile.id, m.id)).filter((x) => x !== null);
      const avg = scores.length ? Math.round((scores.reduce((s, n) => s + n, 0) / scores.length) * 100) : 0;
      return { name: `M${m.order}`, title: m.title, avgMastery: avg, attempts: scores.length };
    });
  }, [modules, volunteers, profile.id, store]);

  const exportCsv = () => {
    const rows = volunteers.map((v) => {
      const row = {
        Name: v.name,
        Email: v.email,
        Profile: profile.name,
        WeakAreas: store.weakTags(v.id, profile.id).slice(0, 3).map((w) => w.t).join('; '),
      };
      modules.forEach((m) => {
        const b = store.bestPct(v.id, profile.id, m.id);
        row[`M${m.order} ${m.title}`] = b === null ? '' : `${Math.round(b * 100)}%`;
      });
      return row;
    });
    downloadText(`greenstone-progress-${profile.id}.csv`, toCSV(rows));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          <p className="text-sm text-slate-400">Active profile: <strong>{profile.name}</strong> · Switch profiles in the top bar to inspect each rig.</p>
        </div>
        {tab === 'overview' && (
          <button className="btn-primary" disabled={!volunteers.length} onClick={exportCsv}>
            <Download className="h-4 w-4" />Export Progress CSV
          </button>
        )}
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'overview', label: 'Analytics & Heatmap', icon: BarChart3 },
          { id: 'users', label: 'Users, Logins & Access', icon: Users },
          { id: 'profiles', label: 'Equipment Profiles', icon: Boxes },
          { id: 'settings', label: 'AI & Quiz Settings', icon: Settings },
        ]}
      />

      {tab === 'overview' && (
        <div className="space-y-5">
          {/* Summary KPIs */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="card p-5">
              <div className="eyebrow">Registered Volunteers</div>
              <div className="mt-1 text-3xl font-semibold">{volunteers.length}</div>
            </div>
            <div className="card p-5">
              <div className="eyebrow">Quiz Attempts ({profile.shortName})</div>
              <div className="mt-1 text-3xl font-semibold">{state.attempts.filter((a) => a.profileId === profile.id).length}</div>
            </div>
            <div className="card p-5">
              <div className="eyebrow">Equipment Profiles</div>
              <div className="mt-1 text-3xl font-semibold">{state.profiles.length}</div>
            </div>
          </div>

          {/* Module Mastery Heatmap + Invite-Only Access Controls */}
          <div className="card space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">Module Mastery Heatmap &amp; Invite-Only Access</h2>
              <div className="flex items-center gap-3 text-xs text-neutral-400">
                <span className="inline-block h-3 w-3 bg-white" /> ≥80% Pass
                <span className="inline-block h-3 w-3 bg-amber-400/85" /> 60–79%
                <span className="inline-block h-3 w-3 bg-red-500/80" /> &lt;60%
                <span className="inline-block h-3 w-3 bg-[#1c1c1c]" /> None
              </div>
            </div>

            {!volunteers.length ? (
              <Empty>No volunteer quiz attempts yet. Log in as a volunteer (name + email) and complete a quiz to populate the heatmap.</Empty>
            ) : (
              <div className="overflow-auto">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Volunteer</th>
                      {modules.map((m) => <th key={m.id} title={m.title} className="text-center">M{m.order}{m.inviteOnly ? '*' : ''}</th>)}
                      <th>Invite Access</th>
                      <th>Weak Areas</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {volunteers.map((v) => {
                      const weak = store.weakTags(v.id, profile.id).slice(0, 3);
                      const inviteMods = modules.filter((m) => m.inviteOnly);
                      return (
                        <tr key={v.id}>
                          <td>
                            <div className="font-medium text-white">{v.name}</div>
                            <div className="text-xs text-neutral-500">{v.email}</div>
                          </td>
                          {modules.map((m) => {
                            const b = store.bestPct(v.id, profile.id, m.id);
                            return (
                              <td key={m.id} className="text-center">
                                <span className={`inline-block min-w-[44px] px-2 py-1 font-mono text-xs font-semibold ${pctColor(b)}`}>
                                  {b === null ? '—' : `${Math.round(b * 100)}%`}
                                </span>
                              </td>
                            );
                          })}
                          <td>
                            <div className="flex flex-wrap gap-1">
                              {inviteMods.map((m) => {
                                const granted = !!state.invites?.[`${v.id}|${m.id}`];
                                const shortLabel = m.id === 'm2' ? 'Console' : m.id === 'm6' ? 'Dante' : 'Tracks';
                                return (
                                  <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => store.toggleInvite(v.id, m.id)}
                                    className={`border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] transition ${
                                      granted ? 'border-white bg-white text-black' : 'border-white/20 bg-black text-neutral-400 hover:border-white hover:text-white'
                                    }`}
                                  >
                                    {granted ? '✓ ' : '+ '}{shortLabel}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                          <td>
                            <div className="flex flex-wrap gap-1">
                              {weak.length ? weak.map((w) => <Badge key={w.t}>{w.t}</Badge>) : <span className="text-xs text-neutral-500">None</span>}
                            </div>
                          </td>
                          <td>
                            <button className="btn-ghost !p-1.5" title="Remove volunteer" onClick={() => store.deleteUser(v.id)}>
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Average Mastery Chart + Per-Question Failure Rates */}
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="card p-5">
              <h2 className="mb-3 text-lg font-semibold">Average Mastery by Module (%)</h2>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={moduleChart} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <XAxis dataKey="name" tick={{ fill: '#a3a3a3', fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#a3a3a3', fontSize: 11 }} unit="%" />
                    <Tooltip contentStyle={{ backgroundColor: '#000000', color: '#ffffff', borderColor: 'rgba(255,255,255,0.2)', borderRadius: 0, fontSize: 12 }} />
                    <Bar dataKey="avgMastery" fill="#ffffff" radius={[0, 0, 0, 0]} name="Avg Mastery %" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card space-y-3 p-5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-white" />
                <h2 className="text-lg font-semibold">Per-Question Failure Rates</h2>
              </div>
              {!questionStats.length ? (
                <Empty>No missed questions recorded yet for {profile.shortName}.</Empty>
              ) : (
                <div className="max-h-56 space-y-2 overflow-auto">
                  {questionStats.slice(0, 10).map((qs) => {
                    const failPct = Math.round((qs.wrong / qs.total) * 100);
                    return (
                      <div key={qs.qid} className="border border-white/15 bg-black p-3 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-white">{qs.q}</span>
                          <Badge className="shrink-0 !border-red-500/40 !bg-red-500/10 !text-red-300">{failPct}% fail ({qs.wrong}/{qs.total})</Badge>
                        </div>
                        <div className="mt-1 text-neutral-400">Recommended review: <span className="font-semibold text-white">{qs.moduleTitle}</span></div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && <UserManagement />}
      {tab === 'profiles' && <ProfileEditor />}
      {tab === 'settings' && <SettingsPanel />}
    </div>
  );
}
