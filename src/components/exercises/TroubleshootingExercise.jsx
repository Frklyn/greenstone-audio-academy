import { useState } from 'react';
import { Wrench, CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import { useStore } from '../../lib/store';
import { Badge, Note } from '../ui';

const SCENARIOS = [
  {
    id: 'juno-dead',
    title: 'Roland Juno (Second Keys) has no signal',
    symptom: 'Keys player can hear the Juno in headphones, cables are plugged into MixRack 19 & 20, but Ch 19–20 meters at the console are completely dead.',
    choices: [
      'Enable +48V phantom power on Ch 19–20 (active Stereo DI needs 48V)',
      'Turn up the Martin Audio iK42 amplifier gain',
      'Switch Dante clock leader to the keyboard',
      'Unplug the Nord Stage 3 on Ch 17–18',
    ],
    answer: 0,
    explain: 'Ch 19–20 (Keys / Roland Juno) runs through an Active DI requiring +48V phantom power. Without 48V, the DI passes zero signal.',
  },
  {
    id: 'vox1-silent',
    title: 'Vox 1 wireless mic silent mid-song',
    symptom: 'Worship leader is singing into Vox 1 (Ch 36, MixRack 21), console channel is unmuted, but there is no AF meter activity on the ULXD4Q receiver.',
    choices: [
      'Check the mic’s physical mute switch & battery (Vox 1 is a Switched Wireless Mic)',
      'Turn on +48V phantom power on MixRack Socket 21',
      'Reboot the CDM64 MixRack immediately',
      'Increase the subwoofer matrix level',
    ],
    answer: 0,
    explain: 'Our channel list specifically marks Vox 1 as a Switched Wireless Mic. No AF meter on the receiver means the issue is upstream at the transmitter (mute switch or battery). Never send +48V to wireless receivers.',
  },
  {
    id: 'nord-hum',
    title: 'Low 50/60 Hz hum on Nord Stage 3',
    symptom: 'When you unmute PIANO (Ch 17–18, Nord Stage 3), a steady low hum appears in the PA and IEMs.',
    choices: [
      'Engage the Ground Lift switch on the stereo DI box',
      'Tape over the safety ground pin on the Nord power cord',
      'Turn on +48V phantom power on Ch 17–18',
      'Mute the Roland VAD716 cymbals',
    ],
    answer: 0,
    explain: 'A DI Ground Lift safely breaks the audio ground loop. Never defeat AC mains safety earth.',
  },
  {
    id: 'click-leak',
    title: 'Congregation can hear the Click track!',
    symptom: 'During the intro, the metronome click is audible in the sanctuary and on the livestream.',
    choices: [
      'Immediately unassign Ch 34 (Click) from Main LR and verify Terradek/ATEM matrix sends',
      'Turn off the drummer’s IEM transmitter',
      'Mute the Martin Audio iK42 amps',
      'Enable +48V on Mixrack IO Port 1',
    ],
    answer: 0,
    explain: 'Click (Ch 34) must only be sent to band IEM Aux buses (mix-minus) and never assigned to Main LR or broadcast matrices.',
  },
  {
    id: 'vad-cymbals',
    title: 'VAD716 Kick & Toms work, but Cymbals are missing',
    symptom: 'Ch 1–8 (Kick through Ride) are metering fine, but crash and splash cymbals are silent.',
    choices: [
      'Check the VAD716 Master Out level & Ch 9–10 (OH L Stereo, MixRack 9 & 10)',
      'Check Ch 1 Kick preamp gain',
      'Enable +48V on MixRack Sockets 1–8',
      'Check the Roland Juno volume knob',
    ],
    answer: 0,
    explain: 'On our VAD716, Kick through Ride (with 4 toms) use individual outputs on Ch 1–8, while the cymbals are routed out of the Master Out to Ch 9–10 (OH L Stereo).',
  },
];

export default function TroubleshootingExercise() {
  const store = useStore();
  const [picks, setPicks] = useState({});

  const answeredCount = Object.keys(picks).length;
  const correctCount = SCENARIOS.filter((s) => picks[s.id] === s.answer).length;

  const choose = (id, optIdx) => {
    const next = { ...picks, [id]: optIdx };
    setPicks(next);
    if (Object.keys(next).length === SCENARIOS.length) {
      const score = SCENARIOS.filter((s) => next[s.id] === s.answer).length / SCENARIOS.length;
      store.recordExercise('troubleshoot', score);
    }
  };

  return (
    <div className="card space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Wrench className="h-5 w-5 text-brand-400" />
            <h3 className="text-lg font-semibold">Live Troubleshooting Simulator</h3>
          </div>
          <p className="text-sm text-slate-400">Pick the fastest, safest fix for each real-world Greenstone service scenario.</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge>{correctCount}/{SCENARIOS.length} solved</Badge>
          <button className="btn-ghost !py-1.5" onClick={() => setPicks({})}><RotateCcw className="h-4 w-4" />Reset</button>
        </div>
      </div>

      <div className="space-y-4">
        {SCENARIOS.map((sc, idx) => {
          const picked = picks[sc.id];
          const answered = picked !== undefined;
          const ok = picked === sc.answer;
          return (
            <div key={sc.id} className="rounded-xl border border-white/10 bg-ink-950/60 p-4 space-y-3">
              <div>
                <div className="text-xs uppercase text-slate-500">Scenario {idx + 1}</div>
                <div className="font-semibold">{sc.title}</div>
                <p className="mt-1 text-xs text-slate-400">{sc.symptom}</p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {sc.choices.map((c, i) => {
                  const isSel = picked === i;
                  const isRight = i === sc.answer;
                  let cls = 'border-white/10 bg-ink-800 hover:border-brand-500/40';
                  if (answered) {
                    if (isRight) cls = 'border-brand-500 bg-brand-500/15 text-brand-300';
                    else if (isSel) cls = 'border-red-500 bg-red-500/15 text-red-300';
                    else cls = 'border-white/5 bg-ink-900 opacity-50';
                  }
                  return (
                    <button key={i} type="button" disabled={answered} onClick={() => choose(sc.id, i)}
                      className={`flex items-start justify-between gap-2 rounded-xl border p-3 text-left text-xs transition ${cls}`}>
                      <span>{c}</span>
                      {answered && isRight && <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-400" />}
                      {answered && isSel && !isRight && <XCircle className="h-4 w-4 shrink-0 text-red-400" />}
                    </button>
                  );
                })}
              </div>
              {answered && <Note tone={ok ? 'ok' : 'warn'}>{sc.explain}</Note>}
            </div>
          );
        })}
      </div>

      {answeredCount === SCENARIOS.length && (
        <Note tone={correctCount === SCENARIOS.length ? 'ok' : 'info'}>
          Finished all {SCENARIOS.length} troubleshooting drills ({correctCount}/{SCENARIOS.length} correct).
        </Note>
      )}
    </div>
  );
}
