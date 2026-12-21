import { useState } from 'react';
import { Power, CheckCircle2, RotateCcw, ArrowUp, ArrowDown } from 'lucide-react';
import { useStore } from '../../lib/store';
import { Note } from '../ui';

const POWER_UP = [
  { id: 'racks', label: '1. Rack Power & Switches', detail: 'Netgear M4250 switches + Shure ULXD4Q & PA821B (Rack 2)' },
  { id: 'mixrack', label: '2. MixRack & Stage Gear', detail: 'Allen & Heath dLive CDM64, Roland VAD716, Nord Stage 3, Roland Juno' },
  { id: 'console', label: '3. FOH Console Surface', detail: 'dLive C3500 Surface (confirm link to CDM64, mute outputs)' },
  { id: 'amps', label: '4. Amplifiers & Speakers', detail: 'Martin Audio iK42 amps & stage monitors — ALWAYS ON LAST' },
];

export default function SystemSetupExercise() {
  const store = useStore();
  const [mode, setMode] = useState('up'); // 'up' | 'down'
  const [order, setOrder] = useState(() => [POWER_UP[3], POWER_UP[1], POWER_UP[0], POWER_UP[2]]);
  const [checked, setChecked] = useState(false);

  const target = mode === 'up' ? POWER_UP : [...POWER_UP].reverse();
  const isCorrect = order.every((item, i) => item.id === target[i].id);

  const move = (from, to) => {
    if (to < 0 || to >= order.length) return;
    const next = [...order];
    const [m] = next.splice(from, 1);
    next.splice(to, 0, m);
    setOrder(next);
    setChecked(false);
  };

  const switchMode = (m) => {
    setMode(m);
    setOrder([POWER_UP[2], POWER_UP[0], POWER_UP[3], POWER_UP[1]]);
    setChecked(false);
  };

  const verify = () => {
    setChecked(true);
    if (isCorrect) store.recordExercise('systemSetup', 1);
  };

  return (
    <div className="card space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">Power-Up / Power-Down Sequence Lab</h3>
          <p className="text-sm text-slate-400">
            Arrange the steps in the safe order to protect our Martin Audio iK42 amps and speakers from power transients.
          </p>
        </div>
        <div className="flex gap-2">
          <div className="flex rounded-lg border border-white/10 bg-ink-800 p-0.5 text-xs">
            <button onClick={() => switchMode('up')} className={`rounded-md px-2.5 py-1 ${mode === 'up' ? 'bg-brand-500 text-ink-950 font-semibold' : 'text-slate-400'}`}>Power UP</button>
            <button onClick={() => switchMode('down')} className={`rounded-md px-2.5 py-1 ${mode === 'down' ? 'bg-brand-500 text-ink-950 font-semibold' : 'text-slate-400'}`}>Power DOWN</button>
          </div>
          <button className="btn-ghost !py-1.5" onClick={() => switchMode(mode)}><RotateCcw className="h-4 w-4" /></button>
          <button className="btn-primary !py-1.5" onClick={verify}><CheckCircle2 className="h-4 w-4" />Check</button>
        </div>
      </div>

      <div className="space-y-2">
        {order.map((step, i) => {
          const ok = checked && step.id === target[i].id;
          const bad = checked && step.id !== target[i].id;
          return (
            <div key={step.id} className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition ${ok ? 'border-brand-500/60 bg-brand-500/10' : bad ? 'border-red-500/50 bg-red-500/10' : 'border-white/10 bg-ink-800'}`}>
              <div className="flex items-center gap-3">
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-ink-950 font-mono text-xs font-bold text-brand-400">
                  <Power className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold">{step.label.replace(/^\d\.\s/, '')}</div>
                  <div className="text-xs text-slate-400">{step.detail}</div>
                </div>
              </div>
              <div className="flex gap-1">
                <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} className="btn-ghost !p-1.5"><ArrowUp className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => move(i, i + 1)} disabled={i === order.length - 1} className="btn-ghost !p-1.5"><ArrowDown className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          );
        })}
      </div>

      {checked && (
        <Note tone={isCorrect ? 'ok' : 'warn'}>
          {isCorrect
            ? mode === 'up'
              ? 'Correct Power-Up order! Sources & console boot first, Martin Audio iK42 amps turn on LAST.'
              : 'Correct Power-Down order! Martin Audio iK42 amps turn off FIRST, then console, MixRack, and switches.'
            : mode === 'up'
              ? 'Not quite — remember: Sources/Racks → MixRack → Console Surface → Amps/Speakers LAST.'
              : 'Not quite — Power Down is the exact reverse: Amps/Speakers OFF FIRST, then Console, MixRack, and Racks.'}
        </Note>
      )}
    </div>
  );
}
