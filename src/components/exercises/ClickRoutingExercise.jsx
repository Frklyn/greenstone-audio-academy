import { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, VolumeX } from 'lucide-react';
import { useStore } from '../../lib/store';
import { Badge, Note } from '../ui';

export default function ClickRoutingExercise() {
  const store = useStore();
  const { profile } = store;
  const outputs = profile.channelList?.outputs || [];
  const blocked = profile.roles?.clickBlockedBuses || [];
  const drummerIem = profile.roles?.drummerIem;

  // Unique buses to show as routing targets
  const buses = useMemo(() => {
    const seen = new Map();
    outputs.forEach((o) => {
      if (!seen.has(o.bus)) seen.set(o.bus, { bus: o.bus, destType: o.destType, blocked: blocked.includes(o.bus), isIem: /iem/i.test(o.bus) });
    });
    const list = [...seen.values()];
    const iems = list.filter((b) => b.isIem).slice(0, 4);
    const hazards = list.filter((b) => b.blocked).slice(0, 5);
    return [...iems, ...hazards];
  }, [outputs, blocked]);

  const [routed, setRouted] = useState({});
  const [checked, setChecked] = useState(false);

  const toggle = (bus) => { setRouted((r) => ({ ...r, [bus]: !r[bus] })); setChecked(false); };

  const selectedBuses = Object.entries(routed).filter(([, v]) => v).map(([k]) => k);
  const leakedToBlocked = selectedBuses.filter((b) => blocked.includes(b));
  const routedToDrummer = drummerIem
    ? selectedBuses.length === 1 && selectedBuses[0] === drummerIem
    : selectedBuses.length === 1 && /iem/i.test(selectedBuses[0]) && leakedToBlocked.length === 0;

  const verify = () => {
    setChecked(true);
    store.recordExercise('clickRouting', routedToDrummer ? 1 : 0);
  };

  return (
    <div className="card space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">Click & Cues Routing — Drummer IEM Only (Mix Minus)</h3>
          <p className="text-sm text-slate-400">
            {drummerIem
              ? `Route the Click track ONLY to ${drummerIem}. Keep it completely out of the PA, foyer, and livestream.`
              : 'Route the Click track to ONE IEM Aux bus only. Never send Click to MAIN PA, SUBS, SIDEFILL, FOYER, or Terradek/ATEM.'}
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={() => { setRouted({}); setChecked(false); }}><RotateCcw className="h-4 w-4" />Clear</button>
          <button className="btn-primary" onClick={verify}><CheckCircle2 className="h-4 w-4" />Verify Routing</button>
        </div>
      </div>

      {!drummerIem && (
        <Note tone="info">
          Tip: Admin has not assigned a specific Drummer IEM bus in this profile yet, so any single IEM Aux bus (with zero room/stream leaks) is accepted.
        </Note>
      )}

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {buses.map((b) => {
          const on = !!routed[b.bus];
          const isLeak = checked && on && b.blocked;
          return (
            <button key={b.bus} type="button" onClick={() => toggle(b.bus)}
              className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                isLeak ? 'border-red-500 bg-red-500/15' : on ? 'border-brand-400 bg-brand-500/15' : 'border-white/10 bg-ink-800 hover:border-white/20'
              }`}>
              <div>
                <div className="font-semibold text-sm">{b.bus}</div>
                <div className="text-xs text-slate-400">{b.destType}</div>
              </div>
              <Badge className={on ? (isLeak ? '!text-red-300' : '!text-brand-400') : ''}>{on ? 'CLICK ON' : 'OFF'}</Badge>
            </button>
          );
        })}
      </div>

      {checked && (
        <Note tone={routedToDrummer ? 'ok' : 'warn'}>
          {routedToDrummer ? (
            'Clean mix-minus! Click goes only to the drummer’s IEM — zero bleed into the sanctuary or livestream.'
          ) : leakedToBlocked.length > 0 ? (
            <span className="flex items-center gap-2">
              <VolumeX className="h-4 w-4 shrink-0" />
              Click leaked to: {leakedToBlocked.join(', ')}! Remove Click from all PA, zone, and stream outputs immediately.
            </span>
          ) : (
            `Select exactly one IEM Aux bus${drummerIem ? ` (${drummerIem})` : ''} and nothing else.`
          )}
        </Note>
      )}
    </div>
  );
}
