import { useState } from 'react';
import { Shield, ShieldOff, Unlock, Clock, UserPlus, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { useStore } from '../../lib/store';
import { Badge, Empty, Note, pctColor } from '../ui';

function fmtTime(iso) {
  if (!iso) return 'Never';
  try {
    return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return iso;
  }
}

export default function UserManagement() {
  const store = useStore();
  const { state, modules, profile } = store;
  const users = state.users || [];
  const loginLog = state.loginLog || [];

  const [expandedUser, setExpandedUser] = useState(null);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [addedMsg, setAddedMsg] = useState('');

  const handleAddAdmin = (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(newEmail.trim())) return;
    store.addAdminUser(newName, newEmail);
    setAddedMsg(`${newName.trim() || newEmail.trim()} assigned as Admin. They get Admin access automatically when signing in with that email.`);
    setNewName('');
    setNewEmail('');
  };

  return (
    <div className="space-y-6">
      {/* Assign New Admin */}
      <div className="card space-y-4 p-5">
        <div>
          <h2 className="text-lg font-semibold">Assign a New Admin</h2>
          <p className="text-xs text-neutral-400">
            Add an engineer or audio lead by email (or promote any existing user below). When they sign in with that email on the Volunteer tab, they automatically receive full Admin access.
          </p>
        </div>
        <form onSubmit={handleAddAdmin} className="grid gap-3 sm:grid-cols-3 sm:items-end">
          <div>
            <label className="label">Name</label>
            <input className="input" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Jaydon" />
          </div>
          <div>
            <label className="label">Email Address</label>
            <input className="input" type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="engineer@greenstone.org" required />
          </div>
          <button type="submit" className="btn-primary">
            <UserPlus className="h-4 w-4" /> Assign Admin
          </button>
        </form>
        {addedMsg && <Note tone="ok">{addedMsg}</Note>}
      </div>

      {/* Directory, Progress & Module Overrides */}
      <div className="card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">Team Directory, Progress &amp; Module Overrides</h2>
            <p className="text-xs text-neutral-400">
              Click <strong>Manage Modules</strong> on any person to unlock future weeks or invite-only modules they haven’t reached yet.
            </p>
          </div>
          <Badge>{users.length} Total Users</Badge>
        </div>

        {!users.length ? (
          <Empty>No users have logged in yet.</Empty>
        ) : (
          <div className="space-y-3">
            {users.map((u) => {
              const passedCount = modules.filter((m) => store.passed(u.id, profile.id, m.id)).length;
              const pct = modules.length ? Math.round((passedCount / modules.length) * 100) : 0;
              const isExpanded = expandedUser === u.id;
              const allOverridden = !!state.moduleOverrides?.[`${u.id}|*`];

              return (
                <div key={u.id} className="border border-white/15 bg-black">
                  <div className="flex flex-wrap items-center justify-between gap-4 p-4">
                    <div className="min-w-[200px]">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white">{u.name}</span>
                        {u.isAdmin ? (
                          <span className="border border-white bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-black">Admin</span>
                        ) : (
                          <Badge>Volunteer</Badge>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-neutral-400">{u.email}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-neutral-500">
                        <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> Last login: <strong className="text-neutral-300">{fmtTime(u.lastLogin)}</strong></span>
                        <span>Logins: {u.loginCount || 0}</span>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="w-full max-w-[200px]">
                      <div className="flex justify-between text-xs">
                        <span className="text-neutral-400">Progress</span>
                        <span className="font-mono text-white">{passedCount}/{modules.length} ({pct}%)</span>
                      </div>
                      <div className="mt-1 h-1.5 bg-white/15">
                        <div className="h-full bg-white" style={{ width: `${pct}%` }} />
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2">
                      {!u.isAdmin && (
                        <button type="button" onClick={() => setExpandedUser(isExpanded ? null : u.id)} className="btn-ghost !px-3 !py-1.5 text-[11px]">
                          <Unlock className="h-3.5 w-3.5" /> Manage Modules {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        </button>
                      )}
                      {u.id !== 'admin' && (
                        <button type="button" onClick={() => store.toggleUserAdmin(u.id)} className="btn-ghost !px-3 !py-1.5 text-[11px]">
                          {u.isAdmin ? <><ShieldOff className="h-3.5 w-3.5" /> Remove Admin</> : <><Shield className="h-3.5 w-3.5" /> Make Admin</>}
                        </button>
                      )}
                      {u.id !== 'admin' && (
                        <button type="button" onClick={() => store.deleteUser(u.id)} className="btn-danger !p-1.5" title="Remove user">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Expanded per-module override panel */}
                  {isExpanded && !u.isAdmin && (
                    <div className="border-t border-white/15 bg-[#0a0a0a] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-neutral-300">
                          Click any module to grant early/direct access for <strong>{u.name}</strong> (bypasses week gating &amp; invite codes):
                        </div>
                        <button
                          type="button"
                          onClick={() => store.toggleModuleOverride(u.id, '*')}
                          className={`border px-3 py-1 text-[11px] font-medium uppercase tracking-[0.16em] ${allOverridden ? 'border-white bg-white text-black' : 'border-white/30 text-white hover:border-white'}`}
                        >
                          {allOverridden ? '✓ All Modules Unlocked' : 'Unlock All Modules'}
                        </button>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {modules.map((m) => {
                          const overridden = !!state.moduleOverrides?.[`${u.id}|${m.id}`] || allOverridden;
                          const unlocked = store.isUnlocked(u.id, profile.id, m.id);
                          const best = store.bestPct(u.id, profile.id, m.id);
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => store.toggleModuleOverride(u.id, m.id)}
                              className={`flex items-center justify-between gap-2 border p-2.5 text-left text-xs transition ${
                                overridden ? 'border-white bg-white/10 text-white' : 'border-white/15 bg-black text-neutral-400 hover:border-white/50'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="truncate font-medium text-white">M{m.order} · {m.title}</div>
                                <div className="text-[10px] text-neutral-500">
                                  {m.inviteOnly ? 'Invite Only' : m.optional ? 'Optional' : `Week ${m.week}`} · {overridden ? 'Admin Unlocked' : unlocked ? 'Unlocked' : 'Locked'}
                                </div>
                              </div>
                              <span className={`shrink-0 px-1.5 py-0.5 font-mono text-[10px] font-semibold ${pctColor(best)}`}>
                                {best === null ? (overridden ? 'OPEN' : '—') : `${Math.round(best * 100)}%`}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Login Activity Log */}
      <div className="card space-y-3 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent Login Activity</h2>
          <Badge>{loginLog.length} events</Badge>
        </div>
        {!loginLog.length ? (
          <Empty>No login events recorded yet.</Empty>
        ) : (
          <div className="max-h-64 overflow-auto">
            <table className="tbl">
              <thead>
                <tr><th>When</th><th>Name</th><th>Email</th><th>Role</th></tr>
              </thead>
              <tbody>
                {loginLog.map((ev) => (
                  <tr key={ev.id}>
                    <td className="font-mono text-xs text-neutral-300">{fmtTime(ev.at)}</td>
                    <td className="font-medium">{ev.name}</td>
                    <td className="text-neutral-400">{ev.email}</td>
                    <td><Badge>{ev.role}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Note tone="info">
        <strong>MVP Storage Note:</strong> Login history, admin assignments, and module overrides are saved locally in this browser (<code className="text-white">localStorage</code>). When you’re ready for centralized multi-device tracking across the whole church team, connect Firebase or Supabase in <code className="text-white">src/lib/storage.js</code>.
      </Note>
    </div>
  );
}
