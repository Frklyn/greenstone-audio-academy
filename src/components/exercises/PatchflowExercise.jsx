import { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { useStore } from '../../lib/store';
import { DraftBanner, Empty, Note, Badge } from '../ui';
import { patchRowComplete, patchSheetStats } from '../../lib/validation';

export default function PatchflowExercise() {
  const store = useStore();
  const { profile } = store;
  const rows = profile.channelList?.patchSheet?.rows || [];
  const stats = patchSheetStats(profile);
  const completed = useMemo(() => rows.filter(patchRowComplete), [rows]);

  const [answers, setAnswers] = useState({});
  const [checked, setChecked] = useState(false);

  if (!rows.length) {
    return <DraftBanner title="Draft — pending admin update">No patchflow sheet rows are loaded for this profile yet.</DraftBanner>;
  }

  if (!completed.length) {
    return <Empty>No completed rows in the patch sheet yet — exercises will appear once the admin finishes rows.</Empty>;
  }

  const patchOptions = [...new Set(completed.map((r) => String(r.patch)))].sort((a, b) => Number(a) - Number(b));
  const correctCount = completed.filter((r) => String(answers[r.name]) === String(r.patch)).length;

  const verify = () => {
    setChecked(true);
    store.recordExercise('patchflow', correctCount / completed.length);
  };

  return (
    <div className="card space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">Patchflow Sheet Check (Completed Rows Only)</h3>
          <p className="text-sm text-slate-400">
            Match each completed source to its patch number from the patch sheet. Incomplete rows are excluded.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={() => { setAnswers({}); setChecked(false); }}><RotateCcw className="h-4 w-4" />Reset</button>
          <button className="btn-primary" onClick={verify}><CheckCircle2 className="h-4 w-4" />Check</button>
        </div>
      </div>

      {stats.complete < stats.total && (
        <DraftBanner title="Draft — pending admin update">
          PATCHFLOW / Patch sheet is only {stats.complete}/{stats.total} complete ({stats.partial} partial, {stats.empty} blank). Missing rows are intentionally NOT invented and are excluded from this exercise.
        </DraftBanner>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {completed.map((row) => {
          const val = answers[row.name] || '';
          const ok = checked && String(val) === String(row.patch);
          const bad = checked && String(val) !== String(row.patch);
          return (
            <div key={row.patch} className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${ok ? 'border-brand-500/60 bg-brand-500/10' : bad ? 'border-red-500/50 bg-red-500/10' : 'border-white/10 bg-ink-800'}`}>
              <div>
                <div className="font-semibold">{row.name}</div>
                <div className="mt-0.5 flex flex-wrap gap-1 text-xs text-slate-400">
                  {row.mic && <Badge>Mic: {row.mic}</Badge>}
                  {row.diMic && <Badge>{row.diMic}</Badge>}
                  {row.stand && <Badge>Stand: {row.stand}</Badge>}
                </div>
              </div>
              <select className="input !w-28" value={val} onChange={(e) => { setAnswers((a) => ({ ...a, [row.name]: e.target.value })); setChecked(false); }}>
                <option value="">Patch #…</option>
                {patchOptions.map((o) => <option key={o} value={o}>Patch {o}</option>)}
              </select>
            </div>
          );
        })}
      </div>

      {checked && (
        <Note tone={correctCount === completed.length ? 'ok' : 'warn'}>
          {correctCount === completed.length
            ? `All ${completed.length} completed patch rows matched!`
            : `${correctCount}/${completed.length} correct. Review the Patch Sheet tab for the completed rows.`}
        </Note>
      )}
    </div>
  );
}
