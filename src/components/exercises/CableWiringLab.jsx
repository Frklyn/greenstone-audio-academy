import { useState } from 'react';
import { Cable, Zap, RotateCcw, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { useStore } from '../../lib/store';
import { Badge, Note } from '../ui';

const CHALLENGES = [
  {
    id: 'xlr-aes14',
    title: 'Challenge 1: Standard AES14 3-Pin XLR',
    subtitle: 'Map each XLR pin to its standard balanced audio conductor (remember: "X-L-R = External / Live / Return", Pin 2 Hot).',
    pins: [
      { id: 'p1', label: 'XLR Pin 1', options: ['Shield / Ground', 'Hot (+) / Positive', 'Cold (−) / Negative', 'Not Connected (Open)'], expected: 'Shield / Ground' },
      { id: 'p2', label: 'XLR Pin 2', options: ['Shield / Ground', 'Hot (+) / Positive', 'Cold (−) / Negative', 'Not Connected (Open)'], expected: 'Hot (+) / Positive' },
      { id: 'p3', label: 'XLR Pin 3', options: ['Shield / Ground', 'Hot (+) / Positive', 'Cold (−) / Negative', 'Not Connected (Open)'], expected: 'Cold (−) / Negative' },
    ],
    check(vals) {
      const list = Object.values(vals);
      if (list.some((v) => !v || v === 'Not Connected (Open)')) {
        return { status: 'OPEN', tone: 'warn', detail: 'One or more conductors are open (unconnected). Balanced audio requires all 3 pins.' };
      }
      if (new Set(list).size < list.length) {
        return { status: 'SHORT', tone: 'fail', detail: 'Continuity short detected! Two pins are tied to the same conductor.' };
      }
      if (vals.p1 === 'Shield / Ground' && vals.p2 === 'Cold (−) / Negative' && vals.p3 === 'Hot (+) / Positive') {
        return { status: 'POLARITY REVERSED', tone: 'warn', detail: 'Pin 2 and Pin 3 are swapped! AES14 standard is Pin 2 Hot (+), Pin 3 Cold (−).' };
      }
      if (vals.p1 === 'Shield / Ground' && vals.p2 === 'Hot (+) / Positive' && vals.p3 === 'Cold (−) / Negative') {
        return { status: 'PASS', tone: 'ok', detail: 'AES14 verified: Pin 1 Shield/Ground, Pin 2 Hot (+), Pin 3 Cold (−).' };
      }
      return { status: 'MISWIRED', tone: 'fail', detail: 'Shield/Ground must always land on Pin 1 so phantom power (+48V) and EMI shielding work safely.' };
    },
  },
  {
    id: 'trs-to-xlr',
    title: 'Challenge 2: Balanced TRS → XLR Adapter',
    subtitle: 'Wire a balanced 1/4" TRS plug (Tip, Ring, Sleeve) into a 3-pin XLR connector.',
    pins: [
      { id: 'tip', label: 'TRS Tip', options: ['Pin 1 (Shield)', 'Pin 2 (Hot +)', 'Pin 3 (Cold −)', 'Not Connected (Open)'], expected: 'Pin 2 (Hot +)' },
      { id: 'ring', label: 'TRS Ring', options: ['Pin 1 (Shield)', 'Pin 2 (Hot +)', 'Pin 3 (Cold −)', 'Not Connected (Open)'], expected: 'Pin 3 (Cold −)' },
      { id: 'sleeve', label: 'TRS Sleeve', options: ['Pin 1 (Shield)', 'Pin 2 (Hot +)', 'Pin 3 (Cold −)', 'Not Connected (Open)'], expected: 'Pin 1 (Shield)' },
    ],
    check(vals) {
      const list = Object.values(vals);
      if (list.some((v) => !v || v === 'Not Connected (Open)')) {
        return { status: 'OPEN', tone: 'warn', detail: 'Open circuit detected — every TRS contact must connect to its matching XLR pin.' };
      }
      if (new Set(list).size < list.length) {
        return { status: 'SHORT', tone: 'fail', detail: 'Short circuit! Two TRS contacts are wired to the same XLR pin.' };
      }
      if (vals.sleeve === 'Pin 1 (Shield)' && vals.tip === 'Pin 3 (Cold −)' && vals.ring === 'Pin 2 (Hot +)') {
        return { status: 'POLARITY REVERSED', tone: 'warn', detail: 'Tip and Ring are flipped! Tip is Hot (+) → Pin 2, Ring is Cold (−) → Pin 3.' };
      }
      if (vals.tip === 'Pin 2 (Hot +)' && vals.ring === 'Pin 3 (Cold −)' && vals.sleeve === 'Pin 1 (Shield)') {
        return { status: 'PASS', tone: 'ok', detail: 'Clean balanced continuity: Tip → Pin 2 (+), Ring → Pin 3 (−), Sleeve → Pin 1 (Shield).' };
      }
      return { status: 'MISWIRED', tone: 'fail', detail: 'Sleeve must always map to XLR Pin 1 (Shield/Ground).' };
    },
  },
  {
    id: 'polarity-turnaround',
    title: 'Challenge 3: Polarity Reverse (Ø) XLR Turnaround',
    subtitle: 'Build an inline 180° polarity-invert XLR barrel by mapping Input Pins 1–3 to Output Pins 1–3.',
    pins: [
      { id: 'in1', label: 'Input Pin 1 (Shield) →', options: ['Output Pin 1', 'Output Pin 2', 'Output Pin 3', 'Not Connected (Open)'], expected: 'Output Pin 1' },
      { id: 'in2', label: 'Input Pin 2 (Hot +) →', options: ['Output Pin 1', 'Output Pin 2', 'Output Pin 3', 'Not Connected (Open)'], expected: 'Output Pin 3' },
      { id: 'in3', label: 'Input Pin 3 (Cold −) →', options: ['Output Pin 1', 'Output Pin 2', 'Output Pin 3', 'Not Connected (Open)'], expected: 'Output Pin 2' },
    ],
    check(vals) {
      const list = Object.values(vals);
      if (list.some((v) => !v || v === 'Not Connected (Open)')) {
        return { status: 'OPEN', tone: 'warn', detail: 'Open pin detected. All 3 pins must remain continuous in a polarity turnaround.' };
      }
      if (new Set(list).size < list.length) {
        return { status: 'SHORT', tone: 'fail', detail: 'Short circuit! Multiple input pins are bridged to the same output pin.' };
      }
      if (vals.in1 === 'Output Pin 1' && vals.in2 === 'Output Pin 2' && vals.in3 === 'Output Pin 3') {
        return { status: 'POLARITY REVERSED', tone: 'warn', detail: 'Tester reads straight-through (0°)! To invert polarity (Ø), keep Pin 1 straight and swap Pin 2 ↔ Pin 3.' };
      }
      if (vals.in1 === 'Output Pin 1' && vals.in2 === 'Output Pin 3' && vals.in3 === 'Output Pin 2') {
        return { status: 'PASS', tone: 'ok', detail: '180° Polarity Reverse verified! Pin 1 stays Pin 1 (shield intact), while Pin 2 ↔ Pin 3 swap Hot and Cold.' };
      }
      return { status: 'MISWIRED', tone: 'fail', detail: 'Never swap Pin 1 (Shield) with audio conductors — only swap Pin 2 and Pin 3.' };
    },
  },
  {
    id: 'nl4-t568b',
    title: 'Challenge 4: Neutrik speakON NL4 (Bi-Amped) + T568B Pair 1',
    subtitle: 'Wire a bi-amped cabinet on speakON NL4 (1+, 1−, 2+, 2−) and verify Ethernet T568B Pin 1 & Pin 2 wire colors.',
    pins: [
      { id: 'n1p', label: 'NL4 1+', options: ['LF + (Low Hot)', 'LF − (Low Return)', 'HF + (High Hot)', 'HF − (High Return)', 'Not Connected (Open)'], expected: 'LF + (Low Hot)' },
      { id: 'n1m', label: 'NL4 1−', options: ['LF + (Low Hot)', 'LF − (Low Return)', 'HF + (High Hot)', 'HF − (High Return)', 'Not Connected (Open)'], expected: 'LF − (Low Return)' },
      { id: 'n2p', label: 'NL4 2+', options: ['LF + (Low Hot)', 'LF − (Low Return)', 'HF + (High Hot)', 'HF − (High Return)', 'Not Connected (Open)'], expected: 'HF + (High Hot)' },
      { id: 'n2m', label: 'NL4 2−', options: ['LF + (Low Hot)', 'LF − (Low Return)', 'HF + (High Hot)', 'HF − (High Return)', 'Not Connected (Open)'], expected: 'HF − (High Return)' },
      { id: 't1', label: 'T568B Pin 1', options: ['White/Orange', 'Orange', 'White/Green', 'Blue', 'Not Connected (Open)'], expected: 'White/Orange' },
      { id: 't2', label: 'T568B Pin 2', options: ['White/Orange', 'Orange', 'White/Green', 'Blue', 'Not Connected (Open)'], expected: 'Orange' },
    ],
    check(vals) {
      const nl4 = [vals.n1p, vals.n1m, vals.n2p, vals.n2m];
      const eth = [vals.t1, vals.t2];
      if ([...nl4, ...eth].some((v) => !v || v === 'Not Connected (Open)')) {
        return { status: 'OPEN', tone: 'warn', detail: 'Open circuit! Complete all 4 NL4 terminals and both T568B pins.' };
      }
      if (new Set(nl4).size < nl4.length || new Set(eth).size < eth.length) {
        return { status: 'SHORT', tone: 'fail', detail: 'Short detected! Two terminals are assigned the same signal or wire color.' };
      }
      const nl4PolarityFlipped =
        (vals.n1p === 'LF − (Low Return)' && vals.n1m === 'LF + (Low Hot)') ||
        (vals.n2p === 'HF − (High Return)' && vals.n2m === 'HF + (High Hot)');
      if (nl4PolarityFlipped) {
        return { status: 'POLARITY REVERSED', tone: 'warn', detail: 'Speaker polarity reversed on NL4! Ensure + goes to + and − goes to − or the driver will fire out of phase.' };
      }
      const nl4Ok =
        vals.n1p === 'LF + (Low Hot)' &&
        vals.n1m === 'LF − (Low Return)' &&
        vals.n2p === 'HF + (High Hot)' &&
        vals.n2m === 'HF − (High Return)';
      const ethOk = vals.t1 === 'White/Orange' && vals.t2 === 'Orange';
      if (nl4Ok && ethOk) {
        return { status: 'PASS', tone: 'ok', detail: 'Bi-Amp NL4 (1± = LF, 2± = HF) and T568B (Pin 1 = White/Orange, Pin 2 = Orange) verified!' };
      }
      if (!nl4Ok) {
        return { status: 'MISWIRED', tone: 'fail', detail: 'Check NL4 pairs: Pair 1 (1+/1−) drives Low-Frequency (LF), Pair 2 (2+/2−) drives High-Frequency (HF).' };
      }
      return { status: 'MISWIRED', tone: 'fail', detail: 'Check T568B: Pin 1 is White/Orange and Pin 2 is solid Orange (White/Green is T568A).' };
    },
  },
];

function buildInitialValues() {
  const map = {};
  CHALLENGES.forEach((c) => {
    map[c.id] = Object.fromEntries(c.pins.map((p) => [p.id, '']));
  });
  return map;
}

export default function CableWiringLab() {
  const store = useStore();
  const [values, setValues] = useState(buildInitialValues);
  const [results, setResults] = useState({});

  const passedCount = CHALLENGES.filter((c) => results[c.id]?.status === 'PASS').length;

  const setPin = (challengeId, pinId, val) => {
    setValues((prev) => ({
      ...prev,
      [challengeId]: { ...prev[challengeId], [pinId]: val },
    }));
  };

  const runTester = (challenge) => {
    const res = challenge.check(values[challenge.id]);
    const nextResults = { ...results, [challenge.id]: res };
    setResults(nextResults);

    const nextPassed = CHALLENGES.filter((c) => nextResults[c.id]?.status === 'PASS').length;
    if (nextPassed > 0) {
      store.recordExercise('cableWiring', nextPassed / CHALLENGES.length);
    }
  };

  const resetAll = () => {
    setValues(buildInitialValues());
    setResults({});
  };

  const ledBadgeClass = (status) => {
    if (status === 'PASS') return 'border-white bg-white text-black';
    if (status === 'POLARITY REVERSED' || status === 'OPEN') return 'border-amber-400/70 bg-amber-500/15 text-amber-200';
    return 'border-red-500/70 bg-red-500/15 text-red-200';
  };

  return (
    <div className="card space-y-5 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="eyebrow">Pin-Out &amp; Continuity Bench</div>
          <h3 className="mt-1 text-lg font-semibold flex items-center gap-2">
            <Cable className="h-5 w-5 text-white" />
            Interactive Cable Wiring &amp; Tester Lab
          </h3>
          <p className="text-sm text-neutral-400">
            Map each connector’s pin-out and hit <strong>Run Cable Tester</strong> to check for continuity, opens, shorts, and polarity reversals.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className={passedCount === CHALLENGES.length ? '!border-white !bg-white !text-black' : ''}>
            {passedCount}/{CHALLENGES.length} Passed
          </Badge>
          <button className="btn-ghost !px-3 !py-1.5" onClick={resetAll}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Bench
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {CHALLENGES.map((ch) => {
          const res = results[ch.id];
          const chVals = values[ch.id];

          return (
            <div key={ch.id} className="border border-white/15 bg-black p-4 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-white">{ch.title}</div>
                  <p className="mt-1 text-xs text-neutral-400">{ch.subtitle}</p>
                </div>

                {/* Hardware-style Cable Tester LED Readout */}
                <div className="flex items-center gap-2">
                  {res ? (
                    <span className={`inline-flex items-center gap-1.5 border px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] ${ledBadgeClass(res.status)}`}>
                      {res.status === 'PASS' && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {(res.status === 'OPEN' || res.status === 'POLARITY REVERSED') && <AlertTriangle className="h-3.5 w-3.5" />}
                      {(res.status === 'SHORT' || res.status === 'MISWIRED') && <XCircle className="h-3.5 w-3.5" />}
                      {res.status}
                    </span>
                  ) : (
                    <span className="inline-flex items-center border border-white/15 bg-[#0a0a0a] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-neutral-500">
                      READY TO TEST
                    </span>
                  )}
                </div>
              </div>

              {/* Pin Selectors */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {ch.pins.map((pin) => {
                  const val = chVals[pin.id];
                  const pinOk = res && val === pin.expected;
                  return (
                    <div key={pin.id} className="border border-white/10 bg-[#0a0a0a] p-3">
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-neutral-300">
                          {pin.label}
                        </label>
                        <span
                          className={`inline-block h-2 w-2 ${
                            !res
                              ? 'bg-neutral-700'
                              : pinOk
                                ? 'bg-white'
                                : 'bg-red-500'
                          }`}
                          title={res ? (pinOk ? 'Continuity OK' : 'Fault') : 'Untested'}
                        />
                      </div>
                      <select
                        className="input !py-1.5 text-xs"
                        value={val}
                        onChange={(e) => setPin(ch.id, pin.id, e.target.value)}
                      >
                        <option value="">Select conductor…</option>
                        {pin.options.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button className="btn-primary !py-2" onClick={() => runTester(ch)}>
                  <Zap className="h-3.5 w-3.5" />
                  Run Cable Tester
                </button>

                {res && (
                  <div className={`flex-1 text-xs ${res.tone === 'ok' ? 'text-white' : res.tone === 'warn' ? 'text-amber-200' : 'text-red-300'}`}>
                    {res.detail}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {passedCount === CHALLENGES.length && (
        <Note tone="ok">
          All 4 cable assemblies passed continuity &amp; polarity testing (AES14 XLR, Balanced TRS→XLR, Polarity Reverse Ø, and Bi-Amp NL4 + T568B). Bench score recorded!
        </Note>
      )}
    </div>
  );
}
