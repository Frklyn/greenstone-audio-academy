import { useState } from 'react';
import { Mic, Speaker, CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import { useStore } from '../../lib/store';
import { Badge, Note } from '../ui';

const SCENARIOS = [
  {
    id: 'mic-choice-stage',
    category: 'Dynamic vs Condenser',
    title: 'Loud Stage Vocalist Near Drums & Wedges',
    setup: 'A worship vocalist is singing inches from the capsule with an active drum kit and stage monitors right behind them. You need maximum gain-before-feedback and rugged SPL handling.',
    choices: [
      'Dynamic handheld mic (e.g., Shure SM58 / Beta 58A) — no +48V needed',
      'Large-diaphragm studio condenser (+48V) with wide room pickup',
      'Omnidirectional boundary mic placed on the floor',
      'Ribbon mic with +48V phantom power enabled',
    ],
    answer: 0,
    physics: 'Dynamic moving-coil capsules have heavier diaphragms that naturally reject distant stage bleed and handle extreme SPL without overloading, giving far better gain-before-feedback on loud stages.',
  },
  {
    id: 'polar-cardioid',
    category: 'Polar Pattern & Wedge Angle',
    title: 'Cardioid Mic (SM58) Floor Wedge Placement',
    setup: 'You hand a singer a standard Cardioid microphone (like an SM58) and need to position a single floor monitor wedge for maximum feedback rejection.',
    choices: [
      '180° directly behind the mic (straight in front of the singer)',
      '125° off-axis to the left and right of the mic stand',
      '90° directly to the singer’s side',
      '0° aimed straight into the front grille of the microphone',
    ],
    answer: 0,
    physics: 'A Cardioid polar pattern has its deepest null (minimum sensitivity) at 180° directly off the rear of the capsule. Placing the wedge straight behind the mic maximizes rejection.',
  },
  {
    id: 'polar-supercardioid',
    category: 'Polar Pattern & Wedge Angle',
    title: 'Supercardioid Mic (Beta 58A) Floor Wedge Placement',
    setup: 'You upgrade the lead vocal to a Supercardioid capsule (like a Shure Beta 58A). Where must the floor monitor(s) be aimed to avoid feeding the rear sensitivity lobe?',
    choices: [
      '125° off-axis (angled to either side of the rear tail)',
      '180° directly behind the mic stand',
      '0° aimed directly at the front of the grille',
      '45° off the front axis',
    ],
    answer: 0,
    physics: 'Supercardioid capsules trade rear rejection for tighter side rejection, creating a small sensitivity lobe at 180°. Their true null points sit at ~125° (120°–135°), so wedges must be offset to 125°.',
  },
  {
    id: 'di-nord-vs-bass',
    category: 'Passive vs Active DI + 48V',
    title: 'Nord Stage 3 (Active) vs Passive Electric Bass',
    setup: 'You are patching two instruments on stage: a hot line-level Nord Stage 3 keyboard and a passive electric bass guitar with weak high-impedance pickups. Pick the correct DI pairing.',
    choices: [
      'Nord Stage 3 → Passive DI (no +48V); Passive Bass → Active DI (+48V ON)',
      'Nord Stage 3 → Active DI (+48V ON); Passive Bass → Passive DI (no +48V)',
      'Both → Passive DI with +48V turned ON at the console',
      'Both → Unbalanced TS cables straight into XLR MixRack inputs',
    ],
    answer: 0,
    physics: 'Active high-output sources (Nord Stage 3) pair best with a Passive transformer DI (high headroom, zero power needed). Passive pickups (Passive Bass) need an Active DI’s ultra-high input impedance (powered by +48V) so high frequencies aren’t loaded down.',
  },
  {
    id: 'di-juno-48v',
    category: 'Greenstone Rig · Active DI',
    title: 'Roland Juno (Ch 19–20) Phantom Power Check',
    setup: 'On the Greenstone stage, the Roland Juno (Second Keys, MixRack 19–20) is patched through an Active Stereo DI box. What must be configured on Ch 19–20 at the dLive console?',
    choices: [
      'Engage +48V phantom power on Ch 19–20 (Active DI requires 48V to pass audio)',
      'Keep +48V OFF because keyboards already plug into wall AC power',
      'Engage +48V on the ULXD4Q wireless vocal receivers instead',
      'Flip polarity (Ø) on Ch 19 only to boost stereo width',
    ],
    answer: 0,
    physics: 'An Active DI’s internal buffer circuit cannot pass signal without power. Even though the Juno is wall-powered, the Active DI between it and the MixRack requires +48V from the console preamps.',
  },
  {
    id: 'pa-passive-vs-active',
    category: 'PA Deployment & Speaker Architecture',
    title: 'Passive Line Array (Martin Audio iK42 NL8) vs Active Powered Speaker',
    setup: 'You are deploying the main sanctuary Martin Audio line array powered by iK42 DSP amplifiers versus setting up a quick portable Active powered speaker in a breakout room. Which wiring rule is correct?',
    choices: [
      'Passive Line Array uses multi-conductor speakON NL8 from iK42 amps (no AC power to boxes); Active speaker takes line-level XLR + AC power at the cabinet',
      'Passive Line Array takes line-level XLR + AC power at every hung box; Active speaker uses speakON NL8 from the iK42 rack',
      'Both Passive and Active speakers should be wired with standard 24 AWG microphone XLR cables for speaker power',
      'Active powered speakers require +48V phantom power from the MixRack to run their internal amps',
    ],
    answer: 0,
    physics: 'Passive arrays (like Greenstone’s Martin Audio rig) keep all amplification and DSP centrally in the iK42 rack and send high-current speaker signal over heavy-gauge NL8 speakON. Active speakers house their own amp, requiring AC mains + balanced line-level XLR.',
  },
];

export default function MicAndSpeakerLab() {
  const store = useStore();
  const [picks, setPicks] = useState({});

  const answeredCount = Object.keys(picks).length;
  const correctCount = SCENARIOS.filter((s) => picks[s.id] === s.answer).length;
  const allDone = answeredCount === SCENARIOS.length;

  const choose = (id, optIdx) => {
    const next = { ...picks, [id]: optIdx };
    setPicks(next);
    if (Object.keys(next).length === SCENARIOS.length) {
      const score = SCENARIOS.filter((s) => next[s.id] === s.answer).length / SCENARIOS.length;
      store.recordExercise('micSpeakerLab', score);
    }
  };

  const reset = () => setPicks({});

  return (
    <div className="card space-y-5 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="eyebrow">Stage Setup Practicum</div>
          <h3 className="mt-1 text-lg font-semibold flex items-center gap-2">
            <Mic className="h-5 w-5 text-white" />
            Mic, DI &amp; Speaker Deployment Lab
          </h3>
          <p className="text-sm text-neutral-400">
            Make the right acoustic and electrical call for 6 real-world stage scenarios. Instant physics explanations unlock after each pick.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className={allDone && correctCount >= 5 ? '!border-white !bg-white !text-black' : ''}>
            {correctCount}/{SCENARIOS.length} Correct
          </Badge>
          <button className="btn-ghost !px-3 !py-1.5" onClick={reset}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {SCENARIOS.map((sc, idx) => {
          const picked = picks[sc.id];
          const answered = picked !== undefined;
          const ok = picked === sc.answer;

          return (
            <div key={sc.id} className="border border-white/15 bg-black p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-400">
                  Scenario {idx + 1} · {sc.category}
                </div>
                {answered && (
                  <Badge className={ok ? '!border-white !bg-white !text-black' : '!border-red-500/60 !text-red-300'}>
                    {ok ? 'Correct' : 'Review Physics'}
                  </Badge>
                )}
              </div>

              <div>
                <div className="font-semibold text-white">{sc.title}</div>
                <p className="mt-1 text-xs leading-relaxed text-neutral-400">{sc.setup}</p>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {sc.choices.map((choice, i) => {
                  const isSel = picked === i;
                  const isCorrectOpt = i === sc.answer;
                  let cls = 'border-white/15 bg-[#0a0a0a] text-neutral-200 hover:border-white';
                  if (answered) {
                    if (isCorrectOpt) {
                      cls = 'border-white bg-white text-black font-medium';
                    } else if (isSel) {
                      cls = 'border-red-500/70 bg-red-500/15 text-red-200';
                    } else {
                      cls = 'border-white/10 bg-black text-neutral-500 opacity-60';
                    }
                  }
                  return (
                    <button
                      key={i}
                      onClick={() => choose(sc.id, i)}
                      className={`flex items-start justify-between gap-2 border p-3 text-left text-xs transition ${cls}`}
                    >
                      <span>{choice}</span>
                      {answered && isCorrectOpt && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                      {answered && isSel && !isCorrectOpt && <XCircle className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {answered && (
                <div className={`border-l-2 pl-3 text-xs leading-relaxed ${ok ? 'border-white text-neutral-200' : 'border-amber-400 text-amber-200'}`}>
                  <strong>Acoustic / Electrical Physics:</strong> {sc.physics}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {allDone && (
        <Note tone={correctCount >= 5 ? 'ok' : 'warn'}>
          <div className="flex items-center gap-2">
            <Speaker className="h-4 w-4 shrink-0" />
            <span>
              {correctCount === SCENARIOS.length
                ? `Perfect 6/6! You nailed mic selection, polar null angles, DI/+48V rules, and PA wiring. Score recorded.`
                : `Completed ${correctCount}/${SCENARIOS.length}. Your score (${Math.round((correctCount / SCENARIOS.length) * 100)}%) has been recorded — review any missed physics notes above or Reset to aim for 6/6.`}
            </span>
          </div>
        </Note>
      )}
    </div>
  );
}
