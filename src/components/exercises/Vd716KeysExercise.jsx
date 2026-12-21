import { useState } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { useStore } from '../../lib/store';
import { Badge, Note } from '../ui';

const ITEMS = [
  { id: 'kick', label: 'VAD716 Kick → Ride (incl. 4 Toms)', expected: 'ch1-8', hint: 'Individual direct/phones outputs, Line Out, 48V OFF' },
  { id: 'cymbals', label: 'VAD716 Cymbals (Overheads)', expected: 'master-9-10', hint: 'Master Out L/R → Ch 9–10 (OH L Stereo), Direct XLR' },
  { id: 'nord', label: 'Nord Stage 3 (Primary Keys / PIANO)', expected: 'ch17-18-no48', hint: 'Ch 17–18, MixRack 17 & 18, Stereo DI, 48V OFF' },
  { id: 'juno', label: 'Roland Juno (Second Keys)', expected: 'ch19-20-48', hint: 'Ch 19–20, MixRack 19 & 20, Stereo Active DI, 48V ON' },
];

const OPTIONS = [
  { id: 'ch1-8', label: 'Ch 1–8 (MixRack 1–8) · Line Out · 48V OFF' },
  { id: 'master-9-10', label: 'VAD716 Master Out → Ch 9–10 (MixRack 9–10) · Direct XLR · 48V OFF' },
  { id: 'ch17-18-no48', label: 'Ch 17–18 (MixRack 17–18) · Stereo DI · 48V OFF' },
  { id: 'ch19-20-48', label: 'Ch 19–20 (MixRack 19–20) · Stereo Active DI · 48V ON' },
];

export default function Vd716KeysExercise() {
  const store = useStore();
  const [picks, setPicks] = useState({});
  const [checked, setChecked] = useState(false);

  const correct = ITEMS.filter((it) => picks[it.id] === it.expected).length;
  const verify = () => {
    setChecked(true);
    store.recordExercise('vd716Keys', correct / ITEMS.length);
  };

  return (
    <div className="card space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">Roland VAD716 & Keys Rig Patch Check</h3>
          <p className="text-sm text-slate-400">
            Match Greenstone’s Roland VAD716 drum outputs, Nord Stage 3, and Roland Juno to their exact MixRack channels and +48V settings.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={() => { setPicks({}); setChecked(false); }}><RotateCcw className="h-4 w-4" />Reset</button>
          <button className="btn-primary" onClick={verify}><CheckCircle2 className="h-4 w-4" />Check Rig</button>
        </div>
      </div>

      <div className="space-y-3">
        {ITEMS.map((item) => {
          const val = picks[item.id] || '';
          const ok = checked && val === item.expected;
          const bad = checked && val !== item.expected;
          return (
            <div key={item.id} className={`flex flex-col gap-2 rounded-xl border p-3.5 md:flex-row md:items-center md:justify-between ${ok ? 'border-brand-500/60 bg-brand-500/10' : bad ? 'border-red-500/50 bg-red-500/10' : 'border-white/10 bg-ink-800'}`}>
              <div>
                <div className="font-semibold text-sm">{item.label}</div>
                {bad && <div className="mt-0.5 text-xs text-amber-300">Hint: {item.hint}</div>}
              </div>
              <select className="input md:w-[400px]" value={val} onChange={(e) => { setPicks((p) => ({ ...p, [item.id]: e.target.value })); setChecked(false); }}>
                <option value="">Select routing & phantom setting…</option>
                {OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        <Badge>VAD716: Ch 1–8 (Kick, Snare, HH, Tom 1–4, Ride)</Badge>
        <Badge>Cymbals: Master Out → Ch 9–10</Badge>
        <Badge>Nord Stage 3: Ch 17–18 (48V OFF)</Badge>
        <Badge>Roland Juno: Ch 19–20 (48V ON)</Badge>
      </div>

      {checked && (
        <Note tone={correct === ITEMS.length ? 'ok' : 'warn'}>
          {correct === ITEMS.length
            ? 'Perfect! You know the exact VAD716 drum split and Nord Stage 3 / Roland Juno patching.'
            : `${correct}/${ITEMS.length} correct. Check the hints above and try again.`}
        </Note>
      )}
    </div>
  );
}
