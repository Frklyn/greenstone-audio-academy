import { useMemo, useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, ReferenceLine, Tooltip } from 'recharts';
import { CheckCircle2 } from 'lucide-react';
import { useStore } from '../../lib/store';
import { Badge, Note } from '../ui';

export default function SoundPhysicsLab() {
  const store = useStore();
  const [phaseDeg, setPhaseDeg] = useState(0);
  const [distanceM, setDistanceM] = useState(3.5);
  const [userDelay, setUserDelay] = useState('');
  const [checkedDelay, setCheckedDelay] = useState(false);

  const waveData = useMemo(() => {
    const rad = (phaseDeg * Math.PI) / 180;
    return Array.from({ length: 37 }, (_, i) => {
      const deg = i * 10;
      const x = (deg * Math.PI) / 180;
      const a = Math.sin(x);
      const b = Math.sin(x + rad);
      return { deg: `${deg}°`, waveA: Number(a.toFixed(2)), waveB: Number(b.toFixed(2)), sum: Number((a + b).toFixed(2)) };
    });
  }, [phaseDeg]);

  const expectedMs = Number((distanceM / 0.343).toFixed(1));
  const delayOk = checkedDelay && Math.abs(Number(userDelay) - expectedMs) <= 0.6;

  const statusText =
    phaseDeg === 0 || phaseDeg === 360
      ? 'IN PHASE (0°) — Constructive interference (+6 dB sum!)'
      : phaseDeg >= 165 && phaseDeg <= 195
        ? 'OUT OF PHASE (180°) — Destructive interference (complete cancellation!)'
        : 'PARTIAL PHASE SHIFT — Comb filtering / hollow tone';

  const checkDelay = () => {
    setCheckedDelay(true);
    if (Math.abs(Number(userDelay) - expectedMs) <= 0.6) store.recordExercise('soundPhysics', 1);
  };

  return (
    <div className="space-y-5">
      {/* Phase Cancellation Visualizer */}
      <div className="card space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="eyebrow">Interactive Physics Lab</div>
            <h3 className="mt-1 text-lg font-semibold">Phase &amp; Out-of-Phase Cancellation</h3>
            <p className="text-sm text-neutral-400">
              Drag the slider to shift Wave B relative to Wave A. Watch the white <strong>Sum (A + B)</strong> line disappear completely at 180°!
            </p>
          </div>
          <div className="flex gap-1.5">
            {[0, 90, 180].map((d) => (
              <button key={d} onClick={() => setPhaseDeg(d)} className={`border px-3 py-1 text-xs font-mono ${phaseDeg === d ? 'border-white bg-white text-black font-semibold' : 'border-white/25 text-neutral-300 hover:border-white'}`}>
                {d}°
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="uppercase tracking-[0.18em] text-neutral-400">Phase Offset: <strong className="text-white">{phaseDeg}°</strong></span>
            <Badge className={phaseDeg >= 165 && phaseDeg <= 195 ? '!border-red-500/60 !text-red-300' : phaseDeg === 0 || phaseDeg === 360 ? '!border-white !text-white' : ''}>
              {statusText}
            </Badge>
          </div>
          <input type="range" min={0} max={360} step={5} value={phaseDeg} onChange={(e) => setPhaseDeg(Number(e.target.value))} className="w-full accent-white" />
        </div>

        <div className="h-56 w-full border border-white/10 bg-black p-3">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={waveData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
              <XAxis dataKey="deg" tick={{ fill: '#737373', fontSize: 10 }} interval={5} />
              <YAxis domain={[-2.2, 2.2]} tick={{ fill: '#737373', fontSize: 10 }} />
              <Tooltip contentStyle={{ backgroundColor: '#000', borderColor: 'rgba(255,255,255,0.2)', borderRadius: 0, fontSize: 12 }} />
              <ReferenceLine y={0} stroke="#333333" />
              <Line type="monotone" dataKey="waveA" stroke="#737373" strokeDasharray="3 3" dot={false} name="Wave A" />
              <Line type="monotone" dataKey="waveB" stroke="#a3a3a3" strokeDasharray="6 3" dot={false} name="Wave B" />
              <Line type="monotone" dataKey="sum" stroke="#ffffff" strokeWidth={2.5} dot={false} name="Sum (A + B)" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Time Alignment Calculator */}
      <div className="card space-y-4 p-5">
        <div>
          <div className="eyebrow">Time Alignment Practice</div>
          <h3 className="mt-1 text-lg font-semibold">Speaker Delay Calculator</h3>
          <p className="text-sm text-neutral-400">
            Sound travels at <strong>343 m/s</strong> (roughly <strong>2.9 ms per meter</strong>). If your Main PA is ahead of the stage or subs by <strong>{distanceM} m</strong>, how many milliseconds of delay do you add to align them?
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3 sm:items-end">
          <div>
            <label className="label">Distance Between Speakers ({distanceM} m)</label>
            <input type="range" min={1} max={15} step={0.5} value={distanceM} onChange={(e) => { setDistanceM(Number(e.target.value)); setCheckedDelay(false); }} className="w-full accent-white" />
          </div>
          <div>
            <label className="label">Your Calculated Delay (ms)</label>
            <input className="input font-mono" type="number" step="0.1" placeholder="e.g. 10.2" value={userDelay} onChange={(e) => { setUserDelay(e.target.value); setCheckedDelay(false); }} />
          </div>
          <button className="btn-primary" onClick={checkDelay}><CheckCircle2 className="h-4 w-4" />Verify Delay</button>
        </div>

        {checkedDelay && (
          <Note tone={delayOk ? 'ok' : 'warn'}>
            {delayOk
              ? `Spot on! ${distanceM} m ÷ 0.343 m/ms ≈ ${expectedMs} ms. Adding ${expectedMs} ms aligns the closer speaker so both waves arrive in phase.`
              : `Close! Formula: Distance (m) × 2.915 ms/m (or Distance ÷ 0.343). For ${distanceM} m, the target delay is ~${expectedMs} ms.`}
          </Note>
        )}
      </div>
    </div>
  );
}
