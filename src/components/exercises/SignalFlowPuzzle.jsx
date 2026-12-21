import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, ArrowUp, ArrowDown } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, ReferenceLine } from 'recharts';
import { useStore } from '../../lib/store';
import { Note } from '../ui';

const CORRECT_CHAIN = [
  { id: 'source', label: 'Source', detail: 'Mic, DI, or Line Out on stage', levelDb: -50 },
  { id: 'preamp', label: 'Preamp', detail: 'CDM64 head-amp (+48V & Gain)', levelDb: -18 },
  { id: 'fader', label: 'Fader', detail: 'Channel strip processing & mix level (0 dB)', levelDb: -12 },
  { id: 'bus', label: 'Bus', detail: 'Aux (IEM/Monitor), Group, or Main LR', levelDb: -6 },
  { id: 'matrix', label: 'Matrix', detail: 'Zone & stream feeds (MAIN PA, SUBS, ATEM)', levelDb: -4 },
];

export default function SignalFlowPuzzle() {
  const store = useStore();
  const [order, setOrder] = useState(() => [
    CORRECT_CHAIN[2],
    CORRECT_CHAIN[0],
    CORRECT_CHAIN[4],
    CORRECT_CHAIN[1],
    CORRECT_CHAIN[3],
  ]);
  const [checked, setChecked] = useState(false);
  const [dragIdx, setDragIdx] = useState(null);

  const isCorrect = order.every((item, idx) => item.id === CORRECT_CHAIN[idx].id);

  const move = (from, to) => {
    if (to < 0 || to >= order.length || from === to) return;
    const next = [...order];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setOrder(next);
    setChecked(false);
  };

  const verify = () => {
    setChecked(true);
    if (isCorrect) store.recordExercise('signalFlow', 1);
  };

  const reset = () => {
    setOrder([CORRECT_CHAIN[3], CORRECT_CHAIN[1], CORRECT_CHAIN[4], CORRECT_CHAIN[0], CORRECT_CHAIN[2]]);
    setChecked(false);
  };

  const chartData = useMemo(
    () => order.map((stage, i) => ({ name: `${i + 1}. ${stage.label}`, nominalDb: stage.levelDb, targetDb: CORRECT_CHAIN[i].levelDb })),
    [order],
  );

  return (
    <div className="card space-y-5 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">Signal Flow Puzzle</h3>
          <p className="text-sm text-slate-400">Drag (or use arrows) to arrange the audio signal path from stage to speakers.</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={reset}><RotateCcw className="h-4 w-4" />Shuffle</button>
          <button className="btn-primary" onClick={verify}><CheckCircle2 className="h-4 w-4" />Check Order</button>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-5">
        {order.map((stage, idx) => {
          const rightSpot = checked && stage.id === CORRECT_CHAIN[idx].id;
          const wrongSpot = checked && stage.id !== CORRECT_CHAIN[idx].id;
          return (
            <div
              key={stage.id}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => { if (dragIdx !== null) move(dragIdx, idx); setDragIdx(null); }}
              className={`relative flex cursor-grab flex-col justify-between rounded-xl border p-3 transition active:cursor-grabbing ${
                rightSpot ? 'border-brand-500/60 bg-brand-500/10' : wrongSpot ? 'border-red-500/50 bg-red-500/10' : 'border-white/10 bg-ink-800 hover:border-white/20'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Step {idx + 1}</span>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => move(idx, idx - 1)} disabled={idx === 0} className="rounded p-0.5 hover:bg-white/10 disabled:opacity-30" title="Move left/up"><ArrowUp className="h-3.5 w-3.5 -rotate-90 md:rotate-[-90deg]" /></button>
                    <button type="button" onClick={() => move(idx, idx + 1)} disabled={idx === order.length - 1} className="rounded p-0.5 hover:bg-white/10 disabled:opacity-30" title="Move right/down"><ArrowDown className="h-3.5 w-3.5 -rotate-90 md:rotate-[-90deg]" /></button>
                  </div>
                </div>
                <div className="mt-1 text-base font-bold text-slate-100">{stage.label}</div>
                <p className="mt-1 text-xs text-slate-400">{stage.detail}</p>
              </div>
              {idx < order.length - 1 && (
                <ArrowRight className="pointer-events-none absolute -right-3 top-1/2 hidden h-5 w-5 -translate-y-1/2 text-slate-600 md:block" />
              )}
            </div>
          );
        })}
      </div>

      {checked && (
        <Note tone={isCorrect ? 'ok' : 'warn'}>
          {isCorrect
            ? 'Spot on! Source → Preamp → Fader → Bus → Matrix is the exact gain-staging path through our console and MixRack.'
            : 'Not quite yet. Start with the physical stage Source, amplify it at the Preamp, mix it on the Fader, sum it in a Bus, and route zones via a Matrix.'}
        </Note>
      )}

      <div className="rounded-xl border border-white/5 bg-ink-950/60 p-4">
        <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
          <span className="font-semibold uppercase tracking-wide">Signal Level Profile (dBFS nominal)</span>
          <span>Green = your order · Dashed = target curve</span>
        </div>
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis domain={[-60, 0]} tick={{ fill: '#94a3b8', fontSize: 11 }} unit=" dB" />
              <Tooltip contentStyle={{ backgroundColor: '#0d1117', borderColor: 'rgba(255,255,255,0.1)', borderRadius: 12, fontSize: 12 }} />
              <ReferenceLine y={-18} stroke="#22c55e" strokeDasharray="3 3" label={{ value: '0 VU (-18 dBFS)', fill: '#4ade80', fontSize: 10, position: 'insideTopRight' }} />
              <Area type="monotone" dataKey="targetDb" stroke="#64748b" strokeDasharray="4 4" fill="transparent" name="Target" />
              <Area type="monotone" dataKey="nominalDb" stroke="#22c55e" fill="rgba(34,197,94,0.18)" name="Your order" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
