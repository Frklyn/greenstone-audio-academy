import { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, CheckCircle2, AlertTriangle, ChevronRight, Target, Database, KeyRound } from 'lucide-react';
import { useStore } from '../lib/store';
import { GREENSTONE_PROFILE_ID, KIDS_PROFILE_ID } from '../data/defaultProfiles';
import { ICONS, DraftBanner, Badge, Note } from './ui';
import { patchSheetStats, rackPackStats } from '../lib/validation';

export default function Dashboard({ onOpen }) {
  const store = useStore();
  const { user, profile, modules, state } = store;
  const pass = state.config.passMark;
  const ps = patchSheetStats(profile);
  const rp = rackPackStats(profile);
  const weak = store.weakTags(user.id, profile.id).slice(0, 5);
  const passedCount = modules.filter((m) => store.passed(user.id, profile.id, m.id)).length;
  const hasData = (profile.channelList?.inputs || []).length > 0;

  const coreModules = modules.filter((m) => !m.inviteOnly && !m.optional);
  const optionalModules = modules.filter((m) => m.optional);
  const inviteModules = modules.filter((m) => m.inviteOnly);

  const [codeFor, setCodeFor] = useState(null);
  const [codeInput, setCodeInput] = useState('');
  const [codeErr, setCodeErr] = useState('');

  const submitCode = (e, modId) => {
    e.preventDefault();
    setCodeErr('');
    if (store.redeemInvite(modId, codeInput)) {
      setCodeFor(null);
      setCodeInput('');
    } else {
      setCodeErr('Invalid invite code. Ask your audio lead / admin for access.');
    }
  };

  const renderCard = (m, i) => {
    const Icon = ICONS[m.icon] || ICONS.BookOpen;
    const unlocked = store.isUnlocked(user.id, profile.id, m.id);
    const best = store.bestPct(user.id, profile.id, m.id);
    const passed = best !== null && best >= pass;
    const remedial = store.remedialPending(user.id, profile.id, m.id);
    const isCodeOpen = codeFor === m.id;

    return (
      <motion.div
        key={m.id}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: i * 0.025 }}
        className={`card group relative flex flex-col p-5 text-left transition ${
          unlocked ? 'hover:border-white' : 'bg-[#060606]'
        }`}
      >
        <button
          type="button"
          disabled={!unlocked}
          onClick={() => onOpen(m.id)}
          className={`flex flex-1 flex-col text-left ${unlocked ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'}`}
        >
          <div className="flex w-full items-start justify-between">
            <div className={`grid h-10 w-10 place-items-center border ${passed ? 'border-white bg-white text-black' : 'border-white/20 bg-black text-white'}`}>
              <Icon className="h-4 w-4" />
            </div>
            <div className="flex items-center gap-1.5">
              {m.inviteOnly && (
                <span className="border border-white bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-black">
                  Invite Only
                </span>
              )}
              {!unlocked ? <Lock className="h-4 w-4 text-neutral-500" /> : passed ? <CheckCircle2 className="h-4 w-4 text-white" /> : remedial ? <AlertTriangle className="h-4 w-4 text-amber-400" /> : null}
            </div>
          </div>

          <div className="mt-4 text-[10px] font-medium uppercase tracking-[0.25em] text-neutral-400">
            Module {String(m.order).padStart(2, '0')}
          </div>
          <div className="mt-1 text-base font-semibold leading-snug text-white">{m.title}</div>
          <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-neutral-400">{m.summary}</p>

          <div className="mt-auto flex w-full items-center justify-between border-t border-white/10 pt-3 text-[11px] uppercase tracking-[0.15em]">
            <span className={best === null ? 'text-neutral-500' : passed ? 'font-semibold text-white' : 'text-amber-300'}>
              {best === null ? 'Not attempted' : `Best ${Math.round(best * 100)}%`}
            </span>
            {unlocked && <ChevronRight className="h-4 w-4 text-neutral-500 transition group-hover:translate-x-0.5 group-hover:text-white" />}
          </div>

          {remedial && (
            <div className="mt-2 w-full border border-amber-400/50 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
              Review “{remedial.label}” before retrying
            </div>
          )}
          {!unlocked && !m.inviteOnly && (
            <div className="mt-2 text-[11px] text-neutral-500">Pass previous core module to unlock</div>
          )}
        </button>

        {/* Invite-only unlock code drawer for volunteers */}
        {!unlocked && m.inviteOnly && (
          <div className="mt-3 border-t border-white/15 pt-3">
            {!isCodeOpen ? (
              <button
                type="button"
                onClick={() => { setCodeFor(m.id); setCodeInput(''); setCodeErr(''); }}
                className="btn-ghost w-full !py-2 text-[11px]"
              >
                <KeyRound className="h-3.5 w-3.5" /> Enter Invite Code
              </button>
            ) : (
              <form onSubmit={(e) => submitCode(e, m.id)} className="space-y-2">
                <input
                  className="input !py-1.5 text-xs uppercase"
                  placeholder="Enter code (e.g. GS-CONSOLE)"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  autoFocus
                />
                {codeErr && <div className="text-[11px] text-red-400">{codeErr}</div>}
                <div className="flex gap-1.5">
                  <button type="submit" className="btn-primary flex-1 !py-1.5 text-[11px]">Unlock</button>
                  <button type="button" onClick={() => setCodeFor(null)} className="btn-ghost !px-3 !py-1.5 text-[11px]">Cancel</button>
                </div>
              </form>
            )}
          </div>
        )}
      </motion.div>
    );
  };

  return (
    <div className="space-y-10">
      {/* Campus Section Switcher: Auditorium vs Kids Church */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: GREENSTONE_PROFILE_ID, label: 'Auditorium', sub: 'dLive C3500 · Full 6-Week Program' },
            { id: KIDS_PROFILE_ID, label: 'Kids Church', sub: 'ZED-10 · Audio Basics Starter' },
          ].map((sec) => {
            const active = profile.id === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => store.setActiveProfile(sec.id)}
                className={`border px-5 py-2.5 text-left transition ${
                  active ? 'border-white bg-white text-black' : 'border-white/25 bg-black text-white hover:border-white'
                }`}
              >
                <div className="text-xs font-semibold uppercase tracking-[0.2em]">{sec.label}</div>
                <div className={`mt-0.5 text-[10px] ${active ? 'text-neutral-700' : 'text-neutral-400'}`}>{sec.sub}</div>
              </button>
            );
          })}
        </div>
        <span className="text-[11px] uppercase tracking-[0.18em] text-neutral-400">
          {profile.section === 'kids' ? 'Kids Church · Audio Basics' : 'Main Auditorium'}
        </span>
      </div>

      {/* Rhema-inspired dark editorial hero band */}
      <section className="border border-white/15 bg-[#0a0a0a] p-6 text-white sm:p-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {profile.shortName || profile.name}{' '}
              <span className="font-serif-accent italic font-normal text-neutral-300">training</span>
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-400">{profile.description}</p>
          </div>
          <div className="shrink-0 border border-white/20 bg-black px-5 py-4 text-right">
            <div className="text-3xl font-semibold">
              {passedCount}
              <span className="text-lg font-normal text-neutral-500">/{modules.length}</span>
            </div>
            <div className="mt-0.5 text-[10px] uppercase tracking-[0.22em] text-neutral-400">
              Passed (≥{Math.round(pass * 100)}%)
            </div>
          </div>
        </div>

        <div className="mt-6 h-1 overflow-hidden bg-white/15">
          <motion.div className="h-full bg-white" initial={{ width: 0 }} animate={{ width: `${(passedCount / modules.length) * 100}%` }} />
        </div>

        <div className="mt-5 flex flex-wrap gap-2 text-[11px] uppercase tracking-[0.15em]">
          <span className="inline-flex items-center gap-1.5 border border-white/20 bg-black px-3 py-1 text-neutral-300">
            <Database className="h-3 w-3" />
            {(profile.channelList?.inputs || []).length} Inputs · {(profile.channelList?.outputs || []).length} Outputs · {(profile.channelList?.tieLines || []).length} TIE Lines
          </span>
          {profile.gearRig && (
            <span className="inline-flex items-center border border-white/20 bg-black px-3 py-1 text-neutral-300">
              VAD716 · Nord Stage 3 · Roland Juno
            </span>
          )}
          {ps.total > 0 && (
            <span className="inline-flex items-center border border-amber-400/50 bg-amber-500/10 px-3 py-1 text-amber-200">
              Patch Sheet {ps.complete}/{ps.total} Complete
            </span>
          )}
          {rp.racks > 0 && (
            <span className="inline-flex items-center border border-amber-400/50 bg-amber-500/10 px-3 py-1 text-amber-200">
              Rack Pack: {rp.racks} Racks · {rp.toCheck}/{rp.cables} To Check
            </span>
          )}
        </div>
      </section>

      {!hasData && (
        <DraftBanner title="This equipment profile has no data yet">
          An admin needs to add channel lists, patch data and rack info for this profile. Modules will show concept questions only until then.
        </DraftBanner>
      )}

      {weak.length > 0 && (
        <Note tone="warn">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em]">
            <Target className="h-4 w-4" /> Focus Areas
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {weak.map((w) => (
              <Badge key={w.t}>
                {w.t} · {Math.round((w.wrong / w.total) * 100)}% missed
              </Badge>
            ))}
          </div>
        </Note>
      )}

      {/* Core Curriculum */}
      <section className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/15 pb-3">
          <h2 className="text-2xl font-semibold tracking-tight">
            {profile.section === 'kids' ? 'Kids Church · Audio Basics Curriculum' : 'Core Audio Curriculum'}
          </h2>
          <span className="text-xs uppercase tracking-[0.2em] text-neutral-400">
            {profile.section === 'kids' ? `${coreModules.length} Starter Modules` : `6 Weeks · ${coreModules.length} Modules`}
          </span>
        </div>

        {[1, 2, 3, 4, 5, 6].map((wk) => {
          const wkMods = coreModules.filter((m) => m.week === wk);
          if (!wkMods.length) return null;
          return (
            <div key={wk} className="space-y-3">
              <div>
                <span className="border border-white bg-white px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-black">
                  Week 0{wk}
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {wkMods.map((m, i) => renderCard(m, i))}
              </div>
            </div>
          );
        })}
      </section>

      {/* Optional Technical Deep-Dives */}
      {optionalModules.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/15 pb-3">
            <h2 className="text-2xl font-semibold tracking-tight">
              Optional <span className="font-serif-accent italic font-normal text-neutral-300">Technical</span> Deep-Dives
            </h2>
            <span className="text-xs uppercase tracking-[0.2em] text-neutral-400">Wiring · Connectors · Pinouts</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {optionalModules.map((m, i) => renderCard(m, i))}
          </div>
        </section>
      )}

      {/* Invite-Only Specialist Track */}
      {inviteModules.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/15 pb-3">
            <h2 className="text-2xl font-semibold tracking-tight">
              Invite-Only <span className="font-serif-accent italic font-normal text-neutral-300">Specialist</span> Modules
            </h2>
            <span className="text-xs uppercase tracking-[0.2em] text-neutral-400">Console · Dante · Tracks &amp; Ableton</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {inviteModules.map((m, i) => renderCard(m, i))}
          </div>
        </section>
      )}
    </div>
  );
}
